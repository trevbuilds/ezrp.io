import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Feedback and suggested edits from the Library guide pages. Sending needs no
 * sign-in; reading and closing them needs a site admin. Stored in
 * guide_feedback (supabase/migrations/20270101010000_guide_feedback.sql).
 */

export const FEEDBACK_KINDS = ["helpful", "not_helpful", "comment", "suggestion"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

export type FeedbackRow = {
  id: string;
  created_at: string;
  slug: string;
  kind: FeedbackKind;
  section: string;
  body: string;
  contact: string;
  user_id: string | null;
  status: "new" | "done" | "dismissed";
};

const recent = new Map<string, { since: number; n: number }>();
function tooMany(key: string): boolean {
  const now = Date.now();
  if (recent.size > 3000) recent.clear();
  const seen = recent.get(key);
  if (!seen || now - seen.since > 3_600_000) {
    recent.set(key, { since: now, n: 1 });
    return false;
  }
  return ++seen.n > 20;
}

export const sendGuideFeedback = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        slug: z.string().min(1).max(160),
        kind: z.enum(FEEDBACK_KINDS),
        section: z.string().max(160).default(""),
        body: z.string().max(3000).default(""),
        contact: z.string().max(200).default(""),
        /** A bot fills this in; a person never sees it. */
        website: z.string().max(200).default(""),
      })
      .refine((v) => (v.kind === "comment" || v.kind === "suggestion" ? v.body.trim().length >= 5 : true), {
        message: "Say a little more so we can act on it.",
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    if (data.website) return { ok: true }; // quietly drop bots
    const [{ getRequest }, { guideBySlug }] = await Promise.all([
      import("@tanstack/react-start/server"),
      import("@/content/guides"),
    ]);
    const header = (name: string) => getRequest().headers.get(name);
    if (!guideBySlug.has(data.slug)) throw new Error("That guide doesn't exist.");
    const address =
      header("cf-connecting-ip") ??
      header("x-forwarded-for")?.split(",")[0]?.trim() ??
      "unknown";
    if (tooMany(address)) throw new Error("That's a lot of feedback for one hour. Try again later.");

    let userId: string | null = null;
    const bearer = header("authorization")?.replace(/^Bearer\s+/i, "");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (bearer) {
      const { data: u } = await supabaseAdmin.auth.getUser(bearer);
      userId = u.user?.id ?? null;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabaseAdmin as any).from("guide_feedback").insert({
      slug: data.slug,
      kind: data.kind,
      section: data.section.trim(),
      body: data.body.trim(),
      contact: data.contact.trim(),
      user_id: userId,
    });
    if (error) throw new Error("Couldn't save that just now. Please try again shortly.");
    return { ok: true };
  });

export const listGuideFeedback = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ status: z.enum(["new", "done", "dismissed"]) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { requireAdmin } = await import("@/lib/admin.server");
    requireAdmin(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: rows, error } = await (supabaseAdmin as any)
      .from("guide_feedback")
      .select("*")
      .eq("status", data.status)
      .order("created_at", { ascending: false })
      .limit(300);
    if (error) return { rows: [] as FeedbackRow[] };
    return { rows: (rows ?? []) as FeedbackRow[] };
  });

export const setGuideFeedbackStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ id: z.string().uuid(), status: z.enum(["new", "done", "dismissed"]) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { requireAdmin } = await import("@/lib/admin.server");
    requireAdmin(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabaseAdmin as any)
      .from("guide_feedback")
      .update({ status: data.status })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Whether the tables behind the wiki tools exist yet; the forms stay hidden until they do. */
let readyCache: { at: number; value: { feedback: boolean; comments: boolean } } | null = null;
export const guideWikiReady = createServerFn({ method: "GET" }).handler(async () => {
  if (readyCache && Date.now() - readyCache.at < 60_000) return readyCache.value;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const has = async (table: string) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabaseAdmin as any).from(table).select("id", { head: true, count: "exact" }).limit(1);
    return !error;
  };
  const [feedback, comments] = await Promise.all([has("guide_feedback"), has("guide_comments")]);
  readyCache = { at: Date.now(), value: { feedback, comments } };
  return readyCache.value;
});

export type CommentRow = {
  id: string;
  created_at: string;
  slug: string;
  user_id: string;
  author: string;
  body: string;
  status: "pending" | "approved" | "rejected";
};

/** A signed-in reader's comment. It shows on the guide once the admin approves it. */
export const sendGuideComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ slug: z.string().min(1).max(160), body: z.string().trim().min(2).max(2000) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { guideBySlug } = await import("@/content/guides");
    if (!guideBySlug.has(data.slug)) throw new Error("That guide doesn't exist.");
    const claims = context.claims as Record<string, unknown>;
    const userId = String(claims["sub"] ?? "");
    if (!userId) throw new Error("Sign in to comment.");
    if (tooMany(`c:${userId}`)) throw new Error("That's a lot of comments for one hour. Try again later.");
    const meta = (claims["user_metadata"] ?? {}) as Record<string, unknown>;
    const email = typeof claims["email"] === "string" ? (claims["email"] as string) : "";
    const author = String(meta["full_name"] ?? meta["name"] ?? email.split("@")[0] ?? "A reader").slice(0, 80);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabaseAdmin as any)
      .from("guide_comments")
      .insert({ slug: data.slug, user_id: userId, author, body: data.body });
    if (error) throw new Error("Couldn't save that just now. Please try again shortly.");
    return { ok: true };
  });

export const listGuideComments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ status: z.enum(["pending", "approved", "rejected"]) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { requireAdmin } = await import("@/lib/admin.server");
    requireAdmin(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: rows, error } = await (supabaseAdmin as any)
      .from("guide_comments")
      .select("*")
      .eq("status", data.status)
      .order("created_at", { ascending: false })
      .limit(300);
    if (error) return { rows: [] as CommentRow[] };
    return { rows: (rows ?? []) as CommentRow[] };
  });

export const setGuideCommentStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ id: z.string().uuid(), status: z.enum(["pending", "approved", "rejected"]) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { requireAdmin } = await import("@/lib/admin.server");
    requireAdmin(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabaseAdmin as any)
      .from("guide_comments")
      .update({ status: data.status })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
