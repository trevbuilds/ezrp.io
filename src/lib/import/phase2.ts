/**
 * Scope, gotchas and plan: what the maps turn into.
 *
 * Each is one call to the mapping endpoint, streamed, built only from the
 * maps (never the raw notes again) so every scope line, gotcha and task can
 * point back to the step it came from.
 */

import { drawable, numberSteps, type PartialMap } from "./process-map";
import { flowOrder } from "./swimlane-layout";
import { getSession, setSession, type MapRun, type Session } from "./session";
import { fingerprint, generate, restoreVersion, stopEpoch, type Kept } from "./versions";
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
  todo: string;
};
export type ScopeModule = { id: string; name: string; why: string };
export type Outside = { name: string; kind: "stays" | "undecided"; note: string };
export type Scope = {
  title: string;
  modules: ScopeModule[];
  lines: ScopeLine[];
  outside: Outside[];
};

export const GOTCHA_KINDS = ["decide", "pilot", "validate", "know"] as const;
export type GotchaKind = (typeof GOTCHA_KINDS)[number];
export const gotchaLabel: Record<GotchaKind, string> = {
  decide: "Decide before design",
  pilot: "Check in a pilot",
  validate: "Validate first",
  know: "Good to know",
};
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
export type TaskTrack = { status?: TaskStatus; who?: string; due?: string };
export type RiskTrack = { who?: string; closed?: boolean };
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
    }),
  ),
  blocking: str,
  extensions: arr(obj({ id: str, name: str, kind: en(EXT_KINDS), why: str })),
  layers: arr(obj({ id: str, name: str, what: str, parts: strs, note: str })),
});

// ---------------------------------------------------------------- digests for the model

/** Step numbers as the maps show them ("4", "G1"), by step id, for one map. */
export function stepNumbers(map: PartialMap): Map<string, string> {
  const { steps, flows } = drawable(map);
  return numberSteps(flowOrder(steps, flows).order);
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
            }${s.pain ? ` PAIN: ${s.pain}` : ""}${s.kind === "gap" ? " GAP: not in the notes" : ""}`,
        )
        .join("\n");
      const wrong = (m.whereItGoesWrong ?? []).map((w) => `  - ${w.title}: ${w.text}`).join("\n");
      return `## Map "${r.id}": ${m.name ?? r.name} (${m.valueStream ?? ""})\n${steps}${
        wrong ? `\n Where it goes wrong:\n${wrong}` : ""
      }${m.systems?.length ? `\n Systems today: ${m.systems.join(", ")}` : ""}`;
    })
    .join("\n\n");
}
const order = (n: string) => (n.startsWith("G") ? 1000 + Number(n.slice(1)) : Number(n) || 0);

function digestScope(scope: Scope): string {
  const mods = new Map(scope.modules.map((m) => [m.id, m.name]));
  return scope.lines
    .map(
      (l) =>
        `- [${l.id}] ${mods.get(l.module) ?? l.module}: ${l.text} — ${fitLabel[l.fit] ?? l.fit}; map "${l.map}" ${l.steps.join(", ")}${
          l.todo ? `; ${l.todo}` : ""
        }`,
    )
    .join("\n");
}

function digestGotchas(g: Gotchas | null, left: string[], as: Session["gotchaAs"] = {}): string {
  if (!g) return "";
  return g.gotchas
    .filter((x) => !left.includes(x.id))
    .map(
      (x) =>
        `- [${x.id}] ${x.title} (${gotchaLabel[x.kind]}; plan as ${as[x.id] ?? x.planAs}): ${x.ask}`,
    )
    .join("\n");
}

// ---------------------------------------------------------------- runners

type PhaseKey = "scope" | "gotchas" | "plan" | "connects";

function runPhase<T>(key: PhaseKey, text: string) {
  return generate<T>({
    mode: key,
    text,
    get: () => getSession()[key] as Phase<T>,
    set: (p) => setSession({ [key]: p } as Partial<Session>),
  });
}

/** What each step is made from, as sent to the AI. */
export const inputText = {
  scope: (s: Session) => digestMaps(s.runs),
  gotchas: (s: Session) =>
    `${digestMaps(s.runs)}\n\n# Scope\n${s.scope.data ? digestScope(s.scope.data) : "(not worked out yet)"}`,
  connects: (s: Session) =>
    `${digestMaps(s.runs)}\n\n# Scope\n${s.scope.data ? digestScope(s.scope.data) : "(not worked out yet)"}`,
  plan: (s: Session) =>
    `${digestMaps(s.runs)}\n\n# Scope\n${s.scope.data ? digestScope(s.scope.data) : "(none)"}\n\n# Gotchas to carry into the plan\n${
      digestGotchas(s.gotchas.data, s.leftOut, s.gotchaAs) || "(none)"
    }\n\n# Integrations and system decisions\n${digestConnects(s.connects.data) || "(not worked out yet)"}${
      digestDesign(s) ? `\n\n# Future-state design decisions still to make\n${digestDesign(s)}` : ""
    }${digestConstraints(s.constraints) ? `\n\n# Constraints the plan must respect\n${digestConstraints(s.constraints)}` : ""}\n\n# Projects (value streams)\n${valueStreams(s.runs).join(", ")}`,
  blueprint: (s: Session, stream: string) => {
    const scope = s.scope.data;
    const ids = new Set(streamMaps(s.runs, stream).map((r) => r.id));
    const scopeText = scope
      ? digestScope({ ...scope, lines: scope.lines.filter((l) => ids.has(l.map)) })
      : "(not worked out yet)";
    return `${digestMaps(streamMaps(s.runs, stream))}\n\n# Scope for this value stream\n${scopeText}${
      s.connects.data ? `\n\n# Systems\n${digestConnects(s.connects.data)}` : ""
    }`;
  },
};

/** The fingerprint a step would have if it were made now, to compare with what it was made from. */
export function inputsNow(
  mode: "scope" | "gotchas" | "plan" | "connects" | "blueprint",
  stream = "",
): string {
  const s = getSession();
  const text = mode === "blueprint" ? inputText.blueprint(s, stream) : inputText[mode](s);
  return fingerprint(mode, text, s.intake, stream);
}

export function startScope() {
  return runPhase<Scope>("scope", inputText.scope(getSession()));
}

export function startGotchas() {
  return runPhase<Gotchas>("gotchas", inputText.gotchas(getSession()));
}

export function startPlan() {
  return runPhase<Plan>("plan", inputText.plan(getSession()));
}

function digestDesign(s: Session): string {
  return Object.values(s.blueprints)
    .flatMap((p) => (p.status === "done" && p.data ? (p.data.decisions ?? []) : []))
    .filter((d) => d?.question)
    .map((d) => `- ${d.question} (recommended: ${d.recommendation})`)
    .join("\n");
}

function digestConnects(c: Connects | null): string {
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
  return runPhase<Connects>("connects", inputText.connects(getSession()));
}

/** The future-state service blueprint for one value stream. */
export function startBlueprint(stream: string) {
  return generate<Blueprint>({
    mode: "blueprint",
    stream,
    text: inputText.blueprint(getSession(), stream),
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

/** Target dates for the five gates, from today and the go-live answer. */
export function gateDates(golive: string, from = new Date(), fixed?: string): Date[] {
  const months = MONTHS[golive] ?? 12;
  const day = 24 * 3600 * 1000;
  const at4 = fixed ? new Date(`${fixed}T00:00:00`).getTime() : NaN;
  const span = at4 > from.getTime() + 30 * day ? at4 - from.getTime() : months * 30.4 * day;
  const at = (f: number) => new Date(from.getTime() + span * f);
  return [at(0.08), at(0.4), at(0.78), at(1), new Date(from.getTime() + span + 90 * day)];
}

export const fmtShort = (d: Date) =>
  d.toLocaleDateString("en-AU", { day: "numeric", month: "short" });
export const fmtMonth = (d: Date) =>
  d.toLocaleDateString("en-AU", { month: "short", year: "numeric" });

/** A default due date for each task: spread across its gate's window. */
export function dueDates(plan: Plan, gates: Date[], from = new Date()): Map<string, Date> {
  const out = new Map<string, Date>();
  for (let g = 1; g <= 5; g++) {
    const tasks = plan.tasks.filter((t) => t.gate === g);
    const start = g === 1 ? from : gates[g - 2]!;
    const end = gates[g - 1]!;
    tasks.forEach((t, i) => {
      const f = (i + 1) / (tasks.length + 1);
      out.set(
        t.id,
        new Date(start.getTime() + (end.getTime() - start.getTime()) * (0.3 + 0.7 * f)),
      );
    });
  }
  return out;
}

export const statusOf = (tr: Tracker, id: string): TaskStatus =>
  tr.tasks[id]?.status ?? "Not started";

/** The first gate with work still open: where the programme is. */
export function currentGate(plan: Plan, tr: Tracker): number {
  for (let g = 1; g <= 5; g++)
    if (plan.tasks.some((t) => t.gate === g && statusOf(tr, t.id) !== "Done")) return g;
  return 5;
}

export function setTask(id: string, patch: TaskTrack) {
  setSession((cur) => ({
    tracker: {
      ...cur.tracker,
      tasks: { ...cur.tracker.tasks, [id]: { ...cur.tracker.tasks[id], ...patch } },
    },
  }));
}

export function setRisk(id: string, patch: RiskTrack) {
  setSession((cur) => ({
    tracker: {
      ...cur.tracker,
      risks: { ...cur.tracker.risks, [id]: { ...cur.tracker.risks[id], ...patch } },
    },
  }));
}

/**
 * Builds the plan, working out the scope and the integrations first if they
 * haven't been. The page shows each step as it runs; Stop (stopAll) ends the
 * step under way and the chain does not go on to the next one.
 */
export async function buildPlan() {
  const run = stopEpoch();
  const stopped = () => stopEpoch() !== run;
  // Clear an old failure so it doesn't sit above the steps while they run.
  if (getSession().plan.status === "error" || getSession().plan.stopped)
    setSession((cur) => {
      const { error: _e, stopped: _s, ...rest } = cur.plan;
      return { plan: { ...rest, status: cur.plan.data ? "done" : "idle" } };
    });
  if (!getSession().scope.data) await startScope();
  if (stopped()) return markPlanStopped();
  const scope = getSession().scope;
  if (!scope.data) {
    const error = scope.error ?? "Couldn't work out the scope.";
    setSession((cur) => ({
      plan: cur.plan.data ? { ...cur.plan, error } : { ...cur.plan, status: "error", error },
    }));
    return;
  }
  // Integrations and system decisions become plan tasks, so work them out first.
  // The plan still runs without them if they fail.
  if (!getSession().connects.data) await startConnects();
  if (stopped()) return markPlanStopped();
  await startPlan();
}

/** Stopped before the plan itself started: don't start it again by itself. */
function markPlanStopped() {
  setSession((cur) =>
    cur.plan.data ? {} : { plan: { ...cur.plan, status: "idle", stopped: true } },
  );
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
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
        ["ID", "Task reference. Use it in status reports and change requests."],
        ["Gate", "The gate the task must be done by. A gate is a go or no-go checkpoint."],
        ["Workstream", "Which team carries the task."],
        [
          "Owner (role)",
          "The role that owns the task. Who is the named person, once you assign one.",
        ],
        ["Due", "Your due date if you set one, otherwise the date worked out back from the gate."],
        ["Status", "Not started, In progress or Done, as tracked in ezrp."],
        ["Comes from", "The scope line, gotcha, integration or map step that created the task."],
      ],
      widths: [8, 54, 20, 20, 22, 20, 12, 14, 30],
      rows: [
        ["ID", "Task", "Gate", "Workstream", "Owner (role)", "Who", "Due", "Status", "Comes from"],
        ...plan.tasks.map((t) => [
          t.id,
          t.title,
          `${t.gate} ${GATES[t.gate - 1] ?? ""}`,
          t.workstream,
          t.owner,
          tr.tasks[t.id]?.who ?? "",
          tr.tasks[t.id]?.due ?? (due.get(t.id) ? iso(due.get(t.id)!) : ""),
          statusOf(tr, t.id),
          t.from,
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
          tr.risks[r.id]?.closed ? "Closed" : "Open",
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
    tasks: (p.tasks ?? []).filter((t) => t?.id && t.title && t.gate >= 1 && t.gate <= 5),
    shaped: (p.shaped ?? []).filter((x) => x?.constraint && x.effect),
    risks: (p.risks ?? []).filter((r) => r?.id && r.title),
    thread: {
      source: p.thread?.source ?? "",
      steps: (p.thread?.steps ?? []).filter((x) => x?.label),
    },
  };
}

// ---------------------------------------------------------------- versions

type KeptKey = "scope" | "gotchas" | "plan" | "connects" | "benefits" | "lessons";

/** Puts an earlier version back; the current one goes into Versions. */
export function restorePhase(key: KeptKey, index: number) {
  setSession((cur) => {
    const p = cur[key] as Kept<unknown> | undefined;
    return p ? ({ [key]: restoreVersion(p, index) } as Partial<Session>) : {};
  });
}

export function restoreBlueprint(stream: string, index: number) {
  setSession((cur) => {
    const p = cur.blueprints[stream];
    return p ? { blueprints: { ...cur.blueprints, [stream]: restoreVersion(p, index) } } : {};
  });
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
