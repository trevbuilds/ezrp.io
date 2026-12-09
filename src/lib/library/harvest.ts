/**
 * Shared harvest types for admin UI (safe to import from routes).
 * Server logic lives in harvest.server.ts.
 */

import type { HarvestPackId } from "@/content/packs";
import type { HarvestFacet, HarvestSeedKind } from "@/content/harvest-seeds";

export type HarvestSeedRow = {
  id: string;
  pack: HarvestPackId;
  kind: HarvestSeedKind;
  value: string;
  label: string;
  facet: HarvestFacet;
  enabled: boolean;
  created_at: string;
  /** Distinct content versions recorded for this seed (0 if never harvested). */
  version_count: number;
  /** Most recent harvest timestamp for this seed, if any. */
  last_fetched_at: string | null;
  /** Latest version flagged as a content change vs the prior snapshot. */
  latest_changed: boolean;
  /** Latest harvest status for the seed's most recent version. */
  latest_status: "ok" | "paywall" | "error" | "skipped" | null;
};

export type HarvestVersionRow = {
  id: string;
  seed_id: string;
  page_id: string;
  version: number;
  url: string;
  title: string;
  raw_text: string;
  content_hash: string;
  status: "ok" | "paywall" | "error" | "skipped";
  http_status: number | null;
  error: string | null;
  changed: boolean;
  fetched_at: string;
};

export type HarvestItemRow = {
  id: string;
  pack: HarvestPackId;
  seed_id: string | null;
  page_id: string;
  proposed_slug: string | null;
  proposed_topic: string;
  proposed_intro: string;
  proposed_body: string;
  citation_url: string;
  citation_title: string;
  source: "web";
  status: "pending" | "accepted" | "rejected";
  reject_reason: string | null;
  wiki_def_null: boolean;
  classifier_note: string;
  model_passes: number;
  classified_at: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  page_title?: string;
  page_status?: string;
};

export type HarvestBudget = {
  weeklyUsd: number;
  spentUsd: number;
  remainingUsd: number;
  capUsd: number;
};

export type HarvestRunSummary = {
  fetched: number;
  cached: number;
  paywalled: number;
  errors: number;
  classified: number;
  queued: number;
  updated: number;
  skippedBudget: boolean;
  skipped: string[];
  budget: HarvestBudget;
};

/** Page furniture that is never practice content. Matched case-insensitively. */
const BOILERPLATE: RegExp[] = [
  /skip to (main )?content/gi,
  /upgrade to microsoft edge[^.]*\./gi,
  /take advantage of the latest features[^.]*\./gi,
  /this browser is no longer supported\.?/gi,
  /download microsoft edge/gi,
  /more info about internet explorer and microsoft edge/gi,
  /ask learn/gi,
  /focus mode/gi,
  /access to this page requires authorization[^.]*\./gi,
  /you can try (signing in|changing directories)\.?/gi,
  /in this article/gi,
  /table of contents/gi,
  /(was this page helpful\??|yes no|provide product feedback)/gi,
  /(accept (all )?cookies|cookie (settings|preferences|policy)|we use cookies[^.]*\.)/gi,
  /(share via|copy markdown|print)\b/gi,
  /(sign in|log in|subscribe|newsletter)\b(?= [A-Z])/g,
  /©\s?\d{4}[^.]*\./g,
  /(your privacy choices|consumer health privacy|terms of use|trademarks|manage cookies|previous versions|contribute|sitemap|microsoft store|contact us|careers|about us)\b/gi,
  /\[\[followed\]\][\s\S]*?\[\[\/followed\]\]/g,
  /https?:\/\/\S+/g,
];

const FOLLOWED_RE = /\[\[followed\]\]\n([\s\S]*?)\n\[\[\/followed\]\]/;

/** Pages that were followed from the landing page, parsed from the stored text. */
export function followedPages(raw: string): { url: string; title: string }[] {
  const m = raw.match(FOLLOWED_RE);
  if (!m?.[1]) return [];
  return m[1]
    .split("\n")
    .map((line) => {
      const [url, ...rest] = line.split(" | ");
      return { url: (url ?? "").trim(), title: rest.join(" | ").trim() };
    })
    .filter((f) => f.url.startsWith("http"));
}

/**
 * Turn a stored page dump into collected context: boilerplate removed, split into
 * short readable points. Deterministic, no AI. Raw text stays available separately.
 */
export function collectContext(raw: string, max = 40): string[] {
  let text = raw;
  for (const re of BOILERPLATE) text = text.replace(re, " ");
  const parts = text
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z0-9])/)
    .map((x) => x.replace(/\s+/g, " ").trim())
    .filter((x) => x.length >= 40 && /[a-z]/.test(x))
    .filter((x) => x.split(" ").length >= 6);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of parts) {
    const key = part.toLowerCase().slice(0, 80);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(part.length > 400 ? `${part.slice(0, 397)}…` : part);
    if (out.length >= max) break;
  }
  return out;
}
