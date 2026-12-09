/**
 * Which model each AI call runs on, and what a call costs us.
 *
 * Everything runs on Sonnet 5.5 (Trev, 2026-12-08: keep Sonnet for quality).
 * AI_MODEL_MAP (outlines and maps) and AI_MODEL (everything else) can move
 * work to another model without a code change; add its price to PRICES.
 *
 * Claude list prices are USD per million tokens. Override with env — same
 * names for every model unless a model-specific override exists:
 *
 *   ADMIN_CLAUDE_INPUT_USD_PER_MTOK
 *   ADMIN_CLAUDE_CACHE_WRITE_USD_PER_MTOK
 *   ADMIN_CLAUDE_CACHE_READ_USD_PER_MTOK
 *   ADMIN_CLAUDE_OUTPUT_USD_PER_MTOK
 *   ADMIN_CLAUDE_WEB_SEARCH_USD
 *   ADMIN_USD_TO_AUD          (AUD per USD for admin UI; default 1.55)
 *
 * Model-specific overrides (optional): ADMIN_CLAUDE_<MODEL>_INPUT_USD_PER_MTOK
 * where <MODEL> is the id with non-alphanumerics turned into underscores and
 * uppercased (e.g. claude-sonnet-5-5 → CLAUDE_SONNET_5_5).
 *
 * Metering stays in USD; the admin UI always converts to A$.
 * Read on the server only (inside handlers), where process.env is set.
 */

export const SONNET = "claude-sonnet-5-5";

const env = (name: string) => {
  const value = typeof process === "undefined" ? undefined : process.env[name];
  return value && value.trim() ? value.trim() : undefined;
};

const envNumber = (name: string): number | undefined => {
  const raw = env(name);
  if (!raw) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
};

/** The model for one call, by the kind of work it does. */
export function modelFor(mode: string): string {
  if (mode === "outline" || mode === "map") return env("AI_MODEL_MAP") ?? env("AI_MODEL") ?? SONNET;
  // Harvest classify / query resolve: cheapest pass; one call max per page.
  if (mode === "harvest") return env("AI_MODEL_HARVEST") ?? "claude-haiku-5-5";
  return env("AI_MODEL") ?? SONNET;
}

/** US dollars per million tokens: input, cache write (5 min), cache read, output. */
const PRICES: Record<string, [number, number, number, number]> = {
  "claude-sonnet-5-5": [2, 2.5, 0.1, 10],
  "claude-haiku-5-5": [0.1, 0.125, 0.01, 0.5],
  "claude-opus-5-5": [4, 5, 0.2, 20],
};

const DEFAULT_WEB_SEARCH_USD = 0.01;

export type Usage = {
  input_tokens?: number;
  cache_creation_input_tokens?: number;
  cache_read_input_tokens?: number;
  output_tokens?: number;
  server_tool_use?: { web_search_requests?: number };
};

/** What we persist on usage_events.meta for Claude spend / credit rows. */
export type SpendMeta = {
  model?: string;
  input_tokens?: number;
  cache_creation_input_tokens?: number;
  cache_read_input_tokens?: number;
  output_tokens?: number;
  web_search_requests?: number;
  /** Client key so a redraw/retry of the same map does not charge app credits twice. */
  idempotency_key?: string;
  /** Saved project and process the call was for, when known. */
  project_id?: string;
  process_id?: string;
  process_name?: string;
};

export type ClaudeRates = {
  model: string;
  inputUsdPerMTok: number;
  cacheWriteUsdPerMTok: number;
  cacheReadUsdPerMTok: number;
  outputUsdPerMTok: number;
  webSearchUsd: number;
};

/** Default AUD per 1 USD when ADMIN_USD_TO_AUD is unset. */
export const DEFAULT_USD_TO_AUD = 1.55;

export type AdminMoneyRates = {
  models: ClaudeRates[];
  /** Always set — env override or DEFAULT_USD_TO_AUD. */
  usdToAud: number;
  envKeys: string[];
};

function modelEnvKey(model: string): string {
  return model.replace(/[^a-zA-Z0-9]+/g, "_").toUpperCase();
}

/** Resolved rates for one model: env overrides, else list-price defaults. */
export function ratesFor(model: string): ClaudeRates {
  const defaults = PRICES[model] ?? PRICES["claude-opus-5-5"]!;
  const tag = modelEnvKey(model);
  const pick = (globalName: string, modelName: string, fallback: number) =>
    envNumber(modelName) ?? envNumber(globalName) ?? fallback;
  return {
    model,
    inputUsdPerMTok: pick(
      "ADMIN_CLAUDE_INPUT_USD_PER_MTOK",
      `ADMIN_CLAUDE_${tag}_INPUT_USD_PER_MTOK`,
      defaults[0],
    ),
    cacheWriteUsdPerMTok: pick(
      "ADMIN_CLAUDE_CACHE_WRITE_USD_PER_MTOK",
      `ADMIN_CLAUDE_${tag}_CACHE_WRITE_USD_PER_MTOK`,
      defaults[1],
    ),
    cacheReadUsdPerMTok: pick(
      "ADMIN_CLAUDE_CACHE_READ_USD_PER_MTOK",
      `ADMIN_CLAUDE_${tag}_CACHE_READ_USD_PER_MTOK`,
      defaults[2],
    ),
    outputUsdPerMTok: pick(
      "ADMIN_CLAUDE_OUTPUT_USD_PER_MTOK",
      `ADMIN_CLAUDE_${tag}_OUTPUT_USD_PER_MTOK`,
      defaults[3],
    ),
    webSearchUsd: envNumber("ADMIN_CLAUDE_WEB_SEARCH_USD") ?? DEFAULT_WEB_SEARCH_USD,
  };
}

/** Rate table the admin UI shows, with AUD conversion always available. */
export function adminMoneyRates(): AdminMoneyRates {
  const models = Object.keys(PRICES).map((m) => ratesFor(m));
  const active = modelFor("map");
  if (!models.some((m) => m.model === active)) models.unshift(ratesFor(active));
  const fx = envNumber("ADMIN_USD_TO_AUD");
  return {
    models,
    usdToAud: fx != null && fx > 0 ? fx : DEFAULT_USD_TO_AUD,
    envKeys: [
      "ADMIN_CLAUDE_INPUT_USD_PER_MTOK",
      "ADMIN_CLAUDE_CACHE_WRITE_USD_PER_MTOK",
      "ADMIN_CLAUDE_CACHE_READ_USD_PER_MTOK",
      "ADMIN_CLAUDE_OUTPUT_USD_PER_MTOK",
      "ADMIN_CLAUDE_WEB_SEARCH_USD",
      "ADMIN_USD_TO_AUD",
    ],
  };
}

/** Merge usage seen across a stream: each field keeps its largest value. */
export function mergeUsage(a: Usage | null, b: Usage | null | undefined): Usage | null {
  if (!b) return a;
  if (!a) return { ...b };
  const out: Usage = { ...a };
  for (const k of [
    "input_tokens",
    "cache_creation_input_tokens",
    "cache_read_input_tokens",
    "output_tokens",
  ] as const) {
    out[k] = Math.max(a[k] ?? 0, b[k] ?? 0);
  }
  if (b.server_tool_use) out.server_tool_use = b.server_tool_use;
  return out;
}

export function usageToSpendMeta(model: string, usage: Usage | null | undefined): SpendMeta {
  const meta: SpendMeta = { model };
  if (!usage) return meta;
  if (usage.input_tokens != null) meta.input_tokens = usage.input_tokens;
  if (usage.cache_creation_input_tokens != null)
    meta.cache_creation_input_tokens = usage.cache_creation_input_tokens;
  if (usage.cache_read_input_tokens != null)
    meta.cache_read_input_tokens = usage.cache_read_input_tokens;
  if (usage.output_tokens != null) meta.output_tokens = usage.output_tokens;
  if (usage.server_tool_use?.web_search_requests != null)
    meta.web_search_requests = usage.server_tool_use.web_search_requests;
  return meta;
}

export function spendMetaHasTokens(meta: SpendMeta | null | undefined): boolean {
  if (!meta) return false;
  return (
    (meta.input_tokens ?? 0) > 0 ||
    (meta.cache_creation_input_tokens ?? 0) > 0 ||
    (meta.cache_read_input_tokens ?? 0) > 0 ||
    (meta.output_tokens ?? 0) > 0
  );
}

/** What a call cost in US dollars. Unknown models are priced as Opus, to err high. */
export function costUsd(model: string, usage: Usage | null): number {
  if (!usage) return 0;
  const r = ratesFor(model);
  const searches = usage.server_tool_use?.web_search_requests ?? 0;
  return (
    ((usage.input_tokens ?? 0) * r.inputUsdPerMTok +
      (usage.cache_creation_input_tokens ?? 0) * r.cacheWriteUsdPerMTok +
      (usage.cache_read_input_tokens ?? 0) * r.cacheReadUsdPerMTok +
      (usage.output_tokens ?? 0) * r.outputUsdPerMTok) /
      1_000_000 +
    searches * r.webSearchUsd
  );
}

/** Admin display cost: prefer tokens × current rates; else recorded milli-dollars. */
export function eventCostUsd(
  costMilli: number,
  meta: SpendMeta | null | undefined,
): { usd: number; source: "tokens" | "recorded" } {
  if (meta && spendMetaHasTokens(meta)) {
    const usage: Usage = {};
    if (meta.input_tokens != null) usage.input_tokens = meta.input_tokens;
    if (meta.cache_creation_input_tokens != null)
      usage.cache_creation_input_tokens = meta.cache_creation_input_tokens;
    if (meta.cache_read_input_tokens != null)
      usage.cache_read_input_tokens = meta.cache_read_input_tokens;
    if (meta.output_tokens != null) usage.output_tokens = meta.output_tokens;
    if (meta.web_search_requests != null)
      usage.server_tool_use = { web_search_requests: meta.web_search_requests };
    return { usd: costUsd(meta.model ?? SONNET, usage), source: "tokens" };
  }
  return { usd: costMilli / 1000, source: "recorded" };
}
