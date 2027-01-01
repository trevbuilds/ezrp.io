/**
 * The selection pack's data: the requirements register traced back to the
 * maps, the buyer's priorities and weights, and nothing about any supplier.
 * The buyer sets every weight and gives every score.
 */

import {
  CRITERIA,
  EXAMPLE_WEIGHTS,
  MUST_HAVES,
  RFX,
  type Criterion,
  type Rfx,
  type RfxKind,
} from "@/content/selection";

import { valueStreams } from "./phase2";
import { drawable, asRequirements, numberSteps } from "./process-map";
import { getSession, setSession, type Session } from "./session";
import { flowOrder } from "./swimlane-layout";

export const PRIORITIES = ["must", "should", "could", "out"] as const;
export type Priority = (typeof PRIORITIES)[number];
export const priorityLabel: Record<Priority | "", string> = {
  "": "Not set",
  must: "Must",
  should: "Should",
  could: "Could",
  out: "Leave out",
};

export type OwnRequirement = { id: string; text: string };

/** What completes a requirement beyond its short line. */
export type Detail = {
  /** The requirement in full. */
  statement: string;
  /** Acceptance criteria: how to tell it is met. */
  accept: string[];
  /** A suggestion, used until the buyer picks one. */
  priority?: Exclude<Priority, "out">;
  /** Why that priority. */
  why?: string;
  /** Written by the AI and not checked by a person yet. */
  draft?: boolean;
};

export type SelectionChoices = {
  /** By detailKey, so a requirement that is reworded starts again. */
  details?: Record<string, Detail>;
  /** Someone pressed Stop while criteria were being written. */
  draftStopped?: boolean;
  /** By requirement id. Unset keeps the default. */
  priority?: Record<string, Priority | "">;
  /** Criterion weights in percent. */
  weights?: Record<string, number>;
  /** Requirements the buyer typed. */
  own?: OwnRequirement[];
  /** Map ids left out of the demonstration scripts. */
  demosOut?: string[];
  /** What is being sent to suppliers. Unset: a request for proposal. */
  rfx?: RfxKind;
};

export type Requirement = {
  id: string;
  /** Stays the same whatever is left out, so supplier answers line up. */
  ref: string;
  /** The short line it started as. */
  text: string;
  /** In full, or the short line until that is written. */
  statement: string;
  accept: string[];
  /** missing: no acceptance criteria. draft: written by the AI, not checked. ready: checked, or ours. */
  state: "missing" | "draft" | "ready";
  /** Why the suggested priority, while the buyer hasn't picked one. */
  why: string;
  /** How the work happens today, a line for each step. Internal. */
  work: string[];
  area: string;
  origin: "scope" | "notes" | "au" | "own";
  priority: Priority | "";
  /** Process and step numbers it came from. Internal: not sent to suppliers. */
  from: string;
  /** Cells or passages in the client's files. Internal. */
  evidence: string;
  /** The published obligation, for Australian must-haves. */
  source?: { label: string; url: string };
  /** The map it comes from and the numbers of the steps or gaps on it. */
  map?: string;
  steps?: string[];
};

export const originLabel: Record<Requirement["origin"], string> = {
  scope: "Scope",
  notes: "Your notes",
  au: "Australian must-have",
  own: "Added by you",
};

const doneRuns = (s: Session) => s.runs.filter((r) => r.status === "done");

/** One step in a line, for whoever completes the requirement. */
const workOf = (st: { kind?: string; title: string; detail?: string; pain?: string }) =>
  st.kind === "gap"
    ? `Not settled: ${st.title}`
    : [[st.title, st.detail].filter(Boolean).join(": "), st.pain && `Problem today: ${st.pain}`]
        .filter(Boolean)
        .join(". ");

/** Step numbers and source cells for one map. */
function trace(s: Session) {
  return new Map(
    doneRuns(s).map((r) => {
      const { steps, flows } = drawable(r.map);
      const nums = numberSteps(flowOrder(steps, flows).order);
      const byNum = new Map(steps.map((st) => [nums.get(st.id) ?? "", st]));
      const byId = new Map(
        steps.map((st) => [
          st.id,
          { num: nums.get(st.id) ?? "", sources: st.sources ?? [], work: workOf(st) },
        ]),
      );
      return [r.id, { name: r.map.name ?? r.name, byNum, byId }] as const;
    }),
  );
}

const stepList = (nums: string[]) =>
  nums.length ? `${nums.length === 1 ? "step" : "steps"} ${nums.join(", ")}` : "";

/** Everything the must-haves are matched against. */
export function projectWords(s: Session): string {
  const out = new Set(s.modulesOut ?? []);
  return [
    ...(s.scope.data?.modules ?? []).filter((m) => !out.has(m.id)).map((m) => m.name),
    ...(s.scope.data?.lines ?? []).filter((l) => !out.has(l.module)).map((l) => l.text),
    ...valueStreams(s.runs),
    ...doneRuns(s).map((r) => r.map.name ?? r.name),
  ].join("\n");
}

/** The whole register, including what the buyer has left out. */
export function requirements(s: Session): Requirement[] {
  const chosen = s.selection?.priority ?? {};
  const maps = trace(s);
  const out = new Set(s.modulesOut ?? []);
  const all: Omit<Requirement, "ref">[] = [];
  const details = s.selection?.details ?? {};
  type Made = "ref" | "priority" | "statement" | "accept" | "state" | "why" | "work";
  const add = (
    r: Omit<Requirement, Made> & { work?: string[] },
    byDefault: Priority | "" = "",
    ours: string[] = [],
  ) => {
    const d = details[detailKey(r)];
    const picked = chosen[r.id];
    all.push({
      ...r,
      work: r.work ?? [],
      statement: d?.statement ?? r.text,
      accept: d?.accept ?? ours,
      state: d?.draft ? "draft" : (d?.accept ?? ours).length ? "ready" : "missing",
      priority: picked ?? (byDefault || (d?.priority ?? "")),
      why: picked === undefined && !byDefault ? (d?.why ?? "") : "",
    });
  };

  const modules = new Map((s.scope.data?.modules ?? []).map((m) => [m.id, m.name]));
  for (const l of s.scope.data?.lines ?? []) {
    if (!l?.id || !l.text || out.has(l.module)) continue;
    const m = maps.get(l.map);
    const steps = l.steps ?? [];
    add({
      id: `scope:${l.id}`,
      text: l.text,
      area: modules.get(l.module) ?? l.module,
      origin: "scope",
      map: l.map,
      steps,
      from: [m?.name ?? l.map, stepList(steps)].filter(Boolean).join(", "),
      work: steps.flatMap((n) => {
        const st = m?.byNum.get(n);
        return st ? [workOf(st)] : [];
      }),
      evidence: [...new Set(steps.flatMap((n) => m?.byNum.get(n)?.sources ?? []))].join("; "),
    });
  }

  for (const r of doneRuns(s)) {
    const m = maps.get(r.id)!;
    for (const q of asRequirements(r.map)) {
      const step = m.byId.get((q.from ?? "").trim());
      add({
        id: `notes:${r.id}:${q.id}`,
        text: q.text,
        area: m.name,
        origin: "notes",
        map: r.id,
        steps: step?.num ? [step.num] : [],
        from: [m.name, step?.num ? stepList([step.num]) : ""].filter(Boolean).join(", "),
        work: step ? [step.work] : [],
        evidence: [...new Set(q.sources?.length ? q.sources : (step?.sources ?? []))].join("; "),
      });
    }
  }

  const words = projectWords(s);
  for (const h of MUST_HAVES) {
    const applies = !h.when || h.when.test(words);
    add(
      {
        id: `au:${h.id}`,
        text: h.text,
        area: h.area,
        origin: "au",
        from: applies ? "Australian must-have" : "Not picked up from your maps",
        evidence: "",
        source: h.source,
      },
      applies ? "must" : "out",
      h.accept,
    );
  }

  for (const o of s.selection?.own ?? [])
    add({ id: o.id, text: o.text, area: "Added by you", origin: "own", from: "", evidence: "" });

  return all.map((r, i) => ({ ...r, ref: `R-${String(i + 1).padStart(3, "0")}` }));
}

export const detailKey = (r: { id: string; text: string }) => `${r.id}|${r.text}`;

/** What goes to suppliers. */
export const included = (list: Requirement[]) => list.filter((r) => r.priority !== "out");

export type WeightedCriterion = Criterion & { weight: number | null };

export function criteria(s: Session): WeightedCriterion[] {
  const w = s.selection?.weights ?? {};
  return CRITERIA.map((c) => ({ ...c, weight: w[c.id] ?? null }));
}

export const weightTotal = (s: Session) => criteria(s).reduce((n, c) => n + (c.weight ?? 0), 0);
export const weightsSet = (s: Session) => weightTotal(s) === 100;

/**
 * Example weights for the criteria still empty: what is left of 100, shared
 * out in the example's proportions. Whole numbers that always add up.
 */
export function exampleWeights(s: Session): Record<string, number> {
  const empty = criteria(s).filter((c) => c.weight === null);
  const left = 100 - weightTotal(s);
  if (!empty.length || left <= 0) return {};
  const all = empty.reduce((n, c) => n + (EXAMPLE_WEIGHTS[c.id] ?? 0), 0);
  let share = 0;
  let given = 0;
  return Object.fromEntries(
    empty.map((c) => {
      share += ((EXAMPLE_WEIGHTS[c.id] ?? 0) / all) * left;
      const n = Math.round(share) - given;
      given += n;
      return [c.id, n];
    }),
  );
}

/** The processes to script, in value stream order. */
export function demoRuns(s: Session) {
  const order = valueStreams(s.runs);
  return doneRuns(s)
    .filter((r) => drawable(r.map).steps.length)
    .sort(
      (a, b) =>
        order.indexOf(a.map.valueStream || "Other") - order.indexOf(b.map.valueStream || "Other"),
    );
}

export const chosenDemos = (s: Session) => {
  const out = new Set(s.selection?.demosOut ?? []);
  return demoRuns(s).filter((r) => !out.has(r.id));
};

const choose = (patch: (c: SelectionChoices) => SelectionChoices) =>
  setSession((s) => ({ selection: patch(s.selection ?? {}) }));

/** The kind of request the buyer is sending. */
export const rfxOf = (s: Session): Rfx =>
  RFX.find((r) => r.id === (s.selection?.rfx ?? "rfp")) ?? RFX[1]!;

export const setRfx = (rfx: RfxKind) => choose((c) => ({ ...c, rfx }));

export const setPriority = (ids: string | string[], p: Priority | "") =>
  choose((c) => ({
    ...c,
    priority: { ...c.priority, ...Object.fromEntries([ids].flat().map((id) => [id, p])) },
  }));

/** A person's own wording, or their word that the draft is right. */
export const setDetail = (r: Requirement, patch: Partial<Pick<Detail, "statement" | "accept">>) =>
  choose((c) => {
    const { draft: _checked, ...was } = c.details?.[detailKey(r)] ?? {
      statement: r.statement,
      accept: r.accept,
    };
    return { ...c, details: { ...c.details, [detailKey(r)]: { ...was, ...patch } } };
  });

export const markChecked = (list: Requirement[]) =>
  list.filter((r) => r.state === "draft").forEach((r) => setDetail(r, {}));

export const setWeight = (id: string, n: number | null) =>
  choose((c) => {
    const weights = { ...c.weights };
    if (n === null || !Number.isFinite(n)) delete weights[id];
    else weights[id] = Math.min(100, Math.max(0, Math.round(n)));
    return { ...c, weights };
  });

/** The buyer takes the example for whatever they haven't set. */
export const takeExampleWeights = () =>
  choose((c) => ({ ...c, weights: { ...c.weights, ...exampleWeights(getSession()) } }));

export const addOwn = (text: string) => {
  const t = text.trim();
  if (t)
    choose((c) => ({
      ...c,
      own: [...(c.own ?? []), { id: `own:${crypto.randomUUID()}`, text: t }],
    }));
};

export const toggleDemo = (id: string) =>
  choose((c) => {
    const out = new Set(c.demosOut ?? []);
    if (out.has(id)) out.delete(id);
    else out.add(id);
    return { ...c, demosOut: [...out] };
  });
