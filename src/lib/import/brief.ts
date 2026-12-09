/**
 * Lean programme brief lines that sit beside the generated task list:
 * milestones, dependencies, BA analysis/elicitation, and cutover/comms.
 * Persisted per scenario.
 *
 * Keep this module free of session/phase2 imports to avoid cycles.
 */

/** How a dependency is being addressed. */
export const DEP_STATUSES = ["Open", "Addressing", "Addressed"] as const;
export type DepStatus = (typeof DEP_STATUSES)[number];

export type BriefLine = {
  id: string;
  text: string;
  owner?: string;
  due?: string;
  note?: string;
  /** Deliver tracking — closed when the line is done. */
  done?: boolean;
  /** Dependencies: Open / Addressing / Addressed. */
  status?: DepStatus;
  /** Dependencies: plan task id that resolves this dependency. */
  taskId?: string;
};

export type PlanBrief = {
  milestones: BriefLine[];
  dependencies: BriefLine[];
  /**
   * BA initiation, planning and elicitation: workshops, RACI, personas,
   * requirements packs, assumptions reviews, change-impact follow-ups.
   */
  analysis: BriefLine[];
  /** Cutover weekend work, go/no-go, stakeholder and go-live communications. */
  cutover: BriefLine[];
};

export type BriefKey = keyof PlanBrief;

export const emptyBrief = (): PlanBrief => ({
  milestones: [],
  dependencies: [],
  analysis: [],
  cutover: [],
});

export function cleanBrief(raw: PlanBrief | null | undefined): PlanBrief {
  const b = raw ?? emptyBrief();
  return {
    milestones: (b.milestones ?? []).filter((x) => x?.id),
    dependencies: (b.dependencies ?? []).filter((x) => x?.id),
    analysis: (b.analysis ?? []).filter((x) => x?.id),
    cutover: (b.cutover ?? []).filter((x) => x?.id),
  };
}

export function newBriefId(prefix = "b"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
