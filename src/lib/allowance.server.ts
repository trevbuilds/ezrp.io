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
 * On top of every tier sits a daily budget in real dollars, shared fairly.
 * Each call's actual cost, from the tokens the AI reports, is recorded
 * (recordSpend) as a usage_events row under subject "$:<person>", in
 * thousandths of a dollar. Over any rolling 24 hours:
 *
 * - share: AI_DAILY_BUDGET_USD (default 5) divided by the number of people
 *   who used the AI in that window, counting the one asking. Someone who has
 *   spent their share sees "your free share refreshes from {when}"; nobody
 *   else is affected, so there is no site-wide wall.
 * - first map: anyone who hasn't spent FIRST_MAP_USD yet (about one outline
 *   and one map) always gets it, so every new sign-up sees a real result.
 * - ceiling: AI_DAILY_CEILING_USD (default 8) is a hard stop for everyone,
 *   only reachable on a day with many newcomers' first maps.
 *
 * AI_PAUSED=true stops every call except the owner's. If the allowance can't
 * be checked (database down), signed-in people go ahead and visitors without
 * an account are turned away.
 *
 * Bring your own key: a visitor may send their own AI key (header x-ai-key,
 * kept in their browser, never stored or logged here). Their calls run on it,
 * skip every limit and cost the site nothing.
 *
 * Load inside a handler: `await import("@/lib/allowance.server")`.
 */

import type { SpendMeta, Usage } from "@/lib/ai-model";
import { usageToSpendMeta } from "@/lib/ai-model";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_SECRET_ENV,
  SUPABASE_URL,
} from "@/integrations/supabase/config";

export type GenerationKind =
  | "outline"
  | "map"
  | "layers"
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
  // A map is two calls: the drawing, then its people and change lists.
  map: 1,
  layers: 1,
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

/**
 * The sign-up grant: in an account's first 7 days, about two more processes
 * end to end (26 credits) on top of the free week. It runs inside the daily
 * fair share and hard stop like any free use, so it can't break the budget.
 */
export const SIGNUP_GRANT = 26;
const NEW_ACCOUNT: Tier = {
  week: FREE_ACCOUNT.week + SIGNUP_GRANT,
  hour: FREE_ACCOUNT.week + SIGNUP_GRANT,
  kinds: {},
};
const NEW_ACCOUNT_MS = 7 * 24 * 3600_000;
/** When each signed-in account was created, as the auth server reported it. */
const accountCreated = new Map<string, number>();

function tierFor(userId: string | null): Tier {
  if (!userId) return GUEST;
  const created = accountCreated.get(userId);
  return created && Date.now() - created < NEW_ACCOUNT_MS ? NEW_ACCOUNT : FREE_ACCOUNT;
}

/** What a visitor without an account can run. Everything else asks them to sign in. */
const GUEST_KINDS = new Set<GenerationKind>([
  "outline",
  "map",
  "layers",
  "org",
  "read-file",
  "chat",
]);
/** Paid plans: the hourly cap only stops a runaway loop. */
export const PAID_HOURLY = 300;

/** Site-wide spend in any 24 hours, in US dollars, before new calls are turned away. */
const DAILY_BUDGET = Number(process.env["AI_DAILY_BUDGET_USD"] ?? 5);
/** A hard stop for everyone, above the budget, so newcomers' first maps still fit. */
const DAILY_CEILING = Number(process.env["AI_DAILY_CEILING_USD"] ?? 8);
/** What a first outline and map cost, roughly: everyone gets that much whatever the share. */
const FIRST_MAP_USD = 0.75;

/** Whose share a call's cost counts against ("$:<subject>"): none for an own key. Owner is metered for admin $ visibility but skips limits. */
export type Meter = string | null;
/** Spend that isn't one person's (the Library's checks): counted in the total, not as a person. */
export const SITE_METER = "$:site";

export type Allowance =
  | { ok: true; userId: string | null; key: string | undefined; meter: Meter; ownKey: boolean }
  | { ok: false; response: Response };

/** A visitor's own AI key, if they sent one that looks right. Never logged. */
function ownKeyFrom(request: Request): string | null {
  const key = request.headers.get("x-ai-key")?.trim() ?? "";
  return /^sk-ant-[A-Za-z0-9_-]{20,200}$/.test(key) ? key : null;
}

const deny = (status: number, code: string, message: string, resetsAt?: string | null) => ({
  ok: false as const,
  response: Response.json({ code, message, resetsAt: resetsAt ?? null }, { status }),
});

/** The signed-in user behind the request's bearer token, or null. */
export async function userFrom(request: Request): Promise<string | null> {
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY, authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const user = (await res.json()) as { id?: unknown; created_at?: unknown };
    if (typeof user.id !== "string") return null;
    const created = typeof user.created_at === "string" ? Date.parse(user.created_at) : NaN;
    if (Number.isFinite(created)) accountCreated.set(user.id, created);
    return user.id;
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
  const salt = process.env["ALLOWANCE_SALT"] ?? process.env[SUPABASE_SECRET_ENV] ?? "ezrp";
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

type Spend = {
  at: number;
  all: number;
  /** Dollars per person, and when each person's oldest spend in the window was. */
  people: Map<string, { usd: number; first: string }>;
};
/** Credits the owner granted (or, later, bought) carry someone past their daily share. */
async function hasGrantedCredits(userId: string | null): Promise<boolean> {
  if (!userId) return false;
  const { data } = await supabaseAdmin
    .from("credit_balances" as never)
    .select("balance")
    .eq("user_id", userId)
    .maybeSingle();
  return ((data as { balance?: number } | null)?.balance ?? 0) > 0;
}

let spendCache: Spend | null = null;

/** Dollars spent in the last 24 hours, in total and per person. Cached for half a minute. */
async function dailySpend(): Promise<Spend> {
  if (spendCache && Date.now() - spendCache.at < 30_000) return spendCache;
  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  const { data, error } = await supabaseAdmin
    .from("usage_events" as never)
    .select("subject, cost, at")
    .like("subject", "$:%")
    .gte("at", since)
    .order("at", { ascending: true })
    .limit(50000);
  if (error) throw error;
  let all = 0;
  const people = new Map<string, { usd: number; first: string }>();
  for (const row of (data ?? []) as { subject: string; cost: number; at: string }[]) {
    all += row.cost / 1000;
    if (row.subject === SITE_METER) continue;
    const p = people.get(row.subject);
    if (p) p.usd += row.cost / 1000;
    else people.set(row.subject, { usd: row.cost / 1000, first: row.at });
  }
  spendCache = { at: Date.now(), all, people };
  return spendCache;
}

export type RecordSpendDetail = {
  model?: string;
  usage?: Usage | null;
  meta?: SpendMeta | null;
};

/** Record what a call really cost, against the site's daily budget. Never throws. */
export async function recordSpend(
  meter: Meter,
  kind: string,
  usd: number,
  detail?: RecordSpendDetail,
): Promise<void> {
  if (!meter) return;
  const hasDetail = Boolean(
    detail?.meta ||
    detail?.model ||
    (detail?.usage &&
      ((detail.usage.input_tokens ?? 0) > 0 || (detail.usage.output_tokens ?? 0) > 0)),
  );
  // Always persist when we have model/token detail, even if cost rounds to ~0 —
  // otherwise OCR / harvest / admin calls vanish from the admin spend total.
  if (!(usd > 0) && !hasDetail) return;
  const milli = Math.max(1, Math.round(Math.max(usd, 0) * 1000));
  const meta =
    detail?.meta ?? (detail?.model ? usageToSpendMeta(detail.model, detail.usage ?? null) : null);
  try {
    const { error } = await supabaseAdmin
      .from("usage_events" as never)
      .insert(
        (meta
          ? { subject: meter, kind, cost: milli, meta }
          : { subject: meter, kind, cost: milli }) as never,
      );
    // Supabase returns errors instead of throwing — check them or spend silently vanishes.
    if (error) {
      console.error("couldn't record AI spend", error.message);
      return;
    }
    if (spendCache) {
      spendCache.all += milli / 1000;
      if (meter !== SITE_METER) {
        const p = spendCache.people.get(meter);
        if (p) p.usd += milli / 1000;
        else spendCache.people.set(meter, { usd: milli / 1000, first: new Date().toISOString() });
      }
    }
  } catch (error) {
    console.error("couldn't record AI spend", error);
  }
}

const BUSY =
  "Free AI work is very busy today. Anything you've made is saved here. Please come back tomorrow, or use your own AI key to carry on now.";

type SpendResult = {
  ok: boolean;
  reason?: "week_limit" | "hour_limit" | "kind_limit" | "no_credits";
  resets_at?: string | null;
};

export type SpendArtefact = {
  idempotencyKey?: string;
  projectId?: string;
  processId?: string;
  processName?: string;
};

/** Meta written onto the credit usage_events row (and reused for Claude $). */
function artefactMeta(artefact?: SpendArtefact): SpendMeta | null {
  if (!artefact) return null;
  const meta: SpendMeta = {};
  if (artefact.idempotencyKey) meta.idempotency_key = artefact.idempotencyKey.slice(0, 200);
  if (artefact.projectId) meta.project_id = artefact.projectId.slice(0, 80);
  if (artefact.processId) meta.process_id = artefact.processId.slice(0, 80);
  if (artefact.processName) meta.process_name = artefact.processName.slice(0, 300);
  return Object.keys(meta).length ? meta : null;
}

/** Tag the newest credit event for this subject/kind with artefact meta. Never throws. */
async function tagCreditEvent(
  subject: string,
  kind: string,
  meta: SpendMeta | null,
): Promise<void> {
  if (!meta) return;
  try {
    const { data } = await supabaseAdmin
      .from("usage_events" as never)
      .select("id, meta")
      .eq("subject", subject)
      .eq("kind", kind)
      .order("at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const row = data as { id?: number; meta?: unknown } | null;
    if (!row?.id) return;
    const prev =
      row.meta && typeof row.meta === "object" ? (row.meta as Record<string, unknown>) : {};
    await supabaseAdmin
      .from("usage_events" as never)
      .update({ meta: { ...prev, ...meta } } as never)
      .eq("id", row.id);
  } catch (error) {
    console.error("couldn't tag usage event", error);
  }
}

/** True when this subject already charged for the same idempotency key recently. */
async function alreadyCharged(
  subject: string,
  kind: string,
  idempotencyKey: string,
): Promise<boolean> {
  const since = new Date(Date.now() - 30 * 60_000).toISOString();
  const { data } = await supabaseAdmin
    .from("usage_events" as never)
    .select("id, meta")
    .eq("subject", subject)
    .eq("kind", kind)
    .gte("at", since)
    .order("at", { ascending: false })
    .limit(40);
  for (const row of (data ?? []) as { meta?: unknown }[]) {
    const meta = row.meta && typeof row.meta === "object" ? (row.meta as SpendMeta) : null;
    if (meta?.idempotency_key === idempotencyKey) return true;
  }
  return false;
}

/**
 * Check and record one generation. Returns ok, or a ready response to send
 * back instead of calling the model. Messages may carry {when}, which the
 * browser fills in from resetsAt, in the visitor's own time.
 *
 * Pass artefact.idempotencyKey for map redraws so a retry of the same process
 * does not take app credits twice (Claude $ is still recorded per API call).
 */
export async function spendAllowance(
  request: Request,
  kind: GenerationKind,
  artefact?: SpendArtefact,
): Promise<Allowance> {
  const userId = await userFrom(request);
  const siteKey = process.env["ANTHROPIC_API_KEY"];
  const own = ownKeyFrom(request);
  if (own) return { ok: true, userId, key: own, meter: null, ownKey: true };
  const ok = (meter: Meter) => ({ ok: true as const, userId, key: siteKey, meter, ownKey: false });
  const meta = artefactMeta(artefact);

  const subject = userId ? `u:${userId}` : await visitorFrom(request);
  const meter = `$:${subject}`;
  const cost = COSTS[kind];
  if (cost === 0) return ok(meter);
  if (!userId && !GUEST_KINDS.has(kind)) {
    return deny(
      401,
      "sign_in_required",
      "Your map is ready. Sign in (free) to take it on to Scope, Plan and the rest, and keep your work.",
    );
  }

  const tier = tierFor(userId);
  try {
    // Owner: no limits, but still meter real Claude $ so admin can see cost.
    if (await isOwner(userId)) return ok(meter);
    if (process.env["AI_PAUSED"] === "true") return deny(503, "busy", BUSY);
    const spent = await dailySpend();
    // The hard stop guards the free budget. Someone with bought or granted
    // credits is paying their own way, so it doesn't turn them away.
    if (spent.all >= DAILY_CEILING && !(await hasGrantedCredits(userId))) {
      return deny(503, "busy", BUSY);
    }
    const mine = spent.people.get(meter);
    const people = spent.people.size + (mine ? 0 : 1);
    const share = DAILY_BUDGET / Math.max(1, people);
    const firstMap =
      (mine?.usd ?? 0) < FIRST_MAP_USD &&
      (kind === "outline" || kind === "map" || kind === "layers");
    if (mine && mine.usd >= share && !firstMap && !(await hasGrantedCredits(userId))) {
      const refresh = new Date(new Date(mine.first).getTime() + 24 * 3600_000).toISOString();
      return userId
        ? deny(
            429,
            "daily_share",
            "You've used today's free share. Your work is saved, and your share refreshes from {when}. Need more now? Ask below.",
            refresh,
          )
        : deny(
            429,
            "guest_daily_share",
            "You've used today's free share. Sign up free to save your map, and carry on from {when}.",
            refresh,
          );
    }
    // Same map redraw/retry: allow the call without a second credit/ledger hit.
    if (
      artefact?.idempotencyKey &&
      (await alreadyCharged(subject, kind, artefact.idempotencyKey))
    ) {
      return ok(meter);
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
    if (!result || result.ok) {
      await tagCreditEvent(subject, kind, meta);
      return ok(meter);
    }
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
    if (userId && result.reason === "week_limit") {
      // Credits granted on request (or, later, bought) carry on past the free week.
      const { data: left } = await supabaseAdmin.rpc(
        "use_bonus_credits" as never,
        { p_user: userId, p_cost: cost, p_kind: kind } as never,
      );
      if (typeof left === "number" && left >= 0) {
        await tagCreditEvent(subject, kind, meta);
        return ok(meter);
      }
    }
    return userId
      ? deny(
          429,
          "week_limit",
          "You've used this week's free credits. They top up again from {when}. Need more now? Ask below and we'll get back to you.",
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
    return userId ? ok(meter) : deny(503, "busy", BUSY);
  }
}

/**
 * What the caller has used in the rolling week and the last hour, against
 * their tier's limits, for the profile page. Read only: spends nothing.
 */
export async function usageSummary(request: Request) {
  const userId = await userFrom(request);
  const tier = tierFor(userId);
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
