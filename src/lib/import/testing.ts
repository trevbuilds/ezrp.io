/**
 * Running the test scenarios: each run and its result, the defects a failure
 * opens, and the sign-off for each process once its scenarios have passed.
 */
import { logActivity } from "./activity";
import { addRow, paperOf, rowsOf, setRow, val, type Row } from "./papers";
import type { TestScenario } from "./phase2";
import { getSession, setSession, type Session } from "./session";

export const RESULTS = [
  ["pass", "Passed"],
  ["fail", "Failed"],
  ["blocked", "Blocked"],
] as const;
export type Result = (typeof RESULTS)[number][0];
export const resultLabel = Object.fromEntries(RESULTS) as Record<Result, string>;

export type TestRun = {
  id: string;
  at: string;
  by: string;
  result: Result;
  /** The round of testing it belongs to, as the team names it. */
  cycle: string;
  notes: string;
  /** The defect it opened or was raised against. */
  defect?: string;
};
/** A process owner's word, with the results it was given on. */
export type SignOff = { by: string; at: string; passed: number; of: number; note?: string };
export type Testing = {
  cycle?: string;
  runs?: Record<string, TestRun[]>;
  /** By map id, or "" for scenarios drawn from the scope. */
  signoff?: Record<string, SignOff>;
};

export const runsOf = (s: Session, id: string): TestRun[] => s.testing?.runs?.[id] ?? [];
export const latest = (s: Session, id: string): TestRun | undefined => runsOf(s, id).at(-1);
export const cycleOf = (s: Session) => s.testing?.cycle ?? "Cycle 1";

const OPEN = new Set(["", "open", "fixing", "retest"]);
export const openDefects = (s: Session): Row[] =>
  rowsOf(paperOf(s, "defects").data, "defects").filter((d) => OPEN.has(val(d, "state")));
export const defectsFor = (s: Session, scenario: string): Row[] =>
  openDefects(s).filter((d) => val(d, "scenario").trim() === scenario);

export type TestTally = {
  of: number;
  passed: number;
  failed: number;
  blocked: number;
  notRun: number;
};
export function testTally(s: Session, list: TestScenario[]): TestTally {
  const n = (r: Result) => list.filter((t) => latest(s, t.id)?.result === r).length;
  const [passed, failed, blocked] = [n("pass"), n("fail"), n("blocked")];
  return {
    of: list.length,
    passed,
    failed,
    blocked,
    notRun: list.length - passed - failed - blocked,
  };
}

/** True when results or scenarios have moved since the process was signed off. */
export const signOffStale = (o: SignOff, t: TestTally) => o.passed !== t.passed || o.of !== t.of;

const write = (f: (t: Testing) => Testing) =>
  setSession((cur) => ({ testing: f(cur.testing ?? {}) }));

export const setCycle = (cycle: string) => write((t) => ({ ...t, cycle }));

/**
 * Records one run. A failure opens a defect unless the scenario already has
 * one, and a pass closes the defects the scenario was waiting on.
 */
export function recordRun(
  scenario: Pick<TestScenario, "id" | "title">,
  run: { result: Result; by: string; notes: string },
) {
  const s = getSession();
  const waiting = defectsFor(s, scenario.id);
  const date = new Date().toISOString();
  let defect = waiting[0]?.id;
  if (run.result === "fail" && !defect)
    defect = addRow("defects", "defects", {
      what: run.notes || `Failed: ${scenario.title}`,
      scenario: scenario.id,
      state: "open",
      detail: run.notes,
    });
  if (run.result === "fail")
    for (const d of waiting) setRow("defects", "defects", d.id, { state: "open" });
  if (run.result === "pass")
    for (const d of waiting)
      setRow("defects", "defects", d.id, {
        state: "closed",
        notes: [val(d, "notes"), `Passed again ${date.slice(0, 10)}, run by ${run.by}`]
          .filter(Boolean)
          .join("\n"),
      });
  write((t) => ({
    ...t,
    runs: {
      ...t.runs,
      [scenario.id]: [
        ...(t.runs?.[scenario.id] ?? []),
        {
          id: crypto.randomUUID(),
          at: date,
          cycle: cycleOf(s),
          ...run,
          ...(defect ? { defect } : {}),
        },
      ],
    },
  }));
  logActivity(
    "row-edited",
    "Plan",
    `${run.by} recorded ${scenario.id} as ${resultLabel[run.result].toLowerCase()}`,
  );
}

/** Takes back the last run, for a slip. Defects it touched are left for a person to settle. */
export function undoRun(scenario: string) {
  write((t) => ({
    ...t,
    runs: { ...t.runs, [scenario]: (t.runs?.[scenario] ?? []).slice(0, -1) },
  }));
  logActivity("row-edited", "Plan", `Took back the last result for ${scenario}`);
}

export function signOff(map: string, name: string, by: string, tally: TestTally, note = "") {
  write((t) => ({
    ...t,
    signoff: {
      ...t.signoff,
      [map]: {
        by,
        at: new Date().toISOString(),
        passed: tally.passed,
        of: tally.of,
        ...(note ? { note } : {}),
      },
    },
  }));
  logActivity(
    "row-edited",
    "Plan",
    `${by} signed off testing for ${name}, ${tally.passed} of ${tally.of} passed`,
  );
}

export function takeBackSignOff(map: string, name: string) {
  write((t) => {
    const { [map]: _was, ...rest } = t.signoff ?? {};
    return { ...t, signoff: rest };
  });
  logActivity("row-edited", "Plan", `Took back the testing sign-off for ${name}`);
}
