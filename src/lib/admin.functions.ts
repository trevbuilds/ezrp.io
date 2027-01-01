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
  artefact: AdminArtefactRef | null;
};

export type AdminArtefactRef = {
  projectId: string | null;
  projectName: string | null;
  processId: string | null;
  processName: string | null;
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
  artefact: AdminArtefactRef | null;
  /** How many raw charge rows this display row collapsed. */
  collapsedCount: number;
};

export type AdminClaudeSpendRow = {
  id: number;
  kind: string;
  label: string;
  at: string;
  claude: AdminClaudeCost;
  artefact: AdminArtefactRef | null;
  /** Raw `$:` rows collapsed into this display row. */
  collapsedCount: number;
};

export type AdminLedgerRow = {
  id: number;
  kind: string;
  cost: number;
  charged: number;
  balanceAfter: number | null;
  createdAt: string;
  /** Matched map/process name when we can resolve it. */
  detail: string | null;
  artefact: AdminArtefactRef | null;
  collapsedCount: number;
  /** balance = grant/top-up/pack/adjustment; usage = map/outline/etc charges. */
  layer: "balance" | "usage";
};

export type AdminLedgerUsageSummary = {
  count: number;
  cost: number;
  charged: number;
  byKind: { kind: string; count: number; cost: number; charged: number }[];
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
  /** High-level credit movements only (grants, top-ups, packs, adjustments). */
  ledger: AdminLedgerRow[];
  /** Usage charges for ledger drill-in — not shown as primary ledger rows. */
  ledgerUsage: AdminLedgerRow[];
  ledgerUsageSummary: AdminLedgerUsageSummary;
  usageEvents: AdminUsageEventRow[];
  claudeSpend: AdminClaudeSpendRow[];
  claudeUsdTotal: number;
  /** Raw `$:` row count (not collapsed). */
  claudeSpendCalls: number;
  /** How many of those rows are backfill estimates. */
  claudeSpendEstimated: number;
  rates: import("@/lib/ai-model").AdminMoneyRates;
  scopes: AdminScopeArtifact[];
  projects: AdminProjectArtifact[];
  requests: AdminUsageRequestRow[];
  usageDaily: { day: string; used: number }[];
};

/** Kinds that belong on the high-level credit ledger, not the usage drill-in. */
const BALANCE_LEDGER_KINDS = new Set([
  "grant",
  "pack",
  "topup",
  "top-up",
  "top_up",
  "adjustment",
  "adjust",
  "refund",
  "bonus",
]);

function ledgerLayer(kind: string, charged: number, cost: number): "balance" | "usage" {
  const k = kind.trim().toLowerCase();
  if (BALANCE_LEDGER_KINDS.has(k)) return "balance";
  // Grants are stored as negative charged with cost 0.
  if (charged < 0) return "balance";
  if (cost === 0 && charged !== 0) return "balance";
  return "usage";
}

export type AdminOverviewTotals = {
  claudeUsdTotal: number;
  claudeUsd24h: number;
  claudeUsd7d: number;
  /** Site/ops meter (harvest, lessons) included in totals. */
  claudeUsdSite: number;
  /** App credit AI calls across full history (u:/v: subjects). */
  aiCreditCalls: number;
  /** Claude $ rows across full history ($: subjects). */
  aiSpendCalls: number;
  /** Credit AI calls with no matched $: row in the spend window — undercount signal. */
  unmatchedCreditCalls: number;
  /**
   * Saved maps/phases with no covering `$:` row (owner plan skips credits, so
   * credit-only Missing $ missed these).
   */
  unmatchedArtefacts: number;
  rates: import("@/lib/ai-model").AdminMoneyRates;
};

export type AdminLiveItem = {
  id: string;
  kind: "map" | "outline" | "harvest" | "spend";
  label: string;
  detail: string | null;
  at: string;
  userId: string | null;
  href: string | null;
};

export type AdminLiveActivity = {
  items: AdminLiveItem[];
  harvestPending: number;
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

type UsageEventRow = {
  id: number;
  subject: string;
  kind: string;
  cost: number;
  at: string;
  meta: unknown;
};

/** Kinds that burn Anthropic tokens and should leave a `$:` spend row. */
const AI_SPEND_KINDS = new Set([
  "org",
  "outline",
  "map",
  "read-file",
  "chat",
  "scope",
  "gotchas",
  "gotcha-sources",
  "plan",
  "connects",
  "registers",
  "tests",
  "blueprint",
  "future",
  "paper",
  "benefits",
  "lessons",
  "unknowns",
  "impact",
  "rfx-read",
  "rfx-answer",
  "criteria",
  "harvest",
]);

const USAGE_PAGE = 1000;

/**
 * Page through usage_events until exhausted so admin totals cover full history,
 * not a recent-window / single-page cap.
 */
async function fetchAllUsageEvents(
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>,
): Promise<UsageEventRow[]> {
  const out: UsageEventRow[] = [];
  for (let from = 0; ; from += USAGE_PAGE) {
    const to = from + USAGE_PAGE - 1;
    const { data, error } = await page(from, to);
    if (error) throw new Error(error.message || "Couldn't load usage events.");
    const rows = (data ?? []) as UsageEventRow[];
    out.push(...rows);
    if (rows.length < USAGE_PAGE) break;
  }
  return out;
}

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
  for (const k of ["idempotency_key", "project_id", "process_id", "process_name"] as const) {
    if (typeof o[k] === "string" && o[k]) meta[k] = o[k] as string;
  }
  return meta;
}

type ProjectRunHit = {
  projectId: string;
  projectName: string | null;
  processId: string;
  processName: string;
  madeAt: number;
};

function indexProjectRuns(
  projects: { id: string; name: string | null; data: unknown }[],
): ProjectRunHit[] {
  const hits: ProjectRunHit[] = [];
  for (const p of projects) {
    const root = p.data && typeof p.data === "object" ? (p.data as Record<string, unknown>) : {};
    const runs = Array.isArray(root["runs"]) ? root["runs"] : [];
    for (const run of runs) {
      if (!run || typeof run !== "object") continue;
      const r = run as Record<string, unknown>;
      const processId = typeof r["id"] === "string" ? r["id"] : null;
      const processName = typeof r["name"] === "string" ? r["name"] : null;
      const madeAt = typeof r["madeAt"] === "string" ? Date.parse(r["madeAt"]) : NaN;
      if (!processId || !processName || !Number.isFinite(madeAt)) continue;
      hits.push({
        projectId: p.id,
        projectName: p.name,
        processId,
        processName,
        madeAt,
      });
    }
  }
  return hits;
}

function artefactFromMeta(
  meta: import("@/lib/ai-model").SpendMeta | null,
  projects: { id: string; name: string | null }[],
): AdminArtefactRef | null {
  if (!meta) return null;
  const projectId = meta.project_id ?? null;
  const processId = meta.process_id ?? null;
  const processName = meta.process_name ?? null;
  if (!projectId && !processId && !processName) return null;
  const projectName = projectId ? (projects.find((p) => p.id === projectId)?.name ?? null) : null;
  return { projectId, projectName, processId, processName };
}

function artefactFromRuns(
  kind: string,
  at: string,
  runs: ProjectRunHit[],
): AdminArtefactRef | null {
  if (kind !== "map" || !runs.length) return null;
  const t = Date.parse(at);
  if (!Number.isFinite(t)) return null;
  let best: ProjectRunHit | null = null;
  let bestDelta = Infinity;
  for (const hit of runs) {
    const delta = Math.abs(hit.madeAt - t);
    if (delta > 5 * 60_000) continue;
    if (delta < bestDelta) {
      best = hit;
      bestDelta = delta;
    }
  }
  if (!best) return null;
  return {
    projectId: best.projectId,
    projectName: best.projectName,
    processId: best.processId,
    processName: best.processName,
  };
}

function eventLabel(kind: string, artefact: AdminArtefactRef | null): string {
  const base = activityLabelSync(kind);
  if (artefact?.processName) return `${base}: ${artefact.processName}`;
  return base;
}

/** Local copy so helpers above can label without async import. */
function activityLabelSync(kind: string): string {
  const labels: Record<string, string> = {
    outline: "Outlined a process",
    map: "Drew a current-state map",
    org: "Named the organisation",
    "read-file": "Read an uploaded file",
    chat: "Asked the assistant",
    scope: "Built a scope",
    gotchas: "Checked gotchas",
    "gotcha-sources": "Checked gotcha sources",
    plan: "Drafted a plan",
    connects: "Mapped integrations",
    registers: "Listed data and reports",
    tests: "Wrote test scenarios",
    blueprint: "Built a blueprint",
    future: "Drew a future state map",
    paper: "Wrote a programme document",
    benefits: "Projected benefits",
    lessons: "Shared Library lessons",
    unknowns: "Checked new files for answers",
    impact: "Assessed new material",
    "rfx-read": "Read a buyer's request",
    "rfx-answer": "Drafted answers to a request",
    criteria: "Wrote acceptance criteria",
  };
  return labels[kind] ?? kind;
}

type Collapsible = {
  id: number;
  kind: string;
  at: string;
  key: string;
};

/** Collapse same-kind charges for the same process / idempotency key within 2 minutes. */
function collapseKey(
  id: number,
  kind: string,
  at: string,
  meta: import("@/lib/ai-model").SpendMeta | null,
  artefact: AdminArtefactRef | null,
): string {
  if (meta?.idempotency_key) return `${kind}|idemp|${meta.idempotency_key}`;
  if (artefact?.processId) {
    const bucket = Math.floor(Date.parse(at) / (2 * 60_000));
    return `${kind}|proc|${artefact.processId}|${bucket}`;
  }
  // Without a process id, keep rows distinct — parallel maps share a timestamp.
  return `${kind}|row|${id}`;
}

function collapseRows<T extends Collapsible>(rows: T[]): { row: T; collapsedCount: number }[] {
  const out: { row: T; collapsedCount: number }[] = [];
  const seen = new Map<string, number>();
  for (const row of rows) {
    const prev = seen.get(row.key);
    if (prev != null) {
      out[prev]!.collapsedCount += 1;
      continue;
    }
    seen.set(row.key, out.length);
    out.push({ row, collapsedCount: 1 });
  }
  return out;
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
          ? fetchAllUsageEvents((from, to) =>
              supabaseAdmin
                .from("usage_events" as never)
                .select("id, subject, kind, cost, at, meta")
                .in(
                  "subject",
                  ids.map((id) => `u:${id}`),
                )
                .order("at", { ascending: false })
                .range(from, to),
            ).then((rows) => ({ data: rows }))
          : Promise.resolve({ data: [] as UsageEventRow[] }),
        ids.length
          ? fetchAllUsageEvents((from, to) =>
              supabaseAdmin
                .from("usage_events" as never)
                .select("id, subject, kind, cost, at, meta")
                .in(
                  "subject",
                  ids.map((id) => `$:u:${id}`),
                )
                .order("at", { ascending: false })
                .range(from, to),
            ).then((rows) => ({ data: rows }))
          : Promise.resolve({ data: [] as UsageEventRow[] }),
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

    // Resolve people first so email/name search can constrain the event queries
    // instead of filtering a capped recent feed after the fact.
    const listed = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const authUsers = listed.data?.users ?? [];
    const emailById = new Map(authUsers.map((u) => [u.id, u.email ?? null]));

    const authIds = authUsers.map((u) => u.id);
    const { data: allProfiles } = authIds.length
      ? await supabaseAdmin.from("profiles").select("id, display_name").in("id", authIds)
      : { data: [] as { id: string; display_name: string }[] };
    const nameById = new Map(
      (allProfiles ?? []).map((p) => [p.id, (p.display_name || null) as string | null]),
    );

    let personIds: string[] | null = null;
    if (q && !userId) {
      const matched = authUsers
        .filter((u) => {
          const email = (u.email ?? "").toLowerCase();
          const name = (
            nameById.get(u.id) ??
            (typeof u.user_metadata?.["full_name"] === "string" ? u.user_metadata["full_name"] : "")
          ).toLowerCase();
          return email.includes(q) || name.includes(q) || u.id.toLowerCase().includes(q);
        })
        .map((u) => u.id);
      if (matched.length) personIds = matched;
    }

    const subjectUsers = userId ? [userId] : personIds;

    let usageQuery = supabaseAdmin
      .from("usage_events" as never)
      .select("id, subject, kind, cost, at, meta")
      .order("at", { ascending: false })
      .limit(Math.min(limit * 3, 1000));
    if (subjectUsers?.length === 1) {
      usageQuery = usageQuery.eq("subject", `u:${subjectUsers[0]}`);
    } else if (subjectUsers && subjectUsers.length > 1) {
      usageQuery = usageQuery.in(
        "subject",
        subjectUsers.map((id) => `u:${id}`),
      );
    } else {
      usageQuery = usageQuery.like("subject", "u:%");
    }
    if (kindFilter) usageQuery = usageQuery.eq("kind", kindFilter);

    let dollarQuery = supabaseAdmin
      .from("usage_events" as never)
      .select("id, subject, kind, cost, at, meta")
      .order("at", { ascending: false })
      .limit(Math.min(limit * 3, 1000));
    if (subjectUsers?.length === 1) {
      dollarQuery = dollarQuery.eq("subject", `$:u:${subjectUsers[0]}`);
    } else if (subjectUsers && subjectUsers.length > 1) {
      dollarQuery = dollarQuery.in(
        "subject",
        subjectUsers.map((id) => `$:u:${id}`),
      );
    } else {
      dollarQuery = dollarQuery.like("subject", "$:%");
    }
    if (kindFilter) dollarQuery = dollarQuery.eq("kind", kindFilter);

    let scopesQuery = supabaseAdmin
      .from("saved_scopes")
      .select("id, user_id, name, updated_at, created_at")
      .order("updated_at", { ascending: false })
      .limit(80);
    let projectsQuery = supabaseAdmin
      .from("saved_projects")
      .select("id, user_id, name, updated_at, created_at")
      .order("updated_at", { ascending: false })
      .limit(80);
    if (subjectUsers?.length === 1) {
      scopesQuery = scopesQuery.eq("user_id", subjectUsers[0]!);
      projectsQuery = projectsQuery.eq("user_id", subjectUsers[0]!);
    } else if (subjectUsers && subjectUsers.length > 1) {
      scopesQuery = scopesQuery.in("user_id", subjectUsers);
      projectsQuery = projectsQuery.in("user_id", subjectUsers);
    }

    const [
      { data: usage, error: usageError },
      { data: dollarRows, error: dollarError },
      { data: scopes },
      { data: projects },
    ] = await Promise.all([usageQuery, dollarQuery, scopesQuery, projectsQuery]);
    if (usageError || dollarError) throw new Error("Couldn't load activity.");

    const dollarList = (dollarRows ?? []) as DollarEventRow[];

    const claudePool = dollarList.map((row) => {
      const meta = parseSpendMeta(row.meta);
      const artefact = artefactFromMeta(meta, []);
      return {
        id: row.id,
        at: row.at,
        kind: row.kind,
        used: false,
        claude: claudeCostFromRow(eventCostUsd, row),
        subject: row.subject,
        meta,
        artefact,
      };
    });

    const rows: AdminActivityRow[] = [];

    for (const row of (usage ?? []) as {
      id: number;
      subject: string;
      kind: string;
      cost: number;
      at: string;
      meta: unknown;
    }[]) {
      const uid = row.subject.startsWith("u:") ? row.subject.slice(2) : null;
      const meta = parseSpendMeta(row.meta);
      const artefact = artefactFromMeta(meta, []);
      const claude = matchClaudeSpend(row.at, row.kind, claudePool);
      rows.push({
        id: `usage-${row.id}`,
        at: row.at,
        userId: uid,
        email: uid ? (emailById.get(uid) ?? null) : null,
        displayName: uid ? (nameById.get(uid) ?? null) : null,
        kind: row.kind,
        label: eventLabel(row.kind, artefact),
        source: "usage",
        detail: artefact?.processName ?? null,
        cost: row.cost,
        claude,
        artefact,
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
        label: eventLabel(row.kind, row.artefact),
        source: "claude",
        detail:
          row.artefact?.processName ??
          (row.claude.source === "tokens" ? "Claude API spend" : "Claude API spend (recorded)"),
        cost: null,
        claude: row.claude,
        artefact: row.artefact,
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
          artefact: null,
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
          artefact: p.id
            ? { projectId: p.id, projectName: p.name, processId: null, processName: null }
            : null,
        });
      }

      // Last sign-in as a soft event when browsing one person, or recent sign-ins overall.
      const signInUsers = userId
        ? authUsers.filter((u) => u.id === userId)
        : personIds
          ? authUsers.filter((u) => personIds.includes(u.id))
          : authUsers;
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
          artefact: null,
        });
      }
    }

    let filtered = rows;
    if (q) {
      // Person-resolved queries already scoped to matching users — keep all their
      // rows. Otherwise match free text across person, kind, label and detail.
      if (personIds?.length) {
        filtered = filtered.filter((r) => r.userId != null && personIds.includes(r.userId));
      } else {
        filtered = filtered.filter((r) => {
          const hay = [
            r.email,
            r.displayName,
            r.label,
            r.kind,
            r.detail,
            r.artefact?.projectName,
            r.artefact?.processName,
            r.source,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return hay.includes(q);
        });
      }
    }

    filtered.sort((a, b) => b.at.localeCompare(a.at));
    return { rows: filtered.slice(0, limit) };
  });

function phaseStatus(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const status = (value as { status?: unknown }).status;
  return typeof status === "string" ? status : null;
}

function summariseProject(
  data: unknown,
): Omit<AdminProjectArtifact, "id" | "name" | "createdAt" | "updatedAt"> {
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
      events,
      dollarEvents,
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
      // Full credit + Claude $ history for this person (not a 500-row recent window).
      fetchAllUsageEvents((from, to) =>
        supabaseAdmin
          .from("usage_events" as never)
          .select("id, subject, kind, cost, at, meta")
          .eq("subject", subject)
          .order("at", { ascending: false })
          .range(from, to),
      ),
      fetchAllUsageEvents((from, to) =>
        supabaseAdmin
          .from("usage_events" as never)
          .select("id, subject, kind, cost, at, meta")
          .eq("subject", dollarSubject)
          .order("at", { ascending: false })
          .range(from, to),
      ),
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
      profile?.display_name?.trim() || (user.user_metadata?.["full_name"] as string) || "";

    const projectRows = (projects ?? []) as {
      id: string;
      name: string | null;
      data: unknown;
      created_at: string;
      updated_at: string;
    }[];
    const runIndex = indexProjectRuns(projectRows);
    const projectSummaries = projectRows.map((p) => ({ id: p.id, name: p.name }));

    const claudePool = (dollarEvents as DollarEventRow[]).map((row) => {
      const meta = parseSpendMeta(row.meta);
      const artefact =
        artefactFromMeta(meta, projectSummaries) ?? artefactFromRuns(row.kind, row.at, runIndex);
      const rawMeta =
        row.meta && typeof row.meta === "object" ? (row.meta as Record<string, unknown>) : null;
      return {
        id: row.id,
        at: row.at,
        kind: row.kind,
        used: false,
        claude: claudeCostFromRow(eventCostUsd, row),
        meta,
        rawMeta,
        artefact,
      };
    });
    const claudeCollapsed = collapseRows(
      claudePool.map((row) => ({
        ...row,
        key: collapseKey(row.id, row.kind, row.at, row.meta, row.artefact),
      })),
    );
    const claudeUsdTotal = claudePool.reduce((sum, row) => sum + row.claude.usd, 0);
    const claudeSpendEstimated = claudePool.filter(
      (row) => row.rawMeta?.["backfill"] === true,
    ).length;

    const creditRaw = (
      events as {
        id: number;
        kind: string;
        cost: number;
        at: string;
        meta: unknown;
      }[]
    ).map((row) => {
      const meta = parseSpendMeta(row.meta);
      const artefact =
        artefactFromMeta(meta, projectSummaries) ?? artefactFromRuns(row.kind, row.at, runIndex);
      return {
        id: row.id,
        kind: row.kind,
        cost: row.cost,
        at: row.at,
        meta,
        artefact,
        key: collapseKey(row.id, row.kind, row.at, meta, artefact),
        claude: matchClaudeSpend(row.at, row.kind, claudePool),
      };
    });
    const usageCollapsed = collapseRows(creditRaw);
    const usageEvents: AdminUsageEventRow[] = usageCollapsed.map(({ row, collapsedCount }) => ({
      id: row.id,
      kind: row.kind,
      label:
        collapsedCount > 1
          ? `${eventLabel(row.kind, row.artefact)} · ${collapsedCount} charges`
          : eventLabel(row.kind, row.artefact),
      cost: row.cost * collapsedCount,
      at: row.at,
      claude: row.claude,
      artefact: row.artefact,
      collapsedCount,
    }));

    const ledgerRaw = (
      (ledger ?? []) as {
        id: number;
        kind: string;
        cost: number;
        charged: number;
        balance_after: number | null;
        created_at: string;
      }[]
    ).map((row) => {
      const artefact = artefactFromRuns(row.kind, row.created_at, runIndex);
      return {
        id: row.id,
        kind: row.kind,
        cost: row.cost,
        charged: row.charged,
        balanceAfter: row.balance_after,
        createdAt: row.created_at,
        at: row.created_at,
        artefact,
        key: collapseKey(row.id, row.kind, row.created_at, null, artefact),
      };
    });
    const ledgerCollapsed = collapseRows(ledgerRaw);
    const ledgerMapped: AdminLedgerRow[] = ledgerCollapsed.map(({ row, collapsedCount }) => {
      const cost = row.cost * collapsedCount;
      const charged = row.charged * collapsedCount;
      return {
        id: row.id,
        kind: row.kind,
        cost,
        charged,
        balanceAfter: row.balanceAfter,
        createdAt: row.createdAt,
        detail: row.artefact?.processName ?? null,
        artefact: row.artefact,
        collapsedCount,
        layer: ledgerLayer(row.kind, charged, cost),
      };
    });
    const ledgerBalance = ledgerMapped.filter((r) => r.layer === "balance");
    const ledgerUsage = ledgerMapped.filter((r) => r.layer === "usage");
    const byKindMap = new Map<
      string,
      { kind: string; count: number; cost: number; charged: number }
    >();
    for (const row of ledgerUsage) {
      const prev = byKindMap.get(row.kind) ?? { kind: row.kind, count: 0, cost: 0, charged: 0 };
      prev.count += row.collapsedCount;
      prev.cost += row.cost;
      prev.charged += row.charged;
      byKindMap.set(row.kind, prev);
    }
    const ledgerUsageSummary: AdminLedgerUsageSummary = {
      count: ledgerUsage.reduce((s, r) => s + r.collapsedCount, 0),
      cost: ledgerUsage.reduce((s, r) => s + r.cost, 0),
      charged: ledgerUsage.reduce((s, r) => s + r.charged, 0),
      byKind: [...byKindMap.values()].sort((a, b) => b.count - a.count),
    };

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
        eventCount: usageEvents.length,
        claudeUsd: claudeUsdTotal,
        phone: user.phone ?? null,
        emailConfirmedAt: user.email_confirmed_at ?? null,
        bannedUntil: (user as { banned_until?: string | null }).banned_until ?? null,
      },
      balance: bal
        ? { plan: bal.plan, balance: bal.balance, updatedAt: bal.updated_at ?? null }
        : null,
      ledger: ledgerBalance,
      ledgerUsage,
      ledgerUsageSummary,
      usageEvents,
      claudeSpend: claudeCollapsed.map(({ row, collapsedCount }) => ({
        id: row.id,
        kind: row.kind,
        label:
          collapsedCount > 1
            ? `${eventLabel(row.kind, row.artefact)} · ${collapsedCount} calls`
            : eventLabel(row.kind, row.artefact),
        at: row.at,
        claude: {
          ...row.claude,
          usd: claudePool
            .filter(
              (c) =>
                collapseKey(c.id, c.kind, c.at, c.meta, c.artefact) ===
                collapseKey(row.id, row.kind, row.at, row.meta, row.artefact),
            )
            .reduce((s, c) => s + c.claude.usd, 0),
        },
        artefact: row.artefact,
        collapsedCount,
      })),
      claudeUsdTotal,
      claudeSpendCalls: claudePool.length,
      claudeSpendEstimated,
      rates: adminMoneyRates(),
      scopes: (
        (scopes ?? []) as {
          id: string;
          name: string | null;
          picks: string[];
          created_at: string;
          updated_at: string;
        }[]
      ).map((s) => ({
        id: s.id,
        name: s.name,
        picks: s.picks,
        pickTitles: s.picks.map((slug) => guideBySlug.get(slug)?.topic ?? slug),
        createdAt: s.created_at,
        updatedAt: s.updated_at,
      })),
      projects: (
        (projects ?? []) as {
          id: string;
          name: string | null;
          data: unknown;
          created_at: string;
          updated_at: string;
        }[]
      ).map((p) => ({
        id: p.id,
        name: p.name,
        createdAt: p.created_at,
        updatedAt: p.updated_at,
        ...summariseProject(p.data),
      })),
      requests: (
        (requests ?? []) as {
          id: string;
          email: string | null;
          reason: string;
          status: "pending" | "approved" | "declined";
          credits: number | null;
          created_at: string;
          decided_at: string | null;
        }[]
      ).map((r) => ({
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

    // Full history — no recent-window filter; page past PostgREST caps.
    const [dollarRows, creditRows] = await Promise.all([
      fetchAllUsageEvents((from, to) =>
        supabaseAdmin
          .from("usage_events" as never)
          .select("id, subject, kind, cost, at, meta")
          .like("subject", "$:%")
          .order("at", { ascending: false })
          .range(from, to),
      ),
      fetchAllUsageEvents((from, to) =>
        supabaseAdmin
          .from("usage_events" as never)
          .select("id, subject, kind, cost, at, meta")
          .or("subject.like.u:%,subject.like.v:%")
          .order("at", { ascending: false })
          .range(from, to),
      ),
    ]);

    const now = Date.now();
    const day = now - 24 * 3600_000;
    const week = now - 7 * 24 * 3600_000;
    let claudeUsdTotal = 0;
    let claudeUsd24h = 0;
    let claudeUsd7d = 0;
    let claudeUsdSite = 0;
    for (const row of dollarRows) {
      const usd = claudeCostFromRow(eventCostUsd, row).usd;
      claudeUsdTotal += usd;
      if (row.subject === "$:site") claudeUsdSite += usd;
      const t = new Date(row.at).getTime();
      if (t >= week) claudeUsd7d += usd;
      if (t >= day) claudeUsd24h += usd;
    }

    const dollarPool = dollarRows
      .filter((r) => AI_SPEND_KINDS.has(r.kind))
      .map((row) => ({
        id: row.id,
        at: row.at,
        kind: row.kind,
        used: false,
        claude: claudeCostFromRow(eventCostUsd, row),
      }));
    const aiCredits = creditRows.filter((r) => AI_SPEND_KINDS.has(r.kind));
    let unmatchedCreditCalls = 0;
    for (const credit of aiCredits) {
      if (!matchClaudeSpend(credit.at, credit.kind, dollarPool)) unmatchedCreditCalls += 1;
    }

    const { countUnmatchedArtefacts } = await import("@/lib/spend-backfill.server");
    const unmatchedArtefacts = await countUnmatchedArtefacts();

    return {
      claudeUsdTotal,
      claudeUsd24h,
      claudeUsd7d,
      claudeUsdSite,
      aiCreditCalls: aiCredits.length,
      aiSpendCalls: dollarRows.length,
      unmatchedCreditCalls,
      unmatchedArtefacts,
      rates: adminMoneyRates(),
    };
  });

/**
 * One-shot repair: insert `$:` spend for AI credit rows and owner/saved
 * artefacts that never got recordSpend (pre-stream-fix). Idempotent via
 * meta.credit_event_id / meta.artefact_backfill_key.
 */
export const backfillMissingAdminSpend = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        dryRun: z.boolean().optional(),
      })
      .optional()
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { backfillMissingSpend } = await import("@/lib/spend-backfill.server");
    const result = await backfillMissingSpend({
      dryRun: data?.dryRun === true,
      useAnthropic: true,
    });
    return {
      scanned: result.scanned,
      unmatched: result.unmatched,
      unmatchedArtefacts: result.unmatchedArtefacts,
      inserted: result.inserted,
      upgraded: result.upgraded,
      skipped: result.skipped,
      anthropic: result.anthropic,
      preview: result.rows.slice(0, 40).map((r) => ({
        creditId: r.creditId,
        subject: r.subject,
        kind: r.kind,
        at: r.at,
        costMilli: r.costMilli,
        source: r.meta.backfill_source,
        model: r.meta.model ?? null,
        projectId: r.meta.project_id ?? null,
        processName: r.meta.process_name ?? null,
        artefactKey: r.meta.artefact_backfill_key ?? null,
      })),
    };
  });

/** In-progress maps/outlines from saved projects, plus harvest queue + recent spend. */
export const getAdminLiveActivity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminLiveActivity> => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const since = new Date(Date.now() - 45 * 60_000).toISOString();

    const [{ data: projects }, harvestRes, { data: spend }] = await Promise.all([
      supabaseAdmin
        .from("saved_projects")
        .select("id, name, user_id, data, updated_at")
        .gte("updated_at", since)
        .order("updated_at", { ascending: false })
        .limit(40),
      supabaseAdmin
        .from("library_harvest_items" as never)
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      supabaseAdmin
        .from("usage_events" as never)
        .select("id, subject, kind, at, meta")
        .like("subject", "$:%")
        .gte("at", since)
        .order("at", { ascending: false })
        .limit(30),
    ]);
    const harvestPending = harvestRes.count ?? 0;

    const items: AdminLiveItem[] = [];
    for (const p of (projects ?? []) as {
      id: string;
      name: string | null;
      user_id: string;
      data: unknown;
      updated_at: string;
    }[]) {
      const root = p.data && typeof p.data === "object" ? (p.data as Record<string, unknown>) : {};
      const outlineStatus =
        typeof root["outlineStatus"] === "string" ? root["outlineStatus"] : null;
      if (outlineStatus === "reading") {
        items.push({
          id: `outline-${p.id}`,
          kind: "outline",
          label: p.name || "Untitled project",
          detail: "Outline reading",
          at: p.updated_at,
          userId: p.user_id,
          href: `/admin/users/${p.user_id}/projects/${p.id}`,
        });
      }
      const runs = Array.isArray(root["runs"]) ? root["runs"] : [];
      for (const raw of runs) {
        if (!raw || typeof raw !== "object") continue;
        const r = raw as {
          id?: string;
          status?: string;
          process?: { name?: string; id?: string };
        };
        if (r.status !== "drawing" && r.status !== "queued") continue;
        items.push({
          id: `map-${p.id}-${r.id ?? r.process?.id ?? "x"}`,
          kind: "map",
          label: r.process?.name || p.name || "Map",
          detail: r.status === "queued" ? "Queued" : "Drawing",
          at: p.updated_at,
          userId: p.user_id,
          href: `/admin/users/${p.user_id}/projects/${p.id}`,
        });
      }
    }

    for (const row of (spend ?? []) as {
      id: number;
      subject: string;
      kind: string;
      at: string;
    }[]) {
      items.push({
        id: `spend-${row.id}`,
        kind: "spend",
        label: row.kind,
        detail: row.subject.startsWith("$:site") ? "Ops / site" : "User call",
        at: row.at,
        userId: row.subject.startsWith("$:u:") ? row.subject.slice(4) : null,
        href: row.subject.startsWith("$:u:")
          ? `/admin/users/${row.subject.slice(4)}`
          : "/admin/activity",
      });
    }

    items.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    if (harvestPending > 0) {
      items.unshift({
        id: "harvest-pending",
        kind: "harvest",
        label: `${harvestPending} harvest item${harvestPending === 1 ? "" : "s"} waiting`,
        detail: "Review queue",
        at: new Date().toISOString(),
        userId: null,
        href: "/admin/harvest",
      });
    }

    return { items: items.slice(0, 25), harvestPending };
  });

export const getAdminAiModelConfig = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { loadAiModelConfig } = await import("@/lib/ai-model");
    return loadAiModelConfig();
  });

export const saveAdminAiModelConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        strategy: z.enum(["auto", "manual"]),
        byTask: z
          .record(
            z.string(),
            z.enum([
              "claude-haiku-5-5",
              "claude-sonnet-5-5",
              "claude-opus-5-5",
              "claude-fable-5-2",
            ]),
          )
          .optional()
          .default({}),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { saveAiModelConfig, AI_TASK_TYPES, isAvailableModel } = await import("@/lib/ai-model");
    const byTask: Partial<
      Record<import("@/lib/ai-model").AiTaskType, import("@/lib/ai-model").AvailableModel>
    > = {};
    for (const [k, v] of Object.entries(data.byTask)) {
      if ((AI_TASK_TYPES as readonly string[]).includes(k) && isAvailableModel(v)) {
        byTask[k as import("@/lib/ai-model").AiTaskType] = v;
      }
    }
    return saveAiModelConfig({ strategy: data.strategy, byTask });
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
      void notifyUser(userId, "credits_granted", `${data.credits} credits added to your account`, {
        body:
          data.allowanceBypass === true
            ? "Your weekly free allowance is also bypassed for now (hourly burst still applies)."
            : "Credits are spent once this week's free allowance runs out.",
        href: "/app/map",
        meta: { credits: data.credits, allowanceBypass: data.allowanceBypass ?? false },
      });
    } else if (data.allowanceBypass === true) {
      const { notifyUser } = await import("./notifications.server");
      void notifyUser(userId, "attention", "Your weekly usage limit was lifted", {
        body: "An admin bypassed the free weekly allowance. The hourly burst cap still applies.",
        href: "/app/map",
        meta: { allowanceBypass: true },
      });
    }
    return {
      balance: done?.balance ?? balance,
      plan: done?.plan ?? plan,
    };
  });

export type AdminFeedItem = {
  /** Unique within a response. */
  key: string;
  at: string;
  /** ai | harvest | signup | project | review | request | other */
  type: string;
  title: string;
  detail: string;
  who: string | null;
  costUsd: number | null;
};

/**
 * Live system feed for the admin: merges recent rows from the tables that
 * already record activity. Plain reads, no AI. Poll it; each call looks back
 * at most `hours` (default 24) and returns the newest 200 events.
 */
export const getAdminLiveFeed = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({ hours: z.number().min(1).max(168).optional() })
      .optional()
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<{ items: AdminFeedItem[]; now: string }> => {
    await assertAdmin(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const since = new Date(Date.now() - (data?.hours ?? 24) * 3600_000).toISOString();
    const db = supabaseAdmin as unknown as {
      from: (t: string) => any; // eslint-disable-line @typescript-eslint/no-explicit-any
    };

    const [events, profiles, projects, items, requests] = await Promise.all([
      db
        .from("usage_events")
        .select("id, subject, kind, cost, at, meta")
        // Visitor steps have their own page (/admin/funnel) and would crowd this out.
        .not("subject", "like", "f:%")
        .gte("at", since)
        .order("id", { ascending: false })
        .limit(250),
      db.from("profiles").select("id, display_name, created_at").gte("created_at", since).limit(50),
      db
        .from("saved_projects")
        .select("id, name, user_id, updated_at")
        .gte("updated_at", since)
        .order("updated_at", { ascending: false })
        .limit(50),
      db
        .from("library_harvest_items")
        .select("id, proposed_topic, status, pack, created_at, reviewed_at")
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(50),
      db
        .from("usage_requests")
        .select("id, email, status, credits, created_at")
        .gte("created_at", since)
        .limit(50),
    ]);

    type Ev = {
      id: number;
      subject: string;
      kind: string;
      cost: number;
      at: string;
      meta: Record<string, unknown> | null;
    };
    const evs = (events.data ?? []) as Ev[];
    const userIds = new Set<string>();
    for (const e of evs) {
      const m = e.subject.match(/^(?:\$:)?u:(.+)$/);
      if (m?.[1]) userIds.add(m[1]);
    }
    for (const p of (projects.data ?? []) as { user_id: string }[]) userIds.add(p.user_id);
    const names = new Map<string, string>();
    if (userIds.size) {
      const { data: prof } = await db
        .from("profiles")
        .select("id, display_name")
        .in("id", [...userIds]);
      for (const r of (prof ?? []) as { id: string; display_name: string }[])
        names.set(r.id, r.display_name || r.id.slice(0, 8));
    }
    const whoOf = (subject: string): string | null => {
      if (subject === "log:sys" || subject === "$:site") return "system";
      const m = subject.match(/^(?:\$:)?u:(.+)$/);
      if (m?.[1]) return names.get(m[1]) ?? m[1].slice(0, 8);
      if (subject.startsWith("v:") || subject.startsWith("$:v:") || subject.startsWith("$:g"))
        return "guest";
      return null;
    };

    const out: AdminFeedItem[] = [];
    for (const e of evs) {
      const meta = e.meta ?? {};
      if (e.kind.startsWith("log:")) {
        const type = e.kind.slice(4);
        out.push({
          key: `e${e.id}`,
          at: e.at,
          type: type === "harvest" ? "harvest" : "other",
          title: String(meta["message"] ?? e.kind),
          detail: "",
          who: "system",
          costUsd: null,
        });
        continue;
      }
      const dollars = e.subject.startsWith("$:");
      // Dollar rows carry the real cost; credit rows (u:/v:) are app credits and
      // would double-count the same call, so only show the $ rows as calls.
      if (!dollars) continue;
      const model = typeof meta["model"] === "string" ? meta["model"] : "";
      out.push({
        key: `e${e.id}`,
        at: e.at,
        type: e.kind === "harvest" ? "harvest" : "ai",
        title: `AI call: ${e.kind}`,
        detail: model ? model.replace(/^claude-/, "") : "",
        who: whoOf(e.subject),
        costUsd: e.cost / 1000,
      });
    }
    for (const p of (profiles.data ?? []) as {
      id: string;
      display_name: string;
      created_at: string;
    }[]) {
      out.push({
        key: `p${p.id}`,
        at: p.created_at,
        type: "signup",
        title: "New sign-up",
        detail: p.display_name || "",
        who: p.display_name || null,
        costUsd: null,
      });
    }
    for (const p of (projects.data ?? []) as {
      id: string;
      name: string;
      user_id: string;
      updated_at: string;
    }[]) {
      out.push({
        key: `s${p.id}${p.updated_at}`,
        at: p.updated_at,
        type: "project",
        title: "Project saved",
        detail: p.name || "Untitled",
        who: names.get(p.user_id) ?? p.user_id.slice(0, 8),
        costUsd: null,
      });
    }
    for (const i of (items.data ?? []) as {
      id: string;
      proposed_topic: string;
      status: string;
      pack: string;
      created_at: string;
      reviewed_at: string | null;
    }[]) {
      out.push({
        key: `h${i.id}`,
        at: i.created_at,
        type: "review",
        title: "Harvest item queued",
        detail: `${i.proposed_topic} (${i.pack})`,
        who: "system",
        costUsd: null,
      });
      if (i.reviewed_at && i.status !== "pending") {
        out.push({
          key: `hr${i.id}`,
          at: i.reviewed_at,
          type: "review",
          title: `Harvest item ${i.status}`,
          detail: i.proposed_topic,
          who: "admin",
          costUsd: null,
        });
      }
    }
    for (const r of (requests.data ?? []) as {
      id: string;
      email: string | null;
      status: string;
      credits: number | null;
      created_at: string;
    }[]) {
      out.push({
        key: `r${r.id}`,
        at: r.created_at,
        type: "request",
        title: "Usage request",
        detail: `${r.email ?? "unknown"} · ${r.status}${r.credits ? ` · ${r.credits} credits` : ""}`,
        who: null,
        costUsd: null,
      });
    }
    out.sort((a, b) => (a.at < b.at ? 1 : -1));
    return { items: out.slice(0, 200), now: new Date().toISOString() };
  });
