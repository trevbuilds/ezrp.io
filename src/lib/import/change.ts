/**
 * Change control, the way a large ERP programme runs it.
 *
 * Scope and Plan are each agreed once and baselined: a snapshot of what was
 * signed off, by whom, and when. From then on the working copy can still be
 * edited or regenerated, but every difference from the baseline is a change.
 * Changes go into a change request with an impact assessment across scope,
 * plan and delivery, are approved by the right level of authority, and only
 * then become the next baseline version. Rejecting a change can put the
 * baseline back.
 *
 * Nothing here calls the AI. Outputs made from what changed are flagged out
 * of date by their fingerprints (versions.ts) and regenerated only when the
 * person chooses.
 */

import { logActivity } from "./activity";
import { benefitsInputsNow } from "./benefits";
import {
  cleanPlan,
  dueDates,
  gateDates,
  GATES,
  inputsNow,
  toIso,
  type Connects,
  type Plan,
  type Scope,
} from "./phase2";
import { futureInputsNow, futureMaps } from "./future-map";
import { DRAFTED_PAPERS, PAPERS } from "./paper-spec";
import { paperInputsNow } from "./papers";
import { getSession, setSession, type Session } from "./session";
import { isStale, withCurrent } from "./versions";

// ---------------------------------------------------------------- shapes

/** What a change touches. Deliver is the schedule: gate dates and due dates. */
export const AREAS = ["scope", "plan", "deliver"] as const;
export type ChangeArea = (typeof AREAS)[number];
export const areaLabel: Record<ChangeArea, string> = {
  scope: "Scope",
  plan: "Plan",
  deliver: "Schedule",
};

/** The two things that are baselined. Schedule changes are measured against the plan baseline. */
export type BaselineArea = "scope" | "plan";

export type ScopeSnapshot = {
  data: Scope;
  /** Gotchas left out of the plan, and how each carried one is handled. */
  leftOut: string[];
  gotchaAs?: Session["gotchaAs"];
  /** Gotchas carried into the plan, for the record. */
  gotchas: { id: string; title: string }[];
  connects: Connects | null;
  maps: string[];
  /** Names of modules left out of the programme. Baselines made before this was kept don't have it. */
  modulesOut?: string[];
  /** What the scope was made from, so putting it back keeps its out-of-date flag right. */
  inputs?: string;
  basis?: string[];
};

export type PlanSnapshot = {
  data: Plan;
  /** Target date of each gate (ISO), gate 4 being go-live. */
  gates: string[];
  /** Due date of every task (ISO), by task id. */
  due: Record<string, string>;
  golive: string;
  date?: string;
  /** Tasks whose due date someone set by hand. Others follow their gate's dates. */
  set?: string[];
  inputs?: string;
  basis?: string[];
};

export type Baseline = {
  id: string;
  area: BaselineArea;
  version: number;
  at: string;
  /** Who agreed it: a name or a forum ("Steering committee"). */
  by: string;
  note: string;
  /** The change request that made this version, from version 2 on. */
  cr?: string;
  scope?: ScopeSnapshot;
  plan?: PlanSnapshot;
};

export type ChangeItem = {
  area: ChangeArea;
  kind: "added" | "removed" | "changed";
  /** What sort of thing: "Scope line", "Module", "Task", "Gate date"… */
  what: string;
  text: string;
  from?: string;
  to?: string;
  /** For dates: how many days later (positive) or earlier. */
  days?: number;
};

export const CR_STATUSES = [
  "Draft",
  "Submitted",
  "Approved",
  "Rejected",
  "Deferred",
  "Implemented",
  "Withdrawn",
] as const;
export type CrStatus = (typeof CR_STATUSES)[number];
/** Still needs something from someone. */
export const OPEN: CrStatus[] = ["Draft", "Submitted", "Approved", "Deferred"];

export const REASONS = [
  "Business need",
  "Regulatory or compliance",
  "Design finding",
  "Vendor or product",
  "Data or integration finding",
  "Defect or error",
  "Schedule or resourcing",
  "Budget",
] as const;
export type Reason = (typeof REASONS)[number];

export const PRIORITIES = ["Low", "Medium", "High", "Urgent"] as const;
export type Priority = (typeof PRIORITIES)[number];

/** The impact assessment: worked out facts plus the judgement only people can add. */
export type Impact = {
  /** Days the go-live moves (positive is later). Worked out where dates changed; editable. */
  scheduleDays?: number;
  cost: string;
  effort: string;
  benefits: string;
  risk: string;
  /** What happens if the change is not made. */
  ifNot: string;
};

export type CrEvent = { at: string; status: CrStatus; by: string; note: string };

export type ChangeRequest = {
  id: string;
  title: string;
  areas: ChangeArea[];
  reason: Reason;
  priority: Priority;
  description: string;
  raisedBy: string;
  raisedAt: string;
  status: CrStatus;
  /** The differences from the baseline it covers, as they stood when raised. */
  items: ChangeItem[];
  impact: Impact;
  /** The baseline versions it was assessed against. */
  against: Partial<Record<BaselineArea, string>>;
  /** The decision, once made. */
  decision?: { by: string; at: string; note: string };
  /** The baselines it produced when implemented. */
  made?: string[];
  /** What actually changed when it was implemented, if more than was raised. */
  applied?: ChangeItem[];
  log: CrEvent[];
};

export type ChangeControl = {
  baselines: Baseline[];
  requests: ChangeRequest[];
  /** Days a task or gate can move before it needs a change request. */
  tolerance: number;
};

export const DEFAULT_TOLERANCE = 10;
const EMPTY: ChangeControl = { baselines: [], requests: [], tolerance: DEFAULT_TOLERANCE };

export const control = (s: Session): ChangeControl => ({ ...EMPTY, ...(s.change ?? {}) });

/** The latest baseline of scope or plan, or null when it hasn't been baselined. */
export function baselineOf(s: Session, area: BaselineArea): Baseline | null {
  const all = control(s).baselines.filter((b) => b.area === area);
  return all.length ? all[all.length - 1]! : null;
}

// ---------------------------------------------------------------- snapshots

export function scopeSnapshot(s: Session): ScopeSnapshot | null {
  const data = s.scope.data;
  if (!data || s.scope.status !== "done") return null;
  return {
    data,
    leftOut: [...s.leftOut],
    ...(s.gotchaAs ? { gotchaAs: { ...s.gotchaAs } } : {}),
    gotchas: (s.gotchas.data?.gotchas ?? [])
      .filter((g) => g?.id && !s.leftOut.includes(g.id))
      .map((g) => ({ id: g.id, title: g.title })),
    connects: s.connects.status === "done" ? s.connects.data : null,
    maps: s.runs.filter((r) => r.status === "done").map((r) => r.map.name ?? r.name),
    modulesOut: (s.modulesOut ?? []).flatMap((id) => {
      const name = data.modules?.find((m) => m?.id === id)?.name;
      return name ? [name] : [];
    }),
    ...(s.scope.inputs ? { inputs: s.scope.inputs } : {}),
    ...(s.scope.basis ? { basis: s.scope.basis } : {}),
  };
}

/** Gate dates and due dates as the plan and tracker show them. */
export function schedule(s: Session, plan: Plan) {
  const from = new Date(s.startedAt ?? Date.now());
  const gates = gateDates(s.intake.golive, from, s.constraints?.date, s.constraints?.blackout);
  const auto = dueDates(plan, gates, from, s.constraints?.blackout);
  const due: Record<string, string> = {};
  for (const t of plan.tasks) {
    const d = s.tracker.tasks[t.id]?.due ?? (auto.get(t.id) ? toIso(auto.get(t.id)!) : "");
    if (d) due[t.id] = d;
  }
  return { gates: gates.map(toIso), due };
}

export function planSnapshot(s: Session): PlanSnapshot | null {
  const data = cleanPlan(s.plan.data);
  if (!data?.tasks.length || s.plan.status !== "done") return null;
  return {
    data,
    ...schedule(s, data),
    golive: s.intake.golive,
    ...(s.constraints?.date ? { date: s.constraints.date } : {}),
    set: data.tasks.filter((t) => s.tracker.tasks[t.id]?.due).map((t) => t.id),
    ...(s.plan.inputs ? { inputs: s.plan.inputs } : {}),
    ...(s.plan.basis ? { basis: s.plan.basis } : {}),
  };
}

// ---------------------------------------------------------------- differences

const norm = (x: string | undefined) =>
  (x ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const DAY = 24 * 3600 * 1000;
const daysBetween = (a: string, b: string) =>
  Math.round((new Date(`${b}T00:00:00`).getTime() - new Date(`${a}T00:00:00`).getTime()) / DAY);
const fmt = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const signed = (n: number) => `${n > 0 ? "+" : ""}${n} day${Math.abs(n) === 1 ? "" : "s"}`;

/** Two lists matched by a key: what was added, removed, and kept on both sides. */
function match<T>(before: T[], after: T[], key: (x: T) => string) {
  const b = new Map(before.map((x) => [key(x), x]));
  const a = new Map(after.map((x) => [key(x), x]));
  return {
    added: [...a].filter(([k]) => !b.has(k)).map(([, x]) => x),
    removed: [...b].filter(([k]) => !a.has(k)).map(([, x]) => x),
    both: [...a].filter(([k]) => b.has(k)).map(([k, x]) => [b.get(k)!, x] as const),
  };
}

export function diffScope(base: ScopeSnapshot, now: ScopeSnapshot): ChangeItem[] {
  const out: ChangeItem[] = [];
  const push = (x: Omit<ChangeItem, "area">) => out.push({ area: "scope", ...x });
  const modName = (snap: ScopeSnapshot, id: string) =>
    snap.data.modules.find((m) => m.id === id)?.name ?? id;

  const mods = match(base.data.modules ?? [], now.data.modules ?? [], (m) => norm(m.name));
  for (const m of mods.added) push({ kind: "added", what: "Module", text: m.name });
  for (const m of mods.removed) push({ kind: "removed", what: "Module", text: m.name });

  if (base.modulesOut) {
    const out = match(base.modulesOut, now.modulesOut ?? [], norm);
    for (const m of out.added)
      push({ kind: "changed", what: "Module", text: m, from: "in scope", to: "left out" });
    for (const m of out.removed)
      if (now.data.modules.some((x) => norm(x.name) === norm(m)))
        push({ kind: "changed", what: "Module", text: m, from: "left out", to: "in scope" });
  }

  const lines = match(base.data.lines ?? [], now.data.lines ?? [], (l) => norm(l.text));
  for (const l of lines.added)
    push({ kind: "added", what: "Scope line", text: `${modName(now, l.module)}: ${l.text}` });
  for (const l of lines.removed)
    push({ kind: "removed", what: "Scope line", text: `${modName(base, l.module)}: ${l.text}` });
  for (const [b, a] of lines.both) {
    if (b.fit !== a.fit)
      push({ kind: "changed", what: "Fit", text: a.text, from: b.fit, to: a.fit });
    const bm = modName(base, b.module);
    const am = modName(now, a.module);
    if (norm(bm) !== norm(am))
      push({ kind: "changed", what: "Module", text: a.text, from: bm, to: am });
  }

  const outside = match(base.data.outside ?? [], now.data.outside ?? [], (o) => norm(o.name));
  for (const o of outside.added) push({ kind: "added", what: "Out of scope", text: o.name });
  for (const o of outside.removed) push({ kind: "removed", what: "Out of scope", text: o.name });
  for (const [b, a] of outside.both)
    if (b.kind !== a.kind)
      push({
        kind: "changed",
        what: "Out of scope",
        text: a.name,
        from: b.kind === "stays" ? "stays as it is" : "not decided",
        to: a.kind === "stays" ? "stays as it is" : "not decided",
      });

  const maps = match(base.maps, now.maps, norm);
  for (const m of maps.added) push({ kind: "added", what: "Process map", text: m });
  for (const m of maps.removed) push({ kind: "removed", what: "Process map", text: m });

  const got = match(base.gotchas, now.gotchas, (g) => norm(g.title));
  for (const g of got.added) push({ kind: "added", what: "Gotcha carried", text: g.title });
  for (const g of got.removed) push({ kind: "removed", what: "Gotcha carried", text: g.title });

  const ints = match(
    base.connects?.integrations ?? [],
    now.connects?.integrations ?? [],
    (i) => `${norm(i.from)}>${norm(i.to)}>${norm(i.what)}`,
  );
  const intText = (c: ScopeSnapshot, i: { from: string; to: string; what: string }) => {
    const n = new Map((c.connects?.systems ?? []).map((x) => [x.id, x.name]));
    return `${n.get(i.from) ?? i.from} → ${n.get(i.to) ?? i.to}: ${i.what}`;
  };
  // Integrations are only compared once both sides have them: working them out
  // for the first time is not a change of scope.
  if (base.connects && now.connects) {
    for (const i of ints.added) push({ kind: "added", what: "Integration", text: intText(now, i) });
    for (const i of ints.removed)
      push({ kind: "removed", what: "Integration", text: intText(base, i) });
    const sys = match(base.connects.systems ?? [], now.connects.systems ?? [], (x) => norm(x.name));
    for (const x of sys.added) push({ kind: "added", what: "System", text: x.name });
    for (const x of sys.removed) push({ kind: "removed", what: "System", text: x.name });
    for (const [b, a] of sys.both)
      if (b.disposition !== a.disposition)
        push({
          kind: "changed",
          what: "System",
          text: a.name,
          from: b.disposition,
          to: a.disposition,
        });
  }
  return out;
}

/**
 * Plan and schedule differences. A task that moves by no more than the
 * tolerance is a variance the project manager handles, not a change.
 */
export function diffPlan(
  base: PlanSnapshot,
  now: PlanSnapshot,
  tolerance: number,
): { items: ChangeItem[]; variances: ChangeItem[] } {
  const items: ChangeItem[] = [];
  const variances: ChangeItem[] = [];

  const tasks = match(base.data.tasks, now.data.tasks, (t) => norm(t.title));
  for (const t of tasks.added)
    items.push({ area: "plan", kind: "added", what: "Task", text: `${t.title} (gate ${t.gate})` });
  for (const t of tasks.removed)
    items.push({
      area: "plan",
      kind: "removed",
      what: "Task",
      text: `${t.title} (gate ${t.gate})`,
    });
  for (const [b, a] of tasks.both) {
    if (b.gate !== a.gate)
      items.push({
        area: "plan",
        kind: "changed",
        what: "Task gate",
        text: a.title,
        from: `${b.gate} ${GATES[b.gate - 1] ?? ""}`,
        to: `${a.gate} ${GATES[a.gate - 1] ?? ""}`,
      });
    // A due date nobody set by hand just follows its gate, and a gate that
    // moves is a change of its own below: only hand-set dates count here.
    const byHand = !base.set || base.set.includes(b.id) || !!now.set?.includes(a.id);
    const was = base.due[b.id];
    const is = now.due[a.id];
    if (byHand && was && is && was !== is) {
      const d = daysBetween(was, is);
      const item: ChangeItem = {
        area: "deliver",
        kind: "changed",
        what: "Due date",
        text: a.title,
        from: fmt(was),
        to: fmt(is),
        days: d,
      };
      (Math.abs(d) > tolerance ? items : variances).push(item);
    }
  }

  const risks = match(base.data.risks, now.data.risks, (r) => norm(r.title));
  for (const r of risks.added)
    items.push({ area: "plan", kind: "added", what: "Risk", text: `${r.title} (${r.level})` });
  for (const r of risks.removed)
    items.push({ area: "plan", kind: "removed", what: "Risk", text: r.title });
  for (const [b, a] of risks.both)
    if (b.level !== a.level)
      items.push({
        area: "plan",
        kind: "changed",
        what: "Risk level",
        text: a.title,
        from: b.level,
        to: a.level,
      });

  base.gates.forEach((was, i) => {
    const is = now.gates[i];
    if (!is || was === is) return;
    const d = daysBetween(was, is);
    if (!d) return;
    items.push({
      area: "deliver",
      kind: "changed",
      what: i === 3 ? "Go-live" : "Gate date",
      text: `Gate ${i + 1}: ${GATES[i]}`,
      from: fmt(was),
      to: fmt(is),
      days: d,
    });
  });
  return { items, variances };
}

/** A stable signature, to tell whether a difference is already in a change request. */
export const sig = (x: ChangeItem) => `${x.area}|${x.kind}|${x.what}|${norm(x.text)}|${x.to ?? ""}`;

export type Pending = {
  scope: ChangeItem[];
  plan: ChangeItem[];
  deliver: ChangeItem[];
  /** Date moves inside the tolerance. */
  variances: ChangeItem[];
  all: ChangeItem[];
  /** Differences not in any open change request yet. */
  unraised: ChangeItem[];
};

/** Every difference between the working copy and the baselines. */
export function pending(s: Session): Pending {
  const c = control(s);
  const sb = baselineOf(s, "scope");
  const pb = baselineOf(s, "plan");
  const sNow = sb?.scope ? scopeSnapshot(s) : null;
  const pNow = pb?.plan ? planSnapshot(s) : null;
  const scope = sb?.scope && sNow ? diffScope(sb.scope, sNow) : [];
  const p = pb?.plan && pNow ? diffPlan(pb.plan, pNow, c.tolerance) : { items: [], variances: [] };
  const all = [...scope, ...p.items];
  const raised = new Set(
    c.requests.filter((r) => OPEN.includes(r.status)).flatMap((r) => r.items.map(sig)),
  );
  return {
    scope,
    plan: p.items.filter((x) => x.area === "plan"),
    deliver: p.items.filter((x) => x.area === "deliver"),
    variances: p.variances,
    all,
    unraised: all.filter((x) => !raised.has(sig(x))),
  };
}

// ---------------------------------------------------------------- impact

/** What depends on what: a change to one area means revisiting these. */
export const DEPENDS: Record<ChangeArea, string[]> = {
  scope: [
    "Gotchas",
    "Future state maps",
    "Service blueprints",
    "How it connects",
    "Integrations",
    "Requirements",
    "Data migration",
    "Reports",
    "Roles and access",
    "Configuration",
    "Training and change",
    "Testing",
    "Cutover and support",
    "Plan",
    "Benefits register",
  ],
  plan: ["Deliver tracker", "Benefits timing"],
  deliver: ["Benefits timing", "Cutover and blackout periods"],
};

export type Downstream = {
  name: string;
  to:
    | "/app/gotchas"
    | "/app/design"
    | "/app/tests"
    | "/app/plan"
    | "/app/benefit"
    | "/app/access"
    | "/app/config"
    | "/app/people"
    | "/app/cutover";
  /** Which tab of that page, for the pages that have them. */
  search?: Record<string, string>;
  /** Made from inputs that have since changed. */
  stale: boolean;
};

/** Outputs that were made from something that has since changed. Flagged, never regenerated here. */
export function downstream(s: Session): Downstream[] {
  const out: Downstream[] = [];
  const add = (
    name: string,
    to: Downstream["to"],
    p: Parameters<typeof isStale>[0],
    now: () => string,
    search?: Record<string, string>,
  ) => {
    if (!p?.data || p.status !== "done") return;
    out.push({ name, to, ...(search ? { search } : {}), stale: isStale(p, now()) });
  };
  add("Gotchas", "/app/gotchas", s.gotchas, () => inputsNow("gotchas"));
  add("How it connects and integrations", "/app/design", s.connects, () => inputsNow("connects"), {
    tab: "ctx",
  });
  for (const [stream, p] of Object.entries(s.blueprints))
    add(`Service blueprint: ${stream}`, "/app/design", p, () => inputsNow("blueprint", stream), {
      tab: "bp",
    });
  for (const { run, name } of futureMaps(s))
    add(
      `Future state map: ${name}`,
      "/app/design",
      s.futures[run.id],
      () => futureInputsNow(run.id) ?? "",
      { tab: "fs" },
    );
  add("Data migration and reports", "/app/design", s.registers, () => inputsNow("registers"), {
    tab: "dm",
  });
  add("Test scenarios", "/app/tests", s.tests, () => inputsNow("tests"));
  for (const k of DRAFTED_PAPERS)
    add(
      PAPERS[k].title,
      `/app/${k}` as "/app/access" | "/app/config" | "/app/people" | "/app/cutover",
      s.papers?.[k] ?? { data: null, status: "idle" },
      () => paperInputsNow(k),
    );
  add("Plan", "/app/plan", s.plan, () => inputsNow("plan"));
  add("Benefits register", "/app/benefit", s.benefits, benefitsInputsNow, { view: "plan" });
  return out;
}

/** Facts an impact assessment starts from, worked out from the differences. */
export function assess(s: Session, items: ChangeItem[]) {
  const count = (what: string, kind?: ChangeItem["kind"]) =>
    items.filter((x) => x.what === what && (!kind || x.kind === kind)).length;
  const golive = items.find((x) => x.what === "Go-live");
  const slips = items.filter((x) => x.days !== undefined && x.what !== "Go-live");
  const facts: string[] = [];
  const say = (n: number, one: string, many = `${one}s`) =>
    n && facts.push(`${n} ${n === 1 ? one : many}`);
  say(count("Scope line", "added"), "scope line added", "scope lines added");
  say(count("Scope line", "removed"), "scope line removed", "scope lines removed");
  say(count("Fit"), "fit changed", "fits changed");
  say(count("Module", "added"), "module added", "modules added");
  say(count("Module", "removed"), "module removed", "modules removed");
  say(count("Integration", "added"), "integration added", "integrations added");
  say(count("Integration", "removed"), "integration removed", "integrations removed");
  say(count("Task", "added"), "task added", "tasks added");
  say(count("Task", "removed"), "task removed", "tasks removed");
  say(count("Task gate"), "task moved gate", "tasks moved gate");
  say(count("Risk", "added"), "new risk", "new risks");
  say(slips.length, "date moved beyond tolerance", "dates moved beyond tolerance");
  const newGaps = items.filter((x) => x.what === "Fit" && x.to === "gap").length;
  if (newGaps)
    facts.push(
      `${newGaps} line${newGaps === 1 ? "" : "s"} now a gap: likely build or workaround cost`,
    );
  const areas = [...new Set(items.map((x) => x.area))];
  const revisit = [...new Set(areas.flatMap((a) => DEPENDS[a]))];
  return {
    facts,
    scheduleDays: golive?.days,
    areas,
    revisit,
    authority: authority(items),
    staleNow: downstream(s).filter((d) => d.stale),
  };
}

/**
 * Who approves, the usual way authority is delegated: the programme manager
 * within tolerance and inside the plan, a change control board for scope, the
 * steering committee for go-live, modules and anything urgent.
 */
export function authority(items: ChangeItem[], priority?: Priority): string {
  if (
    priority === "Urgent" ||
    items.some((x) => x.what === "Go-live" || x.what === "Module" || x.what === "Process map")
  )
    return "Steering committee";
  if (items.some((x) => x.area === "scope")) return "Change control board";
  return "Programme manager";
}

// ---------------------------------------------------------------- actions

function update(fn: (c: ChangeControl, s: Session) => ChangeControl) {
  setSession((s) => ({ change: fn(control(s), s) }));
}

const nowIso = () => new Date().toISOString();

/** Agree the current scope or plan as the baseline. Returns an error to show, or null. */
export function setBaseline(
  area: BaselineArea,
  by: string,
  note: string,
  cr?: string,
): string | null {
  const s = getSession();
  const snap = area === "scope" ? scopeSnapshot(s) : planSnapshot(s);
  if (!snap) return area === "scope" ? "Work out the scope first." : "Build the plan first.";
  update((c) => {
    const version = c.baselines.filter((b) => b.area === area).length + 1;
    const b: Baseline = {
      id: `${area === "scope" ? "SB" : "PB"}${version}`,
      area,
      version,
      at: nowIso(),
      by: by.trim() || "Not recorded",
      note: note.trim(),
      ...(cr ? { cr } : {}),
      ...(area === "scope" ? { scope: snap as ScopeSnapshot } : { plan: snap as PlanSnapshot }),
    };
    return { ...c, baselines: [...c.baselines, b] };
  });
  const made = baselineOf(getSession(), area)!;
  logActivity(
    "baselined",
    "Change control",
    `Baselined the ${area} as version ${made.version}, agreed by ${made.by}`,
    made.note,
  );
  return null;
}

export function setTolerance(days: number) {
  update((c) => ({ ...c, tolerance: Math.max(0, Math.round(days) || 0) }));
}

export type NewChange = {
  title: string;
  areas: ChangeArea[];
  reason: Reason;
  priority: Priority;
  description: string;
  raisedBy: string;
  items: ChangeItem[];
  impact: Impact;
  submit: boolean;
};

/** Raise a change request. Returns its id. */
export function raiseChange(n: NewChange): string {
  const s = getSession();
  const c = control(s);
  const id = `CR-${String(c.requests.length + 1).padStart(3, "0")}`;
  const status: CrStatus = n.submit ? "Submitted" : "Draft";
  const sb = baselineOf(s, "scope");
  const pb = baselineOf(s, "plan");
  const by = n.raisedBy.trim() || "Not recorded";
  const cr: ChangeRequest = {
    id,
    title: n.title.trim() || "Untitled change",
    areas: n.areas.length ? n.areas : [...new Set(n.items.map((x) => x.area))],
    reason: n.reason,
    priority: n.priority,
    description: n.description.trim(),
    raisedBy: by,
    raisedAt: nowIso(),
    status,
    items: n.items,
    impact: n.impact,
    against: { ...(sb ? { scope: sb.id } : {}), ...(pb ? { plan: pb.id } : {}) },
    log: [
      { at: nowIso(), status: "Draft", by, note: "Raised" },
      ...(n.submit
        ? [{ at: nowIso(), status: "Submitted" as const, by, note: "Submitted for assessment" }]
        : []),
    ],
  };
  update((cur) => ({ ...cur, requests: [...cur.requests, cr] }));
  logActivity(
    "change-raised",
    "Change control",
    `Raised change request ${id} (${cr.title}), ${n.submit ? "submitted for assessment" : "as a draft"} by ${by}`,
  );
  return id;
}

export function editChange(
  id: string,
  patch: Partial<Pick<ChangeRequest, "title" | "description" | "reason" | "priority" | "areas">> & {
    impact?: Partial<Impact>;
  },
) {
  update((c) => ({
    ...c,
    requests: c.requests.map((r) =>
      r.id === id ? { ...r, ...patch, impact: { ...r.impact, ...(patch.impact ?? {}) } } : r,
    ),
  }));
}

/** Move a change request on: submit, approve, reject, defer, withdraw. */
export function moveChange(id: string, status: CrStatus, by: string, note: string) {
  const who = by.trim() || "Not recorded";
  update((c) => ({
    ...c,
    requests: c.requests.map((r) =>
      r.id !== id
        ? r
        : {
            ...r,
            status,
            ...(["Approved", "Rejected", "Deferred"].includes(status)
              ? { decision: { by: who, at: nowIso(), note: note.trim() } }
              : {}),
            log: [...r.log, { at: nowIso(), status, by: who, note: note.trim() }],
          },
    ),
  }));
  const moved = control(getSession()).requests.find((r) => r.id === id);
  if (moved)
    logActivity(
      status === "Rejected" ? "change-rejected" : "change-moved",
      "Change control",
      status === "Rejected"
        ? `Rejected change request ${id} (${moved.title}), decided by ${who}`
        : `Moved change request ${id} (${moved.title}) to ${status}, by ${who}`,
      note,
    );
}

/**
 * Implement an approved change: what is in the working copy now becomes the
 * next baseline version of each area it touches. Outputs made from the old
 * baseline are flagged out of date, not regenerated.
 */
export function implementChange(id: string, by: string): string | null {
  const s = getSession();
  const r = control(s).requests.find((x) => x.id === id);
  if (!r) return "Change request not found.";
  const p = pending(s);
  const touches: BaselineArea[] = [];
  if (r.areas.includes("scope") && baselineOf(s, "scope")) touches.push("scope");
  if ((r.areas.includes("plan") || r.areas.includes("deliver")) && baselineOf(s, "plan"))
    touches.push("plan");
  for (const a of touches) {
    const err = setBaseline(a, by, `${r.id}: ${r.title}`, r.id);
    if (err) return err;
  }
  const after = control(getSession());
  const made = after.baselines.filter((b) => b.cr === id).map((b) => b.id);
  const applied = p.all.filter((x) => touches.includes(x.area === "scope" ? "scope" : "plan"));
  const who = by.trim() || "Not recorded";
  update((c) => ({
    ...c,
    requests: c.requests.map((x) =>
      x.id !== id
        ? x
        : {
            ...x,
            status: "Implemented",
            made,
            applied,
            log: [
              ...x.log,
              {
                at: nowIso(),
                status: "Implemented",
                by: who,
                note: made.length ? `New baseline ${made.join(", ")}` : "No baseline to update",
              },
            ],
          },
    ),
  }));
  logActivity(
    "change-implemented",
    "Change control",
    `Implemented change request ${id} (${r.title}), recorded by ${who}`,
    made.length ? `New baseline ${made.join(", ")}` : "No baseline to update",
  );
  return null;
}

/**
 * Put the baseline back into the working copy, e.g. after a change is
 * rejected. What was on screen is kept as an earlier version.
 */
export function revertToBaseline(area: BaselineArea) {
  const s = getSession();
  const b = baselineOf(s, area);
  if (area === "scope" && b?.scope) {
    const snap = b.scope;
    setSession((cur) => ({
      scope: {
        ...cur.scope,
        data: snap.data,
        status: "done",
        madeAt: b.at,
        ...(snap.inputs ? { inputs: snap.inputs } : {}),
        ...(snap.basis ? { basis: snap.basis } : {}),
        history: withCurrent(cur.scope),
      },
      leftOut: snap.leftOut,
      ...(snap.modulesOut
        ? {
            modulesOut: snap.data.modules
              .filter((m) => snap.modulesOut!.some((name) => norm(name) === norm(m.name)))
              .map((m) => m.id),
          }
        : {}),
      ...(snap.gotchaAs ? { gotchaAs: snap.gotchaAs } : {}),
      ...(snap.connects
        ? {
            connects: {
              ...cur.connects,
              data: snap.connects,
              status: "done" as const,
              history: withCurrent(cur.connects),
            },
          }
        : {}),
    }));
  }
  if (area === "plan" && b?.plan) {
    const snap = b.plan;
    setSession((cur) => {
      const tasks = { ...cur.tracker.tasks };
      // Only dates someone had set by hand go back as set by hand. The rest
      // follow their gate again, so they still move when go-live does.
      const byHand = new Set(snap.set ?? Object.keys(snap.due));
      for (const [id, due] of Object.entries(snap.due)) {
        if (byHand.has(id)) tasks[id] = { ...tasks[id], due };
        else if (tasks[id]?.due) {
          const { due: _due, ...rest } = tasks[id]!;
          tasks[id] = rest;
        }
      }
      const { date: _d, ...rest } = cur.constraints ?? {};
      return {
        plan: {
          ...cur.plan,
          data: snap.data,
          status: "done",
          madeAt: b.at,
          ...(snap.inputs ? { inputs: snap.inputs } : {}),
          ...(snap.basis ? { basis: snap.basis } : {}),
          history: withCurrent(cur.plan),
        },
        tracker: { ...cur.tracker, tasks },
        intake: { ...cur.intake, golive: snap.golive },
        constraints: snap.date ? { ...rest, date: snap.date } : rest,
      };
    });
  }
  if (b?.[area])
    logActivity(
      "baseline-restored",
      "Change control",
      `Put ${area} baseline version ${b.version} back into the working copy`,
    );
}

/** The change register as a workbook. */
export function registerSheets(s: Session) {
  const c = control(s);
  const d = (iso?: string) => (iso ? iso.slice(0, 10) : "");
  return [
    {
      name: "Change register",
      widths: [9, 40, 18, 22, 10, 12, 20, 11, 22, 11, 12, 30, 30, 30, 30, 40],
      rows: [
        [
          "ID",
          "Change",
          "Areas",
          "Reason",
          "Priority",
          "Status",
          "Raised by",
          "Raised",
          "Decided by",
          "Decided",
          "Go-live days",
          "Cost",
          "Effort",
          "Benefits",
          "Risk",
          "Decision note",
        ],
        ...c.requests.map((r) => [
          r.id,
          r.title,
          r.areas.map((a) => areaLabel[a]).join(", "),
          r.reason,
          r.priority,
          r.status,
          r.raisedBy,
          d(r.raisedAt),
          r.decision?.by ?? "",
          d(r.decision?.at),
          r.impact.scheduleDays ?? "",
          r.impact.cost,
          r.impact.effort,
          r.impact.benefits,
          r.impact.risk,
          r.decision?.note ?? "",
        ]),
      ] as (string | number)[][],
    },
    {
      name: "Change items",
      widths: [9, 12, 10, 16, 60, 18, 18, 8],
      rows: [
        ["CR", "Area", "Kind", "What", "Item", "From", "To", "Days"],
        ...c.requests.flatMap((r) =>
          (r.applied ?? r.items).map((x) => [
            r.id,
            areaLabel[x.area],
            x.kind,
            x.what,
            x.text,
            x.from ?? "",
            x.to ?? "",
            x.days ?? "",
          ]),
        ),
      ] as (string | number)[][],
    },
    {
      name: "Baselines",
      widths: [8, 10, 9, 12, 26, 50],
      rows: [
        ["ID", "Area", "Version", "Agreed", "Agreed by", "Note"],
        ...c.baselines.map((b) => [
          b.id,
          b.area === "scope" ? "Scope" : "Plan",
          b.version,
          d(b.at),
          b.by,
          b.note,
        ]),
      ] as (string | number)[][],
    },
  ];
}
