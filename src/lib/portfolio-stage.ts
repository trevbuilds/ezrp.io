import type { Session } from "@/lib/import/session";

export const STAGES = ["Map", "Scope", "Plan", "Deliver", "Benefit"] as const;
/** A response to a buyer's request has no stages: it is a project of its own kind. */
export type PortfolioStage = (typeof STAGES)[number] | "Response";

type HomePath =
  "/app/respond" | "/app/map" | "/app/scope" | "/app/plan" | "/app/deliver" | "/app/benefit";

const STAGE_PATH: Record<PortfolioStage, HomePath> = {
  Map: "/app/map",
  Scope: "/app/scope",
  Plan: "/app/plan",
  Deliver: "/app/deliver",
  Benefit: "/app/benefit",
  Response: "/app/respond",
};

function phaseOn(phase: { data?: unknown; status?: string } | null | undefined): boolean {
  if (!phase) return false;
  if (phase.status === "done" || phase.status === "working") return true;
  return phase.data != null;
}

/**
 * Furthest stage with real work, for the portfolio column and for Continue.
 * The list query does not include maps. A done or in-progress scope, plan,
 * delivery tracker or benefit reading is enough; Map is only the fallback.
 */
export function portfolioStage(data: Partial<Session>): PortfolioStage {
  if (data.response) return "Response";
  // The register is drafted in Plan, so only a reading taken shows benefits being tracked.
  if (Object.values(data.benefitTrack ?? {}).some((t) => t?.readings?.length)) return "Benefit";
  const tracker = data.tracker;
  if (
    tracker &&
    (Object.keys(tracker.tasks ?? {}).length > 0 || Object.keys(tracker.risks ?? {}).length > 0)
  ) {
    return "Deliver";
  }
  if (phaseOn(data.plan) || phaseOn(data.benefits)) return "Plan";
  if (phaseOn(data.scope)) return "Scope";
  return "Map";
}

export function portfolioPath(stage: PortfolioStage): HomePath {
  return STAGE_PATH[stage];
}

/** Where opening a project lands. */
export const openPath = (data: Partial<Session>): HomePath =>
  data.response ? "/app/respond" : "/app/map";

/** Same stage the row shows, so Continue lands on that stage. */
export function continuePath(data: Partial<Session>): HomePath {
  return portfolioPath(portfolioStage(data));
}
