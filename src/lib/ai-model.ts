/**
 * Which model each AI call runs on. Everything runs on Haiku 5.5 by default:
 * it's about twenty times cheaper than Sonnet 5.5 ($0.10 / $0.50 per million
 * tokens in / out, against $2 / $10), which is what lets a few dollars a day
 * serve real numbers of people.
 *
 * Two settings move work back to Sonnet without a code change:
 * - AI_MODEL_MAP: the model for outlines and maps (the hardest reading).
 * - AI_MODEL: the model for everything else.
 * If either moves to Sonnet, lower AI_DAILY_CALLS to match: the daily budget
 * counts calls, sized for Haiku.
 *
 * Read on the server only (inside handlers), where process.env is set.
 */

export const HAIKU = "claude-haiku-5-5";
export const SONNET = "claude-sonnet-5-5";

const env = (name: string) => {
  const value = typeof process === "undefined" ? undefined : process.env[name];
  return value && value.trim() ? value.trim() : undefined;
};

/** The model for one call, by the kind of work it does. */
export function modelFor(mode: string): string {
  if (mode === "outline" || mode === "map") return env("AI_MODEL_MAP") ?? env("AI_MODEL") ?? HAIKU;
  return env("AI_MODEL") ?? HAIKU;
}
