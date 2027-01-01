/**
 * Multi-scenario modelling: one shared current-state baseline (maps, notes,
 * intake), and alternate future-state slices (scope, design, plan, resources).
 *
 * Top-level Session fields stay the active projection so Scope/Plan/Design
 * keep working unchanged; the scenarios array holds every named future.
 */

import { logActivity } from "./activity";
import type { BenefitTrack, Benefits } from "./benefits";
import {
  cleanBrief,
  emptyBrief,
  newBriefId,
  type BriefKey,
  type BriefLine,
  type PlanBrief,
} from "./brief";
import {
  GATES,
  cleanPlan,
  fmtMonth,
  fmtShort,
  gateDates,
  roleOf,
  designDecisions,
  type Blueprint,
  type Connects,
  type Registers,
  TestPack,
  type Constraints,
  type Gotchas,
  type Phase,
  type Plan,
  type Scope,
  type ScopeNoteEntry,
  type Tracker,
} from "./phase2";
import { sameProject } from "./project-epoch";
import { asImpacts, asPersonas, asRequirements, asStakeholders, asWorkshops } from "./process-map";
import type { FutureMap } from "./future-map";
import type { BizCase } from "./business-case";
import type { Papers } from "./papers";
import type { Testing } from "./testing";
import { getSession, setSession, type DecisionChoice, type MapRun, type Session } from "./session";

export type { BriefKey, BriefLine, DepStatus, PlanBrief } from "./brief";
export { DEP_STATUSES, cleanBrief, emptyBrief } from "./brief";

// ---------------------------------------------------------------- shapes

/** One role/effort/cost line that can differ between futures. */
export type ResourceLine = {
  id: string;
  /** Delivery role or free-text resource name. */
  role: string;
  /** Person-days of effort. */
  days: number;
  /** Daily rate in AUD. Blank means effort-only. */
  rate?: number;
  note?: string;
};

/**
 * Future-state that diverges per scenario. Maps and intake stay on the
 * project (shared baseline).
 */
export type Scenario = {
  id: string;
  name: string;
  note?: string;
  scope: Phase<Scope>;
  gotchas: Phase<Gotchas>;
  leftOut: string[];
  /** Module ids left out of this scenario's programme. */
  modulesOut: string[];
  gotchaAs?: Record<string, "decision" | "test" | "task" | "risk">;
  /** Design decision choices for this future. */
  decisionChoice?: DecisionChoice;
  constraints?: Constraints;
  plan: Phase<Plan>;
  tracker: Tracker;
  /** Durable fit-gap Actions / Comments log for this future. */
  scopeNotes?: ScopeNoteEntry[];
  connects: Phase<Connects>;
  registers?: Phase<Registers>;
  tests?: Phase<TestPack>;
  blueprints: Record<string, Phase<Blueprint>>;
  /** Future state process maps, by map id. Missing on scenarios made before them. */
  futures?: Record<string, Phase<FutureMap>>;
  papers?: Papers;
  testing?: Testing;
  bizCase?: BizCase;
  benefits: Phase<Benefits>;
  benefitTrack: Record<string, BenefitTrack>;
  resources: ResourceLine[];
  /** Milestones, dependencies, cutover/comms — lean lines beyond the task list. */
  brief: PlanBrief;
};

export type ScenarioTotals = {
  id: string;
  name: string;
  note?: string;
  tasks: number;
  decisions: number;
  risks: number;
  scopeLines: number;
  modules: number;
  integrations: number;
  openDesign: number;
  effortDays: number;
  cost: number;
  roles: number;
  fixedDate?: string;
};

const idle = <T>(): Phase<T> => ({ data: null, status: "idle" });

export function newScenarioId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `sc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function newResourceId(): string {
  return `r-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

type ScenarioFields = Omit<Scenario, "id" | "name" | "note">;

function deepClone<T>(v: T): T {
  if (typeof structuredClone === "function") return structuredClone(v);
  return JSON.parse(JSON.stringify(v)) as T;
}

/** Fields that belong to a scenario (not the shared current-state baseline). */
export function scenarioProjection(s: Session): ScenarioFields {
  const out: ScenarioFields = {
    scope: s.scope,
    gotchas: s.gotchas,
    leftOut: s.leftOut ?? [],
    modulesOut: s.modulesOut ?? [],
    plan: s.plan,
    tracker: s.tracker ?? { tasks: {}, risks: {} },
    connects: s.connects,
    registers: s.registers,
    tests: s.tests,
    blueprints: s.blueprints ?? {},
    futures: s.futures ?? {},
    papers: s.papers ?? {},
    testing: s.testing ?? {},
    bizCase: s.bizCase ?? {},
    benefits: s.benefits,
    benefitTrack: s.benefitTrack ?? {},
    resources: s.resources ?? [],
    brief: cleanBrief(s.brief),
  };
  if (s.gotchaAs) out.gotchaAs = s.gotchaAs;
  if (s.decisionChoice) out.decisionChoice = s.decisionChoice;
  if (s.constraints) out.constraints = s.constraints;
  if (s.scopeNotes?.length) out.scopeNotes = s.scopeNotes;
  return out;
}

export function projectScenario(sc: Scenario): Partial<Session> {
  const out: Partial<Session> = {
    scope: sc.scope,
    gotchas: sc.gotchas,
    leftOut: sc.leftOut ?? [],
    modulesOut: sc.modulesOut ?? [],
    plan: sc.plan,
    tracker: sc.tracker ?? { tasks: {}, risks: {} },
    connects: sc.connects,
    registers: sc.registers ?? idle(),
    tests: sc.tests ?? idle(),
    blueprints: sc.blueprints ?? {},
    futures: sc.futures ?? {},
    papers: sc.papers ?? {},
    testing: sc.testing ?? {},
    bizCase: sc.bizCase ?? {},
    benefits: sc.benefits,
    benefitTrack: sc.benefitTrack ?? {},
    resources: sc.resources ?? [],
    brief: cleanBrief(sc.brief),
  };
  // Always overwrite optional maps so the previous scenario's choices don't leak.
  out.gotchaAs = sc.gotchaAs ? { ...sc.gotchaAs } : {};
  out.decisionChoice = sc.decisionChoice ? { ...sc.decisionChoice } : {};
  out.constraints = sc.constraints ? { ...sc.constraints } : {};
  out.scopeNotes = sc.scopeNotes?.length ? sc.scopeNotes.map((n) => ({ ...n })) : [];
  return out;
}

function nextDefaultName(existing: Scenario[]): string {
  const n = existing.length + 1;
  if (n === 1) return "Base case";
  if (n === 2) return "Alternate";
  return `Scenario ${n}`;
}

/** Drop version history when cloning so storage stays lean; deep-copy data. */
function slimPhase<T>(p: Phase<T> | undefined): Phase<T> {
  if (!p) return idle();
  const { history: _h, error: _e, stopped: _s, cut: _c, data, ...rest } = p;
  return {
    ...rest,
    data: data == null ? null : deepClone(data),
    status: data ? "done" : p.status === "working" ? "idle" : p.status,
  };
}

function slimScenario(sc: Scenario): Scenario {
  const next: Scenario = {
    ...sc,
    scope: slimPhase(sc.scope),
    gotchas: slimPhase(sc.gotchas),
    plan: slimPhase(sc.plan),
    connects: slimPhase(sc.connects),
    registers: slimPhase(sc.registers),
    tests: slimPhase(sc.tests),
    benefits: slimPhase(sc.benefits),
    blueprints: Object.fromEntries(
      Object.entries(sc.blueprints ?? {}).map(([k, v]) => [k, slimPhase(v)]),
    ),
    futures: Object.fromEntries(
      Object.entries(sc.futures ?? {}).map(([k, v]) => [k, slimPhase(v)]),
    ),
    papers: Object.fromEntries(
      Object.entries(sc.papers ?? {}).map(([k, v]) => [k, slimPhase(v)]),
    ) as Papers,
    testing: deepClone(sc.testing ?? {}),
    bizCase: deepClone(sc.bizCase ?? {}),
    resources: (sc.resources ?? []).map((r) => ({ ...r })),
    brief: {
      milestones: (sc.brief?.milestones ?? []).map((x) => ({ ...x })),
      dependencies: (sc.brief?.dependencies ?? []).map((x) => ({ ...x })),
      analysis: (sc.brief?.analysis ?? []).map((x) => ({ ...x })),
      cutover: (sc.brief?.cutover ?? []).map((x) => ({ ...x })),
    },
    leftOut: [...(sc.leftOut ?? [])],
    modulesOut: [...(sc.modulesOut ?? [])],
    tracker: {
      tasks: Object.fromEntries(
        Object.entries(sc.tracker?.tasks ?? {}).map(([k, v]) => [
          k,
          {
            ...v,
            ...(v.comments ? { comments: v.comments.map((c) => ({ ...c })) } : {}),
          },
        ]),
      ),
      risks: { ...(sc.tracker?.risks ?? {}) },
    },
    benefitTrack: { ...(sc.benefitTrack ?? {}) },
  };
  if (sc.gotchaAs) next.gotchaAs = { ...sc.gotchaAs };
  else delete next.gotchaAs;
  if (sc.decisionChoice) next.decisionChoice = deepClone(sc.decisionChoice);
  else delete next.decisionChoice;
  if (sc.constraints) next.constraints = deepClone(sc.constraints);
  else delete next.constraints;
  if (sc.scopeNotes?.length) next.scopeNotes = sc.scopeNotes.map((n) => ({ ...n }));
  else delete next.scopeNotes;
  return next;
}

function seedFromProjection(s: Session, id: string, name: string): Scenario {
  return {
    id,
    name,
    ...scenarioProjection(s),
    resources: s.resources ?? [],
    brief: cleanBrief(s.brief),
  };
}

/**
 * Guarantee at least one scenario. Existing projects without scenarios get a
 * "Base case" built from whatever future-state is already on the session.
 */
export function ensureScenarios(s: Session): Session {
  const list = s.scenarios ?? [];
  if (!list.length) {
    const id = newScenarioId();
    const base = seedFromProjection(
      { ...s, resources: s.resources ?? [], brief: cleanBrief(s.brief) },
      id,
      "Base case",
    );
    return {
      ...s,
      resources: base.resources,
      brief: base.brief,
      scenarios: [base],
      activeScenarioId: id,
    };
  }
  const id =
    s.activeScenarioId && list.some((x) => x.id === s.activeScenarioId)
      ? s.activeScenarioId
      : list[0]!.id;
  const active = list.find((x) => x.id === id)!;
  return {
    ...s,
    activeScenarioId: id,
    scenarios: list.map((sc) => ({
      ...sc,
      resources: sc.resources ?? [],
      brief: cleanBrief(sc.brief ?? emptyBrief()),
      leftOut: sc.leftOut ?? [],
      modulesOut: sc.modulesOut ?? [],
      tracker: sc.tracker ?? { tasks: {}, risks: {} },
      benefitTrack: sc.benefitTrack ?? {},
      blueprints: sc.blueprints ?? {},
    })),
    ...projectScenario({
      ...active,
      resources: active.resources ?? [],
      brief: cleanBrief(active.brief ?? emptyBrief()),
      leftOut: active.leftOut ?? [],
      modulesOut: active.modulesOut ?? [],
      tracker: active.tracker ?? { tasks: {}, risks: {} },
      benefitTrack: active.benefitTrack ?? {},
      blueprints: active.blueprints ?? {},
    }),
  };
}

/** The open scenario's fields, which also sit at the top of the session. */
export const SCENARIO_KEYS: (
  keyof Scenario | "resources" | "decisionChoice" | "modulesOut" | "brief" | "scopeNotes"
)[] = [
  "scope",
  "gotchas",
  "leftOut",
  "modulesOut",
  "gotchaAs",
  "decisionChoice",
  "constraints",
  "plan",
  "tracker",
  "scopeNotes",
  "connects",
  "registers",
  "tests",
  "blueprints",
  "futures",
  "papers",
  "testing",
  "bizCase",
  "benefits",
  "benefitTrack",
  "resources",
  "brief",
];

/** After a top-level edit, write the active projection back into the list. */
export function syncActiveFromProjection(s: Session, patch: Partial<Session>): Session {
  const base = s.scenarios?.length ? s : ensureScenarios(s);
  const touched = SCENARIO_KEYS.some((k) => k in patch);
  if (!touched) return base;
  const id = base.activeScenarioId ?? base.scenarios![0]!.id;
  const idx = base.scenarios!.findIndex((x) => x.id === id);
  if (idx < 0) return base;
  const prev = base.scenarios![idx]!;
  const next = [...base.scenarios!];
  next[idx] = {
    ...prev,
    ...scenarioProjection(base),
    id: prev.id,
    name: prev.name,
    ...(prev.note ? { note: prev.note } : {}),
  };
  return { ...base, scenarios: next, activeScenarioId: id };
}

function writeActiveIntoList(s: Session): Session {
  return syncActiveFromProjection(s, { plan: s.plan });
}

export function activeScenario(s: Session): Scenario | null {
  const list = s.scenarios ?? [];
  if (!list.length) return null;
  return list.find((x) => x.id === s.activeScenarioId) ?? list[0] ?? null;
}

// ---------------------------------------------------------------- actions

/**
 * Clone a future into a new named scenario and switch to it.
 * Defaults to cloning the active scenario; pass `fromId` to clone another.
 */
export function createScenario(name?: string, note?: string, fromId?: string) {
  setSession((s) => {
    const cur = writeActiveIntoList(ensureScenarios(s));
    const id = newScenarioId();
    const from =
      (fromId ? cur.scenarios!.find((x) => x.id === fromId) : null) ?? activeScenario(cur)!;
    const cloneBase: Scenario = {
      ...from,
      id,
      name: (name ?? "").trim() || nextDefaultName(cur.scenarios!),
      modulesOut: [...(from.modulesOut ?? [])],
    };
    if (note?.trim()) cloneBase.note = note.trim();
    else delete cloneBase.note;
    const clone = slimScenario(cloneBase);
    const scenarios = [...cur.scenarios!, clone];
    return {
      scenarios,
      activeScenarioId: id,
      ...projectScenario(clone),
    };
  });
  const made = activeScenario(getSession());
  if (made)
    logActivity("scenario-created", "Project", `Created the scenario ${made.name} and opened it`);
}

/** Leave a module out of the active scenario, or put it back in. */
export function toggleModuleOut(moduleId: string) {
  const id = moduleId.trim();
  if (!id) return;
  setSession((s) => {
    const out = s.modulesOut ?? [];
    return {
      modulesOut: out.includes(id) ? out.filter((x) => x !== id) : [...out, id],
    };
  });
}

/**
 * The address bar and the picker can each switch while they catch up with one
 * another, so a switch is logged once it has settled, and only if the scenario
 * open now differs from the one before.
 */
let settling: { from: string | undefined; timer: ReturnType<typeof setTimeout> } | null = null;
function logSwitch(from: string | undefined) {
  const start = settling ? settling.from : from;
  if (settling) clearTimeout(settling.timer);
  const here = sameProject();
  const timer = setTimeout(() => {
    settling = null;
    const now = here() ? activeScenario(getSession()) : null;
    if (now && now.id !== start)
      logActivity("scenario-switched", "Project", `Switched to the scenario ${now.name}`);
  }, 400);
  settling = { from: start, timer };
}

export function switchScenario(id: string) {
  const from = getSession().activeScenarioId;
  setSession((s) => {
    const cur = writeActiveIntoList(ensureScenarios(s));
    if (cur.activeScenarioId === id) return {};
    const target = cur.scenarios!.find((x) => x.id === id);
    if (!target) return {};
    return {
      scenarios: cur.scenarios,
      activeScenarioId: id,
      ...projectScenario(target),
    };
  });
  if (getSession().activeScenarioId !== from) logSwitch(from);
}

export function renameScenario(id: string, name: string) {
  const trimmed = name.trim();
  if (!trimmed) return;
  const was = getSession().scenarios?.find((x) => x.id === id)?.name;
  setSession((s) => {
    const list = s.scenarios ?? [];
    if (!list.some((x) => x.id === id)) return {};
    return {
      scenarios: list.map((x) => (x.id === id ? { ...x, name: trimmed } : x)),
    };
  });
  if (was && was !== trimmed)
    logActivity("scenario-renamed", "Project", `Renamed the scenario ${was} to ${trimmed}`);
}

export function setScenarioNote(id: string, note: string) {
  setSession((s) => {
    const list = s.scenarios ?? [];
    if (!list.some((x) => x.id === id)) return {};
    return {
      scenarios: list.map((x) => {
        if (x.id !== id) return x;
        const next = { ...x };
        if (note.trim()) next.note = note.trim();
        else delete next.note;
        return next;
      }),
    };
  });
}

/** Remove a scenario when more than one exists. Switches away if it was active. */
export function deleteScenario(id: string) {
  const was = getSession().scenarios?.find((x) => x.id === id)?.name;
  setSession((s) => {
    const cur = writeActiveIntoList(ensureScenarios(s));
    if ((cur.scenarios?.length ?? 0) <= 1) return {};
    const scenarios = cur.scenarios!.filter((x) => x.id !== id);
    if (scenarios.length === cur.scenarios!.length) return {};
    const nextId =
      cur.activeScenarioId === id ? scenarios[0]!.id : (cur.activeScenarioId ?? scenarios[0]!.id);
    const target = scenarios.find((x) => x.id === nextId)!;
    return {
      scenarios,
      activeScenarioId: nextId,
      ...projectScenario(target),
    };
  });
  if (was && !getSession().scenarios?.some((x) => x.id === id))
    logActivity("scenario-removed", "Project", `Removed the scenario ${was}`);
}

// ---------------------------------------------------------------- resources & compare

export function resourceTotals(lines: ResourceLine[] | undefined): {
  days: number;
  cost: number;
  roles: number;
} {
  const rows = lines ?? [];
  let days = 0;
  let cost = 0;
  for (const r of rows) {
    const d = Number(r.days) || 0;
    days += d;
    cost += d * (Number(r.rate) || 0);
  }
  return { days, cost, roles: rows.length };
}

export function fmtAud(n: number): string {
  if (!Number.isFinite(n) || n === 0) return "$0";
  return n.toLocaleString("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  });
}

export function setResourceLine(id: string, patch: Partial<ResourceLine>) {
  setSession((s) => {
    const resources = [...(s.resources ?? [])];
    const i = resources.findIndex((r) => r.id === id);
    if (i < 0) return {};
    resources[i] = { ...resources[i]!, ...patch, id };
    return { resources };
  });
}

/** Clear the optional daily rate on a resource line. */
export function clearResourceRate(id: string) {
  setSession((s) => ({
    resources: (s.resources ?? []).map((row) => {
      if (row.id !== id) return row;
      const next = { ...row };
      delete next.rate;
      return next;
    }),
  }));
}

export function addResourceLine(seed?: Partial<ResourceLine>) {
  setSession((s) => ({
    resources: [
      ...(s.resources ?? []),
      {
        id: newResourceId(),
        role: seed?.role?.trim() || "",
        days: Number(seed?.days) || 0,
        ...(seed?.rate != null && seed.rate !== 0 ? { rate: Number(seed.rate) } : {}),
        ...(seed?.note?.trim() ? { note: seed.note.trim() } : {}),
      },
    ],
  }));
}

export function removeResourceLine(id: string) {
  setSession((s) => ({ resources: (s.resources ?? []).filter((r) => r.id !== id) }));
}

/**
 * Suggest resource rows from the active plan's delivery roles (effort blank).
 * Does not overwrite existing rows for the same role.
 */
export function suggestResourcesFromPlan() {
  const s = getSession();
  const plan = cleanPlan(s.plan.data);
  if (!plan?.tasks.length) return;
  const have = new Set((s.resources ?? []).map((r) => r.role.trim().toLowerCase()));
  const roles = new Map<string, number>();
  for (const t of plan.tasks) {
    const role = roleOf(t);
    roles.set(role, (roles.get(role) ?? 0) + 1);
  }
  const add: ResourceLine[] = [];
  for (const [role] of [...roles].sort((a, b) => b[1] - a[1])) {
    if (have.has(role.toLowerCase())) continue;
    add.push({ id: newResourceId(), role, days: 0 });
  }
  if (!add.length) return;
  setSession((cur) => ({ resources: [...(cur.resources ?? []), ...add] }));
}

export function scenarioTotals(sc: Scenario, runs: MapRun[] = []): ScenarioTotals {
  const plan = cleanPlan(sc.plan.data);
  const res = resourceTotals(sc.resources);
  const out = new Set(sc.modulesOut ?? []);
  const modules = (sc.scope.data?.modules ?? []).filter((m) => m?.id && !out.has(m.id));
  const scopeLines = (sc.scope.data?.lines ?? []).filter((l) => l?.module && !out.has(l.module));
  return {
    id: sc.id,
    name: sc.name,
    ...(sc.note ? { note: sc.note } : {}),
    tasks: plan?.tasks.length ?? 0,
    decisions: plan?.tasks.filter((t) => t.kind === "decision").length ?? 0,
    risks: plan?.risks.length ?? 0,
    scopeLines: scopeLines.length,
    modules: modules.length,
    integrations: sc.connects.data?.integrations?.length ?? 0,
    openDesign: designDecisions({
      runs,
      blueprints: sc.blueprints ?? {},
      futures: sc.futures ?? {},
    }).length,
    effortDays: res.days,
    cost: res.cost,
    roles: res.roles,
    ...(sc.constraints?.date ? { fixedDate: sc.constraints.date } : {}),
  };
}

/** Snapshot every scenario for the comparison table (flushes active first). */
export function compareScenarios(): ScenarioTotals[] {
  // Persist the live projection so the active row matches the screen.
  setSession((s) => {
    const next = writeActiveIntoList(ensureScenarios(s));
    const patch: Partial<Session> = {};
    if (next.scenarios) patch.scenarios = next.scenarios;
    if (next.activeScenarioId) patch.activeScenarioId = next.activeScenarioId;
    return patch;
  });
  const s = getSession();
  return (s.scenarios ?? []).map((sc) => scenarioTotals(sc, s.runs));
}

// ---------------------------------------------------------------- brief lines (milestones / deps / cutover)

export function addBriefLine(key: BriefKey, seed?: Partial<BriefLine>) {
  setSession((s) => {
    const brief = cleanBrief(s.brief);
    const line: BriefLine = {
      id: newBriefId(key.slice(0, 2)),
      text: seed?.text?.trim() || "",
      ...(seed?.owner?.trim() ? { owner: seed.owner.trim() } : {}),
      ...(seed?.due?.trim() ? { due: seed.due.trim() } : {}),
      ...(seed?.note?.trim() ? { note: seed.note.trim() } : {}),
      ...(seed?.done ? { done: true } : {}),
      ...(seed?.status
        ? { status: seed.status }
        : key === "dependencies"
          ? { status: "Open" }
          : {}),
      ...(seed?.taskId?.trim() ? { taskId: seed.taskId.trim() } : {}),
    };
    return { brief: { ...brief, [key]: [...brief[key], line] } };
  });
}

export function setBriefLine(key: BriefKey, id: string, patch: Partial<BriefLine>) {
  setSession((s) => {
    const brief = cleanBrief(s.brief);
    return {
      brief: {
        ...brief,
        [key]: brief[key].map((row) => {
          if (row.id !== id) return row;
          const next: BriefLine = { ...row, ...patch, id };
          if (patch.owner !== undefined && !patch.owner.trim()) delete next.owner;
          if (patch.due !== undefined && !patch.due.trim()) delete next.due;
          if (patch.note !== undefined && !patch.note.trim()) delete next.note;
          if (patch.taskId !== undefined && !patch.taskId.trim()) delete next.taskId;
          if (patch.status === "Addressed") next.done = true;
          else if (patch.status) delete next.done;
          if (patch.done === false) delete next.done;
          if (patch.done === true && key === "dependencies" && !patch.status)
            next.status = "Addressed";
          return next;
        }),
      },
    };
  });
}

export function removeBriefLine(key: BriefKey, id: string) {
  setSession((s) => {
    const brief = cleanBrief(s.brief);
    return { brief: { ...brief, [key]: brief[key].filter((r) => r.id !== id) } };
  });
}

export function toggleBriefDone(key: BriefKey, id: string) {
  setSession((s) => {
    const brief = cleanBrief(s.brief);
    return {
      brief: {
        ...brief,
        [key]: brief[key].map((row) => {
          if (row.id !== id) return row;
          if (row.done) {
            const next = { ...row };
            delete next.done;
            return next;
          }
          return { ...row, done: true };
        }),
      },
    };
  });
}

/** Gate dates as milestone lines when the brief has none yet. */
export function suggestMilestonesFromGates() {
  const s = getSession();
  const brief = cleanBrief(s.brief);
  if (brief.milestones.length) return;
  const gates = gateDates(
    s.intake.golive,
    new Date(s.startedAt ?? Date.now()),
    s.constraints?.date,
    s.constraints?.blackout,
  );
  const lines: BriefLine[] = GATES.map((g, i) => {
    const d = gates[i]!;
    const due = i === 4 ? `By ${fmtMonth(d)}` : `${fmtShort(d)} ${d.getFullYear()}`;
    return {
      id: newBriefId("ms"),
      text: `${i + 1}. ${g}`,
      due,
      note: "Gate",
    };
  });
  setSession({ brief: { ...brief, milestones: lines } });
}

/** Cutover workstream tasks as a starting cutover/comms checklist. */
export function suggestCutoverFromPlan(plan?: Plan | null) {
  const s = getSession();
  const brief = cleanBrief(s.brief);
  if (brief.cutover.length) return;
  const p = plan ?? cleanPlan(s.plan.data);
  if (!p) return;
  const cut = p.tasks.filter(
    (t) =>
      t.workstream === "Cutover" ||
      /cutover|go.?live|comms|communicat|hypercare|go\/no-go/i.test(t.title),
  );
  if (!cut.length) return;
  setSession({
    brief: {
      ...brief,
      cutover: cut.slice(0, 12).map((t) => ({
        id: newBriefId("co"),
        text: t.title,
        ...(t.owner ? { owner: t.owner } : {}),
        note: t.workstream,
      })),
    },
  });
}

/**
 * Seed the Analysis brief from map BA layers: workshops, RACI/stakeholders,
 * personas, requirements and change-impact follow-ups.
 */
export function suggestAnalysisFromMaps() {
  const s = getSession();
  const brief = cleanBrief(s.brief);
  if (brief.analysis.length) return;
  const lines: BriefLine[] = [];
  const push = (text: string, note: string, owner?: string) => {
    if (!text.trim()) return;
    lines.push({
      id: newBriefId("an"),
      text: text.trim(),
      note,
      ...(owner?.trim() ? { owner: owner.trim() } : {}),
    });
  };

  for (const run of s.runs ?? []) {
    if (run.status !== "done") continue;
    const label = run.map.name ?? run.name;
    for (const w of asWorkshops(run.map)) {
      push(
        `${w.name}: ${w.purpose || "Run elicitation workshop"}`,
        `${label} · ${w.phase || "workshop"}`,
        "Business analyst",
      );
    }
    for (const st of asStakeholders(run.map).filter((x) => x.raci === "A" || x.impact === "high")) {
      push(`Confirm RACI and impact with ${st.name}`, `${label} · stakeholder`, "Business analyst");
    }
    for (const p of asPersonas(run.map)) {
      push(
        `Validate persona "${p.name}" with ${p.represents || p.role || "SMEs"}`,
        `${label} · persona`,
      );
    }
    for (const r of asRequirements(run.map).filter((x) => x.status !== "confirmed")) {
      push(r.text, `${label} · requirement · ${r.status || "draft"}`, "Business analyst");
    }
    for (const i of asImpacts(run.map).filter((x) => x.id !== "impact-summary")) {
      push(
        `Agree change impact for ${i.who}${i.tomorrow ? `: ${i.tomorrow}` : ""}`,
        `${label} · change impact`,
        "Change lead",
      );
    }
  }

  // Programme-level BA initiation / planning lines when maps had little detail.
  if (!lines.length) {
    push("Agree the business analysis plan for this programme", "Initiation", "Business analyst");
    push("Confirm stakeholder RACI from the current-state maps", "Planning", "Business analyst");
    push("Schedule elicitation workshops per value stream", "Elicitation", "Business analyst");
    push(
      "Capture draft requirements and assumptions from the maps",
      "Elicitation",
      "Business analyst",
    );
    push("Draft change impact assessment by role from the maps", "Planning", "Change lead");
  }

  setSession({ brief: { ...brief, analysis: lines.slice(0, 20) } });
}

/** Integration and data tasks that often block other work. */
export function suggestDependenciesFromPlan(plan?: Plan | null) {
  const s = getSession();
  const brief = cleanBrief(s.brief);
  if (brief.dependencies.length) return;
  const p = plan ?? cleanPlan(s.plan.data);
  if (!p) return;
  const deps = p.tasks.filter(
    (t) =>
      t.workstream === "Integrations" ||
      t.workstream === "Data" ||
      /depend|block|before|prerequisite|must precede/i.test(t.title),
  );
  if (!deps.length) return;
  setSession({
    brief: {
      ...brief,
      dependencies: deps.slice(0, 10).map((t) => ({
        id: newBriefId("dp"),
        text: t.title,
        ...(t.owner ? { owner: t.owner } : {}),
        note: `${t.workstream} · gate ${t.gate}`,
        status: "Open" as const,
        taskId: t.id,
      })),
    },
  });
}
