/**
 * The generation allowance, checked on the server before any AI call.
 *
 * - Signed out: mapping is free with no sign-up, enough to see two processes
 *   end to end each day: the outline, two maps and the file reads behind
 *   them. Each kind of call has its own small daily cap (SIGNED_OUT_DAILY).
 *   Everything after the maps (scope, gotchas, plan, blueprints, benefits)
 *   needs an account.
 * - Signed in: everything is unlocked, with a generous daily fair-use cap.
 * - Paywall: every signed-in generation is written to a credit ledger. While
 *   PAYWALL_ENFORCED is not "true", nothing is deducted or blocked; once it
 *   is, each call takes credits from the account's balance and stops at zero.
 *
 * Costs and limits live here and nowhere else. The counting itself is one
 * database function (spend_generation) so two tabs can't race past a limit.
 *
 * If the allowance can't be checked (database down, tables not created yet),
 * the call goes ahead: a visitor is never blocked by our own outage.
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

/** What each call costs, in credits. One map is one credit. */
export const COSTS: Record<GenerationKind, number> = {
  org: 0,
  chat: 1,
  "read-file": 1,
  outline: 1,
  map: 1,
  scope: 3,
  gotchas: 2,
  plan: 3,
  connects: 2,
  blueprint: 2,
  benefits: 2,
  lessons: 2,
};

/** Steps that need an account. Mapping never does. */
const NEEDS_ACCOUNT = new Set<GenerationKind>([
  "scope",
  "gotchas",
  "plan",
  "connects",
  "blueprint",
  "benefits",
  "lessons",
]);

/**
 * What a visitor who isn't signed in can run per day (UTC), by kind: two
 * processes mapped end to end. Kinds not listed need an account.
 */
export const SIGNED_OUT_DAILY: Partial<Record<GenerationKind, number>> = {
  outline: 2, // finding the processes, plus one retry
  map: 2, // two processes drawn
  "read-file": 6, // PDFs and pictures read for those maps
  chat: 5,
};
/** Fair-use cap for a signed-in account per day, so a runaway loop can't run up the bill. */
export const SIGNED_IN_DAILY = 1000;

export type Allowance = { ok: true; userId: string | null } | { ok: false; response: Response };

const deny = (status: number, code: string, message: string) => ({
  ok: false as const,
  response: Response.json({ code, message }, { status }),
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

type SpendResult = {
  ok: boolean;
  reason?: "daily_limit" | "no_credits";
  used?: number;
  limit?: number;
  balance?: number;
};

/**
 * Check and record one generation. Returns ok, or a ready response to send
 * back instead of calling the model.
 */
export async function spendAllowance(request: Request, kind: GenerationKind): Promise<Allowance> {
  const userId = await userFrom(request);
  if (!userId && NEEDS_ACCOUNT.has(kind)) {
    return deny(
      401,
      "sign_in_required",
      "Sign in to carry on to scope and plan. It's free, and your maps are kept as they are.",
    );
  }
  const cost = COSTS[kind];
  if (cost === 0) return { ok: true, userId };

  const visitorLimit = SIGNED_OUT_DAILY[kind] ?? 0;
  // A visitor's caps are per kind, so drawing maps can't use up the file reads.
  const subject = userId ? `u:${userId}` : `${await visitorFrom(request)}:${kind}`;
  try {
    const { data, error } = await supabaseAdmin.rpc(
      "spend_generation" as never,
      {
        p_subject: subject,
        p_user: userId,
        p_cost: cost,
        p_kind: kind,
        p_daily_limit: userId ? SIGNED_IN_DAILY : visitorLimit * cost,
        p_enforce_balance: process.env["PAYWALL_ENFORCED"] === "true",
      } as never,
    );
    if (error) throw error;
    const result = data as unknown as SpendResult | null;
    if (!result || result.ok) return { ok: true, userId };
    if (result.reason === "no_credits") {
      return deny(402, "no_credits", "You've used all your credits. Top up to keep generating.");
    }
    return userId
      ? deny(429, "daily_limit", "You've reached today's fair-use limit. It resets tomorrow.")
      : deny(
          429,
          "signed_out_limit",
          kind === "map"
            ? "Without an account you can map two processes a day. Sign in (free) to map the rest: everything you've made so far is kept."
            : "You've used today's free mapping. Sign in (free) to keep going: everything you've made so far is kept.",
        );
  } catch (error) {
    // Never block a visitor because the allowance itself is unavailable.
    console.error("allowance check failed, letting the call through", error);
    return { ok: true, userId };
  }
}
