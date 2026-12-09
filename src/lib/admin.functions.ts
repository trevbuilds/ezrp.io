import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  ACTIVITY_LIMIT,
  deletionStamp,
  displayName,
  isMissingRelation,
  mergeActivity,
  providersFromClaims,
  providersOf,
  signInSummary,
  tally,
  toAdminUser,
  userIdFromUsageSubject,
  type ActivityItem,
  type AdminUser,
  type GenerationEvent,
  type LedgerEvent,
  type LoggedEvent,
  type ProjectStamp,
  type RequestEvent,
  type ScopeStamp,
  type SignInStamp,
} from "@/lib/admin";

/**
 * Admin portal data. Every handler that returns someone else's account checks
 * the allow-list on the server, using the email from the verified session.
 * The service-role client is loaded inside the handler so it never ships to
 * the browser. recordSignIn is the exception: any signed-in person may record
 * their own sign-in, and the user id comes from the token, not the payload.
 */

const userIdInput = z.object({ userId: z.string().uuid() });
const activityInput = z.object({ userId: z.string().uuid().optional() });

async function guard(claims: Record<string, unknown>) {
  const { assertAdmin } = await import("@/lib/admin.server");
  assertAdmin(claims["email"]);
}

export const amAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    try {
      await guard(context.claims as Record<string, unknown>);
      return { admin: true };
    } catch {
      return { admin: false };
    }
  });

/** Append a sign-in line, at most once every 10 minutes, and refresh last seen. */
export const recordSignIn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId as string;
    const claims = context.claims as Record<string, unknown>;
    const providers = providersFromClaims(claims);
    const now = new Date().toISOString();
    await supabaseAdmin
      .from("user_presence" as never)
      .upsert({ user_id: userId, last_seen_at: now } as never, { onConflict: "user_id" });
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { data: recent, error: recentError } = await supabaseAdmin
      .from("activity_events" as never)
      .select("id")
      .eq("user_id", userId)
      .eq("kind", "sign_in")
      .gte("created_at", since)
      .limit(1);
    if (recentError || (recent as unknown[] | null)?.length) return { ok: true, recorded: false };
    const { error } = await supabaseAdmin.from("activity_events" as never).insert({
      user_id: userId,
      kind: "sign_in",
      summary: signInSummary(providers),
      detail: { providers },
    } as never);
    return { ok: true, recorded: !error };
  });

type AuthUser = {
  id: string;
  email?: string | null;
  created_at?: string;
  last_sign_in_at?: string | null;
  app_metadata?: { provider?: string; providers?: string[] };
  user_metadata?: Record<string, unknown>;
};

async function listAuthUsers(): Promise<AuthUser[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const users: AuthUser[] = [];
  for (let page = 1; page < 50; page++) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error("Couldn't load users.");
    users.push(...(data.users as AuthUser[]));
    if (data.users.length < 200) break;
  }
  return users;
}

async function oneAuthUser(userId: string): Promise<AuthUser> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
  if (error || !data.user) throw new Error("No such user.");
  return data.user as AuthUser;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value ? value : null;
}

async function namesById(ids: readonly string[]): Promise<Map<string, string>> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const names = new Map<string, string>();
  for (let i = 0; i < ids.length; i += 200) {
    const slice = ids.slice(i, i + 200);
    const { data, error } = await supabaseAdmin
      .from("profiles")
      .select("id, display_name")
      .in("id", [...slice]);
    if (error) throw new Error("Couldn't load profiles.");
    for (const row of (data ?? []) as { id: string; display_name: string | null }[]) {
      if (row.display_name?.trim()) names.set(row.id, row.display_name.trim());
    }
  }
  return names;
}

async function presenceById(
  ids: readonly string[],
): Promise<{ seen: Map<string, string>; ready: boolean }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const seen = new Map<string, string>();
  for (let i = 0; i < ids.length; i += 200) {
    const slice = ids.slice(i, i + 200);
    const { data, error } = await supabaseAdmin
      .from("user_presence" as never)
      .select("user_id, last_seen_at")
      .in("user_id", [...slice]);
    if (isMissingRelation(error, "user_presence")) return { seen, ready: false };
    if (error) throw new Error("Couldn't load who is active.");
    for (const row of (data ?? []) as { user_id: string; last_seen_at: string }[]) {
      if (row.last_seen_at) seen.set(row.user_id, row.last_seen_at);
    }
  }
  return { seen, ready: true };
}

async function countColumn(
  table: string,
  column: string,
  userId?: string,
): Promise<Map<string, number>> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const ids: string[] = [];
  const pageSize = 1000;
  for (let page = 0; page < 20; page++) {
    let query = supabaseAdmin
      .from(table as never)
      .select(`id, ${column}`)
      .order("id", { ascending: true });
    if (userId) query = query.eq(column, userId);
    const { data, error } = await query.range(page * pageSize, page * pageSize + pageSize - 1);
    if (error) throw new Error("Couldn't load activity counts.");
    const batch = (data ?? []) as Record<string, unknown>[];
    for (const row of batch) {
      const id = text(row[column]);
      if (id) ids.push(id);
    }
    if (batch.length < pageSize) break;
  }
  return tally(ids);
}

async function countAiRuns(userId?: string): Promise<Map<string, number>> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const ids: string[] = [];
  const pageSize = 1000;
  for (let page = 0; page < 20; page++) {
    let query = supabaseAdmin
      .from("usage_events" as never)
      .select("subject")
      .like("subject", "u:%")
      .order("id", { ascending: true });
    if (userId) query = query.eq("subject", `u:${userId}`);
    const { data, error } = await query.range(page * pageSize, page * pageSize + pageSize - 1);
    if (error) throw new Error("Couldn't load AI runs.");
    const batch = (data ?? []) as { subject: string }[];
    for (const row of batch) {
      const id = userIdFromUsageSubject(row.subject);
      if (id) ids.push(id);
    }
    if (batch.length < pageSize) break;
  }
  return tally(ids);
}

async function creditsById(userId?: string): Promise<Map<string, number>> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const balances = new Map<string, number>();
  const pageSize = 1000;
  for (let page = 0; page < 20; page++) {
    let query = supabaseAdmin
      .from("credit_balances" as never)
      .select("user_id, balance")
      .order("user_id", { ascending: true });
    if (userId) query = query.eq("user_id", userId);
    const { data, error } = await query.range(page * pageSize, page * pageSize + pageSize - 1);
    if (error) throw new Error("Couldn't load credits.");
    const batch = (data ?? []) as { user_id: string; balance: number }[];
    for (const row of batch) balances.set(row.user_id, row.balance ?? 0);
    if (batch.length < pageSize) break;
  }
  return balances;
}

function shapeUser(
  user: AuthUser,
  name: string | null,
  lastSeenAt: string | null,
  counts: AdminUser["counts"],
): AdminUser {
  const metadata = user.user_metadata ?? null;
  return toAdminUser({
    id: user.id,
    email: user.email ?? null,
    name: displayName(name, metadata),
    signedUpAt: user.created_at ?? null,
    lastSignInAt: user.last_sign_in_at ?? null,
    providers: providersOf(user),
    lastSeenAt,
    deletionRequestedAt: deletionStamp(metadata),
    counts,
  });
}

async function countsFor(userId?: string): Promise<{
  projects: Map<string, number>;
  scopes: Map<string, number>;
  aiRuns: Map<string, number>;
  requests: Map<string, number>;
  credits: Map<string, number>;
}> {
  const [projects, scopes, aiRuns, requests, credits] = await Promise.all([
    countColumn("saved_projects", "user_id", userId),
    countColumn("saved_scopes", "user_id", userId),
    countAiRuns(userId),
    countColumn("usage_requests", "user_id", userId),
    creditsById(userId),
  ]);
  return { projects, scopes, aiRuns, requests, credits };
}

function countsOf(id: string, maps: Awaited<ReturnType<typeof countsFor>>): AdminUser["counts"] {
  return {
    projects: maps.projects.get(id) ?? 0,
    scopes: maps.scopes.get(id) ?? 0,
    aiRuns: maps.aiRuns.get(id) ?? 0,
    usageRequests: maps.requests.get(id) ?? 0,
    credits: maps.credits.get(id) ?? 0,
  };
}

export const adminListUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ users: AdminUser[]; presenceReady: boolean }> => {
    await guard(context.claims as Record<string, unknown>);
    const authUsers = await listAuthUsers();
    const ids = authUsers.map((user) => user.id);
    const [names, presence, maps] = await Promise.all([
      namesById(ids),
      presenceById(ids),
      countsFor(),
    ]);
    const users = authUsers
      .map((user) =>
        shapeUser(
          user,
          names.get(user.id) ?? null,
          presence.seen.get(user.id) ?? null,
          countsOf(user.id, maps),
        ),
      )
      .sort((a, b) => {
        const left = Date.parse(b.lastSignInAt ?? "") || 0;
        const right = Date.parse(a.lastSignInAt ?? "") || 0;
        if (left !== right) return left - right;
        return (a.email ?? "").localeCompare(b.email ?? "");
      });
    return { users, presenceReady: presence.ready };
  });

async function readActivity(
  userId: string | undefined,
  signIns: SignInStamp[],
): Promise<{ items: ActivityItem[]; logReady: boolean }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  let loggedQuery = supabaseAdmin
    .from("activity_events" as never)
    .select("id, user_id, kind, summary, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (userId) loggedQuery = loggedQuery.eq("user_id", userId);
  const loggedResult = await loggedQuery;
  const logMissing = isMissingRelation(loggedResult.error, "activity_events");
  if (loggedResult.error && !logMissing) throw new Error("Couldn't load the activity log.");

  let generationQuery = supabaseAdmin
    .from("usage_events" as never)
    .select("id, subject, kind, cost, at")
    .like("subject", "u:%")
    .order("at", { ascending: false })
    .limit(200);
  if (userId) generationQuery = generationQuery.eq("subject", `u:${userId}`);

  let ledgerQuery = supabaseAdmin
    .from("credit_ledger" as never)
    .select("id, user_id, kind, charged, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (userId) ledgerQuery = ledgerQuery.eq("user_id", userId);

  let requestQuery = supabaseAdmin
    .from("usage_requests" as never)
    .select("id, user_id, status, credits, created_at, decided_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (userId) requestQuery = requestQuery.eq("user_id", userId);

  const [generations, ledger, requests] = await Promise.all([
    generationQuery,
    ledgerQuery,
    requestQuery,
  ]);
  if (generations.error) throw new Error("Couldn't load AI runs.");
  if (ledger.error) throw new Error("Couldn't load credits.");
  if (requests.error) throw new Error("Couldn't load usage requests.");

  let projects: ProjectStamp[] | undefined;
  let scopes: ScopeStamp[] | undefined;
  if (logMissing) {
    let projectQuery = supabaseAdmin
      .from("saved_projects")
      .select("id, user_id, name, created_at, updated_at")
      .order("updated_at", { ascending: false })
      .limit(200);
    if (userId) projectQuery = projectQuery.eq("user_id", userId);
    let scopeQuery = supabaseAdmin
      .from("saved_scopes")
      .select("id, user_id, name, picks, created_at, updated_at")
      .order("updated_at", { ascending: false })
      .limit(200);
    if (userId) scopeQuery = scopeQuery.eq("user_id", userId);
    const [projectRows, scopeRows] = await Promise.all([projectQuery, scopeQuery]);
    if (projectRows.error) throw new Error("Couldn't load projects.");
    if (scopeRows.error) throw new Error("Couldn't load scopes.");
    projects = (projectRows.data ?? []) as ProjectStamp[];
    scopes = ((scopeRows.data ?? []) as { picks: string[] | null }[]).map((row) => {
      const value = row as unknown as Omit<ScopeStamp, "picks"> & { picks: string[] | null };
      return { ...value, picks: value.picks?.length ?? 0 };
    });
  }

  const items = mergeActivity(
    {
      logged: logMissing ? [] : ((loggedResult.data ?? []) as LoggedEvent[]),
      generations: (generations.data ?? []) as GenerationEvent[],
      ledger: (ledger.data ?? []) as LedgerEvent[],
      requests: (requests.data ?? []) as RequestEvent[],
      signIns,
      ...(projects ? { projects } : {}),
      ...(scopes ? { scopes } : {}),
    },
    { ...(userId ? { userId } : {}), limit: ACTIVITY_LIMIT },
  );
  return { items, logReady: !logMissing };
}

export const adminListActivity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => activityInput.parse(value ?? {}))
  .handler(async ({ data, context }) => {
    await guard(context.claims as Record<string, unknown>);
    const userId = data.userId;
    const authUsers = await listAuthUsers();
    const signIns: SignInStamp[] = authUsers.map((user) => ({
      userId: user.id,
      at: user.last_sign_in_at ?? null,
      providers: providersOf(user),
    }));
    const { items, logReady } = await readActivity(userId, signIns);
    const names = await namesById(authUsers.map((user) => user.id));
    const people = authUsers.map((user) => ({
      id: user.id,
      email: user.email ?? null,
      name: displayName(names.get(user.id) ?? null, user.user_metadata ?? null),
    }));
    return { items, logReady, people };
  });

export const adminGetUser = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => userIdInput.parse(value))
  .handler(async ({ data, context }) => {
    await guard(context.claims as Record<string, unknown>);
    const authUser = await oneAuthUser(data.userId);
    const [names, presence, maps, activity] = await Promise.all([
      namesById([authUser.id]),
      presenceById([authUser.id]),
      countsFor(authUser.id),
      readActivity(authUser.id, [
        {
          userId: authUser.id,
          at: authUser.last_sign_in_at ?? null,
          providers: providersOf(authUser),
        },
      ]),
    ]);
    return {
      user: shapeUser(
        authUser,
        names.get(authUser.id) ?? null,
        presence.seen.get(authUser.id) ?? null,
        countsOf(authUser.id, maps),
      ),
      items: activity.items,
      logReady: activity.logReady,
      presenceReady: presence.ready,
    };
  });
