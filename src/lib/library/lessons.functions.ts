import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

/**
 * Server functions for the Library that learns. Sending lessons needs no
 * sign-in (mapping works signed out). Reading the queue and reviewing need the
 * Library's reviewer to be signed in.
 */

const IncomingLesson = z.object({
  title: z.string().min(3).max(200),
  body: z.string().min(10).max(2000),
  kind: z.enum(["addition", "new_topic", "gotcha"]),
  target: z.string().max(120),
  stream: z.string().max(120),
  au: z.boolean(),
  basis: z.string().max(400),
});

export const submitLessons = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        /** Must be true — explicit opt-in; refuse silent scrapes of user work. */
        consent: z.literal(true),
        lessons: z.array(IncomingLesson).min(1).max(10),
        terms: z.array(z.string().max(200)).max(400),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    if (data.consent !== true) throw new Error("Consent is required to share lessons.");
    const { receive } = await import("./lessons.server");
    return { outcomes: await receive(data.lessons, data.terms) };
  });

async function reviewer(claims: Record<string, unknown>) {
  const { isReviewerEmail } = await import("./lessons.server");
  if (!isReviewerEmail(claims["email"]))
    throw new Error("Only the Library's reviewer can do this.");
}

export const amReviewer = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { isReviewerEmail } = await import("./lessons.server");
    return { reviewer: isReviewerEmail((context.claims as Record<string, unknown>)["email"]) };
  });

export type ReviewRow = {
  id: string;
  created_at: string;
  updated_at: string;
  status: "pending" | "accepted" | "rejected";
  kind: "addition" | "new_topic" | "gotcha";
  target_slug: string | null;
  stream: string;
  title: string;
  body: string;
  au_only: boolean;
  sources: { title: string; url: string }[];
  checks: { deidentified?: boolean; published?: string; basis?: string; newness?: number };
  nearest: string;
  sightings: number;
  reject_reason: string | null;
  reviewed_at: string | null;
};

export const listForReview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ status: z.enum(["pending", "accepted", "rejected"]) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await reviewer(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: rows, error }, counts] = await Promise.all([
      supabaseAdmin
        .from("library_lessons")
        .select("*")
        .eq("status", data.status)
        .order(data.status === "pending" ? "sightings" : "updated_at", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(300),
      Promise.all(
        (["pending", "accepted", "rejected"] as const).map(async (st) => {
          const { count } = await supabaseAdmin
            .from("library_lessons")
            .select("id", { count: "exact", head: true })
            .eq("status", st);
          return [st, count ?? 0] as const;
        }),
      ),
    ]);
    if (error) throw new Error(error.message);
    return {
      rows: (rows ?? []) as unknown as ReviewRow[],
      counts: Object.fromEntries(counts) as Record<"pending" | "accepted" | "rejected", number>,
    };
  });

export const reviewLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        action: z.enum(["accept", "reject", "reopen", "save"]),
        title: z.string().min(3).max(200).optional(),
        body: z.string().min(10).max(4000).optional(),
        target: z.string().max(120).nullable().optional(),
        reason: z.string().max(400).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await reviewer(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const patch: Database["public"]["Tables"]["library_lessons"]["Update"] = {};
    if (data.title) patch.title = data.title;
    if (data.body) patch.body = data.body;
    if (data.target !== undefined) patch.target_slug = data.target || null;
    if (data.action === "accept") {
      patch.status = "accepted";
      patch.reviewed_at = new Date().toISOString();
      patch.reject_reason = null;
    } else if (data.action === "reject") {
      patch.status = "rejected";
      patch.reviewed_at = new Date().toISOString();
      patch.reject_reason = data.reason ?? "";
    } else if (data.action === "reopen") {
      patch.status = "pending";
      patch.reviewed_at = null;
    }
    const { error } = await supabaseAdmin.from("library_lessons").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
