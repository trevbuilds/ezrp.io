/**
 * Backfill missing `$:` Claude spend rows.
 *
 * Two gaps (both from the pre-EZ-37 stream freeze):
 * 1. Credit events with no matching `$:` row (free/guest users).
 * 2. Saved project artefacts with no credit and no `$:` — owner plan skips
 *    credit charging, so Missing-$ (credit-only) never saw those maps /
 *    scope / plan / etc. That left admin totals near-zero vs Anthropic Console.
 *
 * Prefer Anthropic Usage Report minutes when ANTHROPIC_ADMIN_API_KEY is set.
 * Otherwise estimate from kind + artefact size. Idempotent via
 * meta.credit_event_id / meta.artefact_backfill_key.
 */
import { HAIKU, SONNET, FABLE, costUsd, type SpendMeta, type Usage } from "@/lib/ai-model";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

/** Same set as admin Missing $ — kinds that should leave a `$:` spend row. */
export const AI_SPEND_KINDS = new Set([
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

type CreditRow = {
  id: number;
  subject: string;
  kind: string;
  cost: number;
  at: string;
  meta: unknown;
};

type DollarRow = {
  id: number;
  subject: string;
  kind: string;
  cost: number;
  at: string;
  meta: unknown;
};

/**
 * Typical tokens for a successful call. Sized so outline+map ≈ FIRST_MAP_USD
 * (~US$0.75) on Sonnet list prices — the earlier 12k/4k map estimate (~US$0.06)
 * is why admin stayed near A$1 after the credit-only backfill.
 */
const KIND_ESTIMATE: Record<string, { model: string; input: number; output: number }> = {
  outline: { model: SONNET, input: 45_000, output: 2_500 },
  map: { model: SONNET, input: 90_000, output: 5_500 },
  scope: { model: SONNET, input: 70_000, output: 4_000 },
  connects: { model: SONNET, input: 40_000, output: 3_000 },
  gotchas: { model: SONNET, input: 55_000, output: 3_500 },
  // Search results are read as input. The per-search fee is on top and not estimated here.
  "gotcha-sources": { model: SONNET, input: 60_000, output: 3_000 },
  plan: { model: SONNET, input: 80_000, output: 5_000 },
  blueprint: { model: SONNET, input: 50_000, output: 3_000 },
  future: { model: SONNET, input: 12_000, output: 5_000 },
  paper: { model: SONNET, input: 20_000, output: 10_000 },
  benefits: { model: SONNET, input: 45_000, output: 2_500 },
  chat: { model: SONNET, input: 8_000, output: 1_200 },
  "read-file": { model: HAIKU, input: 20_000, output: 800 },
  impact: { model: SONNET, input: 45_000, output: 2_500 },
  lessons: { model: FABLE, input: 60_000, output: 4_000 },
  harvest: { model: HAIKU, input: 8_000, output: 1_000 },
  org: { model: HAIKU, input: 2_000, output: 400 },
};

export type BackfillSource = "credit-estimate" | "anthropic-usage" | "artefact-estimate";

export type BackfillInsert = {
  creditId: number | null;
  subject: string;
  kind: string;
  at: string;
  costMilli: number;
  meta: SpendMeta & {
    backfill: true;
    backfill_source: BackfillSource;
    credit_event_id?: number;
    artefact_backfill_key?: string;
  };
};

export type BackfillResult = {
  scanned: number;
  unmatched: number;
  unmatchedArtefacts: number;
  inserted: number;
  upgraded: number;
  skipped: number;
  anthropic: "used" | "unavailable" | "skipped";
  rows: BackfillInsert[];
};

const USAGE_PAGE = 1000;
const PHASE_KINDS = [
  "outline",
  "scope",
  "gotchas",
  "plan",
  "connects",
  "blueprint",
  "future",
  "paper",
  "benefits",
  "lessons",
] as const;

async function fetchAll<T>(
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>,
): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += USAGE_PAGE) {
    const to = from + USAGE_PAGE - 1;
    const { data, error } = await page(from, to);
    if (error) throw new Error(error.message || "Couldn't load usage events.");
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (rows.length < USAGE_PAGE) break;
  }
  return out;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

/** Mirror admin matchClaudeSpend: nearest `$:` of same kind within skew window. */
function matchSpend(
  creditAt: string,
  kind: string,
  pool: { at: string; kind: string; used?: boolean }[],
): boolean {
  const t = new Date(creditAt).getTime();
  let best: (typeof pool)[number] | null = null;
  let bestDelta = Infinity;
  for (const row of pool) {
    if (row.used || row.kind !== kind) continue;
    const delta = new Date(row.at).getTime() - t;
    if (delta < -60_000 || delta > 30 * 60_000) continue;
    const abs = Math.abs(delta);
    if (abs < bestDelta) {
      best = row;
      bestDelta = abs;
    }
  }
  if (!best) return false;
  best.used = true;
  return true;
}

function alreadyBackfilledCredit(meta: unknown, creditId: number): boolean {
  if (!meta || typeof meta !== "object") return false;
  return (meta as { credit_event_id?: unknown }).credit_event_id === creditId;
}

function estimateForKind(kind: string): { model: string; usage: Usage; usd: number } {
  const est = KIND_ESTIMATE[kind] ?? { model: SONNET, input: 40_000, output: 3_000 };
  const usage: Usage = {
    input_tokens: est.input,
    output_tokens: est.output,
    cache_creation_input_tokens: 0,
    cache_read_input_tokens: 0,
  };
  return { model: est.model, usage, usd: costUsd(est.model, usage) };
}

/** Scale kind baseline by saved artefact size + project context (notes/outline). */
function estimateFromArtefact(
  kind: string,
  artefactChars: number,
  contextChars: number,
): { model: string; usage: Usage; usd: number } {
  const base = KIND_ESTIMATE[kind] ?? { model: SONNET, input: 40_000, output: 3_000 };
  const chars = Math.max(0, artefactChars);
  const ctx = Math.max(contextChars, chars * 2);
  const output = clamp(Math.round(chars / 3.2), base.output, Math.max(base.output * 3, 14_000));
  // Maps/plans chew notes + files; treat context as ~half tokens plus prompt floor.
  const input = clamp(Math.round(ctx / 2.2) + 12_000, base.input, 280_000);
  const usage: Usage = {
    input_tokens: input,
    output_tokens: output,
    cache_creation_input_tokens: 0,
    cache_read_input_tokens: 0,
  };
  return { model: base.model, usage, usd: costUsd(base.model, usage) };
}

type AnthropicMinute = {
  start: number;
  end: number;
  model: string;
  input: number;
  output: number;
  cacheWrite: number;
  cacheRead: number;
};

async function fetchAnthropicMinutes(
  startingAt: string,
  endingAt: string,
): Promise<AnthropicMinute[] | null> {
  const key = process.env["ANTHROPIC_ADMIN_API_KEY"]?.trim();
  if (!key) return null;
  const out: AnthropicMinute[] = [];
  let page: string | null = null;
  for (let i = 0; i < 40; i++) {
    const url = new URL("https://api.anthropic.com/v1/organizations/usage_report/messages");
    url.searchParams.set("starting_at", startingAt);
    url.searchParams.set("ending_at", endingAt);
    url.searchParams.set("bucket_width", "1m");
    url.searchParams.append("group_by[]", "model");
    url.searchParams.set("limit", "1440");
    if (page) url.searchParams.set("page", page);
    const res = await fetch(url, {
      headers: {
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
    });
    if (!res.ok) {
      console.error("anthropic usage_report failed", res.status, await res.text().catch(() => ""));
      return null;
    }
    const body = (await res.json()) as {
      data?: {
        starting_at?: string;
        ending_at?: string;
        results?: {
          model?: string;
          uncached_input_tokens?: number;
          output_tokens?: number;
          cache_creation?: {
            ephemeral_5m_input_tokens?: number;
            ephemeral_1h_input_tokens?: number;
          };
          cache_read_input_tokens?: number;
        }[];
      }[];
      has_more?: boolean;
      next_page?: string | null;
    };
    for (const bucket of body.data ?? []) {
      const start = Date.parse(bucket.starting_at ?? "");
      const end = Date.parse(bucket.ending_at ?? "");
      if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
      for (const r of bucket.results ?? []) {
        const cacheWrite =
          (r.cache_creation?.ephemeral_5m_input_tokens ?? 0) +
          (r.cache_creation?.ephemeral_1h_input_tokens ?? 0);
        out.push({
          start,
          end,
          model: r.model ?? SONNET,
          input: r.uncached_input_tokens ?? 0,
          output: r.output_tokens ?? 0,
          cacheWrite,
          cacheRead: r.cache_read_input_tokens ?? 0,
        });
      }
    }
    if (!body.has_more || !body.next_page) break;
    page = body.next_page;
  }
  return out;
}

function anthropicForAt(
  at: string,
  minutes: AnthropicMinute[] | null,
): { model: string; usage: Usage; usd: number } | null {
  if (!minutes?.length) return null;
  const t = new Date(at).getTime();
  const hits = minutes.filter((m) => t >= m.start - 60_000 && t <= m.end + 120_000);
  if (hits.length !== 1) return null;
  const m = hits[0]!;
  if (m.input + m.output + m.cacheWrite + m.cacheRead <= 0) return null;
  const usage: Usage = {
    input_tokens: m.input,
    output_tokens: m.output,
    cache_creation_input_tokens: m.cacheWrite,
    cache_read_input_tokens: m.cacheRead,
  };
  return { model: m.model, usage, usd: costUsd(m.model, usage) };
}

type RunHit = {
  userId: string;
  projectId: string;
  processId: string;
  processName: string;
  madeAt: number;
  runChars: number;
  contextChars: number;
};

type PhaseHit = {
  userId: string;
  projectId: string;
  kind: (typeof PHASE_KINDS)[number];
  madeAt: number;
  chars: number;
  contextChars: number;
  key: string;
};

function contextCharsFromProject(root: Record<string, unknown>): number {
  let n = 0;
  for (const key of ["brief", "intake", "outline", "constraints", "chosen", "files", "notes"]) {
    const v = root[key];
    if (v != null) n += JSON.stringify(v).length;
  }
  return n;
}

function indexRuns(projects: { id: string; user_id: string; data: unknown }[]): RunHit[] {
  const hits: RunHit[] = [];
  for (const p of projects) {
    const root = p.data && typeof p.data === "object" ? (p.data as Record<string, unknown>) : {};
    const contextChars = contextCharsFromProject(root);
    const runs = Array.isArray(root["runs"]) ? root["runs"] : [];
    for (const run of runs) {
      if (!run || typeof run !== "object") continue;
      const r = run as Record<string, unknown>;
      const processId = typeof r["id"] === "string" ? r["id"] : null;
      const processName = typeof r["name"] === "string" ? r["name"] : null;
      const madeAt = typeof r["madeAt"] === "string" ? Date.parse(r["madeAt"]) : NaN;
      const status = typeof r["status"] === "string" ? r["status"] : null;
      if (!processId || !processName || !Number.isFinite(madeAt)) continue;
      if (status && status !== "done") continue;
      hits.push({
        userId: p.user_id,
        projectId: p.id,
        processId,
        processName,
        madeAt,
        runChars: JSON.stringify(run).length,
        contextChars,
      });
    }
  }
  return hits;
}

function indexPhases(projects: { id: string; user_id: string; data: unknown }[]): PhaseHit[] {
  const hits: PhaseHit[] = [];
  for (const p of projects) {
    const root = p.data && typeof p.data === "object" ? (p.data as Record<string, unknown>) : {};
    const contextChars = contextCharsFromProject(root);
    for (const kind of PHASE_KINDS) {
      if (kind === "outline") {
        const outline = root["outline"];
        const status = root["outlineStatus"];
        if (status !== "done" || outline == null) continue;
        const chars = JSON.stringify(outline).length;
        if (chars < 80) continue;
        // Outline often lacks madeAt — use project startedAt or earliest run.
        let madeAt = NaN;
        if (outline && typeof outline === "object") {
          const o = outline as Record<string, unknown>;
          if (typeof o["madeAt"] === "string") madeAt = Date.parse(o["madeAt"]);
        }
        if (!Number.isFinite(madeAt) && typeof root["startedAt"] === "string") {
          madeAt = Date.parse(root["startedAt"]);
        }
        if (!Number.isFinite(madeAt)) {
          const runs = Array.isArray(root["runs"]) ? root["runs"] : [];
          for (const run of runs) {
            if (!run || typeof run !== "object") continue;
            const at = (run as { madeAt?: string }).madeAt;
            if (typeof at === "string") {
              const t = Date.parse(at);
              if (Number.isFinite(t) && (!Number.isFinite(madeAt) || t < madeAt)) madeAt = t;
            }
          }
        }
        if (!Number.isFinite(madeAt)) continue;
        hits.push({
          userId: p.user_id,
          projectId: p.id,
          kind,
          madeAt,
          chars,
          contextChars,
          key: `${p.id}:outline`,
        });
        continue;
      }
      const phase = root[kind];
      if (!phase || typeof phase !== "object") continue;
      const ph = phase as Record<string, unknown>;
      const madeAt = typeof ph["madeAt"] === "string" ? Date.parse(ph["madeAt"]) : NaN;
      if (!Number.isFinite(madeAt)) continue;
      if (ph["status"] === "idle" || ph["status"] === "error") continue;
      const chars = JSON.stringify(phase).length;
      if (chars < 80) continue;
      hits.push({
        userId: p.user_id,
        projectId: p.id,
        kind,
        madeAt,
        chars,
        contextChars,
        key: `${p.id}:${kind}`,
      });
    }
  }
  return hits;
}

function artefactForCredit(
  subject: string,
  kind: string,
  creditAt: string,
  runs: RunHit[],
):
  | (Pick<SpendMeta, "project_id" | "process_id" | "process_name"> & {
      runChars?: number;
      contextChars?: number;
    })
  | null {
  if (!subject.startsWith("u:")) return null;
  if (kind !== "map" && kind !== "outline") return null;
  const userId = subject.slice(2);
  const t = new Date(creditAt).getTime();
  let best: RunHit | null = null;
  let bestDelta = Infinity;
  for (const hit of runs) {
    if (hit.userId !== userId) continue;
    const delta = hit.madeAt - t;
    if (delta < -30_000 || delta > 15 * 60_000) continue;
    const abs = Math.abs(delta);
    if (abs < bestDelta) {
      best = hit;
      bestDelta = abs;
    }
  }
  if (!best) return null;
  return {
    project_id: best.projectId,
    process_id: best.processId,
    process_name: best.processName.slice(0, 300),
    runChars: best.runChars,
    contextChars: best.contextChars,
  };
}

function dollarCoversArtefact(
  kind: string,
  atMs: number,
  processId: string | null,
  projectId: string | null,
  key: string | null,
  dollars: DollarRow[],
): boolean {
  for (const d of dollars) {
    if (d.kind !== kind) continue;
    const meta = d.meta && typeof d.meta === "object" ? (d.meta as Record<string, unknown>) : null;
    if (key && meta?.["artefact_backfill_key"] === key) return true;
    if (processId && meta?.["process_id"] === processId) return true;
    if (projectId && meta?.["project_id"] === projectId) {
      const delta = new Date(d.at).getTime() - atMs;
      if (delta >= -120_000 && delta <= 30 * 60_000) return true;
    }
    const delta = new Date(d.at).getTime() - atMs;
    if (!processId && !projectId && delta >= -60_000 && delta <= 30 * 60_000) return true;
  }
  return false;
}

function buildMeta(
  est: { model: string; usage: Usage },
  source: BackfillSource,
  extra: Partial<BackfillInsert["meta"]>,
): BackfillInsert["meta"] {
  return {
    model: est.model,
    input_tokens: est.usage.input_tokens ?? 0,
    output_tokens: est.usage.output_tokens ?? 0,
    cache_creation_input_tokens: est.usage.cache_creation_input_tokens ?? 0,
    cache_read_input_tokens: est.usage.cache_read_input_tokens ?? 0,
    backfill: true,
    backfill_source: source,
    ...extra,
  };
}

/**
 * Build and optionally insert `$:` rows for unmatched AI credits and for
 * saved artefacts (owner runs / phases) with no spend row.
 * Also upgrades undersized credit-estimate rows when artefact size is known.
 */
export async function backfillMissingSpend(opts?: {
  dryRun?: boolean;
  useAnthropic?: boolean;
}): Promise<BackfillResult> {
  const dryRun = opts?.dryRun === true;
  const useAnthropic = opts?.useAnthropic !== false;

  const [credits, dollars, projects] = await Promise.all([
    fetchAll<CreditRow>((from, to) =>
      supabaseAdmin
        .from("usage_events" as never)
        .select("id, subject, kind, cost, at, meta")
        .or("subject.like.u:%,subject.like.v:%")
        .order("at", { ascending: true })
        .range(from, to),
    ),
    fetchAll<DollarRow>((from, to) =>
      supabaseAdmin
        .from("usage_events" as never)
        .select("id, subject, kind, cost, at, meta")
        .like("subject", "$:%")
        .order("at", { ascending: true })
        .range(from, to),
    ),
    fetchAll<{ id: string; user_id: string; data: unknown }>((from, to) =>
      supabaseAdmin
        .from("saved_projects")
        .select("id, user_id, data")
        .order("created_at", { ascending: true })
        .range(from, to),
    ),
  ]);

  const aiCredits = credits.filter((c) => AI_SPEND_KINDS.has(c.kind));
  const already = new Set<number>();
  for (const d of dollars) {
    if (!d.meta || typeof d.meta !== "object") continue;
    const id = (d.meta as { credit_event_id?: unknown }).credit_event_id;
    if (typeof id === "number") already.add(id);
  }

  const pools = new Map<string, { at: string; kind: string; used?: boolean }[]>();
  for (const d of dollars) {
    const creditSubject = d.subject.startsWith("$:") ? d.subject.slice(2) : d.subject;
    const list = pools.get(creditSubject) ?? [];
    list.push({ at: d.at, kind: d.kind, used: false });
    pools.set(creditSubject, list);
  }

  const unmatched: CreditRow[] = [];
  for (const credit of aiCredits) {
    if (already.has(credit.id)) continue;
    if (alreadyBackfilledCredit(credit.meta, credit.id)) continue;
    const pool = pools.get(credit.subject) ?? [];
    if (!matchSpend(credit.at, credit.kind, pool)) unmatched.push(credit);
  }

  const runs = indexRuns(projects);
  const phases = indexPhases(projects);

  // Owner / orphaned artefacts: no credit row, and no covering `$:` spend.
  const unmatchedArtefacts: Array<{ type: "map"; hit: RunHit } | { type: "phase"; hit: PhaseHit }> =
    [];
  for (const hit of runs) {
    const subject = `$:u:${hit.userId}`;
    const userDollars = dollars.filter((d) => d.subject === subject);
    const key = `${hit.projectId}:map:${hit.processId}`;
    if (dollarCoversArtefact("map", hit.madeAt, hit.processId, hit.projectId, key, userDollars)) {
      continue;
    }
    unmatchedArtefacts.push({ type: "map", hit });
  }
  for (const hit of phases) {
    const subject = `$:u:${hit.userId}`;
    const userDollars = dollars.filter((d) => d.subject === subject);
    if (dollarCoversArtefact(hit.kind, hit.madeAt, null, hit.projectId, hit.key, userDollars)) {
      continue;
    }
    unmatchedArtefacts.push({ type: "phase", hit });
  }

  let anthropic: BackfillResult["anthropic"] = "skipped";
  let minutes: AnthropicMinute[] | null = null;
  const needAnthropic = unmatched.length + unmatchedArtefacts.length > 0;
  if (useAnthropic && needAnthropic) {
    const times = [
      ...unmatched.map((c) => new Date(c.at).getTime()),
      ...unmatchedArtefacts.map((a) => (a.type === "map" ? a.hit.madeAt : a.hit.madeAt)),
    ];
    const start = new Date(Math.min(...times) - 60_000).toISOString();
    const end = new Date(Math.max(...times) + 5 * 60_000).toISOString();
    try {
      minutes = await fetchAnthropicMinutes(start, end);
      anthropic = minutes ? "used" : "unavailable";
    } catch (err) {
      console.error("anthropic backfill lookup failed", err);
      anthropic = "unavailable";
    }
  } else if (!useAnthropic) {
    anthropic = "skipped";
  } else {
    anthropic = process.env["ANTHROPIC_ADMIN_API_KEY"]?.trim() ? "skipped" : "unavailable";
  }

  const rows: BackfillInsert[] = [];
  for (let i = 0; i < unmatched.length; i++) {
    const credit = unmatched[i]!;
    const artefact = artefactForCredit(credit.subject, credit.kind, credit.at, runs);
    const fromApi = anthropicForAt(credit.at, minutes);
    const est =
      fromApi ??
      (artefact?.runChars != null
        ? estimateFromArtefact(
            credit.kind,
            artefact.runChars,
            artefact.contextChars ?? artefact.runChars,
          )
        : estimateForKind(credit.kind));
    const source: BackfillSource = fromApi
      ? "anthropic-usage"
      : artefact?.runChars != null
        ? "artefact-estimate"
        : "credit-estimate";
    const milli = Math.max(1, Math.round(Math.max(est.usd, 0) * 1000));
    const at = new Date(new Date(credit.at).getTime() + 2_000 + i * 15).toISOString();
    const meta = buildMeta(est, source, { credit_event_id: credit.id });
    if (artefact?.project_id) meta.project_id = artefact.project_id;
    if (artefact?.process_id) meta.process_id = artefact.process_id;
    if (artefact?.process_name) meta.process_name = artefact.process_name;
    rows.push({
      creditId: credit.id,
      subject: `$:${credit.subject}`,
      kind: credit.kind,
      at,
      costMilli: milli,
      meta,
    });
  }

  for (let i = 0; i < unmatchedArtefacts.length; i++) {
    const item = unmatchedArtefacts[i]!;
    if (item.type === "map") {
      const hit = item.hit;
      const atIso = new Date(hit.madeAt).toISOString();
      const fromApi = anthropicForAt(atIso, minutes);
      const est = fromApi ?? estimateFromArtefact("map", hit.runChars, hit.contextChars);
      const source: BackfillSource = fromApi ? "anthropic-usage" : "artefact-estimate";
      const milli = Math.max(1, Math.round(Math.max(est.usd, 0) * 1000));
      const key = `${hit.projectId}:map:${hit.processId}`;
      const at = new Date(hit.madeAt + 2_000 + i * 17).toISOString();
      rows.push({
        creditId: null,
        subject: `$:u:${hit.userId}`,
        kind: "map",
        at,
        costMilli: milli,
        meta: buildMeta(est, source, {
          artefact_backfill_key: key,
          project_id: hit.projectId,
          process_id: hit.processId,
          process_name: hit.processName.slice(0, 300),
        }),
      });
    } else {
      const hit = item.hit;
      const atIso = new Date(hit.madeAt).toISOString();
      const fromApi = anthropicForAt(atIso, minutes);
      const est = fromApi ?? estimateFromArtefact(hit.kind, hit.chars, hit.contextChars);
      const source: BackfillSource = fromApi ? "anthropic-usage" : "artefact-estimate";
      const milli = Math.max(1, Math.round(Math.max(est.usd, 0) * 1000));
      const at = new Date(hit.madeAt + 1_500 + i * 17).toISOString();
      rows.push({
        creditId: null,
        subject: `$:u:${hit.userId}`,
        kind: hit.kind,
        at,
        costMilli: milli,
        meta: buildMeta(est, source, {
          artefact_backfill_key: hit.key,
          project_id: hit.projectId,
        }),
      });
    }
  }

  let inserted = 0;
  if (!dryRun && rows.length) {
    for (const row of rows) {
      const { error } = await supabaseAdmin.from("usage_events" as never).insert({
        subject: row.subject,
        kind: row.kind,
        cost: row.costMilli,
        at: row.at,
        meta: row.meta,
      } as never);
      if (error) {
        throw new Error(
          error.message ||
            `Couldn't insert spend for ${row.meta.credit_event_id ?? row.meta.artefact_backfill_key}`,
        );
      }
      inserted += 1;
    }
  }

  // Upgrade undersized credit-estimate map/outline rows when we now know artefact size.
  let upgraded = 0;
  if (!dryRun) {
    for (const d of dollars) {
      if (!d.meta || typeof d.meta !== "object") continue;
      const meta = d.meta as Record<string, unknown>;
      if (meta["backfill_source"] !== "credit-estimate") continue;
      if (d.kind !== "map" && d.kind !== "outline") continue;
      const processId = typeof meta["process_id"] === "string" ? meta["process_id"] : null;
      const projectId = typeof meta["project_id"] === "string" ? meta["project_id"] : null;
      const userId = d.subject.startsWith("$:u:") ? d.subject.slice(4) : null;
      if (!userId) continue;
      const hit = runs.find(
        (r) =>
          r.userId === userId &&
          ((processId && r.processId === processId) ||
            (projectId &&
              r.projectId === projectId &&
              Math.abs(r.madeAt - new Date(d.at).getTime()) < 15 * 60_000)),
      );
      if (!hit) continue;
      const est = estimateFromArtefact(d.kind, hit.runChars, hit.contextChars);
      const milli = Math.max(1, Math.round(Math.max(est.usd, 0) * 1000));
      if (milli <= d.cost * 1.25) continue; // already in range
      const nextMeta = {
        ...meta,
        model: est.model,
        input_tokens: est.usage.input_tokens ?? 0,
        output_tokens: est.usage.output_tokens ?? 0,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: 0,
        backfill_source: "artefact-estimate",
        upgraded_from_credit_estimate: true,
      };
      const { error } = await supabaseAdmin
        .from("usage_events" as never)
        .update({ cost: milli, meta: nextMeta } as never)
        .eq("id", d.id);
      if (error) throw new Error(error.message || `Couldn't upgrade spend row ${d.id}`);
      upgraded += 1;
    }
  }

  return {
    scanned: aiCredits.length + runs.length + phases.length,
    unmatched: unmatched.length,
    unmatchedArtefacts: unmatchedArtefacts.length,
    inserted: dryRun ? 0 : inserted,
    upgraded: dryRun ? 0 : upgraded,
    skipped: aiCredits.length - unmatched.length,
    anthropic,
    rows,
  };
}

/** Count saved artefacts (maps/phases) with no covering `$:` row — owner blind spot. */
export async function countUnmatchedArtefacts(): Promise<number> {
  const [dollars, projects] = await Promise.all([
    fetchAll<DollarRow>((from, to) =>
      supabaseAdmin
        .from("usage_events" as never)
        .select("id, subject, kind, cost, at, meta")
        .like("subject", "$:%")
        .order("at", { ascending: true })
        .range(from, to),
    ),
    fetchAll<{ id: string; user_id: string; data: unknown }>((from, to) =>
      supabaseAdmin
        .from("saved_projects")
        .select("id, user_id, data")
        .order("created_at", { ascending: true })
        .range(from, to),
    ),
  ]);
  const runs = indexRuns(projects);
  const phases = indexPhases(projects);
  let n = 0;
  for (const hit of runs) {
    const userDollars = dollars.filter((d) => d.subject === `$:u:${hit.userId}`);
    const key = `${hit.projectId}:map:${hit.processId}`;
    if (!dollarCoversArtefact("map", hit.madeAt, hit.processId, hit.projectId, key, userDollars)) {
      n += 1;
    }
  }
  for (const hit of phases) {
    const userDollars = dollars.filter((d) => d.subject === `$:u:${hit.userId}`);
    if (!dollarCoversArtefact(hit.kind, hit.madeAt, null, hit.projectId, hit.key, userDollars)) {
      n += 1;
    }
  }
  return n;
}
