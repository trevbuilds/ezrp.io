/**
 * Backfill missing `$:` Claude spend rows for AI credit events that never
 * got a matching recordSpend (streaming freeze before EZ-37 fix).
 *
 * Prefer real token totals when ANTHROPIC_ADMIN_API_KEY is set (minute buckets
 * from the Usage Report API). Otherwise estimate from kind using the map /
 * outline catalogue model and mark meta.backfill_source accordingly.
 *
 * Idempotent via meta.credit_event_id — re-runs skip already-linked credits.
 */
import {
  HAIKU,
  SONNET,
  costUsd,
  type SpendMeta,
  type Usage,
} from "@/lib/ai-model";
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
  "plan",
  "connects",
  "blueprint",
  "benefits",
  "lessons",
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
  at: string;
  meta: unknown;
};

/** Typical tokens for a successful call of each kind (Sonnet unless noted). */
const KIND_ESTIMATE: Record<string, { model: string; input: number; output: number }> = {
  outline: { model: SONNET, input: 6_000, output: 1_500 },
  map: { model: SONNET, input: 12_000, output: 4_000 },
  scope: { model: SONNET, input: 10_000, output: 2_500 },
  connects: { model: SONNET, input: 5_000, output: 1_200 },
  gotchas: { model: SONNET, input: 8_000, output: 2_000 },
  plan: { model: SONNET, input: 14_000, output: 3_500 },
  blueprint: { model: SONNET, input: 7_000, output: 2_000 },
  benefits: { model: SONNET, input: 6_000, output: 1_500 },
  chat: { model: SONNET, input: 4_000, output: 800 },
  "read-file": { model: HAIKU, input: 8_000, output: 600 },
  lessons: { model: SONNET, input: 10_000, output: 2_500 },
  harvest: { model: HAIKU, input: 5_000, output: 800 },
  org: { model: HAIKU, input: 1_500, output: 200 },
};

export type BackfillInsert = {
  creditId: number;
  subject: string;
  kind: string;
  at: string;
  costMilli: number;
  meta: SpendMeta & {
    backfill: true;
    backfill_source: "credit-estimate" | "anthropic-usage";
    credit_event_id: number;
  };
};

export type BackfillResult = {
  scanned: number;
  unmatched: number;
  inserted: number;
  skipped: number;
  anthropic: "used" | "unavailable" | "skipped";
  rows: BackfillInsert[];
};

const USAGE_PAGE = 1000;

async function fetchAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>,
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

function alreadyBackfilled(meta: unknown, creditId: number): boolean {
  if (!meta || typeof meta !== "object") return false;
  return (meta as { credit_event_id?: unknown }).credit_event_id === creditId;
}

function estimateForKind(kind: string): { model: string; usage: Usage; usd: number } {
  const est = KIND_ESTIMATE[kind] ?? { model: SONNET, input: 8_000, output: 2_000 };
  const usage: Usage = {
    input_tokens: est.input,
    output_tokens: est.output,
    cache_creation_input_tokens: 0,
    cache_read_input_tokens: 0,
  };
  return { model: est.model, usage, usd: costUsd(est.model, usage) };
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

/**
 * Optional: pull 1-minute Messages usage buckets when an Admin API key is wired.
 * Returns null when unavailable — caller falls back to kind estimates.
 */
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
          cache_creation?: { ephemeral_5m_input_tokens?: number; ephemeral_1h_input_tokens?: number };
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

/** Pick Anthropic minute bucket overlapping the credit call, if unique enough. */
function anthropicForCredit(
  creditAt: string,
  minutes: AnthropicMinute[] | null,
): { model: string; usage: Usage; usd: number } | null {
  if (!minutes?.length) return null;
  const t = new Date(creditAt).getTime();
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
};

function indexRuns(
  projects: { id: string; user_id: string; data: unknown }[],
): RunHit[] {
  const hits: RunHit[] = [];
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
        userId: p.user_id,
        projectId: p.id,
        processId,
        processName,
        madeAt,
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
): Pick<SpendMeta, "project_id" | "process_id" | "process_name"> | null {
  if (!subject.startsWith("u:")) return null;
  if (kind !== "map" && kind !== "outline") return null;
  const userId = subject.slice(2);
  const t = new Date(creditAt).getTime();
  let best: RunHit | null = null;
  let bestDelta = Infinity;
  for (const hit of runs) {
    if (hit.userId !== userId) continue;
    const delta = hit.madeAt - t;
    // Map finishes after the credit is spent.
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
  };
}

/**
 * Build and optionally insert `$:` rows for every unmatched AI credit.
 * Pass dryRun to inspect without writing.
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
        .select("id, subject, kind, at, meta")
        .like("subject", "$:%")
        .order("at", { ascending: true })
        .range(from, to),
    ),
    supabaseAdmin
      .from("saved_projects")
      .select("id, user_id, data")
      .limit(500)
      .then((r) => (r.data ?? []) as { id: string; user_id: string; data: unknown }[]),
  ]);

  const aiCredits = credits.filter((c) => AI_SPEND_KINDS.has(c.kind));
  const already = new Set<number>();
  for (const d of dollars) {
    if (!d.meta || typeof d.meta !== "object") continue;
    const id = (d.meta as { credit_event_id?: unknown }).credit_event_id;
    if (typeof id === "number") already.add(id);
  }

  // Pool scoped per dollar-subject suffix so user A can't match user B's spend.
  const pools = new Map<string, { at: string; kind: string; used?: boolean }[]>();
  for (const d of dollars) {
    // "$:u:uuid" → "u:uuid"; "$:site" stays unmatched for user credits.
    const creditSubject = d.subject.startsWith("$:") ? d.subject.slice(2) : d.subject;
    const list = pools.get(creditSubject) ?? [];
    list.push({ at: d.at, kind: d.kind, used: false });
    pools.set(creditSubject, list);
  }

  const unmatched: CreditRow[] = [];
  for (const credit of aiCredits) {
    if (already.has(credit.id)) continue;
    if (alreadyBackfilled(credit.meta, credit.id)) continue;
    const pool = pools.get(credit.subject) ?? [];
    if (!matchSpend(credit.at, credit.kind, pool)) unmatched.push(credit);
  }

  let anthropic: BackfillResult["anthropic"] = "skipped";
  let minutes: AnthropicMinute[] | null = null;
  if (useAnthropic && unmatched.length) {
    const times = unmatched.map((c) => new Date(c.at).getTime());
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

  const runs = indexRuns(projects);
  const rows: BackfillInsert[] = [];
  for (let i = 0; i < unmatched.length; i++) {
    const credit = unmatched[i]!;
    const fromApi = anthropicForCredit(credit.at, minutes);
    const est = fromApi ?? estimateForKind(credit.kind);
    const source = fromApi ? ("anthropic-usage" as const) : ("credit-estimate" as const);
    const artefact = artefactForCredit(credit.subject, credit.kind, credit.at, runs);
    const milli = Math.max(1, Math.round(Math.max(est.usd, 0) * 1000));
    // Stagger within the match window so simultaneous map credits each get a row.
    const at = new Date(new Date(credit.at).getTime() + 2_000 + i * 15).toISOString();
    const meta: BackfillInsert["meta"] = {
      model: est.model,
      input_tokens: est.usage.input_tokens ?? 0,
      output_tokens: est.usage.output_tokens ?? 0,
      cache_creation_input_tokens: est.usage.cache_creation_input_tokens ?? 0,
      cache_read_input_tokens: est.usage.cache_read_input_tokens ?? 0,
      backfill: true,
      backfill_source: source,
      credit_event_id: credit.id,
    };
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
      if (error) throw new Error(error.message || `Couldn't insert spend for credit ${row.creditId}`);
      inserted += 1;
    }
  }

  return {
    scanned: aiCredits.length,
    unmatched: unmatched.length,
    inserted: dryRun ? 0 : inserted,
    skipped: aiCredits.length - unmatched.length,
    anthropic,
    rows,
  };
}
