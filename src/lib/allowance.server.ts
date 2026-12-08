/**
 * The generation allowance, checked on the server before any AI call.
 *
 * Credits are spread across the journey so the free tier takes one process
 * all the way from map to plan, and runs out if you do much more than that.
 * Like the free tiers of the big chat assistants, it is two limits at once:
 *
 * - a rolling 7-day allowance, which refills as old use drops out of the
 *   window, so coming back day after day runs out too, and
 * - a per-hour burst cap, so doing a lot at once runs out sooner.
 *
 * Tiers:
 * - Guest (not signed in): one process end to end a week, and one map.
 * - Free account: about two processes end to end a week, saved to the account.
 * - Paid (credit_balances.plan other than "free"): no weekly limit, only a
 *   generous hourly cap. When PAYWALL_ENFORCED is "true", paid calls draw
 *   down the balance and stop at zero. Nothing is sold yet.
 *
 * Costs and limits live here and nowhere else. The counting is one database
 * function (spend_generation_v2), so two tabs can't race past a limit. If the
 * allowance can't be checked (database down), the call goes ahead: a visitor
 * is never blocked by our own outage.
 *
 * Load inside a handler: `await import("@/lib/allowance.server")`.
 */

import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type GenerationKind =
  | "outline"
  | "map"
  | "org"
  | "read-file"
  | "chat"
  | "scope"
  | "gotchas"
  | "plan"
  | "connects"
  | "blueprint"
  | "benefits"
  | "lessons";

/**
 * Credits per call, roughly in line with what each costs us to run. One
 * process end to end (outline, map, scope, gotchas, plan, integrations,
 * blueprint, benefits, lessons) is 13, plus 1 for each PDF or picture read.
 */
export const COSTS: Record<GenerationKind, number> = {
  org: 0,
  chat: 1,
  "read-file": 1,
  outline: 1,
  map: 2,
  scope: 2,
  gotchas: 1,
  plan: 3,
  connects: 1,
  blueprint: 1,
  benefits: 1,
  lessons: 1,
};

type Tier = {
  /** Credits in any rolling 7 days. */
  week: number;
  /** Credits in any rolling hour. */
  hour: number;
  /** Calls of one kind in any rolling 7 days. */
  kinds: Partial<Record<GenerationKind, number>>;
};

/** One process end to end, with a few file reads or questions spare. */
export const GUEST: Tier = { week: 16, hour: 16, kinds: { map: 2, outline: 2 } };
/** About two processes end to end a week, at most one at a time. */
export const FREE_ACCOUNT: Tier = { week: 32, hour: 16, kinds: {} };
/** Paid plans: the hourly cap only stops a runaway loop. */
export const PAID_HOURLY = 300;

export type Allowance = { ok: true; userId: string | null } | { ok: false; response: Response };

const deny = (status: number, code: string, message: string, resetsAt?: string | null) => ({
  ok: false as const,
  response: Response.json({ code, message, resetsAt: resetsAt ?? null }, { status }),
});

/** The signed-in user behind the request's bearer token, or null. */
export async function userFrom(request: Request): Promise<string | null> {
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return null;
  try {
    const res = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: key, authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const user = (await res.json()) as { id?: unknown };
    return typeof user.id === "string" ? user.id : null;
  } catch {
    return null;
  }
}

/** A visitor with no account, by a salted hash of their address: never the address itself. */
async function visitorFrom(request: Request): Promise<string> {
  const ip =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";
  const salt = process.env["ALLOWANCE_SALT"] ?? process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "ezrp";
  const bytes = new TextEncoder().encode(`${salt}:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `v:${hex.slice(0, 32)}`;
}

type SpendResult = {
  ok: boolean;
  reason?: "week_limit" | "hour_limit" | "kind_limit" | "no_credits";
  resets_at?: string | null;
};

/**
 * Check and record one generation. Returns ok, or a ready response to send
 * back instead of calling the model. Messages may carry {when}, which the
 * browser fills in from resetsAt, in the visitor's own time.
 */
export async function spendAllowance(request: Request, kind: GenerationKind): Promise<Allowance> {
  const userId = await userFrom(request);
  const cost = COSTS[kind];
  if (cost === 0) return { ok: true, userId };

  const tier = userId ? FREE_ACCOUNT : GUEST;
  const subject = userId ? `u:${userId}` : await visitorFrom(request);
  try {
    const { data, error } = await supabaseAdmin.rpc(
      "spend_generation_v2" as never,
      {
        p_subject: subject,
        p_user: userId,
        p_cost: cost,
        p_kind: kind,
        p_week_limit: tier.week,
        p_hour_limit: tier.hour,
        p_kind_week_limit: tier.kinds[kind] ?? null,
        p_paid_hour_limit: PAID_HOURLY,
        p_enforce_balance: process.env["PAYWALL_ENFORCED"] === "true",
      } as never,
    );
    if (error) throw error;
    const result = data as unknown as SpendResult | null;
    if (!result || result.ok) return { ok: true, userId };
    const when = result.resets_at ?? null;

    if (result.reason === "no_credits") {
      return deny(402, "no_credits", "You've used all your credits.");
    }
    if (result.reason === "hour_limit") {
      return deny(
        429,
        "hour_limit",
        "That's a lot in one go. Give it a little while: you can carry on from {when}.",
        when,
      );
    }
    if (result.reason === "kind_limit" && !userId) {
      return deny(
        429,
        "guest_map_limit",
        "Free without an account covers one process end to end. Take this one on to Scope and Plan, or sign in (free) to map more.",
        when,
      );
    }
    return userId
      ? deny(
          429,
          "week_limit",
          "You've used this week's free credits. They top up again from {when}. Paid plans for more are on the way.",
          when,
        )
      : deny(
          429,
          "guest_week_limit",
          "You've used this week's free credits. Sign in (free) to double them and keep your work, or come back from {when}.",
          when,
        );
  } catch (error) {
    // Never block a visitor because the allowance itself is unavailable.
    console.error("allowance check failed, letting the call through", error);
    return { ok: true, userId };
  }
}

/**
 * What the caller has used in the rolling week and the last hour, against
 * their tier's limits, for the profile page. Read only: spends nothing.
 */
export async function usageSummary(request: Request) {
  const userId = await userFrom(request);
  const tier = userId ? FREE_ACCOUNT : GUEST;
  const subject = userId ? `u:${userId}` : await visitorFrom(request);
  let plan = "free";
  if (userId) {
    const { data } = await supabaseAdmin
      .from("credit_balances" as never)
      .select("plan")
      .eq("user_id", userId)
      .maybeSingle();
    plan = (data as { plan?: string } | null)?.plan ?? "free";
  }
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data: rows } = await supabaseAdmin
    .from("usage_events" as never)
    .select("cost,at")
    .eq("subject", subject)
    .gt("at", since)
    .order("at", { ascending: true });
  const events = ((rows ?? []) as { cost: number; at: string }[]).map((r) => ({
    cost: r.cost,
    at: new Date(r.at).getTime(),
  }));
  const hourAgo = Date.now() - 60 * 60 * 1000;
  const inHour = events.filter((e) => e.at > hourAgo);
  const plus = (t: number | undefined, ms: number) =>
    t === undefined ? null : new Date(t + ms).toISOString();
  return {
    signedIn: !!userId,
    plan,
    week: {
      used: events.reduce((a, e) => a + e.cost, 0),
      limit: plan === "free" ? tier.week : null,
      resetsAt: plus(events[0]?.at, 7 * 24 * 60 * 60 * 1000),
    },
    hour: {
      used: inHour.reduce((a, e) => a + e.cost, 0),
      limit: plan === "free" ? tier.hour : PAID_HOURLY,
      resetsAt: plus(inHour[0]?.at, 60 * 60 * 1000),
    },
  };
}
