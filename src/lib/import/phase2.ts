/**
 * Scope, gotchas and plan: what the maps turn into.
 *
 * Each is one call to the mapping endpoint, streamed, built only from the
 * maps (never the raw notes again) so every scope line, gotcha and task can
 * point back to the step it came from.
 */

import { digestRequirementChanges, requirementsToTest } from "./requirements";
import { checkGotchaSources, dropSourceCheck, sourceCheckOf, sourceLine } from "./gotcha-sources";
import { asPains, asRequirements, drawable, numberSteps, type PartialMap } from "./process-map";
import { sameProject } from "./project-epoch";
import { followIds, steadyIds } from "./stable-ids";
import { flowOrder } from "./swimlane-layout";
import { getSession, setSession, type MapRun, type Session } from "./session";
import {
  fingerprint,
  generate,
  KEEP,
  logOutput,
  restoreVersion,
  stopEpoch,
  type Kept,
  type Version,
} from "./versions";
import type { Readme, SheetOut } from "@/lib/xlsx-write";

// ---------------------------------------------------------------- shapes

export const FITS = ["standard", "configure", "gap", "validate"] as const;
export type Fit = (typeof FITS)[number];
export const fitLabel: Record<Fit, string> = {
  standard: "Fits as standard",
  configure: "Needs configuring",
  gap: "Gap",
  validate: "Validate first",
};

export type ScopeLine = {
  id: string;
  module: string;
  text: string;
  map: string;
  steps: string[];
  fit: Fit;
  /** First-pass AI suggestion for what to do about the line. */
  todo: string;
  /** Practitioner action for this line — edited in the fit-and-gap table. */
  actions?: string;
  /** Free-text notes kept with the line. */
  comments?: string;
};
export type ScopeModule = { id: string; name: string; why: string };
export type Outside = { name: string; kind: "stays" | "undecided"; note: string };
export type Scope = {
  title: string;
  modules: ScopeModule[];
  lines: ScopeLine[];
  outside: Outside[];
};

/** Append-only log of fit-gap Actions / Comments (and fit) edits. */
export type ScopeNoteKind = "actions" | "comments" | "fit";
export type ScopeNoteEntry = {
  id: string;
  at: string;
  lineId: string;
  lineText: string;
  kind: ScopeNoteKind;
  /** New wording (or fit label). */
  text: string;
  /** Previous wording, when there was one. */
  prev?: string;
};
/** Cap for the durable actions+comments log (Versions history is much shorter). */
export const SCOPE_NOTES_KEEP = 200;

/** Stable plan-task id for a scope-line Action that feeds the actions register. */
export function scopeActionTaskId(lineId: string): string {
  return `sa-${lineId}`;
}

/** Recommended Actions wording: AI todo first, else a fit-based placeholder. */
export function recommendActions(line: Pick<ScopeLine, "fit" | "todo" | "text">): string {
  const todo = line.todo?.trim();
  if (todo) return todo;
  switch (line.fit) {
    case "standard":
      return `Confirm “${line.text}” runs as standard in the target system`;
    case "configure":
      return `Workshop and document the configuration rules for “${line.text}”`;
    case "gap":
      return `Decide buy / build / partner for “${line.text}”, with owner and date`;
    case "validate":
      return `Validate “${line.text}” with the process owner before design`;
    default:
      return "What you will do about this line";
  }
}

/** Recommended Comments placeholder by fit. */
export function recommendComments(line: Pick<ScopeLine, "fit">): string {
  switch (line.fit) {
    case "standard":
      return "Owner who confirmed standard fit; any caveats";
    case "configure":
      return "Owner, rules to set, workshop or sandbox needed?";
    case "gap":
      return "Owner, workaround today, buy / build / partner leaning";
    case "validate":
      return "Who validates, by when, what evidence closes it";
    default:
      return "Notes, owners, open questions";
  }
}

/** Stable plan-task id for a Scope "outside" system card. */
export function outsideDecisionId(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `out-${slug || "item"}`;
}

export function outsideDecisionTitle(o: Pick<Outside, "name" | "kind">): string {
  return o.kind === "stays"
    ? `Keep ${o.name} outside the programme`
    : `Decide whether ${o.name} stays outside the programme`;
}

export function isOutsideDecisionId(id: string): boolean {
  return id.startsWith("out-");
}

export const GOTCHA_KINDS = ["decide", "pilot", "validate", "know"] as const;
export type GotchaKind = (typeof GOTCHA_KINDS)[number];
export const gotchaLabel: Record<GotchaKind, string> = {
  decide: "Decide before design",
  pilot: "Check in a pilot",
  validate: "Validate first",
  know: "Good to know",
};
/** `source` and `search` are the AI's suggestion of where to look, never a citation: see gotcha-sources.ts. */
export type Gotcha = {
  id: string;
  kind: GotchaKind;
  title: string;
  body: string;
  ask: string;
  map: string;
  steps: string[];
  planAs: "decision" | "test" | "task" | "risk";
  source: string;
  search: string;
};
export type Gotchas = { vendor: string; gotchas: Gotcha[] };

export const GATES = [
  "Mobilise",
  "Design signed off",
  "Built and tested",
  "Ready to cut over",
  "Benefits owned",
] as const;
export const WORKSTREAMS = [
  "Process and design",
  "Data",
  "Integrations",
  "Testing",
  "Change and training",
  "Cutover",
] as const;
export type Workstream = (typeof WORKSTREAMS)[number];

/** The people on a delivery team, for slicing the plan by who does the work. */
export const ROLES = [
  "Programme manager",
  "Project manager",
  "Business owner",
  "Business analyst",
  "Solution architect",
  "Functional consultant",
  "Developer",
  "Integration developer",
  "Data migration lead",
  "Tester",
  "Change lead",
  "Trainer",
] as const;
export type Role = (typeof ROLES)[number];

/** Limits the plan has to respect. All free text, filled from the files where they say so. */
export type Constraints = {
  /** A fixed go-live or end date (ISO yyyy-mm-dd), if there is one. */
  date?: string;
  /** Periods nothing can go live or be tested in (end of financial year, audit, peak season). */
  blackout?: string;
  /** Who is available and how much (backfill, part-time SMEs, partner team size). */
  team?: string;
  budget?: string;
  /** When the legacy system's licence or support ends. */
  legacy?: string;
  other?: string;
};
export const CONSTRAINT_FIELDS: {
  key: Exclude<keyof Constraints, "date">;
  label: string;
  hint: string;
}[] = [
  {
    key: "blackout",
    label: "Blackout periods",
    hint: "End of financial year in June and July, audit in August",
  },
  { key: "team", label: "People available", hint: "AP team can give two days a week; no backfill" },
  { key: "budget", label: "Budget", hint: "Fixed at $1.2m including partner fees" },
  { key: "legacy", label: "Legacy system end", hint: "Apollo support ends 30 June 2027" },
  { key: "other", label: "Anything else", hint: "Another programme needs the same people in Q3" },
];

export type PlanTask = {
  id: string;
  title: string;
  workstream: Workstream;
  gate: number;
  owner: string;
  kind: "task" | "decision" | "test";
  from: string;
  /** The delivery role that does the work. Older plans don't have it; see roleOf. */
  role?: Role;
  /** The value stream (project) it belongs to, or "Programme" for work across all of them. */
  project?: string;
  /** Ids of the tasks that must finish before it starts. Older plans don't have it. */
  after?: string[];
};
export type PlanRisk = {
  id: string;
  title: string;
  level: "high" | "medium" | "low";
  owner: string;
  from: string;
  mitigation: string;
};
export type ThreadStep = { label: string; ref: string; text: string };
export type Plan = {
  name: string;
  tasks: PlanTask[];
  risks: PlanRisk[];
  /** How each constraint shaped the plan. */
  shaped?: { constraint: string; effect: string }[];
  thread: { source: string; steps: ThreadStep[] };
};

export const TASK_STATUSES = ["Not started", "On track", "Waiting", "At risk", "Done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/** Decision tasks on Plan/Deliver: still open, or made with a recorded choice. */
export const DECISION_STATUSES = ["Open", "Made"] as const;
export type DecisionStatus = (typeof DECISION_STATUSES)[number];

/** Risk tracker lifecycle beyond a binary closed flag. */
export const RISK_STATUSES = ["Open", "Mitigating", "Closed"] as const;
export type RiskStatus = (typeof RISK_STATUSES)[number];

/** Jira-style priority ladder; Medium is the default when unset. */
export const TASK_PRIORITIES = ["Highest", "High", "Medium", "Low", "Lowest"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export type TaskComment = {
  id: string;
  /** ISO timestamp. */
  at: string;
  text: string;
  who?: string;
};

export type TaskTrack = {
  status?: TaskStatus;
  who?: string;
  due?: string;
  /** Decision tasks: Open or Made. */
  decision?: DecisionStatus;
  /** Decision tasks: the choice captured when Made. */
  choice?: string;
  priority?: TaskPriority;
  comments?: TaskComment[];
  /** Days of work, as the person doing it judges. */
  effort?: number | null;
  /** Ids of the tasks that must finish first, in place of the plan's own. */
  after?: string[];
};
export type RiskTrack = {
  who?: string;
  /** Legacy binary — kept in sync with status === "Closed". */
  closed?: boolean;
  status?: RiskStatus;
};
export type Tracker = { tasks: Record<string, TaskTrack>; risks: Record<string, RiskTrack> };

export type Phase<T> = Kept<T>;

// ---------------------------------------------------------------- JSON schemas

const str = { type: "string" } as const;
const strs = { type: "array", items: str } as const;
const num = { type: "integer" } as const;
const en = (values: readonly string[]) => ({ type: "string", enum: [...values] });
const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const arr = (items: unknown) => ({ type: "array", items });

export const scopeJsonSchema = obj({
  title: str,
  modules: arr(obj({ id: str, name: str, why: str })),
  lines: arr(
    obj({ id: str, module: str, text: str, map: str, steps: strs, fit: en(FITS), todo: str }),
  ),
  outside: arr(obj({ name: str, kind: en(["stays", "undecided"]), note: str })),
});

export const gotchasJsonSchema = obj({
  vendor: str,
  gotchas: arr(
    obj({
      id: str,
      kind: en(GOTCHA_KINDS),
      title: str,
      body: str,
      ask: str,
      map: str,
      steps: strs,
      planAs: en(["decision", "test", "task", "risk"]),
      source: str,
      search: str,
    }),
  ),
});

export const planJsonSchema = obj({
  name: str,
  tasks: arr(
    obj({
      id: str,
      title: str,
      workstream: en(WORKSTREAMS),
      gate: num,
      owner: str,
      kind: en(["task", "decision", "test"]),
      from: str,
      role: en(ROLES),
      project: str,
      after: strs,
    }),
  ),
  risks: arr(
    obj({
      id: str,
      title: str,
      level: en(["high", "medium", "low"]),
      owner: str,
      from: str,
      mitigation: str,
    }),
  ),
  shaped: arr(obj({ constraint: str, effect: str })),
  thread: obj({ source: str, steps: arr(obj({ label: str, ref: str, text: str })) }),
});

// ---------------------------------------------------------------- service design: blueprints, systems, integrations

export const DISPOSITIONS = [
  "adopt",
  "configure",
  "integrate",
  "retain",
  "retire",
  "decide",
] as const;
export type Disposition = (typeof DISPOSITIONS)[number];
export const dispositionLabel: Record<Disposition, string> = {
  adopt: "Adopt",
  configure: "Configure",
  integrate: "Integrate",
  retain: "Retain",
  retire: "Retire",
  decide: "Decide",
};

export type BlueprintStage = {
  name: string;
  goal: string;
  touch: string;
  does: string;
  feels: string;
  front: string;
  back: string;
  system: string;
  disposition: Disposition;
  today: string;
  map: string;
  steps: string[];
  moment: string;
  good: string;
};
export type FutureStep = { step: string; who: string; output: string };
export type DesignDecision = {
  stage: string;
  question: string;
  recommendation: string;
  why: string;
  map: string;
  steps: string[];
  confidence: "high" | "medium" | "low";
};

/** Stable key for a design decision within a value stream (decisions have no ids). */
export function decisionKey(stream: string, d: Pick<DesignDecision, "stage" | "question">): string {
  return `${stream}::${d.stage}::${d.question}`.slice(0, 200);
}
export type Blueprint = {
  stream: string;
  /** What the future-state rows rest on: generic good practice, not this organisation's design. */
  basis: string;
  actor: string;
  frontActor: string;
  backActor: string;
  stages: BlueprintStage[];
  /** The real-world steps to settle their own future state. */
  decide: FutureStep[];
  decisions: DesignDecision[];
};

export type SystemNode = {
  id: string;
  name: string;
  role: string;
  side: "in" | "out";
  disposition: Disposition;
  note: string;
};
export type Integration = {
  id: string;
  from: string;
  to: string;
  what: string;
  label: string;
  today: string;
  pattern: string;
  disposition: Disposition;
  dispositionNote: string;
  agreed: boolean;
  map: string;
  steps: string[];
  decision: string;
  /** Missing on versions made before these were added. */
  frequency?: string;
  volume?: string;
  owner?: string;
  failure?: string;
};
export const EXT_KINDS = ["addon", "partner", "custom", "decide"] as const;
export type ExtKind = (typeof EXT_KINDS)[number];
export const extKindLabel: Record<ExtKind, string> = {
  addon: "Vendor add-on",
  partner: "Third-party app",
  custom: "Custom build",
  decide: "Decide",
};
/** A module or capability beyond the ERP's standard core. */
/** Still waiting on someone: marked to decide, or with a question nobody has settled. */
export const integrationOpen = (i: Pick<Integration, "disposition" | "decision" | "agreed">) =>
  i.disposition === "decide" || (!!i.decision?.trim() && !i.agreed);

export type Extension = { id: string; name: string; kind: ExtKind; why: string };
/** An architecture layer that runs across the ERP and the systems around it. */
export type Layer = { id: string; name: string; what: string; parts: string[]; note: string };
export type Connects = {
  systems: SystemNode[];
  standards: string;
  integrations: Integration[];
  blocking: string;
  /** Missing on versions made before non-standard modules and layers were added. */
  extensions?: Extension[];
  layers?: Layer[];
};

export const blueprintJsonSchema = obj({
  stream: str,
  basis: str,
  actor: str,
  frontActor: str,
  backActor: str,
  stages: arr(
    obj({
      name: str,
      goal: str,
      touch: str,
      does: str,
      feels: str,
      front: str,
      back: str,
      system: str,
      disposition: en(DISPOSITIONS),
      today: str,
      map: str,
      steps: strs,
      moment: str,
      good: str,
    }),
  ),
  decide: arr(obj({ step: str, who: str, output: str })),
  decisions: arr(
    obj({
      stage: str,
      question: str,
      recommendation: str,
      why: str,
      map: str,
      steps: strs,
      confidence: en(["high", "medium", "low"]),
    }),
  ),
});

export const connectsJsonSchema = obj({
  systems: arr(
    obj({
      id: str,
      name: str,
      role: str,
      side: en(["in", "out"]),
      disposition: en(DISPOSITIONS),
      note: str,
    }),
  ),
  standards: str,
  integrations: arr(
    obj({
      id: str,
      from: str,
      to: str,
      what: str,
      label: str,
      today: str,
      pattern: str,
      disposition: en(DISPOSITIONS),
      dispositionNote: str,
      agreed: { type: "boolean" },
      map: str,
      steps: strs,
      decision: str,
      frequency: str,
      volume: str,
      owner: str,
      failure: str,
    }),
  ),
  blocking: str,
  extensions: arr(obj({ id: str, name: str, kind: en(EXT_KINDS), why: str })),
  layers: arr(obj({ id: str, name: str, what: str, parts: strs, note: str })),
});

// ---------------------------------------------------------------- data to move and reports

export const DATA_KINDS = ["master", "open", "balance", "history", "reference"] as const;
export type DataKind = (typeof DATA_KINDS)[number];
export const dataKindLabel: Record<DataKind, string> = {
  master: "Master records",
  open: "Open items",
  balance: "Balances",
  history: "History",
  reference: "Settings and codes",
};
export const DATA_TREATMENTS = ["migrate", "archive", "leave", "decide"] as const;
export type DataTreatment = (typeof DATA_TREATMENTS)[number];
export const treatmentLabel: Record<DataTreatment, string> = {
  migrate: "Move",
  archive: "Archive",
  leave: "Leave behind",
  decide: "Decide",
};
export const REPORT_ACTIONS = ["keep", "rebuild", "retire", "new", "decide"] as const;
export type ReportAction = (typeof REPORT_ACTIONS)[number];
export const reportActionLabel: Record<ReportAction, string> = {
  keep: "Keep",
  rebuild: "Rebuild",
  retire: "Retire",
  new: "New",
  decide: "Decide",
};

export type DataObject = {
  id: string;
  name: string;
  kind: DataKind;
  source: string;
  treatment: DataTreatment;
  history: string;
  volume: string;
  owner: string;
  cleansing: string;
  check: string;
  decision: string;
  map: string;
  steps: string[];
};
export type ReportItem = {
  id: string;
  name: string;
  audience: string;
  frequency: string;
  today: string;
  data: string;
  action: ReportAction;
  delivery: string;
  owner: string;
  decision: string;
  map: string;
  steps: string[];
};
export type Registers = { objects: DataObject[]; reports: ReportItem[] };

export const registersJsonSchema = obj({
  objects: arr(
    obj({
      id: str,
      name: str,
      kind: en(DATA_KINDS),
      source: str,
      treatment: en(DATA_TREATMENTS),
      history: str,
      volume: str,
      owner: str,
      cleansing: str,
      check: str,
      decision: str,
      map: str,
      steps: strs,
    }),
  ),
  reports: arr(
    obj({
      id: str,
      name: str,
      audience: str,
      frequency: str,
      today: str,
      data: str,
      action: en(REPORT_ACTIONS),
      delivery: str,
      owner: str,
      decision: str,
      map: str,
      steps: strs,
    }),
  ),
});

export const TEST_KINDS = [
  "end-to-end",
  "exception",
  "integration",
  "data",
  "access",
  "report",
  "parallel",
] as const;
export type TestKind = (typeof TEST_KINDS)[number];
export const testKindLabel: Record<TestKind, string> = {
  "end-to-end": "End to end",
  exception: "Exception",
  integration: "Integration",
  data: "Data",
  access: "Access and approval",
  report: "Report",
  parallel: "Parallel run",
};
export const TEST_PRIORITIES = ["high", "medium", "low"] as const;
export type TestPriority = (typeof TEST_PRIORITIES)[number];

export type TestScenario = {
  id: string;
  title: string;
  kind: TestKind;
  priority: TestPriority;
  given: string;
  actions: string[];
  expected: string;
  data: string;
  tester: string;
  requirements: string[];
  map: string;
  steps: string[];
  /** Steps of the future state map it walks through ("F3"). Missing on scenarios made before those. */
  future?: string[];
};
export type TestPack = { scenarios: TestScenario[] };

export const testsJsonSchema = obj({
  scenarios: arr(
    obj({
      id: str,
      title: str,
      kind: en(TEST_KINDS),
      priority: en(TEST_PRIORITIES),
      given: str,
      actions: strs,
      expected: str,
      data: str,
      tester: str,
      requirements: strs,
      map: str,
      steps: strs,
      future: strs,
    }),
  ),
});

/** The requirements on the maps, with the ids a scenario quotes to trace back. */
export function mapRequirements(runs: MapRun[]): { id: string; map: string; text: string }[] {
  return runs
    .filter((r) => r.status === "done")
    .flatMap((r) =>
      asRequirements(r.map).map((q) => ({ id: `${r.id}/${q.id}`, map: r.id, text: q.text })),
    );
}

// ---------------------------------------------------------------- digests for the model

/** Step numbers as the maps show them ("4", "G1"), by step id, for one map. */
export function stepNumbers(map: PartialMap): Map<string, string> {
  const { steps, flows } = drawable(map);
  return numberSteps(flowOrder(steps, flows).order);
}

/** The most map text sent with one step. Leaves room for scope and the rest under the endpoint's limit. */
export const MAPS_BUDGET = 260_000;

/**
 * The maps as sent to the AI. The same digest, tidied: requirements name step
 * numbers rather than hidden ids, and a gap says it is open once. A project
 * with dozens of maps drops the supporting layers first, never the steps, so
 * a big programme still gets a scope and a plan.
 */
export function mapsForAi(runs: MapRun[], budget = MAPS_BUDGET): string {
  const layers = [["workshops"], ["personas"], ["impacts"], ["stakeholders"], ["requirements"]];
  let slim = runs.map((r) => {
    if (r.status !== "done") return r;
    const nums = stepNumbers(r.map);
    return {
      ...r,
      map: {
        ...r.map,
        steps: (r.map.steps ?? []).map((s) =>
          s?.kind === "gap" && /^gap:?\s*(still open)?$/i.test((s.detail ?? "").trim())
            ? { ...s, detail: "" }
            : s,
        ),
        ...(r.map.requirements
          ? {
              requirements: asRequirements(r.map).map((q) => ({
                ...q,
                from: comesFrom(q.from, nums),
              })),
            }
          : {}),
      } as PartialMap,
    };
  });
  let text = digestMaps(slim);
  for (const drop of layers) {
    if (text.length <= budget) return text;
    slim = slim.map((r) => ({
      ...r,
      map: Object.fromEntries(
        Object.entries(r.map).filter(([k]) => !drop.includes(k)),
      ) as PartialMap,
    }));
    text = digestMaps(slim);
  }
  if (text.length <= budget) return text;
  // Still too long: keep every step and pain, and cut the wording short.
  const cut = (v: string | undefined, n: number) =>
    v && v.length > n ? `${v.slice(0, n - 1).trimEnd()}…` : (v ?? "");
  return digestMaps(
    slim.map((r) => ({
      ...r,
      map: {
        ...r.map,
        steps: (r.map.steps ?? []).map((s) =>
          s ? { ...s, detail: cut(s.detail, 60), pain: cut(s.pain, 90) } : s,
        ),
        whereItGoesWrong: asPains(r.map.whereItGoesWrong).map((p) => ({
          ...p,
          text: cut(p.text, 120),
        })),
      } as PartialMap,
    })),
  );
}

/** What a requirement came from, naming the step number people see rather than the step's id. */
export function comesFrom(from: string | undefined, nums: Map<string, string>): string {
  const n = nums.get((from ?? "").trim());
  return n ? (n.startsWith("G") ? n : `Step ${n}`) : (from ?? "");
}

/** A compact, numbered text version of every finished map. */
export function digestMaps(runs: MapRun[]): string {
  return runs
    .filter((r) => r.status === "done")
    .map((r) => {
      const m = r.map;
      const nums = stepNumbers(m);
      const lanes = new Map((m.lanes ?? []).map((l) => [l.id, l.name]));
      const steps = (m.steps ?? [])
        .filter(Boolean)
        .map((s) => ({ s, n: nums.get(s.id) ?? "?" }))
        .sort((a, b) => order(a.n) - order(b.n))
        .map(
          ({ s, n }) =>
            `  ${s.kind === "gap" ? n : `Step ${n}`} [${lanes.get(s.lane) ?? s.lane}${s.tag ? `, ${s.tag}` : ""}] ${s.title}${
              s.detail && s.kind !== "gap" ? ` (${s.detail})` : ""
            }${s.pain ? ` PAIN: ${s.pain}` : ""}${
              s.strategies ? ` STRATEGIES: ${s.strategies}` : ""
            }${s.resolution ? ` RESOLUTION: ${s.resolution}` : ""}${
              s.kind === "gap"
                ? s.closed
                  ? " GAP: closed (validated — not needed)"
                  : s.detail
                    ? ` GAP: ${s.detail}`
                    : " GAP: not in the notes"
                : ""
            }`,
        )
        .join("\n");
      const wrong = (m.whereItGoesWrong ?? [])
        .map((w) => {
          const extra = [
            w.strategies && `strategies: ${w.strategies}`,
            w.notes && `notes: ${w.notes}`,
          ]
            .filter(Boolean)
            .join("; ");
          return `  - ${w.title}: ${w.text}${extra ? ` (${extra})` : ""}`;
        })
        .join("\n");
      const stakeholders = (m.stakeholders ?? [])
        .filter((s) => s?.name)
        .map(
          (s) =>
            `  - ${s.name}${s.area ? ` (${s.area})` : ""}${s.raci ? ` [${s.raci}]` : ""}${
              s.impact ? ` impact:${s.impact}` : ""
            }${s.does ? `: ${s.does}` : ""}`,
        )
        .join("\n");
      const personas = (m.personas ?? [])
        .filter((p) => p?.name)
        .map(
          (p) => `  - ${p.name}${p.role ? ` · ${p.role}` : ""}${p.change ? `: ${p.change}` : ""}`,
        )
        .join("\n");
      const impacts = (m.impacts ?? [])
        .filter((i) => i?.who)
        .map(
          (i) =>
            `  - ${i.who}${i.severity ? ` (${i.severity})` : ""}${
              i.tomorrow ? `: ${i.tomorrow}` : ""
            }`,
        )
        .join("\n");
      const workshops = (m.workshops ?? [])
        .filter((w) => w?.name)
        .map((w) => `  - [${w.phase || "workshop"}] ${w.name}${w.purpose ? `: ${w.purpose}` : ""}`)
        .join("\n");
      const requirements = (m.requirements ?? [])
        .filter((req) => req?.text)
        .map(
          (req) =>
            `  - ${req.text}${req.from ? ` (from ${req.from})` : ""}${
              req.status ? ` [${req.status}]` : ""
            }`,
        )
        .join("\n");
      return `## Map "${r.id}": ${m.name ?? r.name} (${m.valueStream ?? ""})\n${steps}${
        wrong ? `\n Where it goes wrong:\n${wrong}` : ""
      }${m.changeImpact ? `\n Change impact: ${m.changeImpact}` : ""}${
        stakeholders ? `\n Stakeholders:\n${stakeholders}` : ""
      }${personas ? `\n Personas:\n${personas}` : ""}${
        impacts ? `\n Impacts:\n${impacts}` : ""
      }${workshops ? `\n Workshops:\n${workshops}` : ""}${
        requirements ? `\n Requirements:\n${requirements}` : ""
      }${m.systems?.length ? `\n Systems today: ${m.systems.join(", ")}` : ""}`;
    })
    .join("\n\n");
}
const order = (n: string) => (n.startsWith("G") ? 1000 + Number(n.slice(1)) : Number(n) || 0);

// Both digests also run while the step they read is being written, to tell
// whether later steps are out of date, so any field may still be missing.
export function digestScope(scope: Partial<Scope>, modulesOut: string[] = []): string {
  const left = new Set(modulesOut);
  const mods = new Map(
    (scope.modules ?? []).filter((m) => m?.id && !left.has(m.id)).map((m) => [m.id, m.name]),
  );
  return (scope.lines ?? [])
    .filter((l) => l?.module && !left.has(l.module))
    .map((l) => {
      const action = (l.actions ?? "").trim() || l.todo;
      const bits = [
        `map "${l.map}" ${(l.steps ?? []).join(", ")}`,
        action ? `action: ${action}` : "",
        (l.comments ?? "").trim() ? `comment: ${l.comments!.trim()}` : "",
      ].filter(Boolean);
      return `- [${l.id}] ${mods.get(l.module) ?? l.module}: ${l.text} — ${fitLabel[l.fit] ?? l.fit}; ${bits.join("; ")}`;
    })
    .join("\n");
}

/** The scope lines one map put there, or "" when there are none. */
export function digestScopeLines(s: Session, mapId: string): string {
  const scope = s.scope.data;
  return scope
    ? digestScope(
        { ...scope, lines: (scope.lines ?? []).filter((l) => l?.map === mapId) },
        s.modulesOut,
      )
    : "";
}

function digestGotchas(
  g: Gotchas | null,
  left: string[],
  as: Session["gotchaAs"] = {},
  source?: (g: Gotcha) => string,
): string {
  if (!g) return "";
  return (g.gotchas ?? [])
    .filter((x) => x?.id && !left.includes(x.id))
    .map(
      (x) =>
        `- [${x.id}] ${x.title} (${gotchaLabel[x.kind]}; plan as ${as[x.id] ?? x.planAs}): ${x.ask}${source ? ` [${source(x)}]` : ""}`,
    )
    .join("\n");
}

// ---------------------------------------------------------------- runners

type PhaseKey = "scope" | "gotchas" | "plan" | "connects" | "registers" | "tests";

/** Marks what a person added themselves, so making the step again keeps it. */
export const ADDED_IN_CHAT = "Added in chat";

/** Every id the versions of a step have used, so none is given to something new. */
function idsIn<T>(
  p: Phase<T> | undefined,
  pick: (data: T) => ({ id?: string } | null)[],
): string[] {
  const all = [...(p?.data ? [p.data] : []), ...(p?.history ?? []).map((v) => v.data)];
  return all.flatMap((d) => pick(d).flatMap((x) => (x?.id ? [x.id] : [])));
}

/** A new scope with its modules and lines under the ids they had before. */
export function steadyScope(s: Session): (raw: Scope) => Scope {
  const prev = s.scope.data;
  if (!prev) return (raw) => raw;
  const modules = steadyIds(
    prev.modules ?? [],
    [...idsIn(s.scope, (d) => d.modules ?? []), ...(s.modulesOut ?? [])],
    (m) => m.name ?? "",
  );
  const lines = steadyIds(
    prev.lines ?? [],
    idsIn(s.scope, (d) => d.lines ?? []),
    (l) => l.text ?? "",
  );
  return (raw) => {
    const m = modules(raw.modules ?? []);
    const l = lines(raw.lines ?? []);
    return carryScopeNotes(prev, {
      ...raw,
      modules: m.items,
      lines: l.items.map((x) =>
        x?.module && m.renamed.has(x.module) ? { ...x, module: m.renamed.get(x.module)! } : x,
      ),
    });
  };
}

/**
 * Something the AI tied to several maps ("ap-invoice; payment-run", steps
 * "ap-invoice G2") pinned to the first one it names. Pages look a map up by its
 * id, so a list of ids shows as raw text and drops out of every area filter.
 */
export function pinToMap(runs: MapRun[]) {
  const ids = new Set(runs.map((r) => r.id));
  return <T extends { map: string; steps: string[] }>(x: T): T => {
    const steps = (x?.steps ?? []).filter((v) => typeof v === "string");
    if (!x || (ids.has(x.map) && !steps.some((v) => /[\s:]/.test(v.trim())))) return x;
    const named = (x.map ?? "")
      .split(/[;,|]/)
      .map((v) => v.trim())
      .filter((v) => ids.has(v));
    const split = steps.map((v) => {
      const id = [...ids].find(
        (k) => v.trim().startsWith(k) && /^[\s:·-]/.test(v.trim().slice(k.length)),
      );
      return {
        id,
        step: id
          ? v
              .trim()
              .slice(id.length)
              .replace(/^[\s:·-]+/, "")
          : v.trim(),
      };
    });
    const map = named[0] ?? split.find((v) => v.id)?.id;
    if (!map) return x;
    return { ...x, map, steps: split.filter((v) => !v.id || v.id === map).map((v) => v.step) };
  };
}

/** New gotchas under the ids they had, so what was left out stays with the right one. */
export function steadyGotchas(s: Session): (raw: Gotchas) => Gotchas {
  const pin = pinToMap(s.runs);
  const ids = steadyIds(
    s.gotchas.data?.gotchas ?? [],
    [...idsIn(s.gotchas, (d) => d.gotchas ?? []), ...s.leftOut, ...Object.keys(s.gotchaAs ?? {})],
    (g) => g.title ?? "",
  );
  return (raw) => ({ ...raw, gotchas: ids((raw.gotchas ?? []).map(pin)).items });
}

/**
 * A new plan whose tasks and risks keep the ids their owners, dates and
 * statuses are recorded under. Anything added by hand comes along too.
 */
export function steadyPlan(s: Session): (raw: Plan) => Plan {
  const prev = s.plan.data;
  const tasks = steadyIds(
    prev?.tasks ?? [],
    [...idsIn(s.plan, (d) => d.tasks ?? []), ...Object.keys(s.tracker.tasks)],
    (t) => t.title ?? "",
  );
  const risks = steadyIds(
    prev?.risks ?? [],
    [...idsIn(s.plan, (d) => d.risks ?? []), ...Object.keys(s.tracker.risks)],
    (r) => r.title ?? "",
  );
  return (raw) => {
    const t = tasks(raw.tasks ?? []);
    const r = risks(raw.risks ?? []);
    const own = <T extends { id: string; from: string }>(was: T[] | undefined, now: T[]) =>
      (was ?? []).filter((x) => x?.from === ADDED_IN_CHAT && !now.some((y) => y?.id === x.id));
    const plan = followIds(
      { ...raw, tasks: t.items, risks: r.items },
      new Map([...t.renamed, ...r.renamed]),
    );
    return {
      ...plan,
      tasks: [...plan.tasks, ...own(prev?.tasks, plan.tasks)],
      risks: [...plan.risks, ...own(prev?.risks, plan.risks)],
    };
  };
}

function runPhase<T>(key: PhaseKey, parse?: (raw: T) => T) {
  const s = getSession();
  return generate<T>({
    mode: key,
    text: inputText[key](s),
    send: inputText[key](s, mapsForAi),
    ...(parse ? { parse } : {}),
    get: () => getSession()[key] as Phase<T>,
    set: (p) => setSession({ [key]: p } as Partial<Session>),
  });
}

/**
 * What each step is made from. Fingerprints use the plain digest, so work
 * already made stays up to date; what is sent uses mapsForAi.
 */
export const inputText = {
  scope: (s: Session, maps = digestMaps) => `${maps(s.runs)}${digestSettled(s)}`,
  gotchas: (s: Session, maps = digestMaps) =>
    `${maps(s.runs)}\n\n# Scope\n${s.scope.data ? digestScope(s.scope.data, s.modulesOut) : "(not worked out yet)"}`,
  connects: (s: Session, maps = digestMaps) =>
    `${maps(s.runs)}\n\n# Scope\n${s.scope.data ? digestScope(s.scope.data, s.modulesOut) : "(not worked out yet)"}${digestSettled(s)}`,
  registers: (s: Session, maps = digestMaps) =>
    `${maps(s.runs)}\n\n# Scope\n${s.scope.data ? digestScope(s.scope.data, s.modulesOut) : "(not worked out yet)"}\n\n# Systems around the ERP\n${
      (s.connects.data?.systems ?? [])
        .filter((x) => x?.name)
        .map((x) => `- ${x.name} (${x.role}): ${dispositionLabel[x.disposition] ?? x.disposition}`)
        .join("\n") || "(not worked out yet)"
    }${digestSettled(s)}`,
  // The fingerprint keeps the requirements as the maps word them, so tests made
  // before the register existed stay up to date. The whole register is sent.
  tests: (s: Session, maps = digestMaps) =>
    `${maps(s.runs)}\n\n# Scope\n${s.scope.data ? digestScope(s.scope.data, s.modulesOut) : "(not worked out yet)"}\n\n# Requirements (id: text)\n${
      (maps === digestMaps ? mapRequirements(s.runs) : requirementsToTest(s))
        .map((q) => `- ${q.id}: ${q.text}`)
        .join("\n") || "(none on the maps)"
    }\n\n# Integrations and system decisions\n${digestConnects(s.connects.data) || "(not worked out yet)"}${
      s.registers?.data
        ? `\n\n# Data to move and reports\n${digestRegisters(s.registers.data)}`
        : ""
    }${digestSettled(s)}`,
  plan: (s: Session, maps = digestMaps) =>
    `${maps(s.runs)}\n\n# Scope\n${s.scope.data ? digestScope(s.scope.data, s.modulesOut) : "(none)"}\n\n# Gotchas to carry into the plan\n${
      digestGotchas(
        s.gotchas.data,
        s.leftOut,
        s.gotchaAs,
        // Only in what is sent: checking a source must not mark the plan out of date.
        maps === digestMaps ? undefined : (g) => sourceLine(sourceCheckOf(s, g)),
      ) || "(none)"
    }\n\n# Integrations and system decisions\n${digestConnects(s.connects.data) || "(not worked out yet)"}${
      s.registers?.data
        ? `\n\n# Data to move and reports\n${digestRegisters(s.registers.data)}`
        : ""
    }${
      digestDesign(s)
        ? maps === digestMaps
          ? `\n\n# Future-state design decisions still to make\n${digestDesign(s)}`
          : [
              ["# Design decisions made: plan to build these, not to decide them", "made"] as const,
              ["# Design decisions still to make", "open"] as const,
            ]
              .map(([head, which]) => {
                const text = digestDesign(s, which);
                return text ? `\n\n${head}\n${text}` : "";
              })
              .join("")
        : ""
    }${digestFutures(s) ? `\n\n# Future state maps: plan the work to get from today to these\n${digestFutures(s)}` : ""}${digestConstraints(s.constraints) ? `\n\n# Constraints the plan must respect\n${digestConstraints(s.constraints)}` : ""}\n\n# Projects (value streams)\n${valueStreams(s.runs).join(", ")}`,
  blueprint: (s: Session, stream: string, maps = digestMaps) => {
    const scope = s.scope.data;
    const ids = new Set(streamMaps(s.runs, stream).map((r) => r.id));
    const scopeText = scope
      ? digestScope(
          { ...scope, lines: (scope.lines ?? []).filter((l) => l && ids.has(l.map)) },
          s.modulesOut,
        )
      : "(not worked out yet)";
    return `${maps(streamMaps(s.runs, stream))}\n\n# Scope for this value stream\n${scopeText}${
      s.connects.data ? `\n\n# Systems\n${digestConnects(s.connects.data)}` : ""
    }`;
  },
};

/** The fingerprint a step would have if it were made now, to compare with what it was made from. */
export function inputsNow(
  mode: "scope" | "gotchas" | "plan" | "connects" | "registers" | "tests" | "blueprint",
  stream = "",
): string {
  const s = getSession();
  const text = mode === "blueprint" ? inputText.blueprint(s, stream) : inputText[mode](s);
  return fingerprint(mode, text, s.intake, stream);
}

/** Keep practitioner Actions / Comments across a scope regenerate when the line id still matches. */
function carryScopeNotes(prev: Scope | null | undefined, next: Scope): Scope {
  if (!prev?.lines?.length) return next;
  const prior = new Map(prev.lines.map((l) => [l.id, l]));
  return {
    ...next,
    lines: (next.lines ?? []).map((l) => {
      if (!l?.id) return l;
      const old = prior.get(l.id);
      if (!old) return l;
      return {
        ...l,
        ...(old.actions ? { actions: old.actions } : {}),
        ...(old.comments ? { comments: old.comments } : {}),
      };
    }),
  };
}

export function startScope() {
  return generate<Scope>({
    mode: "scope",
    text: inputText.scope(getSession()),
    send: inputText.scope(getSession(), mapsForAi),
    get: () => getSession().scope,
    set: (p) => setSession({ scope: p }),
    parse: steadyScope(getSession()),
  });
}

/**
 * Makes the gotchas, then looks for a published source for each, as one
 * action. If the first half is stopped or fails there is no second half; if
 * the second is, the gotchas stay and read as not checked.
 */
export async function startGotchas(): Promise<void> {
  dropSourceCheck();
  if (await runPhase<Gotchas>("gotchas", steadyGotchas(getSession()))) await checkGotchaSources();
}

export async function startPlan() {
  const here = sameProject();
  await runPhase<Plan>("plan", steadyPlan(getSession()));
  if (!here()) return;
  // Outside system cards become Decisions rows after the plan lands.
  if (getSession().plan.data) syncOutsideDecisions();
}

type DesignWork = Pick<Session, "runs" | "blueprints" | "futures">;
const sameQuestion = (a: string, b: string) =>
  a
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim() ===
  b
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/**
 * The decisions on one process's future state map. One the value stream's
 * blueprint already asks is that same decision, so an answer on either page
 * answers both; the rest sit under the process's own name.
 */
export function futureDecisions(s: DesignWork, runId: string): DesignDecision[] {
  const run = s.runs.find((r) => r.id === runId);
  const f = s.futures?.[runId]?.data;
  if (!run || !f) return [];
  const asked = s.blueprints[run.map.valueStream || "Other"]?.data?.decisions ?? [];
  const today = new Map((f.map.steps ?? []).map((x) => [x.id, x.today ?? []]));
  return f.decisions
    .filter((d) => d?.question)
    .map((d) => ({
      stage:
        asked.find((b) => b?.question && sameQuestion(b.question, d.question))?.stage ??
        run.map.name ??
        run.name,
      question:
        asked.find((b) => b?.question && sameQuestion(b.question, d.question))?.question ??
        d.question,
      recommendation: d.recommendation,
      why: d.why,
      map: runId,
      steps: today.get(d.step) ?? [],
      confidence: d.confidence,
    }));
}

/** Every design decision, from the blueprints and the future state maps, each asked once. */
export function designDecisions(s: DesignWork): { stream: string; d: DesignDecision }[] {
  const out = Object.entries(s.blueprints).flatMap(([stream, p]) =>
    (p.status === "done" && p.data ? (p.data.decisions ?? []) : [])
      .filter((d) => d?.question)
      .map((d) => ({ stream, d })),
  );
  const seen = new Set(out.map(({ stream, d }) => decisionKey(stream, d)));
  for (const run of s.runs) {
    if (run.status !== "done" || s.futures?.[run.id]?.status !== "done") continue;
    const stream = run.map.valueStream || "Other";
    for (const d of futureDecisions(s, run.id)) {
      const key = decisionKey(stream, d);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ stream, d });
    }
  }
  return out;
}

function digestDesign(s: Session, which: "all" | "made" | "open" = "all"): string {
  const choices = s.decisionChoice ?? {};
  return designDecisions(s)
    .filter(
      ({ stream, d }) =>
        which === "all" || (which === "made") === !!choices[decisionKey(stream, d)],
    )
    .map(({ stream, d }) => {
      const choice = choices[decisionKey(stream, d)];
      const picked =
        choice?.status === "accepted"
          ? `accepted: ${d.recommendation}`
          : choice?.status === "alternative"
            ? `chose: ${choice.note || "(their alternative)"}`
            : `recommended: ${d.recommendation}`;
      return `- ${d.question} (${picked})`;
    })
    .join("\n");
}

/**
 * The finished future state maps, each step with its own number ("F3") and the
 * current step it takes over from. Generic good practice until the people who
 * own the process sign it off, and it says so.
 */
export function digestFutures(s: DesignWork): string {
  return s.runs
    .flatMap((run) => {
      const p = s.futures?.[run.id];
      if (run.status !== "done" || p?.status !== "done" || !p.data) return [];
      const map = p.data.map;
      const nums = stepNumbers(map);
      const lanes = new Map((map.lanes ?? []).map((l) => [l.id, l.name]));
      const steps = (map.steps ?? [])
        .filter((x) => x?.id && x.title)
        .map((x) => ({ x, n: nums.get(x.id) ?? "?" }))
        .sort((a, b) => order(a.n) - order(b.n))
        .map(
          ({ x, n }) =>
            `  F${n} [${lanes.get(x.lane) ?? x.lane}${x.tag ? `, ${x.tag}` : ""}] ${x.title}${
              x.detail ? ` (${x.detail})` : ""
            }; ${x.change ?? "changed"}${x.today?.length ? `; takes over from today's ${x.today.join(", ")}` : ""}`,
        );
      const stops = (p.data.stops ?? []).map(
        (x) => `  STOPS today's ${(x.steps ?? []).join(", ")}: ${x.what}`,
      );
      return [
        `## Future state of ${run.map.name ?? run.name} (map id "${run.id}")\n${[...steps, ...stops].join("\n")}`,
      ];
    })
    .join("\n\n");
}

/** What the design has settled so far, or "" so work made before any of it stays up to date. */
export function digestSettled(s: Session): string {
  const made = digestDesign(s, "made");
  const futures = digestFutures(s);
  const asked = digestRequirementChanges(s);
  return `${asked ? `\n\n# Requirements the team added, reworded or left out (these win over the maps: cover what was added, use the new wording, drop what was left out)\n${asked}` : ""}${made ? `\n\n# Design decisions made\n${made}` : ""}${
    futures ? `\n\n# Future state maps\n${futures}` : ""
  }`;
}

export function digestConnects(c: Connects | null): string {
  if (!c) return "";
  const names = new Map((c.systems ?? []).map((x) => [x.id, x.name]));
  const nm = (id: string) => names.get(id) ?? (id === "erp" ? "ERP" : id);
  const systems = (c.systems ?? [])
    .filter((x) => x?.name)
    .map(
      (x) =>
        `- ${x.name} (${x.role}): ${dispositionLabel[x.disposition] ?? x.disposition}${x.note ? `; ${x.note}` : ""}`,
    )
    .join("\n");
  const ints = (c.integrations ?? [])
    .filter((i) => i?.id && i.what)
    .map(
      (i) =>
        `- [${i.id}] ${nm(i.from)} -> ${nm(i.to)}: ${i.what}; ${dispositionLabel[i.disposition] ?? i.disposition}${
          i.decision ? `; DECISION: ${i.decision}` : ""
        }${i.frequency ? `; ${i.frequency}` : ""}${i.owner ? `; owner ${i.owner}` : ""}${
          i.failure ? `; on failure: ${i.failure}` : ""
        }; map "${i.map}" ${(i.steps ?? []).join(", ")}`,
    )
    .join("\n");
  const exts = (c.extensions ?? [])
    .filter((x) => x?.name)
    .map((x) => `- Beyond standard: ${x.name} (${extKindLabel[x.kind] ?? x.kind}): ${x.why}`)
    .join("\n");
  const layers = (c.layers ?? [])
    .filter((l) => l?.name)
    .map(
      (l) =>
        `- Layer: ${l.name}: ${l.what}${l.parts?.length ? ` [${l.parts.map(nm).join(", ")}]` : ""}${l.note ? `; ${l.note}` : ""}`,
    )
    .join("\n");
  return `${systems}\n${ints}${exts ? `\n${exts}` : ""}${layers ? `\n${layers}` : ""}${c.blocking ? `\nBlocking: ${c.blocking}` : ""}`;
}

export function digestRegisters(r: Registers): string {
  const objects = (r.objects ?? [])
    .filter((o) => o?.id && o.name)
    .map(
      (o) =>
        `- [${o.id}] ${o.name} (${dataKindLabel[o.kind] ?? o.kind}) from ${o.source}: ${treatmentLabel[o.treatment] ?? o.treatment}; history: ${o.history}; owner ${o.owner}${o.decision ? `; DECISION: ${o.decision}` : ""}`,
    )
    .join("\n");
  const reports = (r.reports ?? [])
    .filter((x) => x?.id && x.name)
    .map(
      (x) =>
        `- [${x.id}] ${x.name} for ${x.audience}: ${reportActionLabel[x.action] ?? x.action}; ${x.delivery}; owner ${x.owner}${x.decision ? `; DECISION: ${x.decision}` : ""}`,
    )
    .join("\n");
  return [objects, reports].filter(Boolean).join("\n");
}

/** The finished maps in one value stream. */
const streamMaps = (runs: MapRun[], stream: string) =>
  runs.filter((r) => r.status === "done" && (r.map.valueStream || "Other") === stream);

/** Value streams with at least one finished map, most maps first. */
export function valueStreams(runs: MapRun[]): string[] {
  const n = new Map<string, number>();
  for (const r of runs)
    if (r.status === "done") {
      const v = r.map.valueStream || "Other";
      n.set(v, (n.get(v) ?? 0) + 1);
    }
  return [...n].sort((a, b) => b[1] - a[1]).map(([v]) => v);
}

/** Every system on the maps, how each is likely to be treated, and the hand-offs between them. */
export function startConnects() {
  const pin = pinToMap(getSession().runs);
  return runPhase<Connects>("connects", (raw) => ({
    ...raw,
    integrations: (raw.integrations ?? []).map(pin),
  }));
}

/** The data the old system hands over, and the reports people rely on. */
export function startRegisters() {
  const s = getSession();
  const prev = s.registers.data;
  // Rows keep their ids across versions, so comments stay with the right one.
  const objects = steadyIds(
    prev?.objects ?? [],
    idsIn(s.registers, (d) => d.objects ?? []),
    (o) => o.name ?? "",
  );
  const reports = steadyIds(
    prev?.reports ?? [],
    idsIn(s.registers, (d) => d.reports ?? []),
    (r) => r.name ?? "",
  );
  return runPhase<Registers>(
    "registers",
    prev
      ? (raw) => ({
          objects: objects(raw.objects ?? []).items,
          reports: reports(raw.reports ?? []).items,
        })
      : undefined,
  );
}

/** Test scenarios traced back to the maps and their requirements. */
export function startTests() {
  const s = getSession();
  const prev = s.tests.data;
  const ids = steadyIds(
    prev?.scenarios ?? [],
    idsIn(s.tests, (d) => d.scenarios ?? []),
    (t) => t.title ?? "",
  );
  return runPhase<TestPack>(
    "tests",
    prev ? (raw) => ({ scenarios: ids(raw.scenarios ?? []).items }) : undefined,
  );
}

/** The future-state service blueprint for one value stream. */
export function startBlueprint(stream: string) {
  return generate<Blueprint>({
    mode: "blueprint",
    stream,
    text: inputText.blueprint(getSession(), stream),
    send: inputText.blueprint(getSession(), stream, mapsForAi),
    get: () => getSession().blueprints[stream],
    set: (p) => setSession((cur) => ({ blueprints: { ...cur.blueprints, [stream]: p } })),
  });
}

// ---------------------------------------------------------------- dates and progress

const MONTHS: Record<string, number> = {
  "Within 6 months": 6,
  "6 to 12 months": 10,
  "12 to 24 months": 18,
  "Not set yet": 12,
};

const MONTH_NAMES = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const MONTH =
  "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";

/**
 * The whole months a blackout rules out, from words like "no changes in July"
 * or "December to January". Words with no month, or with days in the month
 * ("1 to 14 July"), rule out no month: there is nothing safe to work out.
 */
export function blackoutMonths(words: string | undefined): Set<number> {
  const out = new Set<number>();
  const text = (words ?? "").toLowerCase();
  const at = (m: string) => MONTH_NAMES.indexOf(m.slice(0, 3));
  if (new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${MONTH})\\b`).test(text))
    return out;
  if (new RegExp(`\\b(?:${MONTH})\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?!\\d)`).test(text)) return out;
  for (const [, a, b] of text.matchAll(
    new RegExp(`\\b(${MONTH})\\s*(?:to|until|through|-|–)\\s*(${MONTH})\\b`, "g"),
  ))
    for (let m = at(a!); ; m = (m + 1) % 12) {
      out.add(m);
      if (m === at(b!)) break;
    }
  // "may" is also a plain word, so on its own it needs "in", "during" or "and" before it.
  for (const [, lead, m] of text.matchAll(new RegExp(`(\\w+)?\\s*\\b(${MONTH})\\b`, "g")))
    if (m !== "may" || /^(in|during|and|or|all|of)$/.test(lead ?? "")) out.add(at(m!));
  return out.size < 12 ? out : new Set();
}

/** The last day before the blackout this day falls in, or the first day after it. */
function outside(d: Date, shut: Set<number>, way: "before" | "after"): Date {
  if (!shut.has(d.getMonth())) return d;
  let [y, m] = [d.getFullYear(), d.getMonth()];
  while (shut.has(((m % 12) + 12) % 12)) m += way === "before" ? -1 : 1;
  return way === "before" ? new Date(y, m + 1, 0, 12) : new Date(y, m, 1, 12);
}

/**
 * Target dates for the five gates, from today and the go-live answer. A gate
 * needs the business, so none falls in a blackout: the first three close
 * before it, and a go-live nobody has fixed waits until after it.
 */
export function gateDates(
  golive: string,
  from = new Date(),
  fixed?: string,
  blackout?: string,
): Date[] {
  const months = MONTHS[golive] ?? 12;
  const day = 24 * 3600 * 1000;
  const at4 = fixed ? new Date(`${fixed}T00:00:00`).getTime() : NaN;
  const span = at4 > from.getTime() + 30 * day ? at4 - from.getTime() : months * 30.4 * day;
  const at = (f: number) => new Date(from.getTime() + span * f);
  const gates = [at(0.08), at(0.4), at(0.78), at(1), new Date(from.getTime() + span + 90 * day)];
  const shut = blackoutMonths(blackout);
  if (!shut.size) return gates;
  const isFixed = at4 > from.getTime() + 30 * day;
  for (let i = 0; i < 3; i++) {
    const d = weekday(outside(gates[i]!, shut, "before"));
    // Too close to the start or the gate before it: leave the date and let the plan's risks say so.
    if (d.getTime() > (i ? gates[i - 1]! : from).getTime() + 7 * day) gates[i] = d;
  }
  if (!isFixed) gates[3] = weekdayOn(outside(gates[3]!, shut, "after"));
  return gates;
}

export const fmtShort = (d: Date) =>
  d.toLocaleDateString("en-AU", { day: "numeric", month: "short" });
export const fmtMonth = (d: Date) =>
  d.toLocaleDateString("en-AU", { month: "short", year: "numeric" });

/** Work isn't due on a weekend: Saturday and Sunday move back to Friday. */
function weekday(d: Date): Date {
  const back = d.getDay() === 6 ? 1 : d.getDay() === 0 ? 2 : 0;
  return back ? new Date(d.getFullYear(), d.getMonth(), d.getDate() - back, 12) : d;
}

/** A date moved later never lands on a weekend either: it goes on to Monday. */
function weekdayOn(d: Date): Date {
  const on = d.getDay() === 6 ? 2 : d.getDay() === 0 ? 1 : 0;
  return on ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + on, 12) : d;
}

/** A default due date for each task: spread across its gate's window, outside any blackout. */
export function dueDates(
  plan: Plan,
  gates: Date[],
  from = new Date(),
  blackout?: string,
): Map<string, Date> {
  const out = new Map<string, Date>();
  const shut = blackoutMonths(blackout);
  const clear = (d: Date, end: Date) => {
    if (!shut.has(d.getMonth())) return d;
    const later = weekdayOn(outside(d, shut, "after"));
    return later <= end ? later : weekday(outside(d, shut, "before"));
  };
  for (let g = 1; g <= 5; g++) {
    const tasks = plan.tasks.filter((t) => t.gate === g);
    const start = g === 1 ? from : gates[g - 2]!;
    const end = gates[g - 1]!;
    tasks.forEach((t, i) => {
      const f = (i + 1) / (tasks.length + 1);
      out.set(
        t.id,
        clear(
          weekday(new Date(start.getTime() + (end.getTime() - start.getTime()) * (0.3 + 0.7 * f))),
          end,
        ),
      );
    });
  }
  return out;
}

/** The tasks this one waits for: what people set, else what the plan says. */
export function waitsFor(plan: Plan, tr: Tracker, id: string): PlanTask[] {
  const ids = tr.tasks[id]?.after ?? plan.tasks.find((t) => t.id === id)?.after ?? [];
  const pick = new Set(ids.filter((x) => x !== id));
  return plan.tasks.filter((t) => pick.has(t.id));
}

export type OrderClash = { task: PlanTask; first: PlanTask; why: "dates" | "loop" };

/** Tasks due before something they wait for, and tasks that wait for each other. */
export function orderClashes(plan: Plan, tr: Tracker, dueOf: (id: string) => string): OrderClash[] {
  const before = new Map(plan.tasks.map((t) => [t.id, waitsFor(plan, tr, t.id)]));
  const reaches = (from: string, to: string) => {
    const seen = new Set<string>();
    const queue = [from];
    while (queue.length) {
      const id = queue.pop()!;
      if (id === to) return true;
      if (seen.has(id)) continue;
      seen.add(id);
      queue.push(...(before.get(id) ?? []).map((x) => x.id));
    }
    return false;
  };
  return plan.tasks.flatMap((task) =>
    before.get(task.id)!.flatMap((first): OrderClash[] => {
      if (reaches(first.id, task.id)) return [{ task, first, why: "loop" }];
      const [a, b] = [dueOf(first.id), dueOf(task.id)];
      return a && b && a > b && statusOf(tr, task.id) !== "Done"
        ? [{ task, first, why: "dates" }]
        : [];
    }),
  );
}

export const statusOf = (tr: Tracker, id: string): TaskStatus =>
  tr.tasks[id]?.status ?? "Not started";

/** Decision Open/Made — falls back to Done → Made for older trackers. */
export function decisionStatusOf(tr: Tracker, id: string): DecisionStatus {
  const t = tr.tasks[id];
  if (t?.decision) return t.decision;
  return statusOf(tr, id) === "Done" ? "Made" : "Open";
}

/** Risk Open / Mitigating / Closed — falls back to closed boolean. */
export function riskStatusOf(tr: Tracker, id: string): RiskStatus {
  const r = tr.risks[id];
  if (r?.status) return r.status;
  return r?.closed ? "Closed" : "Open";
}

export function isRiskOpen(tr: Tracker, id: string): boolean {
  return riskStatusOf(tr, id) !== "Closed";
}

export const priorityOf = (tr: Tracker, id: string): TaskPriority =>
  tr.tasks[id]?.priority ?? "Medium";

/**
 * Stable, linkable display key (Jira-style). Prefers an existing short key on
 * the task id; otherwise T-01… by plan order so deep links stay human.
 */
export function taskKey(plan: Plan, id: string): string {
  const raw = id.trim();
  if (/^[A-Za-z]+-\d+$/.test(raw)) return raw.toUpperCase();
  if (/^T\d+$/i.test(raw)) return `T-${raw.slice(1)}`;
  const i = plan.tasks.findIndex((t) => t.id === id);
  if (i < 0) return raw.slice(0, 12) || "T-??";
  return `T-${String(i + 1).padStart(2, "0")}`;
}

/** Resolve a URL task param: exact id, or a display key like T-03. */
export function findTask(plan: Plan, ref: string): PlanTask | undefined {
  const q = ref.trim();
  if (!q) return undefined;
  const byId = plan.tasks.find((t) => t.id === q);
  if (byId) return byId;
  const upper = q.toUpperCase();
  return plan.tasks.find((t) => taskKey(plan, t.id) === upper);
}

function newCommentId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/** The first gate with work still open: where the programme is. */
export function currentGate(plan: Plan, tr: Tracker): number {
  for (let g = 1; g <= 5; g++)
    if (plan.tasks.some((t) => t.gate === g && statusOf(tr, t.id) !== "Done")) return g;
  return 5;
}

export function setTask(id: string, patch: TaskTrack) {
  setSession((cur) => {
    const prev = cur.tracker.tasks[id] ?? {};
    const next: TaskTrack = { ...prev, ...patch };
    // Keep decision status and workflow status aligned when either moves.
    if (patch.decision === "Made" && patch.status === undefined) next.status = "Done";
    if (patch.decision === "Open" && patch.status === undefined && prev.status === "Done")
      next.status = "Not started";
    if (patch.status === "Done" && patch.decision === undefined) next.decision = "Made";
    if (
      patch.status &&
      patch.status !== "Done" &&
      patch.decision === undefined &&
      prev.decision === "Made"
    )
      next.decision = "Open";
    if (patch.choice !== undefined && !patch.choice.trim()) delete next.choice;

    // Default choice when marking an outside decision Made.
    if (isOutsideDecisionId(id) && patch.decision === "Made" && !next.choice?.trim()) {
      next.choice = "Stays as it is";
    }

    // Scope outside cards follow Decisions Open/Made (not every choice keystroke).
    let scope = cur.scope;
    if (isOutsideDecisionId(id) && scope.data && patch.decision) {
      const kind: Outside["kind"] = next.decision === "Made" ? "stays" : "undecided";
      const outs = scope.data.outside ?? [];
      const at = outs.findIndex((o) => o?.name && outsideDecisionId(o.name) === id);
      if (at >= 0 && outs[at]!.kind !== kind) {
        const curOut = outs[at]!;
        const updated: Outside = { ...curOut, kind };
        const label =
          kind === "stays"
            ? `Decision: ${curOut.name} stays as it is`
            : `Reopened decision: ${curOut.name}`;
        scope = {
          ...scope,
          data: {
            ...scope.data,
            outside: outs.map((o, i) => (i === at ? updated : o)),
          },
          history: pushScopeSnapshot(scope, label),
          madeAt: new Date().toISOString(),
        };
      }
    }

    return {
      tracker: {
        ...cur.tracker,
        tasks: { ...cur.tracker.tasks, [id]: next },
      },
      ...(scope !== cur.scope ? { scope } : {}),
    };
  });
}

/** Append a comment on a tracked task (persists on the active scenario). */
export function addTaskComment(id: string, text: string, who?: string) {
  const body = text.trim();
  if (!body) return;
  const comment: TaskComment = {
    id: newCommentId(),
    at: new Date().toISOString(),
    text: body,
    ...(who?.trim() ? { who: who.trim() } : {}),
  };
  setSession((cur) => {
    const prev = cur.tracker.tasks[id] ?? {};
    return {
      tracker: {
        ...cur.tracker,
        tasks: {
          ...cur.tracker.tasks,
          [id]: { ...prev, comments: [...(prev.comments ?? []), comment] },
        },
      },
    };
  });
}

export function removeTaskComment(taskId: string, commentId: string) {
  setSession((cur) => {
    const prev = cur.tracker.tasks[taskId];
    if (!prev?.comments?.length) return {};
    return {
      tracker: {
        ...cur.tracker,
        tasks: {
          ...cur.tracker.tasks,
          [taskId]: {
            ...prev,
            comments: prev.comments.filter((c) => c.id !== commentId),
          },
        },
      },
    };
  });
}

export function setRisk(id: string, patch: RiskTrack) {
  setSession((cur) => {
    const prev = cur.tracker.risks[id] ?? {};
    const next: RiskTrack = { ...prev, ...patch };
    if (patch.status !== undefined) next.closed = patch.status === "Closed";
    else if (patch.closed !== undefined) next.status = patch.closed ? "Closed" : "Open";
    return {
      tracker: {
        ...cur.tracker,
        risks: { ...cur.tracker.risks, [id]: next },
      },
    };
  });
}

/**
 * Builds the plan, working out the scope, the integrations and the vendor
 * gotchas first if they haven't been. The page shows each step as it runs; Stop (stopAll) ends the
 * step under way and the chain does not go on to the next one.
 */
export async function buildPlan() {
  const run = stopEpoch();
  const here = sameProject();
  const stopped = () => stopEpoch() !== run;
  // Clear an old failure so it doesn't sit above the steps while they run.
  if (getSession().plan.status === "error" || getSession().plan.stopped)
    setSession((cur) => {
      const { error: _e, stopped: _s, ...rest } = cur.plan;
      return { plan: { ...rest, status: cur.plan.data ? "done" : "idle" } };
    });
  if (!getSession().scope.data) await startScope();
  if (!here()) return;
  if (stopped()) return markPlanStopped();
  const scope = getSession().scope;
  if (!scope.data) {
    const error = scope.error ?? "Couldn't work out the scope.";
    setSession((cur) => ({
      plan: cur.plan.data ? { ...cur.plan, error } : { ...cur.plan, status: "error", error },
    }));
    return;
  }
  // Integrations and vendor gotchas become plan tasks and risks, so work them
  // out first, side by side. The plan still runs without them if they fail.
  await Promise.all([
    getSession().connects.data ? null : startConnects(),
    getSession().gotchas.data ? null : startGotchas(),
  ]);
  if (!here()) return;
  if (stopped()) return markPlanStopped();
  await startPlan();
}

/** Stopped before the plan itself started: don't start it again by itself. */
function markPlanStopped() {
  setSession((cur) =>
    cur.plan.data ? {} : { plan: { ...cur.plan, status: "idle", stopped: true } },
  );
}

/** The calendar day where the person is. toISOString would give the day before in Australia. */
const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const toIso = iso;

/** The plan as a workbook: tasks, risks, gates. */
export function planSheets(
  plan: Plan,
  tr: Tracker,
  gates: Date[],
  due: Map<string, Date>,
): SheetOut[] {
  return [
    {
      name: "Tasks",
      about: "Every task, by gate and workstream, with its owner, due date and status",
      columns: [
        ["Key", "Task reference. Use it in status reports and change requests."],
        ["Gate", "The gate the task must be done by. A gate is a go or no-go checkpoint."],
        ["Workstream", "Which team carries the task."],
        ["Owner (role)", "The role that owns the task."],
        ["Assignee", "The named person, once you assign one."],
        ["Due", "Your due date if you set one, otherwise the date worked out back from the gate."],
        ["Priority", "The priority set in the tracker."],
        ["Status", "As tracked in ezrp."],
        ["Comments", "How many comments the task has in ezrp."],
        ["Comes from", "The scope line, gotcha, integration or map step that created the task."],
        ["Days of work", "As judged by the person doing it. Blank until someone sets it."],
        ["Starts after", "The tasks that must finish first."],
      ],
      widths: [10, 54, 20, 20, 22, 20, 12, 12, 14, 10, 30, 12, 24],
      rows: [
        [
          "Key",
          "Task",
          "Gate",
          "Workstream",
          "Owner (role)",
          "Assignee",
          "Due",
          "Priority",
          "Status",
          "Comments",
          "Comes from",
          "Days of work",
          "Starts after",
        ],
        ...plan.tasks.map((t) => [
          taskKey(plan, t.id),
          t.title,
          `${t.gate} ${GATES[t.gate - 1] ?? ""}`,
          t.workstream,
          t.owner,
          tr.tasks[t.id]?.who ?? "",
          tr.tasks[t.id]?.due ?? (due.get(t.id) ? iso(due.get(t.id)!) : ""),
          priorityOf(tr, t.id),
          statusOf(tr, t.id),
          (tr.tasks[t.id]?.comments ?? []).length,
          t.from,
          tr.tasks[t.id]?.effort ?? "",
          waitsFor(plan, tr, t.id)
            .map((x) => taskKey(plan, x.id))
            .join(", "),
        ]),
      ] as (string | number)[][],
    },
    {
      name: "Risks",
      about: "The risk register: what could go wrong, who owns it and how to reduce it",
      columns: [
        [
          "Level",
          "High, medium or low, judged from the evidence on your maps and the vendor gotchas.",
        ],
        ["Comes from", "Where the risk was found: a pain point, gap or gotcha."],
        ["Status", "Open until you close it in the tracker."],
      ],
      widths: [8, 54, 10, 22, 20, 30, 50, 10],
      rows: [
        ["ID", "Risk", "Level", "Owner (role)", "Who", "Comes from", "Mitigation", "Status"],
        ...plan.risks.map((r) => [
          r.id,
          r.title,
          r.level,
          r.owner,
          tr.risks[r.id]?.who ?? "",
          r.from,
          r.mitigation,
          riskStatusOf(tr, r.id),
        ]),
      ] as (string | number)[][],
    },
    {
      name: "Gates",
      about: "The five gates, their target dates and progress",
      widths: [6, 24, 14, 10, 10],
      rows: [
        ["Gate", "Name", "Target", "Tasks", "Done"],
        ...GATES.map((g, i) => {
          const ts = plan.tasks.filter((t) => t.gate === i + 1);
          return [
            i + 1,
            g,
            iso(gates[i]!),
            ts.length,
            ts.filter((t) => statusOf(tr, t.id) === "Done").length,
          ];
        }),
      ] as (string | number)[][],
    },
  ];
}

/** README cover for the plan and tracker workbooks. */
export function planReadme(
  plan: Plan,
  tr: Tracker,
  gates: Date[],
  project: string,
  kind: "plan" | "tracker",
): Readme {
  const done = plan.tasks.filter((t) => statusOf(tr, t.id) === "Done").length;
  const open = plan.risks.filter((r) => !tr.risks[r.id]?.closed);
  const fmt = (d: Date | undefined) =>
    d ? d.toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" }) : "";
  return {
    title: kind === "plan" ? "Implementation plan" : "Plan and tracker",
    project,
    summary: `${plan.name || "The programme"}: a gated implementation plan from mobilisation to benefits, built from your maps, scope, vendor gotchas and integrations. Tasks sit under five gates (${GATES.join(", ")}) and every task says where it came from. ${kind === "tracker" ? "This copy includes the owners, dates and statuses you have tracked so far, so it works as a status snapshot." : "Use it to set up your project schedule and agree owners."}`,
    stats: [
      ["Tasks", `${plan.tasks.length} (${done} done)`],
      [
        "Open risks",
        `${open.length}${open.filter((r) => r.level === "high").length ? ` (${open.filter((r) => r.level === "high").length} high)` : ""}`,
      ],
      ["Target go-live", fmt(gates[3])],
      ["Benefits owned by", fmt(gates[4])],
    ],
    howTo: [
      "Check Gates first: the dates are worked back from your go-live and constraints. Move them in ezrp if they are wrong, then export again.",
      "Filter Tasks by Gate to see what must be done before each go or no-go decision.",
      "Name a person for every owner role, starting with the current gate, and confirm the due dates.",
      "Give every high risk an owner and a mitigation this week. Review the Risks sheet at each steering meeting.",
      "Keep status in ezrp and export again for each report, so the plan and tracker never drift apart. Load the tasks into your scheduling tool if you use one; the IDs stay stable.",
    ],
    notes: [
      "Change management runs through every gate, not only at the end.",
      "A gate is passed when its tasks are done and its sponsor agrees, not when its date arrives.",
      "If scope changes after the baseline, raise a change request so the plan, dates and risks are updated together.",
    ],
  };
}

/** Tasks with every field present: the plan streams in, so some are half-written. */
export function cleanPlan(p: Partial<Plan> | null): Plan | null {
  if (!p) return null;
  return {
    name: p.name ?? "",
    // Shown while it is still being written, so the newest task or risk can
    // stop part way through: every field the pages read has to be there.
    tasks: (p.tasks ?? [])
      .filter((t) => t?.id && t.title && t.gate >= 1 && t.gate <= 5)
      .map((t) => ({ ...t, owner: t.owner ?? "", kind: t.kind ?? "task", from: t.from ?? "" })),
    shaped: (p.shaped ?? []).filter((x) => x?.constraint && x.effect),
    risks: (p.risks ?? [])
      .filter((r) => r?.id && r.title)
      .map((r) => ({
        ...r,
        level: r.level ?? "medium",
        owner: r.owner ?? "",
        from: r.from ?? "",
        mitigation: r.mitigation ?? "",
      })),
    thread: {
      source: p.thread?.source ?? "",
      steps: (p.thread?.steps ?? []).filter((x) => x?.label),
    },
  };
}

// ---------------------------------------------------------------- versions

type KeptKey =
  "scope" | "gotchas" | "plan" | "connects" | "registers" | "tests" | "benefits" | "lessons";

export type ScopeLineEdit = Partial<Pick<ScopeLine, "fit" | "actions" | "comments">>;

/** Snapshot the current scope onto history (newest first), same stack as Versions. */
export function pushScopeSnapshot(phase: Phase<Scope>, note?: string): Version<Scope>[] {
  const old = phase.history ?? [];
  if (phase.status !== "done" || !phase.data) return old;
  return [
    {
      at: phase.madeAt ?? new Date().toISOString(),
      data: phase.data,
      ...(phase.inputs ? { inputs: phase.inputs } : {}),
      ...(phase.basis ? { basis: phase.basis } : {}),
      ...(note ? { note } : {}),
    },
    ...old,
  ].slice(0, KEEP);
}

function newScopeNoteId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `sn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function pushScopeNote(
  log: ScopeNoteEntry[] | undefined,
  entry: Omit<ScopeNoteEntry, "id" | "at"> & { id?: string; at?: string },
): ScopeNoteEntry[] {
  const next: ScopeNoteEntry = {
    id: entry.id ?? newScopeNoteId(),
    at: entry.at ?? new Date().toISOString(),
    lineId: entry.lineId,
    lineText: entry.lineText,
    kind: entry.kind,
    text: entry.text,
    ...(entry.prev ? { prev: entry.prev } : {}),
  };
  return [next, ...(log ?? [])].slice(0, SCOPE_NOTES_KEEP);
}

/** Gate / kind for a scope-line Action that becomes a programme task. */
function actionTaskShape(
  line: ScopeLine,
): Pick<PlanTask, "gate" | "kind" | "owner" | "role" | "workstream"> {
  if (line.fit === "validate")
    return {
      gate: 1,
      kind: "decision",
      owner: "Business owner",
      role: "Business owner",
      workstream: "Process and design",
    };
  if (line.fit === "gap")
    return {
      gate: 2,
      kind: "task",
      owner: "Solution architect",
      role: "Solution architect",
      workstream: "Process and design",
    };
  if (line.fit === "configure")
    return {
      gate: 2,
      kind: "task",
      owner: "Functional consultant",
      role: "Functional consultant",
      workstream: "Process and design",
    };
  return {
    gate: 2,
    kind: "task",
    owner: "Business analyst",
    role: "Business analyst",
    workstream: "Process and design",
  };
}

/**
 * Keep the programme actions register (plan.tasks) in step with fit-gap
 * Actions. Stable id `sa-<lineId>` so regenerating the plan does not double up
 * when the practitioner later re-saves; when Actions is cleared the linked
 * task is removed. No-op when no plan exists yet (digest still carries Actions
 * into the next plan generate).
 */
function syncScopeActionTask(
  planPhase: Phase<Plan>,
  line: ScopeLine,
  actions: string | undefined,
): Phase<Plan> | undefined {
  const plan = cleanPlan(planPhase.data);
  if (!plan) return undefined;
  const taskId = scopeActionTaskId(line.id);
  const others = plan.tasks.filter((t) => t.id !== taskId);
  const body = (actions ?? "").trim();
  if (!body) {
    if (others.length === plan.tasks.length) return undefined;
    return {
      ...planPhase,
      data: { ...plan, tasks: others },
      madeAt: new Date().toISOString(),
    };
  }
  const shape = actionTaskShape(line);
  const title = body.length > 80 ? `${body.slice(0, 77)}…` : body;
  const task: PlanTask = {
    id: taskId,
    title,
    ...shape,
    from: `Fit-gap · ${line.text}`,
  };
  const prev = plan.tasks.find((t) => t.id === taskId);
  if (
    prev &&
    prev.title === task.title &&
    prev.gate === task.gate &&
    prev.kind === task.kind &&
    prev.from === task.from
  ) {
    return undefined;
  }
  return {
    ...planPhase,
    data: { ...plan, tasks: [...others, task] },
    madeAt: new Date().toISOString(),
  };
}

/**
 * Upsert Plan decision tasks for every Scope "outside" card, and align
 * tracker Open/Made with stays vs undecided. Safe to call repeatedly.
 * When no plan exists yet, only the tracker is primed so cards stay actionable.
 */
export function syncOutsideDecisions() {
  setSession((cur) => {
    const outs = (cur.scope.data?.outside ?? []).filter((o) => o?.name);
    if (!outs.length) return {};

    const planPhase = cur.plan;
    const plan = planPhase.data ? cleanPlan(planPhase.data) : null;
    const tasks = plan ? [...plan.tasks] : [];
    const trackerTasks = { ...cur.tracker.tasks };
    let tasksChanged = false;
    let trackerChanged = false;

    for (const o of outs) {
      const id = outsideDecisionId(o.name);
      const title = outsideDecisionTitle(o);
      const from = `Scope · outside · ${o.name}`;
      const task: PlanTask = {
        id,
        title,
        workstream: "Process and design",
        gate: 1,
        owner: "Business owner",
        kind: "decision",
        from,
        role: "Business owner",
        project: "Programme",
      };
      if (plan) {
        const existing = tasks.findIndex((t) => t.id === id);
        if (existing < 0) {
          tasks.push(task);
          tasksChanged = true;
        } else {
          const prev = tasks[existing]!;
          if (prev.title !== task.title || prev.from !== task.from || prev.kind !== "decision") {
            tasks[existing] = { ...prev, ...task };
            tasksChanged = true;
          }
        }
      }

      const prevTrack = trackerTasks[id] ?? {};
      if (o.kind === "stays") {
        const choice = prevTrack.choice?.trim() || o.note?.trim() || "Stays as it is";
        if (
          prevTrack.decision !== "Made" ||
          prevTrack.status !== "Done" ||
          (prevTrack.choice ?? "") !== choice
        ) {
          trackerTasks[id] = {
            ...prevTrack,
            decision: "Made",
            status: "Done",
            choice,
          };
          trackerChanged = true;
        }
      } else if (
        !trackerTasks[id] ||
        prevTrack.decision !== "Open" ||
        prevTrack.status === "Done"
      ) {
        const next: TaskTrack = {
          ...prevTrack,
          decision: "Open",
          status: prevTrack.status === "Done" ? "Not started" : (prevTrack.status ?? "Not started"),
        };
        trackerTasks[id] = next;
        trackerChanged = true;
      }
    }

    if (!tasksChanged && !trackerChanged) return {};

    return {
      ...(plan && tasksChanged
        ? {
            plan: {
              ...planPhase,
              data: { ...plan, tasks },
            },
          }
        : {}),
      ...(trackerChanged ? { tracker: { ...cur.tracker, tasks: trackerTasks } } : {}),
    };
  });
}

export type OutsideEdit = Partial<Pick<Outside, "kind" | "note">>;

/**
 * Change an outside system card (stays / undecided / note). Snapshots scope
 * history, then syncs the linked Plan decision (Open ↔ Made).
 */
export function editOutside(index: number, patch: OutsideEdit, historyNote?: string) {
  setSession((cur) => {
    const phase = cur.scope;
    if (!phase.data || phase.status !== "done") return {};
    const outs = phase.data.outside ?? [];
    const curOut = outs[index];
    if (!curOut?.name) return {};

    const next: Outside = {
      ...curOut,
      ...(patch.kind !== undefined ? { kind: patch.kind } : {}),
      ...(patch.note !== undefined ? { note: patch.note } : {}),
    };
    if (next.kind === curOut.kind && next.note === curOut.note) return {};

    const label =
      historyNote ??
      (patch.kind !== undefined && patch.kind !== curOut.kind
        ? patch.kind === "stays"
          ? `${curOut.name} → stays as it is`
          : `Reopened: ${curOut.name}`
        : `Updated note: ${curOut.name}`);

    const id = outsideDecisionId(curOut.name);
    const prevTrack = cur.tracker.tasks[id] ?? {};
    const comments = [...(prevTrack.comments ?? [])];
    if (curOut.kind !== next.kind || (curOut.note || "") !== (next.note || "")) {
      comments.push({
        id: newCommentId(),
        at: new Date().toISOString(),
        text:
          curOut.kind === "stays"
            ? `Was: stays as it is${curOut.note ? ` — ${curOut.note}` : ""}`
            : `Was: not decided${curOut.note ? ` — ${curOut.note}` : ""}`,
      });
    }
    const track: TaskTrack =
      next.kind === "stays"
        ? {
            ...prevTrack,
            decision: "Made",
            status: "Done",
            choice: next.note?.trim() || "Stays as it is",
            comments,
          }
        : {
            ...prevTrack,
            decision: "Open",
            status:
              prevTrack.status === "Done" ? "Not started" : (prevTrack.status ?? "Not started"),
            comments,
          };

    // Ensure the decision task exists on the plan when one is already built.
    let plan = cur.plan;
    if (plan.data) {
      const clean = cleanPlan(plan.data);
      if (clean) {
        const task: PlanTask = {
          id,
          title: outsideDecisionTitle(next),
          workstream: "Process and design",
          gate: 1,
          owner: "Business owner",
          kind: "decision",
          from: `Scope · outside · ${next.name}`,
          role: "Business owner",
          project: "Programme",
        };
        const i = clean.tasks.findIndex((t) => t.id === id);
        const tasks =
          i < 0
            ? [...clean.tasks, task]
            : clean.tasks.map((t, j) => (j === i ? { ...t, ...task } : t));
        plan = { ...plan, data: { ...clean, tasks } };
      }
    }

    return {
      scope: {
        ...phase,
        data: {
          ...phase.data,
          outside: outs.map((o, i) => (i === index ? next : o)),
        },
        history: pushScopeSnapshot(phase, label),
        madeAt: new Date().toISOString(),
      },
      tracker: {
        ...cur.tracker,
        tasks: { ...cur.tracker.tasks, [id]: track },
      },
      ...(plan !== cur.plan ? { plan } : {}),
    };
  });
}

/**
 * In-place edit on a scope line (fit, actions, comments). Snapshots the
 * previous scope onto Versions history so undo / restore still works, appends
 * to the durable actions+comments log, feeds Actions into the programme
 * actions register when a plan exists, and persists with the session → saved
 * project / active scenario.
 */
export function editScopeLine(id: string, patch: ScopeLineEdit, note?: string) {
  setSession((cur) => {
    const phase = cur.scope;
    if (!phase.data || phase.status !== "done") return {};
    const line = phase.data.lines.find((l) => l.id === id);
    if (!line) return {};

    const next: ScopeLine = { ...line };
    if (patch.fit !== undefined) next.fit = patch.fit;
    if (patch.actions !== undefined) {
      const v = patch.actions.trim();
      if (v) next.actions = v;
      else delete next.actions;
    }
    if (patch.comments !== undefined) {
      const v = patch.comments.trim();
      if (v) next.comments = v;
      else delete next.comments;
    }

    const sameFit = next.fit === line.fit;
    const sameActions = (next.actions ?? "") === (line.actions ?? "");
    const sameComments = (next.comments ?? "") === (line.comments ?? "");
    if (sameFit && sameActions && sameComments) return {};

    const label =
      note ??
      (patch.fit !== undefined && !sameFit
        ? `Fit → ${fitLabel[next.fit]}`
        : patch.actions !== undefined && !sameActions
          ? "Updated actions"
          : "Updated comments");

    let scopeNotes = cur.scopeNotes ?? [];
    if (!sameFit) {
      scopeNotes = pushScopeNote(scopeNotes, {
        lineId: line.id,
        lineText: line.text,
        kind: "fit",
        text: fitLabel[next.fit],
        prev: fitLabel[line.fit],
      });
    }
    if (!sameActions) {
      scopeNotes = pushScopeNote(scopeNotes, {
        lineId: line.id,
        lineText: next.text,
        kind: "actions",
        text: next.actions ?? "",
        ...(line.actions ? { prev: line.actions } : {}),
      });
    }
    if (!sameComments) {
      scopeNotes = pushScopeNote(scopeNotes, {
        lineId: line.id,
        lineText: next.text,
        kind: "comments",
        text: next.comments ?? "",
        ...(line.comments ? { prev: line.comments } : {}),
      });
    }

    const out: Partial<Session> = {
      scope: {
        ...phase,
        data: {
          ...phase.data,
          lines: phase.data.lines.map((l) => (l.id === id ? next : l)),
        },
        history: pushScopeSnapshot(phase, label),
        madeAt: new Date().toISOString(),
      },
      scopeNotes,
    };

    if (!sameActions || (!sameFit && next.actions)) {
      const synced = syncScopeActionTask(cur.plan, next, next.actions);
      if (synced) out.plan = synced;
    }

    // Comments on a line that already has an actions-register task land as a
    // task comment so Plan/Deliver keep the conversation with the action.
    if (!sameComments && (next.comments ?? "").trim()) {
      const taskId = scopeActionTaskId(line.id);
      const plan = cleanPlan((out.plan ?? cur.plan).data);
      if (plan?.tasks.some((t) => t.id === taskId)) {
        const prev = (out.tracker ?? cur.tracker).tasks[taskId] ?? cur.tracker.tasks[taskId] ?? {};
        const comment: TaskComment = {
          id: newCommentId(),
          at: new Date().toISOString(),
          text: next.comments!.trim(),
        };
        out.tracker = {
          ...(out.tracker ?? cur.tracker),
          tasks: {
            ...(out.tracker ?? cur.tracker).tasks,
            [taskId]: { ...prev, comments: [...(prev.comments ?? []), comment] },
          },
          risks: (out.tracker ?? cur.tracker).risks,
        };
      }
    }

    return out;
  });
}

/** Puts an earlier version back; the current one goes into Versions. */
export function restorePhase(key: KeptKey, index: number) {
  const picked = (getSession()[key] as Kept<unknown> | undefined)?.history?.[index];
  setSession((cur) => {
    const p = cur[key] as Kept<unknown> | undefined;
    return p ? ({ [key]: restoreVersion(p, index) } as Partial<Session>) : {};
  });
  if (picked) logOutput("version-restored", key, "", madeOn(picked.at));
}

const madeOn = (at: string) => `The version made on ${new Date(at).toLocaleString("en-AU")}`;

export function restoreBlueprint(stream: string, index: number) {
  const picked = getSession().blueprints[stream]?.history?.[index];
  setSession((cur) => {
    const p = cur.blueprints[stream];
    return p ? { blueprints: { ...cur.blueprints, [stream]: restoreVersion(p, index) } } : {};
  });
  if (picked) logOutput("version-restored", "blueprint", stream, madeOn(picked.at));
}

/** Records what work made before fingerprints existed stands on now. */
export function stampPhase(key: KeptKey, now: string) {
  setSession((cur) => {
    // Optional phases (lessons) may not exist yet.
    const p = cur[key] as Kept<unknown> | undefined;
    return p?.data && p.status === "done" && !p.inputs
      ? ({ [key]: { ...p, inputs: now } } as Partial<Session>)
      : {};
  });
}

export function stampBlueprint(stream: string, now: string) {
  setSession((cur) => {
    const p = cur.blueprints[stream];
    return p?.data && p.status === "done" && !p.inputs
      ? { blueprints: { ...cur.blueprints, [stream]: { ...p, inputs: now } } }
      : {};
  });
}

/** The role behind a task: the plan's own answer, else a best guess from its workstream and owner. */
export function roleOf(t: PlanTask): Role {
  if (t.role && (ROLES as readonly string[]).includes(t.role)) return t.role;
  const o = `${t.owner} ${t.title}`.toLowerCase();
  if (/architect/.test(o)) return "Solution architect";
  if (/test|uat|sit\b/.test(o) || t.kind === "test") return "Tester";
  if (/train/.test(o)) return "Trainer";
  if (/change|comms|communicat|stakeholder|readiness/.test(o)) return "Change lead";
  if (/migrat|data|cleanse|reconcil/.test(o)) return "Data migration lead";
  if (/interface|integration|api|file/.test(o)) return "Integration developer";
  if (/develop|build|report/.test(o)) return "Developer";
  if (/programme|steering|sponsor/.test(o)) return "Programme manager";
  if (/cutover|go\/no-go|plan/.test(o)) return "Project manager";
  if (/partner|consultant|configur/.test(o)) return "Functional consultant";
  if (t.kind === "decision") return "Business owner";
  return "Business analyst";
}

/** The project (value stream) behind a task, else "Programme". */
export function projectOf(t: PlanTask, runs: MapRun[]): string {
  if (t.project && t.project.trim()) return t.project.trim();
  const from = t.from.toLowerCase();
  for (const r of runs) {
    const n = (r.map.name ?? r.name).toLowerCase();
    if (n && from.includes(n)) return r.map.valueStream || "Programme";
  }
  for (const v of valueStreams(runs)) if (from.includes(v.toLowerCase())) return v;
  return "Programme";
}

/** Constraints as text for the plan prompt. */
export function digestConstraints(c: Constraints | undefined): string {
  if (!c) return "";
  const out: string[] = [];
  if (c.date) out.push(`- Fixed go-live date: ${c.date}`);
  for (const f of CONSTRAINT_FIELDS)
    if (c[f.key]?.trim()) out.push(`- ${f.label}: ${c[f.key]!.trim()}`);
  return out.join("\n");
}
