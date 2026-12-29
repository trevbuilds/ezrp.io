/**
 * Shared programme deep-link helpers. Selection (scenario, section, artefact)
 * lives in the address bar so back/forward and share keep context.
 */

/** Trim a string search value; empty → undefined. */
export function optSearchStr(
  search: Record<string, unknown>,
  key: string,
): string | undefined {
  const v = search[key];
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

/** Plan / Deliver section ids used in `?section=`. */
export const PLAN_SECTIONS = [
  "milestones",
  "workstreams",
  "analysis",
  "decisions",
  "dependencies",
  "risks",
  "resources",
  "cutover",
  "tasks",
] as const;

export type PlanSectionId = (typeof PLAN_SECTIONS)[number];

export function optPlanSection(
  search: Record<string, unknown>,
): PlanSectionId | undefined {
  const v = optSearchStr(search, "section");
  return v && (PLAN_SECTIONS as readonly string[]).includes(v)
    ? (v as PlanSectionId)
    : undefined;
}

/** Design page tabs (were hashes; now also `?tab=`). */
export const DESIGN_TABS = ["bp", "ctx", "ig", "dm", "rp"] as const;
export type DesignTabId = (typeof DESIGN_TABS)[number];

export function optDesignTab(
  search: Record<string, unknown>,
): DesignTabId | undefined {
  const v = optSearchStr(search, "tab");
  return v && (DESIGN_TABS as readonly string[]).includes(v)
    ? (v as DesignTabId)
    : undefined;
}

export function optConnectView(
  search: Record<string, unknown>,
): "visual" | "detail" | undefined {
  const v = optSearchStr(search, "view");
  return v === "visual" || v === "detail" ? v : undefined;
}

/** Merge known keys onto a search object, dropping empties. */
export function withSearch(
  base: Record<string, string | undefined>,
  patch: Record<string, string | undefined | null>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(base)) {
    if (v) out[k] = v;
  }
  for (const [k, v] of Object.entries(patch)) {
    if (v == null || v === "") delete out[k];
    else out[k] = v;
  }
  return out;
}
