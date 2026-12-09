import type { Session } from "@/lib/import/session";

export const STAGES = ["Map", "Scope", "Plan", "Deliver", "Benefit"] as const;
export type PortfolioStage = (typeof STAGES)[number];

type HomePath = "/map" | "/scope" | "/plan" | "/deliver" | "/benefit";

const STAGE_PATH: Record<PortfolioStage, HomePath> = {
  Map: "/map",
  Scope: "/scope",
  Plan: "/plan",
  Deliver: "/deliver",
  Benefit: "/benefit",
};

/**
 * Furthest stage with real work, for the portfolio column.
 * The list query does not include maps, so this does not require a done run.
 * Opening a project still uses `continuePath` on the full session.
 */
export function portfolioStage(data: Partial<Session>): PortfolioStage {
  if (data.benefits?.data || (data.benefitTrack && Object.keys(data.benefitTrack).length > 0)) {
    return "Benefit";
  }
  const tracker = data.tracker;
  if (
    tracker &&
    (Object.keys(tracker.tasks ?? {}).length > 0 || Object.keys(tracker.risks ?? {}).length > 0)
  ) {
    return "Deliver";
  }
  if (data.plan?.data) return "Plan";
  if (data.scope?.data) return "Scope";
  return "Map";
}

export function portfolioPath(stage: PortfolioStage): HomePath {
  return STAGE_PATH[stage];
}

/** Furthest stage with real work, so Continue lands where they left off. */
export function continuePath(data: Partial<Session>): HomePath {
  const maps = (data.runs ?? []).some((r) => r.status === "done");
  if (!maps) return "/map";
  return portfolioPath(portfolioStage(data));
}
