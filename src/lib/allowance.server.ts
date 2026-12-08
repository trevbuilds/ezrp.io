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
 * - Guest (not signed in): maps one process (outline, map, a redraw, a file
 *   read). Scope onwards asks for a free account.
 * - Free account: one process end to end a week, saved to the account.
 * - Owner (credit_balances.plan "owner"): no limits at all, never counted.
 * - Paid (credit_balances.plan other than "free"): no weekly limit, only a
 *   generous hourly cap. When PAYWALL_ENFORCED is "true", paid calls draw
 *   down the balance and stop at zero. Nothing is sold yet.
 *
 * Costs and limits live here and nowhere else. The counting is one database
 * function (spend_generation_v2), so two tabs can't race past a limit.
 *
 * On top of every tier sits a site-wide budget, so a viral day or a bot can't
 * run up an open-ended bill: AI_DAILY_CALLS (all calls in any 24 hours) and
 * AI_GUEST_DAILY_CALLS (calls without an account). The defaults, 450 and 150,
 * are about $5 a day on Haiku 5.5 (roughly a cent a call). Past either, new calls get
 * a polite "busy" until the window rolls on. AI_PAUSED=true stops every call
 * except the owner's. If the allowance can't be checked (database down),
 * signed-in people go ahead and visitors without an account are turned away,
 * so an outage can't become an unmetered free-for-all.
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
export const GUEST: Tier = { week: 7, hour: 7, kinds: { map: 2, outline: 2 } };
/** One process end to end a week (13), with one redraw or question spare. */
export const FREE_ACCOUNT: Tier = { week: 15, hour: 15, kinds: {} };

/** What a visitor without an account can run. Everything else asks them to sign in. */
const GUEST_KINDS = new Set<GenerationKind>(["outline", "map", "org", "read-file", "chat"]);
/** Paid plans: the hourly cap only stops a runaway loop. */
export const PAID_HOURLY = 300;

/** Site-wide calls in any 24 hours, before new calls are turned away. */
const DAILY_CALLS = Number(process.env["AI_DAILY_CALLS"] ?? 450);
/** Of those, calls from visitors without an account. */
const GUEST_DAILY_CALLS = Number(process.env["AI_GUEST_DAILY_CALLS"] ?? 150);

export type Allowance = { ok: true; userId: string | null } | { ok: false; response: Response };

const deny = (status: number, code: string, message: string, resetsAt?: string | null) => ({
  ok: false as const,
  response: Response.json({ code, message, resetsAt: resetsAt ?? null }, { status }),
});

/** The signed-in user behind the request's bearer token, or null. */
async function userFrom(request: Request): Promise<string | null> {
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

async function isOwner(userId: string | null): Promise<boolean> {
  if (!userId) return false;
  const { data } = await supabaseAdmin
    .from("credit_balances" as never)
    .select("plan")
    .eq("user_id", userId)
    .maybeSingle();
  return (data as { plan?: string } | null)?.plan === "owner";
}

let budgetCache: { at: number; all: number; guests: number } | null = null;

/** Calls in the last 24 hours, site-wide and from guests. Cached for a minute. */
async function dailyCalls(): Promise<{ all: number; guests: number }> {
  if (budgetCache && Date.now() - budgetCache.at < 60_000) return budgetCache;
  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  const count = async (guestsOnly: boolean) => {
    let q = supabaseAdmin
      .from("usage_events" as never)
      .select("id", { count: "exact", head: true })
      .gte("at", since);
    if (guestsOnly) q = q.like("subject", "v:%");
    const { count: n, error } = await q;
    if (error) throw error;
    return n ?? 0;
  };
  const [all, guests] = await Promise.all([count(false), count(true)]);
  budgetCache = { at: Date.now(), all, guests };
  return budgetCache;
}

const BUSY =
  "We've hit today's limit for free AI work. Anything you've made is still here. Please come back tomorrow.";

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
  if (!userId && !GUEST_KINDS.has(kind)) {
    return deny(
      401,
      "sign_in_required",
      "Your map is ready. Sign in (free) to take it on to Scope, Plan and the rest, and keep your work.",
    );
  }

  const tier = userId ? FREE_ACCOUNT : GUEST;
  const subject = userId ? `u:${userId}` : await visitorFrom(request);
  try {
    if (await isOwner(userId)) return { ok: true, userId };
    if (process.env["AI_PAUSED"] === "true") return deny(503, "busy", BUSY);
    const calls = await dailyCalls();
    if (calls.all >= DAILY_CALLS || (!userId && calls.guests >= GUEST_DAILY_CALLS)) {
      return deny(503, "busy", BUSY);
    }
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
        "Free without an account covers one map. Sign in (free) to map more and take it on to Scope and Plan.",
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
          "You've used this week's free credits. Sign in (free) to take your map on to Scope and Plan, or come back from {when}.",
          when,
        );
  } catch (error) {
    // Signed-in people aren't blocked by our own outage; visitors without an
    // account are, so an outage can't turn into unmetered spend.
    console.error("allowance check failed", error);
    return userId ? { ok: true, userId } : deny(503, "busy", BUSY);
  }
}
