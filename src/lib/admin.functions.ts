import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Owner-only admin reads: who signed in, and what they did on the product.
 * All queries use the service role; client RLS is unchanged. Profile fields
 * never convey admin rights — only the email allowlist does.
 */

export type AdminUserRow = {
  id: string;
  email: string | null;
  displayName: string;
  createdAt: string | null;
  lastSignInAt: string | null;
  providers: string[];
  plan: string | null;
  credits: number | null;
  eventCount: number;
  /** Claude API spend in USD (from $: usage_events). */
  claudeUsd: number;
};

export type AdminClaudeCost = {
  usd: number;
  /** tokens = recalculated from logged tokens × current rates; recorded = milli-$ only. */
  source: "tokens" | "recorded";
  model: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  cacheWriteTokens: number | null;
  cacheReadTokens: number | null;
};

export type AdminActivityRow = {
  id: string;
  at: string;
  userId: string | null;
  email: string | null;
  displayName: string | null;
  kind: string;
  label: string;
  source: "usage" | "claude" | "scope" | "project" | "sign-in";
  detail: string | null;
  /** App credit units (u: rows), when present. */
  cost: number | null;
  claude: AdminClaudeCost | null;
};

export type AdminLedgerRow = {
  id: number;
  kind: string;
  cost: number;
  charged: number;
  balanceAfter: number | null;
  createdAt: string;
};

export type AdminUsageEventRow = {
  id: number;
  kind: string;
  label: string;
  /** App credit units when this row is from subject u:… */
  cost: number;
  at: string;
  /** Claude $ for the matched $: spend row, when known. */
  claude: AdminClaudeCost | null;
};

export type AdminClaudeSpendRow = {
  id: number;
  kind: string;
  label: string;
  at: string;
  claude: AdminClaudeCost;
};

export type AdminScopeArtifact = {
  id: string;
  name: string | null;
  picks: string[];
  pickTitles: string[];
  createdAt: string;
  updatedAt: string;
};

export type AdminProjectArtifact = {
  id: string;
  name: string | null;
  createdAt: string;
  updatedAt: string;
  organisation: string | null;
  role: string | null;
  industry: string | null;
  vendor: string | null;
  description: string | null;
  phase: string | null;
  archived: boolean;
  deletedAt: string | null;
  outlineStatus: string | null;
  mapCount: number;
  mapsDone: number;
  scopeStatus: string | null;
  gotchasStatus: string | null;
  planStatus: string | null;
  connectsStatus: string | null;
  benefitsStatus: string | null;
  blueprintCount: number;
  hasLessons: boolean;
};

export type AdminUsageRequestRow = {
  id: string;
  email: string | null;
  reason: string;
  status: "pending" | "approved" | "declined";
  credits: number | null;
  createdAt: string;
  decidedAt: string | null;
};

export type AdminUserDetail = {
  user: AdminUserRow & {
    phone: string | null;
    emailConfirmedAt: string | null;
    bannedUntil: string | null;
  };
  balance: { plan: string; balance: number; updatedAt: string | null } | null;
  ledger: AdminLedgerRow[];
  usageEvents: AdminUsageEventRow[];
  claudeSpend: AdminClaudeSpendRow[];
  claudeUsdTotal: number;
  rates: import("@/lib/ai-model").AdminMoneyRates;
  scopes: AdminScopeArtifact[];
  projects: AdminProjectArtifact[];
  requests: AdminUsageRequestRow[];
  usageDaily: { day: string; used: number }[];
};

export type AdminOverviewTotals = {
  claudeUsdTotal: number;
  claudeUsd24h: number;
  claudeUsd7d: number;
  rates: import("@/lib/ai-model").AdminMoneyRates;
};

async function assertAdmin(claims: Record<string, unknown>) {
  const { requireAdmin } = await import("./admin.server");
  requireAdmin(claims);
}

type DollarEventRow = {
  id: number;
  subject?: string;
  kind: string;
  cost: number;
  at: string;
  meta: unknown;
};

function parseSpendMeta(raw: unknown): import("@/lib/ai-model").SpendMeta | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const meta: import("@/lib/ai-model").SpendMeta = {};
  if (typeof o["model"] === "string") meta.model = o["model"];
  for (const k of [
    "input_tokens",
    "cache_creation_input_tokens",
    "cache_read_input_tokens",
    "output_tokens",
    "web_search_requests",
  ] as const) {
    if (typeof o[k] === "number") meta[k] = o[k] as number;
  }
  return meta;
}

function claudeCostFromRow(
  eventCostUsd: typeof import("@/lib/ai-model").eventCostUsd,
  row: { cost: number; meta: unknown },
): AdminClaudeCost {
  const meta = parseSpendMeta(row.meta);
  const { usd, source } = eventCostUsd(row.cost, meta);
  return {
    usd,
    source,
    model: meta?.model ?? null,
    inputTokens: meta?.input_tokens ?? null,
    outputTokens: meta?.output_tokens ?? null,
    cacheWriteTokens: meta?.cache_creation_input_tokens ?? null,
    cacheReadTokens: meta?.cache_read_input_tokens ?? null,
  };
}

function userIdFromDollarSubject(subject: string): string | null {
  // $:u:<uuid> or $:v:<hash> or $:site
  if (!subject.startsWith("$:u:")) return null;
  return subject.slice(4) || null;
}

/** Match a credit event to the nearest later Claude $ row of the same kind. */
function matchClaudeSpend(
  creditAt: string,
  kind: string,
  pool: { at: string; kind: string; used?: boolean; claude: AdminClaudeCost; id: number }[],
): AdminClaudeCost | null {
  const t = new Date(creditAt).getTime();
  let best: (typeof pool)[number] | null = null;
  let bestDelta = Infinity;
  for (const row of pool) {
    if (row.used || row.kind !== kind) continue;
    const delta = new Date(row.at).getTime() - t;
    // Spend is recorded after the call; allow a little clock skew either way.
    if (delta < -60_000 || delta > 30 * 60_000) continue;
    const abs = Math.abs(delta);
    if (abs < bestDelta) {
      best = row;
      bestDelta = abs;
    }
  }
  if (!best) return null;
  best.used = true;
  return best.claude;
}

export const amAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { isAdminEmail } = await import("./admin.server");
    return { admin: isAdminEmail((context.claims as Record<string, unknown>)["email"]) };
  });

export const listAdminUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        q: z.string().trim().max(200).optional(),
        limit: z.number().int().min(1).max(500).optional(),
      })
      .optional()
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { eventCostUsd } = await import("@/lib/ai-model");
    const limit = data?.limit ?? 200;
    const q = (data?.q ?? "").toLowerCase();

    const { data: listed, error } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: Math.min(limit, 1000),
    });
    if (error) throw new Error("Couldn't load users.");

    const users = listed.users ?? [];
    const ids = users.map((u) => u.id);

    const [{ data: profiles }, { data: balances }, { data: events }, { data: dollarEvents }] =
      await Promise.all([
        ids.length
          ? supabaseAdmin.from("profiles").select("id, display_name").in("id", ids)
          : Promise.resolve({ data: [] as { id: string; display_name: string }[] }),
        ids.length
          ? supabaseAdmin
              .from("credit_balances" as never)
              .select("user_id, plan, balance")
              .in("user_id", ids)
          : Promise.resolve({ data: [] as { user_id: string; plan: string; balance: number }[] }),
        ids.length
          ? supabaseAdmin
              .from("usage_events" as never)
              .select("subject")
              .in(
                "subject",
                ids.map((id) => `u:${id}`),
              )
              .limit(20000)
          : Promise.resolve({ data: [] as { subject: string }[] }),
        ids.length
          ? supabaseAdmin
              .from("usage_events" as never)
              .select("subject, cost, meta")
              .in(
                "subject",
                ids.map((id) => `$:u:${id}`),
              )
              .limit(20000)
          : Promise.resolve({ data: [] as { subject: string; cost: number; meta: unknown }[] }),
      ]);

    const nameById = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
    const balById = new Map(
      ((balances ?? []) as { user_id: string; plan: string; balance: number }[]).map((b) => [
        b.user_id,
        b,
      ]),
    );
    const countById = new Map<string, number>();
    for (const row of (events ?? []) as { subject: string }[]) {
      const id = row.subject.startsWith("u:") ? row.subject.slice(2) : "";
      if (!id) continue;
      countById.set(id, (countById.get(id) ?? 0) + 1);
    }
    const usdById = new Map<string, number>();
    for (const row of (dollarEvents ?? []) as { subject: string; cost: number; meta: unknown }[]) {
      const id = userIdFromDollarSubject(row.subject);
      if (!id) continue;
      const claude = claudeCostFromRow(eventCostUsd, row);
      usdById.set(id, (usdById.get(id) ?? 0) + claude.usd);
    }

    let rows: AdminUserRow[] = users.map((u) => {
      const providers =
        (u.app_metadata?.["providers"] as string[] | undefined) ??
        (u.app_metadata?.["provider"] ? [String(u.app_metadata["provider"])] : []);
      const bal = balById.get(u.id);
      return {
        id: u.id,
        email: u.email ?? null,
        displayName: nameById.get(u.id)?.trim() || (u.user_metadata?.["full_name"] as string) || "",
        createdAt: u.created_at ?? null,
        lastSignInAt: u.last_sign_in_at ?? null,
        providers,
        plan: bal?.plan ?? null,
        credits: bal?.balance ?? null,
        eventCount: countById.get(u.id) ?? 0,
        claudeUsd: usdById.get(u.id) ?? 0,
      };
    });

    if (q) {
      rows = rows.filter(
        (r) =>
          (r.email ?? "").toLowerCase().includes(q) ||
          r.displayName.toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q),
      );
    }

    rows.sort((a, b) => {
      const at = a.lastSignInAt ?? a.createdAt ?? "";
      const bt = b.lastSignInAt ?? b.createdAt ?? "";
      return bt.localeCompare(at);
    });

    return { rows: rows.slice(0, limit), total: rows.length };
  });

export const listAdminActivity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        userId: z.string().uuid().optional(),
        kind: z.string().trim().max(80).optional(),
        q: z.string().trim().max(200).optional(),
        limit: z.number().int().min(1).max(500).optional(),
      })
      .optional()
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { activityLabel } = await import("./admin.server");
    const { eventCostUsd } = await import("@/lib/ai-model");
    const limit = data?.limit ?? 150;
    const userId = data?.userId;
    const kindFilter = data?.kind?.trim() || undefined;
    const q = (data?.q ?? "").toLowerCase();

    let usageQuery = supabaseAdmin
      .from("usage_events" as never)
      .select("id, subject, kind, cost, at")
      .like("subject", "u:%")
      .order("at", { ascending: false })
      .limit(Math.min(limit * 3, 1000));
    if (userId) usageQuery = usageQuery.eq("subject", `u:${userId}`);
    if (kindFilter) usageQuery = usageQuery.eq("kind", kindFilter);

    let dollarQuery = supabaseAdmin
      .from("usage_events" as never)
      .select("id, subject, kind, cost, at, meta")
      .like("subject", "$:%")
      .order("at", { ascending: false })
      .limit(Math.min(limit * 3, 1000));
    if (userId) dollarQuery = dollarQuery.eq("subject", `$:u:${userId}`);
    if (kindFilter) dollarQuery = dollarQuery.eq("kind", kindFilter);

    const scopesQuery = userId
      ? supabaseAdmin
          .from("saved_scopes")
          .select("id, user_id, name, updated_at, created_at")
          .eq("user_id", userId)
          .order("updated_at", { ascending: false })
          .limit(80)
      : supabaseAdmin
          .from("saved_scopes")
          .select("id, user_id, name, updated_at, created_at")
          .order("updated_at", { ascending: false })
          .limit(80);

    const projectsQuery = userId
      ? supabaseAdmin
          .from("saved_projects")
          .select("id, user_id, name, updated_at, created_at")
          .eq("user_id", userId)
          .order("updated_at", { ascending: false })
          .limit(80)
      : supabaseAdmin
          .from("saved_projects")
          .select("id, user_id, name, updated_at, created_at")
          .order("updated_at", { ascending: false })
          .limit(80);

    const [
      { data: usage, error: usageError },
      { data: dollarRows, error: dollarError },
      { data: scopes },
      { data: projects },
      listed,
    ] = await Promise.all([
      usageQuery,
      dollarQuery,
      scopesQuery,
      projectsQuery,
      supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    ]);
    if (usageError || dollarError) throw new Error("Couldn't load activity.");

    const authUsers = listed.data?.users ?? [];
    const emailById = new Map(authUsers.map((u) => [u.id, u.email ?? null]));
    const dollarList = (dollarRows ?? []) as DollarEventRow[];
    const profileIds = [
      ...new Set([
        ...((usage ?? []) as { subject: string }[]).map((r) =>
          r.subject.startsWith("u:") ? r.subject.slice(2) : "",
        ),
        ...dollarList.map((r) => userIdFromDollarSubject(r.subject ?? "") ?? ""),
        ...((scopes ?? []) as { user_id: string }[]).map((s) => s.user_id),
        ...((projects ?? []) as { user_id: string }[]).map((p) => p.user_id),
        ...authUsers.map((u) => u.id),
      ]),
    ].filter(Boolean);

    const { data: profiles } = profileIds.length
      ? await supabaseAdmin.from("profiles").select("id, display_name").in("id", profileIds)
      : { data: [] as { id: string; display_name: string }[] };
    const nameById = new Map((profiles ?? []).map((p) => [p.id, p.display_name || null]));

    const claudePool = dollarList.map((row) => ({
      id: row.id,
      at: row.at,
      kind: row.kind,
      used: false,
      claude: claudeCostFromRow(eventCostUsd, row),
      subject: row.subject,
    }));

    const rows: AdminActivityRow[] = [];

    for (const row of (usage ?? []) as {
      id: number;
      subject: string;
      kind: string;
      cost: number;
      at: string;
    }[]) {
      const uid = row.subject.startsWith("u:") ? row.subject.slice(2) : null;
      const claude = matchClaudeSpend(row.at, row.kind, claudePool);
      rows.push({
        id: `usage-${row.id}`,
        at: row.at,
        userId: uid,
        email: uid ? (emailById.get(uid) ?? null) : null,
        displayName: uid ? (nameById.get(uid) ?? null) : null,
        kind: row.kind,
        label: activityLabel(row.kind),
        source: "usage",
        detail: null,
        cost: row.cost,
        claude,
      });
    }

    // Dollar-only kinds (e.g. org, which spends $0 app credits) and unmatched spend.
    for (const row of claudePool) {
      if (row.used) continue;
      const uid = userIdFromDollarSubject(row.subject ?? "");
      rows.push({
        id: `claude-${row.id}`,
        at: row.at,
        userId: uid,
        email: uid ? (emailById.get(uid) ?? null) : null,
        displayName: uid ? (nameById.get(uid) ?? null) : null,
        kind: row.kind,
        label: activityLabel(row.kind),
        source: "claude",
        detail: row.claude.source === "tokens" ? "Claude API spend" : "Claude API spend (recorded)",
        cost: null,
        claude: row.claude,
      });
    }

    // Saved work: show as activity when not filtering to an AI kind.
    if (!kindFilter) {
      for (const s of (scopes ?? []) as {
        id: string;
        user_id: string;
        name: string | null;
        updated_at: string;
        created_at: string;
      }[]) {
        const created = s.created_at === s.updated_at;
        rows.push({
          id: `scope-${s.id}-${s.updated_at}`,
          at: s.updated_at,
          userId: s.user_id,
          email: emailById.get(s.user_id) ?? null,
          displayName: nameById.get(s.user_id) ?? null,
          kind: created ? "scope_created" : "scope_updated",
          label: created ? "Saved a new scope" : "Updated a scope",
          source: "scope",
          detail: s.name,
          cost: null,
          claude: null,
        });
      }
      for (const p of (projects ?? []) as {
        id: string;
        user_id: string;
        name: string | null;
        updated_at: string;
        created_at: string;
      }[]) {
        const created = p.created_at === p.updated_at;
        rows.push({
          id: `project-${p.id}-${p.updated_at}`,
          at: p.updated_at,
          userId: p.user_id,
          email: emailById.get(p.user_id) ?? null,
          displayName: nameById.get(p.user_id) ?? null,
          kind: created ? "project_created" : "project_updated",
          label: created ? "Saved a new project" : "Updated a project",
          source: "project",
          detail: p.name,
          cost: null,
          claude: null,
        });
      }

      // Last sign-in as a soft event when browsing one person, or recent sign-ins overall.
      const signInUsers = userId ? authUsers.filter((u) => u.id === userId) : authUsers;
      for (const u of signInUsers) {
        if (!u.last_sign_in_at) continue;
        rows.push({
          id: `signin-${u.id}-${u.last_sign_in_at}`,
          at: u.last_sign_in_at,
          userId: u.id,
          email: u.email ?? null,
          displayName: nameById.get(u.id) ?? null,
          kind: "sign_in",
          label: "Signed in",
          source: "sign-in",
          detail: null,
          cost: null,
          claude: null,
        });
      }
    }

    let filtered = rows;
    if (q) {
      filtered = filtered.filter(
        (r) =>
          (r.email ?? "").toLowerCase().includes(q) ||
          (r.displayName ?? "").toLowerCase().includes(q) ||
          r.label.toLowerCase().includes(q) ||
          r.kind.toLowerCase().includes(q) ||
          (r.detail ?? "").toLowerCase().includes(q),
      );
    }

    filtered.sort((a, b) => b.at.localeCompare(a.at));
    return { rows: filtered.slice(0, limit) };
  });

function phaseStatus(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const status = (value as { status?: unknown }).status;
  return typeof status === "string" ? status : null;
}

function summariseProject(data: unknown): Omit<
  AdminProjectArtifact,
  "id" | "name" | "createdAt" | "updatedAt"
> {
  const root = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  const intake =
    root["intake"] && typeof root["intake"] === "object"
      ? (root["intake"] as Record<string, unknown>)
      : {};
  const meta =
    root["project"] && typeof root["project"] === "object"
      ? (root["project"] as Record<string, unknown>)
      : {};
  const runs = Array.isArray(root["runs"]) ? root["runs"] : [];
  const blueprints =
    root["blueprints"] && typeof root["blueprints"] === "object"
      ? (root["blueprints"] as Record<string, unknown>)
      : {};
  const outline = root["outline"];
  const outlineStatus =
    outline && typeof outline === "object"
      ? "done"
      : typeof root["outlineStatus"] === "string"
        ? root["outlineStatus"]
        : null;
  const lessons = root["lessons"];
  return {
    organisation: typeof intake["organisation"] === "string" ? intake["organisation"] : null,
    role: typeof intake["role"] === "string" ? intake["role"] : null,
    industry: typeof intake["industry"] === "string" ? intake["industry"] : null,
    vendor: typeof intake["vendor"] === "string" ? intake["vendor"] : null,
    description: typeof meta["description"] === "string" ? meta["description"] : null,
    phase: typeof meta["phase"] === "string" ? meta["phase"] : null,
    archived: meta["archived"] === true,
    deletedAt: typeof meta["deletedAt"] === "string" ? meta["deletedAt"] : null,
    outlineStatus,
    mapCount: runs.length,
    mapsDone: runs.filter(
      (r) => r && typeof r === "object" && (r as { status?: string }).status === "done",
    ).length,
    scopeStatus: phaseStatus(root["scope"]),
    gotchasStatus: phaseStatus(root["gotchas"]),
    planStatus: phaseStatus(root["plan"]),
    connectsStatus: phaseStatus(root["connects"]),
    benefitsStatus: phaseStatus(root["benefits"]),
    blueprintCount: Object.keys(blueprints).length,
    hasLessons: Boolean(
      lessons && typeof lessons === "object" && (lessons as { data?: unknown }).data,
    ),
  };
}

/** One person's full persisted trail: profile, usage, credits, requests, saved work. */
export const getAdminUserDetail = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ userId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<AdminUserDetail> => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { activityLabel } = await import("./admin.server");
    const { adminMoneyRates, eventCostUsd } = await import("@/lib/ai-model");
    const { guideBySlug } = await import("@/content/guides");
    const userId = data.userId;
    const subject = `u:${userId}`;
    const dollarSubject = `$:u:${userId}`;

    const {
      data: { user },
      error: userError,
    } = await supabaseAdmin.auth.admin.getUserById(userId);
    if (userError || !user) throw new Error("Couldn't find that user.");

    const [
      { data: profile },
      { data: balance },
      { data: ledger },
      { data: events },
      { data: dollarEvents },
      { data: scopes },
      { data: projects },
      { data: requests },
      { data: daily },
    ] = await Promise.all([
      supabaseAdmin.from("profiles").select("id, display_name").eq("id", userId).maybeSingle(),
      supabaseAdmin
        .from("credit_balances" as never)
        .select("user_id, plan, balance, updated_at")
        .eq("user_id", userId)
        .maybeSingle(),
      supabaseAdmin
        .from("credit_ledger" as never)
        .select("id, kind, cost, charged, balance_after, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(300),
      supabaseAdmin
        .from("usage_events" as never)
        .select("id, kind, cost, at")
        .eq("subject", subject)
        .order("at", { ascending: false })
        .limit(500),
      supabaseAdmin
        .from("usage_events" as never)
        .select("id, kind, cost, at, meta")
        .eq("subject", dollarSubject)
        .order("at", { ascending: false })
        .limit(500),
      supabaseAdmin
        .from("saved_scopes")
        .select("id, name, picks, created_at, updated_at")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false })
        .limit(200),
      supabaseAdmin
        .from("saved_projects")
        .select("id, name, data, created_at, updated_at")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false })
        .limit(100),
      supabaseAdmin
        .from("usage_requests" as never)
        .select("id, email, reason, status, credits, created_at, decided_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(100),
      supabaseAdmin
        .from("usage_daily" as never)
        .select("day, used")
        .eq("subject", subject)
        .order("day", { ascending: false })
        .limit(60),
    ]);

    const providers =
      (user.app_metadata?.["providers"] as string[] | undefined) ??
      (user.app_metadata?.["provider"] ? [String(user.app_metadata["provider"])] : []);
    const bal = balance as { plan: string; balance: number; updated_at: string } | null;
    const displayName =
      profile?.display_name?.trim() ||
      (user.user_metadata?.["full_name"] as string) ||
      "";

    const claudePool = ((dollarEvents ?? []) as DollarEventRow[]).map((row) => ({
      id: row.id,
      at: row.at,
      kind: row.kind,
      used: false,
      claude: claudeCostFromRow(eventCostUsd, row),
    }));
    const claudeSpend: AdminClaudeSpendRow[] = claudePool.map((row) => ({
      id: row.id,
      kind: row.kind,
      label: activityLabel(row.kind),
      at: row.at,
      claude: row.claude,
    }));
    const claudeUsdTotal = claudeSpend.reduce((sum, row) => sum + row.claude.usd, 0);

    return {
      user: {
        id: user.id,
        email: user.email ?? null,
        displayName,
        createdAt: user.created_at ?? null,
        lastSignInAt: user.last_sign_in_at ?? null,
        providers,
        plan: bal?.plan ?? null,
        credits: bal?.balance ?? null,
        eventCount: ((events ?? []) as unknown[]).length,
        claudeUsd: claudeUsdTotal,
        phone: user.phone ?? null,
        emailConfirmedAt: user.email_confirmed_at ?? null,
        bannedUntil: (user as { banned_until?: string | null }).banned_until ?? null,
      },
      balance: bal
        ? { plan: bal.plan, balance: bal.balance, updatedAt: bal.updated_at ?? null }
        : null,
      ledger: ((ledger ?? []) as {
        id: number;
        kind: string;
        cost: number;
        charged: number;
        balance_after: number | null;
        created_at: string;
      }[]).map((row) => ({
        id: row.id,
        kind: row.kind,
        cost: row.cost,
        charged: row.charged,
        balanceAfter: row.balance_after,
        createdAt: row.created_at,
      })),
      usageEvents: ((events ?? []) as { id: number; kind: string; cost: number; at: string }[]).map(
        (row) => ({
          id: row.id,
          kind: row.kind,
          label: activityLabel(row.kind),
          cost: row.cost,
          at: row.at,
          claude: matchClaudeSpend(row.at, row.kind, claudePool),
        }),
      ),
      claudeSpend,
      claudeUsdTotal,
      rates: adminMoneyRates(),
      scopes: ((scopes ?? []) as {
        id: string;
        name: string | null;
        picks: string[];
        created_at: string;
        updated_at: string;
      }[]).map((s) => ({
        id: s.id,
        name: s.name,
        picks: s.picks,
        pickTitles: s.picks.map((slug) => guideBySlug.get(slug)?.topic ?? slug),
        createdAt: s.created_at,
        updatedAt: s.updated_at,
      })),
      projects: ((projects ?? []) as {
        id: string;
        name: string | null;
        data: unknown;
        created_at: string;
        updated_at: string;
      }[]).map((p) => ({
        id: p.id,
        name: p.name,
        createdAt: p.created_at,
        updatedAt: p.updated_at,
        ...summariseProject(p.data),
      })),
      requests: ((requests ?? []) as {
        id: string;
        email: string | null;
        reason: string;
        status: "pending" | "approved" | "declined";
        credits: number | null;
        created_at: string;
        decided_at: string | null;
      }[]).map((r) => ({
        id: r.id,
        email: r.email,
        reason: r.reason,
        status: r.status,
        credits: r.credits,
        createdAt: r.created_at,
        decidedAt: r.decided_at,
      })),
      usageDaily: ((daily ?? []) as { day: string; used: number }[]).map((d) => ({
        day: d.day,
        used: d.used,
      })),
    };
  });

/** Full saved project JSON for an admin inspecting one artefact. */
export const getAdminSavedProject = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ userId: z.string().uuid(), projectId: z.string().uuid() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("saved_projects")
      .select("id, name, data, created_at, updated_at, user_id")
      .eq("id", data.projectId)
      .eq("user_id", data.userId)
      .maybeSingle();
    if (error) throw new Error("Couldn't load that project.");
    if (!row) throw new Error("Project not found for that user.");
    // jsonb → JSON string so the server fn stays serialisable.
    return {
      id: row.id as string,
      name: (row.name as string | null) ?? null,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
      dataJson: JSON.stringify(row.data ?? null),
    };
  });

/** Site-wide Claude $ totals for the admin overview. */
export const getAdminOverviewTotals = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminOverviewTotals> => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { adminMoneyRates, eventCostUsd } = await import("@/lib/ai-model");
    const { data, error } = await supabaseAdmin
      .from("usage_events" as never)
      .select("cost, at, meta")
      .like("subject", "$:%")
      .order("at", { ascending: false })
      .limit(20000);
    if (error) throw new Error("Couldn't load Claude spend totals.");

    const now = Date.now();
    const day = now - 24 * 3600_000;
    const week = now - 7 * 24 * 3600_000;
    let claudeUsdTotal = 0;
    let claudeUsd24h = 0;
    let claudeUsd7d = 0;
    for (const row of (data ?? []) as { cost: number; at: string; meta: unknown }[]) {
      const usd = claudeCostFromRow(eventCostUsd, row).usd;
      claudeUsdTotal += usd;
      const t = new Date(row.at).getTime();
      if (t >= week) claudeUsd7d += usd;
      if (t >= day) claudeUsd24h += usd;
    }
    return { claudeUsdTotal, claudeUsd24h, claudeUsd7d, rates: adminMoneyRates() };
  });

/**
 * Grant credits and/or bypass the weekly free allowance without a usage_request.
 * Plan "allowed" skips the free-tier week cap (hourly burst still applies).
 * Never changes an "owner" plan.
 */
export const grantAdminUsage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        credits: z.number().int().min(1).max(1000).optional(),
        allowanceBypass: z.boolean().optional(),
      })
      .refine((v) => v.credits != null || v.allowanceBypass != null, {
        message: "Choose credits and/or an allowance bypass.",
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = data.userId;

    const {
      data: { user },
      error: userError,
    } = await supabaseAdmin.auth.admin.getUserById(userId);
    if (userError || !user) throw new Error("Couldn't find that user.");

    // Ensure a balance row exists before plan updates.
    const { error: ensureError } = await supabaseAdmin
      .from("credit_balances" as never)
      .upsert({ user_id: userId } as never, { onConflict: "user_id", ignoreDuplicates: true });
    if (ensureError) throw new Error("Couldn't open that person's credit balance.");

    const { data: existing } = await supabaseAdmin
      .from("credit_balances" as never)
      .select("plan, balance")
      .eq("user_id", userId)
      .maybeSingle();
    const current = existing as { plan?: string; balance?: number } | null;
    if (current?.plan === "owner") {
      return { balance: current.balance ?? 0, plan: "owner" as const };
    }

    let balance = current?.balance ?? 0;
    let plan = current?.plan ?? "free";

    if (data.credits != null) {
      const { data: granted, error: grantError } = await supabaseAdmin.rpc(
        "grant_credits" as never,
        { p_user: userId, p_credits: data.credits } as never,
      );
      if (grantError) throw new Error("Couldn't grant those credits. Try again.");
      if (typeof granted === "number") balance = granted;
    }

    if (data.allowanceBypass != null) {
      const nextPlan = data.allowanceBypass ? "allowed" : "free";
      const { data: updated, error: planError } = await supabaseAdmin
        .from("credit_balances" as never)
        .update({ plan: nextPlan, updated_at: new Date().toISOString() } as never)
        .eq("user_id", userId)
        .neq("plan", "owner")
        .select("plan, balance")
        .maybeSingle();
      if (planError) throw new Error("Couldn't update the allowance bypass.");
      const row = updated as { plan?: string; balance?: number } | null;
      if (row) {
        plan = row.plan ?? nextPlan;
        if (typeof row.balance === "number") balance = row.balance;
      } else {
        plan = nextPlan;
      }
    }

    // Re-read so the UI sees the post-grant truth.
    const { data: final } = await supabaseAdmin
      .from("credit_balances" as never)
      .select("plan, balance")
      .eq("user_id", userId)
      .maybeSingle();
    const done = final as { plan?: string; balance?: number } | null;
    if (data.credits != null && data.credits > 0) {
      const { notifyUser } = await import("./notifications.server");
      void notifyUser(
        userId,
        "credits_granted",
        `${data.credits} credits added to your account`,
        {
          body:
            data.allowanceBypass === true
              ? "Your weekly free allowance is also bypassed for now (hourly burst still applies)."
              : "Credits are spent once this week's free allowance runs out.",
          href: "/map",
          meta: { credits: data.credits, allowanceBypass: data.allowanceBypass ?? false },
        },
      );
    } else if (data.allowanceBypass === true) {
      const { notifyUser } = await import("./notifications.server");
      void notifyUser(userId, "attention", "Your weekly usage limit was lifted", {
        body: "An admin bypassed the free weekly allowance. The hourly burst cap still applies.",
        href: "/map",
        meta: { allowanceBypass: true },
      });
    }
    return {
      balance: done?.balance ?? balance,
      plan: done?.plan ?? plan,
    };
  });
