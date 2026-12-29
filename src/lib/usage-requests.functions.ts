import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * "Request more usage": a signed-in person says why they need more, and the
 * request waits in a queue only the owner (the Library's reviewer list) can
 * open. Approving grants credits, which are spent once the weekly free
 * allowance runs out. Until the paywall is built, this is how anyone gets more.
 */

export type UsageRequestRow = {
  id: string;
  user_id: string;
  email: string | null;
  reason: string;
  status: "pending" | "approved" | "declined";
  credits: number | null;
  created_at: string;
  decided_at: string | null;
};

const table = "usage_requests" as never;

async function owner(claims: Record<string, unknown>) {
  const { requireAdmin } = await import("./admin.server");
  requireAdmin(claims);
}

export const requestMoreUsage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ reason: z.string().trim().min(3).max(1000) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId as string;
    // One open request at a time is plenty.
    const { data: open } = await supabaseAdmin
      .from(table)
      .select("id")
      .eq("user_id", userId)
      .eq("status", "pending")
      .limit(1);
    if ((open as unknown[] | null)?.length) return { ok: true, already: true };
    const email = (context.claims as Record<string, unknown>)["email"];
    const { error } = await supabaseAdmin.from(table).insert({
      user_id: userId,
      email: typeof email === "string" ? email : null,
      reason: data.reason,
    } as never);
    if (error) throw new Error("We couldn't send that just now. Try again in a minute.");
    const { notifyAdmins } = await import("./notifications.server");
    const who = typeof email === "string" && email ? email : "Someone";
    void notifyAdmins("usage_request_pending", `${who} asked for more usage`, {
      body: data.reason.slice(0, 280),
      href: "/admin/usage",
      meta: { userId },
    });
    return { ok: true, already: false };
  });

/** The signed-in person's latest request and credit balance, for the prompt. */
export const myUsage = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId as string;
    const [{ data: req }, { data: bal }] = await Promise.all([
      supabaseAdmin
        .from(table)
        .select("status, credits, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabaseAdmin
        .from("credit_balances" as never)
        .select("balance")
        .eq("user_id", userId)
        .maybeSingle(),
    ]);
    return {
      latest: (req as Pick<UsageRequestRow, "status" | "credits" | "created_at"> | null) ?? null,
      balance: (bal as { balance?: number } | null)?.balance ?? 0,
    };
  });

export const listUsageRequests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ status: z.enum(["pending", "approved", "declined"]) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await owner(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from(table)
      .select("*")
      .eq("status", data.status)
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error("Couldn't load requests.");
    return { rows: (rows ?? []) as unknown as UsageRequestRow[] };
  });

export const decideUsageRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        approve: z.boolean(),
        credits: z.number().int().min(1).max(1000).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await owner(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from(table)
      .update({
        status: data.approve ? "approved" : "declined",
        credits: data.approve ? (data.credits ?? 26) : null,
        decided_at: new Date().toISOString(),
      } as never)
      .eq("id", data.id)
      .eq("status", "pending")
      .select("user_id, credits")
      .maybeSingle();
    if (error) throw new Error("Couldn't save that decision.");
    const decided = row as { user_id: string; credits: number | null } | null;
    if (!decided) return { ok: false };
    if (data.approve && decided.credits) {
      const { error: grantError } = await supabaseAdmin.rpc(
        "grant_credits" as never,
        { p_user: decided.user_id, p_credits: decided.credits } as never,
      );
      if (grantError) throw new Error("Approved, but the credits didn't go through. Try again.");
    }
    const { notifyUser } = await import("./notifications.server");
    if (data.approve) {
      const n = decided.credits ?? 0;
      void notifyUser(
        decided.user_id,
        "usage_request_approved",
        n ? `Your usage request was approved · ${n} credits` : "Your usage request was approved",
        {
          body: n
            ? `You've been granted ${n} credits. They'll be used once this week's free allowance runs out.`
            : "You can keep generating.",
          href: "/app/map",
          meta: { credits: decided.credits },
        },
      );
    } else {
      void notifyUser(
        decided.user_id,
        "usage_request_declined",
        "Your usage request was declined",
        {
          body: "If you still need more, send another request with a bit more context.",
          href: "/app/map",
        },
      );
    }
    return { ok: true };
  });
