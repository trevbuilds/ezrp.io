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
