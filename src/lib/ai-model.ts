/**
 * Which model each AI call runs on, and what a call costs us.
 *
 * Everything runs on Sonnet 5.5 (Trev, 2026-12-08: keep Sonnet for quality).
 * AI_MODEL_MAP (outlines and maps) and AI_MODEL (everything else) can move
 * work to another model without a code change; add its price to PRICES.
 *
 * Read on the server only (inside handlers), where process.env is set.
 */

export const SONNET = "claude-sonnet-5-5";

const env = (name: string) => {
  const value = typeof process === "undefined" ? undefined : process.env[name];
  return value && value.trim() ? value.trim() : undefined;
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

export type Usage = {
  input_tokens?: number;
  cache_creation_input_tokens?: number;
  cache_read_input_tokens?: number;
  output_tokens?: number;
  server_tool_use?: { web_search_requests?: number };
};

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

/** What a call cost in US dollars. Unknown models are priced as Opus, to err high. */
export function costUsd(model: string, usage: Usage | null): number {
  if (!usage) return 0;
  const [inp, write, read, out] = PRICES[model] ?? PRICES["claude-opus-5-5"]!;
  const searches = usage.server_tool_use?.web_search_requests ?? 0;
  return (
    ((usage.input_tokens ?? 0) * inp +
      (usage.cache_creation_input_tokens ?? 0) * write +
      (usage.cache_read_input_tokens ?? 0) * read +
      (usage.output_tokens ?? 0) * out) /
      1_000_000 +
    searches * 0.01
  );
}
