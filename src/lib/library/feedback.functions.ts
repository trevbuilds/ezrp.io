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
    if (error) throw new Error(error.message);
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
