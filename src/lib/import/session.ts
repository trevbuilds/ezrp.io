import type { DeliverableChoices } from "./deliverables";
import { useSyncExternalStore } from "react";

import type { ActivityEntry } from "./activity";
import type { BenefitTrack, Benefits } from "./benefits";
import type { ChangeControl } from "./change";
import type { FutureMap } from "./future-map";
import type { SourceCheck } from "./gotcha-sources";
import { cleanBrief, emptyBrief, type PlanBrief } from "./brief";
import type {
  Blueprint,
  Connects,
  Registers,
  TestPack,
  Constraints,
  Gotchas,
  Phase,
  Plan,
  Scope,
  ScopeNoteEntry,
  Tracker,
} from "./phase2";
import type { Lessons, SharedRecord } from "@/lib/library/lessons";
import type { BizCase } from "./business-case";
import type { Papers } from "./papers";
import type { Testing } from "./testing";
import type { Outline, PartialMap } from "./process-map";
import { projectLetGo } from "./project-epoch";
import {
  ensureScenarios,
  syncActiveFromProjection,
  type ResourceLine,
  type Scenario,
} from "./scenarios";
import type { ResponseFiles, ResponseWork } from "./respond";
import type { SelectionChoices } from "./selection";
import type { RequirementTrack } from "./requirements";
import type { FoundAnswer } from "./unknowns";
import type { Version } from "./versions";
import type { WatchState } from "./watch";
import type { PickedSheet, Workbook } from "./workbook";

export type { ResourceLine, Scenario } from "./scenarios";
export type { BriefLine, PlanBrief } from "./brief";
export type { SelectionChoices } from "./selection";

/**
 * The working session: notes, maps, scope, plan and tracker. Kept in this
 * tab's sessionStorage so a reload doesn't lose the work, and gone when the
 * tab closes: a client's notes never leave the browser except as text sent to
 * draw the maps.
 */

export type DecisionChoice = Record<string, { status: "accepted" | "alternative"; note?: string }>;

export type Intake = {
  role: string;
  organisation: string;
  industry: string;
  size: string;
  vendor: string;
  golive: string;
  /** Optional extra answers, keyed by the question as the model should read it. */
  more: Record<string, string>;
};

export type MapRun = {
  id: string;
  name: string;
  covers: string;
  status: "queued" | "drawing" | "done" | "error";
  map: PartialMap;
  error?: string;
  /** Fingerprint of the notes and answers the map was drawn from. */
  inputs?: string;
  /** The name it was drawn under, once someone has renamed it. */
  drawnAs?: string;
  /** When the current map was drawn (ISO). */
  madeAt?: string;
  /** Earlier drawings, newest first. */
  history?: Version<PartialMap>[];
};

/** What a person says about their project, beyond what the files say. */
export type ProjectMeta = {
  name?: string;
  description?: string;
  sponsor?: string;
  phase?: string;
  /** Archived projects drop out of the main list in My work but are kept. */
  archived?: boolean;
  /** Deleted: hidden at once, restorable until the purge after RETENTION_DAYS. */
  deletedAt?: string;
};

export type Session = {
  workbooks: Workbook[];
  /** "file::sheet" keys left out by the person. */
  excluded: string[];
  intake: Intake;
  outline: Outline | null;
  outlineStatus: "idle" | "reading" | "done" | "error";
  outlineError?: string | undefined;
  chosen: string[];
  /** Names of processes the person took the tick off, so a re-read leaves them off. */
  unticked?: string[];
  runs: MapRun[];
  startedAt: string | null;
  scope: Phase<Scope>;
  gotchas: Phase<Gotchas>;
  /**
   * Published sources found for the gotchas, keyed by gotchaKey (id and a
   * fingerprint of its words). One list for the project: scenarios and earlier
   * versions find their own by what their gotchas say.
   */
  gotchaSources?: Record<string, SourceCheck>;
  /** Gotcha ids the person left out of the plan. */
  leftOut: string[];
  /** How the person chose to carry a gotcha into the plan, where it differs from our suggestion. */
  gotchaAs?: Record<string, "decision" | "test" | "task" | "risk">;
  /**
   * Choices on future-state design recommendations, keyed by decisionKey(stream, decision).
   * `accepted` keeps our recommendation; `alternative` stores their own wording in `note`.
   * Mirrored per active scenario.
   */
  decisionChoice?: DecisionChoice;
  /** Module ids left out of the active scenario's programme. */
  modulesOut?: string[];
  /** The person chose to carry on with files that don't look ERP related. */
  fitOk?: boolean;
  /** Sources taken out of the project, with when. What came only from them was removed from the maps. */
  removedSources?: { name: string; at: string; maps: number }[];
  /** Maps taken out of the project, kept so they can be put back. */
  removedMaps?: { run: MapRun; at: string; movedTo?: string }[];
  /** Value streams in view across the Scope pages; empty means every stream. */
  lens?: string[];
  /** Big picture (every stream in view, compact) or close up (one stream in full). */
  zoom?: "big" | "close";
  /** Limits the plan has to respect. */
  constraints?: Constraints;
  /** Name, description and other details the person gives their project. */
  project?: ProjectMeta;
  /** The person's own calls on the deliverables list, by entry id. One per project. */
  deliverables?: DeliverableChoices;
  plan: Phase<Plan>;
  tracker: Tracker;
  /**
   * Durable fit-gap Actions / Comments log for the active scenario (newest
   * first). Survives beyond the short Versions history stack.
   */
  scopeNotes?: ScopeNoteEntry[];
  /** Systems, their disposition and the integrations between them. */
  connects: Phase<Connects>;
  /** The data to move and the reports, drawn from the maps. */
  registers: Phase<Registers>;
  /** Test scenarios drawn from the maps and requirements. */
  tests: Phase<TestPack>;
  /** Future-state service blueprints, by value stream. */
  blueprints: Record<string, Phase<Blueprint>>;
  /** Future state process maps, by the id of the current-state map each one answers. */
  futures: Record<string, Phase<FutureMap>>;
  /** The documents kept as lists of rows: access, configuration, training, cutover and the logs. */
  papers?: Papers;
  /** Test results and sign-offs. */
  testing?: Testing;
  /** What it costs and gives back, in dollars people entered. */
  bizCase?: BizCase;
  /** The benefits register, and what has been measured against it. */
  benefits: Phase<Benefits>;
  benefitTrack: Record<string, BenefitTrack>;
  /** Lessons this project could teach the Library, made once and kept. */
  lessons?: Phase<Lessons>;
  /**
   * Explicit opt-in: help the Library learn from anonymised lessons from this
   * project. Undefined/false means off — never treat silence as consent.
   */
  shareLessons?: boolean;
  /** Lesson ids the person unticked. */
  lessonsLeftOut?: string[];
  /** What was sent to the Library, and what became of each lesson. */
  lessonsShared?: SharedRecord;
  /** Baselines of scope and plan, and the change requests raised against them. */
  change?: ChangeControl;
  /**
   * Named future-state scenarios. Maps / intake stay shared; each scenario
   * holds its own scope, design, plan and resource/cost lines. Top-level
   * scope/plan/… fields are the active scenario's projection.
   */
  scenarios?: Scenario[];
  /** Which scenario the top-level future-state fields currently show. */
  activeScenarioId?: string;
  /** Resource and cost lines for the active scenario (mirrored in scenarios[]). */
  resources?: ResourceLine[];
  /** Milestones, dependencies, cutover/comms for the active scenario. */
  brief?: PlanBrief;
  /** The buyer's own choices for the selection pack. One per project, never per scenario. */
  selection?: SelectionChoices;
  /** Who owns each requirement and who agreed it, by requirement id. */
  requirementTrack?: Record<string, RequirementTrack>;
  /** Answering a buyer's request. A project holds this or maps, never both. */
  response?: ResponseWork;
  /** The request and the responder's own material. Like workbooks, never saved to the account. */
  responseFiles?: ResponseFiles;
  /** Answers to what the project didn't know, by unknown id, found in files or typed. */
  answers?: Record<string, FoundAnswer>;
  /** Marks of the sheets already checked for answers. */
  harvested?: string[];
  /** Places watched for new material, what was found there, and the assessments made. */
  watch?: WatchState;
  /** Who did what, oldest first. One log for the project, never per scenario. */
  activity?: ActivityEntry[];
  /** How many of the oldest entries have been let go to keep the log to size. */
  activityDropped?: number;
};

export const emptyIntake: Intake = {
  role: "",
  organisation: "",
  industry: "",
  size: "",
  vendor: "",
  golive: "",
  more: {},
};

const initial: Session = {
  workbooks: [],
  excluded: [],
  intake: emptyIntake,
  outline: null,
  outlineStatus: "idle",
  chosen: [],
  runs: [],
  startedAt: null,
  scope: { data: null, status: "idle" },
  gotchas: { data: null, status: "idle" },
  leftOut: [],
  modulesOut: [],
  plan: { data: null, status: "idle" },
  tracker: { tasks: {}, risks: {} },
  connects: { data: null, status: "idle" },
  registers: { data: null, status: "idle" },
  tests: { data: null, status: "idle" },
  blueprints: {},
  futures: {},
  benefits: { data: null, status: "idle" },
  benefitTrack: {},
  resources: [],
  brief: emptyBrief(),
  scenarios: [],
};

/** A project with nothing in it yet. */
export const emptySession = (): Session => initial;

const KEY = "ezrp-session-v1";

/**
 * Anything half-finished, or that failed, restarts as not started, so each
 * page runs it again by itself. A failure saved by an older version of the
 * site would otherwise sit on screen after the fix ships.
 */
export function settle(saved: Session): Session {
  const phase = <T>(p: Phase<T>): Phase<T> => {
    if (p.status !== "working" && p.status !== "error") return p;
    // Something was being regenerated: put the last version back rather than
    // run it again (and pay for it again) without being asked.
    const last = p.history?.[0];
    if (last) {
      const { error: _e, ...rest } = p;
      return {
        ...rest,
        data: last.data,
        status: "done",
        madeAt: last.at,
        ...(last.inputs ? { inputs: last.inputs } : {}),
        history: p.history!.slice(1),
      };
    }
    return { data: null, status: "idle", ...(p.history ? { history: p.history } : {}) };
  };
  const phased: Session = {
    ...saved,
    outlineStatus: saved.outlineStatus === "reading" ? "idle" : saved.outlineStatus,
    runs: saved.runs.map((r) => {
      if (r.status !== "queued" && r.status !== "drawing") return r;
      const last = r.history?.[0];
      return last
        ? {
            ...r,
            status: "done",
            map: last.data,
            madeAt: last.at,
            ...(last.inputs ? { inputs: last.inputs } : {}),
            history: r.history!.slice(1),
          }
        : { ...r, status: "error", error: "Stopped when the page reloaded." };
    }),
    scope: phase(saved.scope),
    gotchas: phase(saved.gotchas),
    plan: phase(saved.plan),
    connects: phase(saved.connects),
    registers: phase(saved.registers ?? { data: null, status: "idle" }),
    tests: phase(saved.tests ?? { data: null, status: "idle" }),
    benefits: phase(saved.benefits),
    ...(saved.lessons ? { lessons: phase(saved.lessons) } : {}),
    blueprints: Object.fromEntries(
      Object.entries(saved.blueprints ?? {}).map(([k, v]) => [k, phase(v)]),
    ),
    futures: Object.fromEntries(Object.entries(saved.futures ?? {}).map(([k, v]) => [k, phase(v)])),
    papers: Object.fromEntries(
      Object.entries(saved.papers ?? {}).map(([k, v]) => [k, phase(v)]),
    ) as Papers,
    resources: saved.resources ?? [],
    modulesOut: saved.modulesOut ?? [],
    brief: cleanBrief(saved.brief),
    scenarios: (saved.scenarios ?? []).map((sc) => ({
      ...sc,
      scope: phase(sc.scope),
      gotchas: phase(sc.gotchas),
      plan: phase(sc.plan),
      connects: phase(sc.connects),
      registers: phase(sc.registers ?? { data: null, status: "idle" }),
      tests: phase(sc.tests ?? { data: null, status: "idle" }),
      benefits: phase(sc.benefits),
      blueprints: Object.fromEntries(
        Object.entries(sc.blueprints ?? {}).map(([k, v]) => [k, phase(v)]),
      ),
      futures: Object.fromEntries(Object.entries(sc.futures ?? {}).map(([k, v]) => [k, phase(v)])),
      papers: Object.fromEntries(
        Object.entries(sc.papers ?? {}).map(([k, v]) => [k, phase(v)]),
      ) as Papers,
      resources: sc.resources ?? [],
      brief: cleanBrief(sc.brief),
      leftOut: sc.leftOut ?? [],
      modulesOut: sc.modulesOut ?? [],
      tracker: sc.tracker ?? { tasks: {}, risks: {} },
      benefitTrack: sc.benefitTrack ?? {},
    })),
  };
  return ensureScenarios(phased);
}

/** What was saved in this tab, if anything. */
function restore(): Session {
  if (typeof sessionStorage === "undefined") return initial;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return initial;
    return settle({ ...initial, ...(JSON.parse(raw) as Partial<Session>) });
  } catch {
    return initial;
  }
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function save() {
  if (typeof sessionStorage === "undefined") return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Too big for the tab's storage: keep everything but the raw notes.
      try {
        sessionStorage.setItem(
          KEY,
          JSON.stringify({ ...state, workbooks: [], responseFiles: undefined }),
        );
      } catch {
        /* nothing more we can do */
      }
    }
  }, 400);
}

let state: Session = restore();
const listeners = new Set<() => void>();

export function getSession(): Session {
  return state;
}

/**
 * A project shared with this person to look at, or to approve, can't be
 * changed from here. Everything that changes a project comes through
 * setSession, so this is the one place that has to say no. The database says
 * no as well.
 */
let readOnly = restoredLock();
/** How many times a change has been turned away, so the page can say why. */
let refused = 0;
/** How a person is looking at a project, which changes nothing in it. */
const VIEW_KEYS = new Set<string>(["lens", "zoom", "activity", "activityDropped"]);

/** After a reload, held from the first moment (the link is saved-projects.ts's). */
function restoredLock(): boolean {
  try {
    const raw =
      typeof sessionStorage === "undefined" ? null : sessionStorage.getItem("ezrp-project-link-v1");
    const role = raw ? (JSON.parse(raw) as { role?: string }).role : undefined;
    return role === "view" || role === "approve";
  } catch {
    return false;
  }
}

export const isReadOnly = () => readOnly;
export function setReadOnly(on: boolean) {
  if (readOnly === on) return;
  readOnly = on;
  refused = 0;
  for (const l of listeners) l();
}
export function refuseChange() {
  if (!readOnly) return;
  refused++;
  for (const l of listeners) l();
}
export const useReadOnly = () =>
  useSyncExternalStore(
    subscribe,
    () => readOnly,
    () => false,
  );
export const useRefused = () =>
  useSyncExternalStore(
    subscribe,
    () => refused,
    () => 0,
  );

function allowed(patch: Partial<Session>): boolean {
  if (Object.keys(patch).every((k) => VIEW_KEYS.has(k))) return true;
  // Looking at another scenario swaps the page over to it and changes none of them.
  const ids = (list: Scenario[] | undefined) => (list ?? []).map((x) => x.id).join();
  return (
    !!patch.activeScenarioId &&
    patch.activeScenarioId !== state.activeScenarioId &&
    ids(patch.scenarios) === ids(state.scenarios)
  );
}

export function setSession(update: Partial<Session> | ((s: Session) => Partial<Session>)) {
  let patch = typeof update === "function" ? update(state) : update;
  if (readOnly) {
    if (!allowed(patch)) {
      const now = state as unknown as Record<string, unknown>;
      const changes = Object.entries(patch).some(
        ([k, v]) => v !== now[k] && JSON.stringify(v) !== JSON.stringify(now[k]),
      );
      // Later, because a page can ask for this while it is being drawn.
      if (changes) queueMicrotask(refuseChange);
      return;
    }
    const { activity: _a, activityDropped: _d, ...rest } = patch;
    if (!Object.keys(rest).length) return;
    patch = rest;
  }
  let next: Session = { ...state, ...patch };
  // Explicit scenarios writes (create / switch / rename) are already complete.
  // Other edits update the active projection, then sync back into the list.
  next = "scenarios" in patch ? ensureScenarios(next) : syncActiveFromProjection(next, patch);
  state = next;
  save();
  for (const l of listeners) l();
}

export function resetSession() {
  state = initial;
  // Stops whatever was running for the last project; none of it can write here.
  projectLetGo();
  save();
  for (const l of listeners) l();
}

export function updateRun(id: string, patch: Partial<MapRun>) {
  setSession((s) => ({ runs: s.runs.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Hear about every change, e.g. to save signed-in work to the account. */
export const subscribeSession = subscribe;

export function useSession(): Session {
  return useSyncExternalStore(subscribe, getSession, () => initial);
}

export const sheetKey = (file: string, sheet: string) => `${file}::${sheet}`;

export function pickedSheets(s: Session): PickedSheet[] {
  const out: PickedSheet[] = [];
  for (const wb of s.workbooks)
    for (const sheet of wb.sheets)
      if (sheet.rows.length && !s.excluded.includes(sheetKey(wb.fileName, sheet.name)))
        out.push({ file: wb.fileName, sheet });
  return out;
}
