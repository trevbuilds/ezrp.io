/**
 * The one requirements list for a project. `requirements()` in selection.ts
 * gathers it from the maps, the scope, the Australian must-haves and what
 * people typed; this adds who owns and agreed each one, and where each is met:
 * the scope lines, the design decisions and the test scenarios.
 */
import { designDecisions, decisionKey, type TestScenario } from "./phase2";
import { included, requirements, type Requirement } from "./selection";
import { getSession, setSession, type Session } from "./session";

export type RequirementTrack = {
  /** The role or person who answers for it. */
  owner?: string;
  note?: string;
  /** Who agreed it, when, and the words they agreed to. */
  agreed?: { by: string; at: string; text: string };
};

export const REQUIREMENT_STATES = ["open", "agreed", "changed", "out"] as const;
export type RequirementState = (typeof REQUIREMENT_STATES)[number];
export const requirementStateLabel: Record<RequirementState, string> = {
  open: "To agree",
  agreed: "Agreed",
  changed: "Changed since agreed",
  out: "Left out",
};

/** Scenarios made before the register quoted "map/id"; the register's own id is "notes:map:id". */
export const registerId = (id: string) =>
  /^(scope|notes|au|own):/.test(id) ? id : `notes:${id.replace("/", ":")}`;

export type Traced = Requirement & {
  track: RequirementTrack;
  status: RequirementState;
  /** Scope lines drawn from the same steps. */
  scope: { id: string; text: string }[];
  /** Design decisions about the same steps, and whether each is made. */
  design: { question: string; made: boolean }[];
  tests: TestScenario[];
};

/** The whole list with where each requirement is met. */
export function tracedRequirements(s: Session): Traced[] {
  const track = s.requirementTrack ?? {};
  const out = new Set(s.modulesOut ?? []);
  const lines = (s.scope.data?.lines ?? []).filter((l) => l?.id && l.text && !out.has(l.module));
  const decisions = designDecisions(s).map(({ stream, d }) => ({
    d,
    made: !!s.decisionChoice?.[decisionKey(stream, d)],
  }));
  const tests = new Map<string, TestScenario[]>();
  for (const t of s.tests.data?.scenarios ?? [])
    for (const id of new Set((t?.requirements ?? []).map(registerId)))
      tests.set(id, [...(tests.get(id) ?? []), t]);
  const meets = (r: Requirement, map: string | undefined, steps: string[] | undefined) =>
    !!r.map && r.map === map && !!steps?.some((n) => r.steps?.includes(n));
  return requirements(s).map((r) => {
    const t = track[r.id] ?? {};
    return {
      ...r,
      track: t,
      status:
        r.priority === "out"
          ? "out"
          : !t.agreed
            ? "open"
            : t.agreed.text === r.statement
              ? "agreed"
              : "changed",
      scope: lines
        .filter((l) => r.id === `scope:${l.id}` || meets(r, l.map, l.steps))
        .map((l) => ({ id: l.id, text: l.text })),
      design: decisions
        .filter(({ d }) => meets(r, d.map, d.steps))
        .map(({ d, made }) => ({ question: d.question, made })),
      tests: tests.get(r.id) ?? [],
    };
  });
}

/** What the tests have to prove: every requirement that is in, in its current words. */
export const requirementsToTest = (s: Session) =>
  included(requirements(s)).map((r) => ({ id: r.id, text: r.statement }));

/**
 * What people changed by hand, so later steps follow it. Empty when nobody
 * has, and wording the AI drafted that no one has checked doesn't count.
 */
export function digestRequirementChanges(s: Session): string {
  const c = s.selection;
  if (!c) return "";
  const picked = c.priority ?? {};
  return requirements(s)
    .flatMap((r) => {
      if (r.priority === "out")
        return picked[r.id] === "out" ? [`- LEFT OUT ${r.id}: ${r.text}`] : [];
      if (r.origin === "own") return [`- ADDED ${r.id}: ${r.statement}`];
      return r.state !== "draft" && r.statement !== r.text
        ? [`- REWORDED ${r.id}: ${r.statement}`]
        : [];
    })
    .join("\n");
}

export function setRequirementTrack(id: string, patch: Partial<RequirementTrack>) {
  setSession((cur) => ({
    requirementTrack: {
      ...cur.requirementTrack,
      [id]: { ...cur.requirementTrack?.[id], ...patch },
    },
  }));
}

/** Records that someone agreed these requirements as worded now. */
export function agreeRequirements(list: Requirement[], by: string) {
  const at = new Date().toISOString();
  setSession((cur) => ({
    requirementTrack: {
      ...cur.requirementTrack,
      ...Object.fromEntries(
        list.map((r) => [
          r.id,
          { ...cur.requirementTrack?.[r.id], agreed: { by, at, text: r.statement } },
        ]),
      ),
    },
  }));
}

export function unagreeRequirement(id: string) {
  setSession((cur) => {
    const { agreed: _was, ...rest } = cur.requirementTrack?.[id] ?? {};
    return { requirementTrack: { ...cur.requirementTrack, [id]: rest } };
  });
}

export function requirementCounts(list = tracedRequirements(getSession())) {
  const live = list.filter((r) => r.status !== "out");
  return {
    all: live.length,
    open: live.filter((r) => r.status === "open").length,
    changed: live.filter((r) => r.status === "changed").length,
    agreed: live.filter((r) => r.status === "agreed").length,
    untested: live.filter((r) => !r.tests.length).length,
    out: list.length - live.length,
  };
}
