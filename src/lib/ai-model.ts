/**
 * Which model each AI call runs on, and what a call costs us.
 *
 * Defaults keep Sonnet 5.5 for quality work and Haiku for cheap passes.
 * Admins can set strategy to Auto (cost/quality by task) or Manual (pick a
 * model per task) via /admin/models; that lives in site_settings.ai_models.
 * Env still works as a fallback when no DB row is set:
 *
 *   AI_MODEL_MAP    — outlines and maps
 *   AI_MODEL_HARVEST — harvest classify / query resolve
 *   AI_MODEL        — everything else
 *
 * Vendor list prices are USD per million tokens. Admin UI converts to A$ via
 * ADMIN_USD_TO_AUD (default 1.55). Override rates with env — same names for
 * every model unless a model-specific override exists:
 *
 *   ADMIN_CLAUDE_INPUT_USD_PER_MTOK
 *   ADMIN_CLAUDE_CACHE_WRITE_USD_PER_MTOK
 *   ADMIN_CLAUDE_CACHE_READ_USD_PER_MTOK
 *   ADMIN_CLAUDE_OUTPUT_USD_PER_MTOK
 *   ADMIN_CLAUDE_WEB_SEARCH_USD
 *   ADMIN_USD_TO_AUD          (USD→AUD for admin display; default 1.55)
 *
 * Model-specific overrides (optional): ADMIN_CLAUDE_<MODEL>_INPUT_USD_PER_MTOK
 * where <MODEL> is the id with non-alphanumerics turned into underscores and
 * uppercased (e.g. claude-sonnet-5-5 → CLAUDE_SONNET_5_5).
 *
 * Metering stays in USD; the admin UI always converts to A$.
 * Read on the server only (inside handlers), where process.env is set.
 */

export const SONNET = "claude-sonnet-5-5";
export const HAIKU = "claude-haiku-5-5";
export const OPUS = "claude-opus-5-5";

/** Catalogue of Claude models the admin / user can pick. */
export const AVAILABLE_MODELS = [HAIKU, SONNET, OPUS] as const;
export type AvailableModel = (typeof AVAILABLE_MODELS)[number];

/** Cool brand names on the product surface (API ids stay Claude). */
export const MODEL_BRANDS: Record<
  AvailableModel,
  { brand: string; blurb: string }
> = {
  [HAIKU]: { brand: "Zippy", blurb: "Fast and thrifty" },
  [SONNET]: { brand: "Keen", blurb: "Sharp everyday quality" },
  [OPUS]: { brand: "Forge", blurb: "Strongest reasoning" },
};

export type ModelChoice = "auto" | AvailableModel;

export function brandForModel(id: string): string {
  if (id === "auto") return "Auto";
  const hit = MODEL_BRANDS[id as AvailableModel];
  return hit?.brand ?? id;
}

export function isAvailableModel(value: string): value is AvailableModel {
  return (AVAILABLE_MODELS as readonly string[]).includes(value);
}

export function isModelChoice(value: string): value is ModelChoice {
  return value === "auto" || isAvailableModel(value);
}

/** Task kinds that can have their own model pick. */
export const AI_TASK_TYPES = [
  "default",
  "map",
  "outline",
  "harvest",
  "chat",
  "read-file",
  "org",
  "scope",
  "gotchas",
  "plan",
  "connects",
  "blueprint",
  "benefits",
  "lessons",
] as const;
export type AiTaskType = (typeof AI_TASK_TYPES)[number];

export type AiModelStrategy = "auto" | "manual";

export type AiModelConfig = {
  strategy: AiModelStrategy;
  /** Used when strategy is manual. Missing keys fall through to default, then Auto. */
  byTask: Partial<Record<AiTaskType, AvailableModel>>;
  updatedAt: string | null;
  source: "db" | "env" | "default";
};

const AI_MODELS_KEY = "ai_models";
const CACHE_MS = 30_000;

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

/** Auto mode: cheap models for classification/extraction, Sonnet for quality work. */
export function autoModelFor(mode: string): AvailableModel {
  if (mode === "harvest" || mode === "org" || mode === "read-file") return HAIKU;
  if (mode === "chat") return HAIKU;
  // Maps, outlines, plans and the rest of the journey stay on Sonnet for quality.
  return SONNET;
}

function envModelFor(mode: string): string | undefined {
  if (mode === "outline" || mode === "map") return env("AI_MODEL_MAP") ?? env("AI_MODEL");
  if (mode === "harvest") return env("AI_MODEL_HARVEST") ?? env("AI_MODEL");
  return env("AI_MODEL");
}

/**
 * Sync resolution from env / Auto only. Prefer `resolveModel` in handlers so
 * the admin DB setting is respected.
 */
export function modelFor(mode: string): string {
  return envModelFor(mode) ?? autoModelFor(mode);
}

function taskKey(mode: string): AiTaskType {
  return (AI_TASK_TYPES as readonly string[]).includes(mode)
    ? (mode as AiTaskType)
    : "default";
}

export function effectiveModel(config: AiModelConfig, mode: string): string {
  const envPick = envModelFor(mode);
  // Env still wins so ops can hot-fix without touching the DB.
  if (envPick) return envPick;

  if (config.strategy === "auto") return autoModelFor(mode);

  const key = taskKey(mode);
  const picked = config.byTask[key] ?? config.byTask.default;
  if (picked && isAvailableModel(picked)) return picked;
  return autoModelFor(mode);
}

function defaultConfig(): AiModelConfig {
  return {
    strategy: "auto",
    byTask: {},
    updatedAt: null,
    source: "default",
  };
}

function parseConfig(raw: unknown, updatedAt: string | null, source: AiModelConfig["source"]): AiModelConfig {
  const base = defaultConfig();
  base.updatedAt = updatedAt;
  base.source = source;
  if (!raw || typeof raw !== "object") return base;
  const o = raw as Record<string, unknown>;
  if (o["strategy"] === "manual" || o["strategy"] === "auto") {
    base.strategy = o["strategy"];
  }
  const byTask = o["byTask"];
  if (byTask && typeof byTask === "object") {
    for (const [k, v] of Object.entries(byTask as Record<string, unknown>)) {
      if ((AI_TASK_TYPES as readonly string[]).includes(k) && typeof v === "string" && isAvailableModel(v)) {
        base.byTask[k as AiTaskType] = v;
      }
    }
  }
  return base;
}

type Cache = { at: number; config: AiModelConfig };
let cache: Cache | null = null;

export function clearAiModelConfigCache() {
  cache = null;
}

/** Load persisted admin model config (DB), falling back to Auto defaults. */
export async function loadAiModelConfig(): Promise<AiModelConfig> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.config;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("site_settings" as never)
      .select("value, updated_at")
      .eq("key", AI_MODELS_KEY)
      .maybeSingle();
    if (error) {
      // Table may not exist yet; fall through to defaults / env.
      console.warn("ai model config load failed", error.message);
      const cfg = defaultConfig();
      cache = { at: Date.now(), config: cfg };
      return cfg;
    }
    const row = data as { value?: unknown; updated_at?: string } | null;
    const cfg = row
      ? parseConfig(row.value, row.updated_at ?? null, "db")
      : defaultConfig();
    cache = { at: Date.now(), config: cfg };
    return cfg;
  } catch (err) {
    console.warn("ai model config load error", err);
    const cfg = defaultConfig();
    cache = { at: Date.now(), config: cfg };
    return cfg;
  }
}

/** Persist admin model config. */
export async function saveAiModelConfig(input: {
  strategy: AiModelStrategy;
  byTask: Partial<Record<AiTaskType, AvailableModel>>;
}): Promise<AiModelConfig> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const value = {
    strategy: input.strategy,
    byTask: input.byTask,
  };
  const { data, error } = await supabaseAdmin
    .from("site_settings" as never)
    .upsert(
      {
        key: AI_MODELS_KEY,
        value,
        updated_at: new Date().toISOString(),
      } as never,
      { onConflict: "key" },
    )
    .select("value, updated_at")
    .maybeSingle();
  if (error) throw new Error("Couldn't save model settings.");
  const row = data as { value?: unknown; updated_at?: string } | null;
  const cfg = parseConfig(row?.value ?? value, row?.updated_at ?? new Date().toISOString(), "db");
  cache = { at: Date.now(), config: cfg };
  return cfg;
}

async function loadUserModelChoice(userId: string): Promise<ModelChoice | null> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
    if (error || !data.user) return null;
    const raw = (data.user.user_metadata?.["ezrp_prefs"] ?? {}) as { aiModel?: string };
    if (typeof raw.aiModel === "string" && isModelChoice(raw.aiModel)) return raw.aiModel;
    return null;
  } catch {
    return null;
  }
}

/**
 * Model for one call.
 * Priority: env override → user preference (if not Auto) → site admin config → built-in Auto.
 */
export async function resolveModel(
  mode: string,
  opts?: { userId?: string | null },
): Promise<string> {
  const envPick = envModelFor(mode);
  if (envPick) return envPick;

  if (opts?.userId) {
    const choice = await loadUserModelChoice(opts.userId);
    if (choice && choice !== "auto") return choice;
  }

  const config = await loadAiModelConfig();
  // Skip env inside effectiveModel — already checked.
  if (config.strategy === "auto") return autoModelFor(mode);
  const key = taskKey(mode);
  const picked = config.byTask[key] ?? config.byTask.default;
  if (picked && isAvailableModel(picked)) return picked;
  return autoModelFor(mode);
}

/**
 * US dollars per million tokens: input, cache write (5 min), cache read, output.
 * Keys are live Anthropic API ids (Sonnet/Opus/Haiku 5.5). Aliases cover older
 * env overrides and Console-billed snapshots so admin rates stay accurate.
 */
const PRICES: Record<string, [number, number, number, number]> = {
  [SONNET]: [2, 2.5, 0.1, 10],
  [HAIKU]: [0.1, 0.125, 0.01, 0.5],
  [OPUS]: [4, 5, 0.2, 20],
  // Previous-generation aliases (still billed if env/AI_MODEL points at them).
  "claude-haiku-4-5": [1, 1.25, 0.1, 5],
  "claude-haiku-4-5-20251001": [1, 1.25, 0.1, 5],
  "claude-sonnet-4-5": [3, 3.75, 0.3, 15],
  "claude-sonnet-4-5-20250929": [3, 3.75, 0.3, 15],
  "claude-opus-4-5": [5, 6.25, 0.5, 25],
  "claude-opus-4-1": [15, 18.75, 1.5, 75],
  // Retired 3.5 ids — keep priced so a stale env override still meters.
  "claude-3-5-haiku-latest": [0.8, 1, 0.08, 4],
  "claude-3-5-haiku-20241022": [0.8, 1, 0.08, 4],
  "claude-3-5-sonnet-latest": [3, 3.75, 0.3, 15],
  "claude-3-5-sonnet-20241022": [3, 3.75, 0.3, 15],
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
  /** Always > 0 — admin UI shows A$ only. */
  usdToAud: number;
  envKeys: string[];
};

function modelEnvKey(model: string): string {
  return model.replace(/[^a-zA-Z0-9]+/g, "_").toUpperCase();
}

/** Resolved rates for one model: env overrides, else list-price defaults. */
export function ratesFor(model: string): ClaudeRates {
  const defaults = PRICES[model] ?? PRICES[OPUS]!;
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

/** Rate table the admin UI shows; usdToAud always set so displays stay A$. */
export function adminMoneyRates(): AdminMoneyRates {
  // Catalogue first (Haiku/Sonnet/Opus 5.5), then any live env override not in that set.
  const models = AVAILABLE_MODELS.map((m) => ratesFor(m));
  const seen = new Set(models.map((m) => m.model));
  for (const mode of ["map", "harvest", "default"] as const) {
    const active = modelFor(mode === "default" ? "chat" : mode);
    if (!seen.has(active)) {
      models.push(ratesFor(active));
      seen.add(active);
    }
  }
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
