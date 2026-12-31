import type { MapAssumption, MapPain, MapQuestion, PartialMap, Step } from "./process-map";
import {
  asAssumptions,
  asPains,
  asQuestions,
  assumptionKey,
  painKey,
  questionKey,
} from "./process-map";
import { logActivity } from "./activity";
import { getSession, setSession, type MapRun } from "./session";
import { likeness, titleWords } from "./stable-ids";
import type { Version } from "./versions";

/**
 * In-place edits on a saved current-state map. Steps, gaps, pains, open
 * questions and assumptions all share one durable history stack on the run
 * (same Versions the redraw keeps). Each save snapshots the map first so
 * undo / restore can put an earlier state back.
 */

export type StepEditFields = {
  title: string;
  detail: string;
  pain?: string;
  severity?: Step["severity"];
  /** Future-state strategies / options for an existing pain. */
  strategies?: string;
  /** Future-state resolution / how an existing note is addressed. */
  resolution?: string;
  /** Where the wording came from, when it was found in a file. */
  sources?: string[];
};

export type PainEditFields = {
  title: string;
  text: string;
  strategies?: string;
  notes?: string;
  closed?: boolean;
};

export type QuestionEditFields = {
  text: string;
  answer?: string;
  notes?: string;
  status?: MapQuestion["status"];
};

export type AssumptionEditFields = {
  text: string;
  strategies?: string;
  notes?: string;
  status?: MapAssumption["status"];
};

/** How many earlier map states (edits + redraws) each run keeps. */
export const MAP_HISTORY_KEEP = 8;

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

const alike = (a: string, b: string) => likeness(titleWords(a), titleWords(b));

/** The free item most like the one edited, when any is alike enough to be it reworded. */
function closest<T>(items: T[], free: (x: T) => boolean, score: (x: T) => number): number {
  let best = -1;
  let top = 0.5;
  items.forEach((x, i) => {
    const s = free(x) ? score(x) : 0;
    if (s >= top) {
      best = i;
      top = s + 1e-9;
    }
  });
  return best;
}

const sourcesKey = (sources: string[] | undefined) =>
  (sources ?? [])
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean)
    .sort()
    .join("|");

/** Snapshot the current drawing onto history (newest first). */
export function pushMapSnapshot(run: MapRun, note?: string): Version<PartialMap>[] {
  const old = run.history ?? [];
  if (run.status !== "done" || !Object.keys(run.map ?? {}).length) return old;
  return [
    {
      at: run.madeAt ?? new Date().toISOString(),
      data: run.map,
      ...(run.inputs ? { inputs: run.inputs } : {}),
      ...(note ? { note } : {}),
    },
    ...old,
  ].slice(0, MAP_HISTORY_KEEP);
}

function patchRunMap(
  runId: string,
  note: string,
  apply: (map: PartialMap, run: MapRun) => PartialMap | null,
) {
  setSession((cur) => {
    const run = cur.runs.find((r) => r.id === runId);
    if (!run || run.status !== "done") return {};
    const nextMap = apply(run.map, run);
    if (!nextMap) return {};
    return {
      runs: cur.runs.map((r) =>
        r.id === runId
          ? {
              ...r,
              map: nextMap,
              history: pushMapSnapshot(run, note),
              madeAt: new Date().toISOString(),
            }
          : r,
      ),
    };
  });
}

/** A step under the same id that is still the same step: shared sources, or much the same words. */
function sameStep(edit: Step, now: Step): boolean {
  const was = new Set((edit.sources ?? []).map((r) => r.trim().toLowerCase()));
  if ((now.sources ?? []).some((r) => was.has(r.trim().toLowerCase()))) return true;
  return [...matchTitles(edit)].some((t) => alike(t, now.title) >= 0.5);
}

/** Titles that can identify this edit when the model issues a new step id. */
function matchTitles(edit: Step): Set<string> {
  const out = new Set<string>();
  const add = (t: string | undefined) => {
    const n = t ? norm(t) : "";
    if (n) out.add(n);
  };
  add(edit.wasTitle);
  add(edit.title);
  return out;
}

/**
 * Find the step on a freshly drawn map that corresponds to a previous
 * user-edited step. Prefer id, then title+lane (stable across redraws), then
 * shared source cells, then title alone.
 */
export function matchEditedStep(
  edit: Step,
  candidates: Step[],
  used: Set<string>,
): Step | undefined {
  const free = candidates.filter((s) => s?.id && !used.has(s.id));
  const titles = matchTitles(edit);
  // Ids are numbered afresh in every drawing ("s2"), so the same id only counts
  // when the step also reads the same or comes from the same place in the notes.
  const byId = free.find((s) => s.id === edit.id);
  if (byId && (titles.has(norm(byId.title)) || sameStep(edit, byId))) return byId;

  const byTitleLane = free.filter(
    (s) => titles.has(norm(s.title)) && (!edit.lane || s.lane === edit.lane),
  );
  if (byTitleLane.length === 1) return byTitleLane[0];
  if (edit.kind === "gap" || edit.filledFromGap || edit.closed) {
    const gap = byTitleLane.find((s) => s.kind === "gap");
    if (gap) return gap;
  }
  if (byTitleLane[0]) return byTitleLane[0];

  const src = sourcesKey(edit.sources);
  if (src) {
    const bySrc = free.filter((s) => sourcesKey(s.sources) === src);
    if (bySrc.length === 1) return bySrc[0];
    const titled = bySrc.find((s) => titles.has(norm(s.title)));
    if (titled) return titled;
    if (edit.kind === "gap" || edit.filledFromGap || edit.closed) {
      const gap = bySrc.find((s) => s.kind === "gap");
      if (gap) return gap;
    }
  }

  const byTitle = free.filter((s) => titles.has(norm(s.title)));
  if (byTitle.length === 1) return byTitle[0];
  if (edit.kind === "gap" || edit.filledFromGap || edit.closed) {
    const gap = byTitle.find((s) => s.kind === "gap");
    if (gap) return gap;
  }
  return byTitle[0];
}

function applyEditOnto(match: Step, edit: Step): Step {
  const next: Step = {
    ...match,
    title: edit.title,
    detail: edit.detail,
    pain: edit.pain,
    severity: edit.severity,
    strategies: edit.strategies,
    resolution: edit.resolution,
    kind: edit.kind,
    edited: true,
    wasTitle: edit.wasTitle ?? match.title,
  };
  if (edit.closed) next.closed = true;
  else if (edit.closed === false) next.closed = false;
  if (edit.filledFromGap) next.filledFromGap = true;
  else if (edit.filledFromGap === false) next.filledFromGap = false;
  return next;
}

/**
 * Re-apply user step edits onto a newly drawn map. Gaps the person added come
 * along even though no drawing has them. Other edits with no match stay only in
 * Versions (the previous drawing); we never invent steps to carry them.
 */
export function mergeStepEdits(previous: PartialMap | undefined, next: PartialMap): PartialMap {
  const edits = (previous?.steps ?? []).filter((s): s is Step => !!s?.edited && !!s.id);
  if (!edits.length || !next.steps?.length) return next;

  const steps = next.steps.map((s) => (s ? { ...s } : s));
  const concrete = steps.filter((s): s is Step => !!s?.id);
  const used = new Set<string>();

  for (const edit of edits) {
    const match = matchEditedStep(edit, concrete, used);
    if (!match) {
      if (!(edit.added || edit.id.startsWith(OWN_GAP)) || !next.lanes?.length) continue;
      const lane = (previous?.lanes ?? []).find((l) => l?.id === edit.lane)?.name ?? "";
      const home = next.lanes.find((l) => l?.name && norm(l.name) === norm(lane)) ?? next.lanes[0]!;
      const ids = new Set(concrete.map((s) => s.id));
      const { next: arrows, ...rest } = edit;
      steps.push({
        ...rest,
        ...(ids.has(rest.id) ? { id: `${OWN_GAP}${rest.id}` } : {}),
        lane: home.id,
        ...(arrows ? { next: arrows.filter((a) => ids.has(a.to)) } : {}),
      });
      continue;
    }
    used.add(match.id);
    const i = steps.findIndex((s) => s?.id === match.id);
    if (i < 0) continue;
    const nextEdit =
      edit.filledFromGap || (edit.kind === "task" && match.kind === "gap")
        ? { ...edit, filledFromGap: true }
        : edit;
    steps[i] = applyEditOnto(match, nextEdit);
  }

  return { ...next, steps };
}

/** Save what the map editor changed, as one step in the history. */
export function saveMapStructure(runId: string, next: PartialMap) {
  patchRunMap(runId, "Edited map", () => next);
}

/** Prefix of the ids given to gaps a person adds. */
const OWN_GAP = "user-gap-";

function mergePains(previous: PartialMap | undefined, next: PartialMap): PartialMap {
  const edits = asPains(previous?.whereItGoesWrong).filter((p) => p.edited);
  if (!edits.length) return next;
  const pains = asPains(next.whereItGoesWrong).map((p) => ({ ...p }));
  const used = new Set<string>();
  for (const edit of edits) {
    const free = (p: MapPain) => !used.has(painKey(p));
    let i = pains.findIndex((p) => free(p) && painKey(p) === painKey(edit));
    if (i < 0)
      i = closest(pains, free, (p) => alike(`${edit.title} ${edit.text}`, `${p.title} ${p.text}`));
    if (i < 0) {
      // Not in the new drawing, but someone worked on it: keep what they wrote.
      if (edit.strategies || edit.notes) {
        pains.push({ ...edit });
        used.add(painKey(edit));
      }
      continue;
    }
    used.add(painKey(pains[i]!));
    pains[i] = {
      ...pains[i]!,
      title: edit.title,
      text: edit.text,
      strategies: edit.strategies,
      notes: edit.notes,
      closed: edit.closed,
      edited: true,
    };
  }
  return { ...next, whereItGoesWrong: pains };
}

function mergeQuestions(previous: PartialMap | undefined, next: PartialMap): PartialMap {
  const edits = asQuestions(previous?.openQuestions).filter((q) => q.edited);
  if (!edits.length) return next;
  const questions = asQuestions(next.openQuestions).map((q) => ({ ...q }));
  const used = new Set<string>();
  for (const edit of edits) {
    const free = (q: MapQuestion) => !used.has(questionKey(q));
    let i = questions.findIndex((q) => free(q) && questionKey(q) === questionKey(edit));
    if (i < 0) i = closest(questions, free, (q) => alike(edit.text, q.text));
    if (i < 0) {
      // Answered questions drop out of a redraw. The answer is still worth having.
      if (edit.answer || edit.notes) {
        questions.push({ ...edit });
        used.add(questionKey(edit));
      }
      continue;
    }
    used.add(questionKey(questions[i]!));
    questions[i] = { ...questions[i]!, ...edit, text: edit.text, edited: true };
  }
  return { ...next, openQuestions: questions };
}

function mergeAssumptions(previous: PartialMap | undefined, next: PartialMap): PartialMap {
  const prev = asAssumptions(previous?.assumptions);
  const edits = prev.filter((a) => a.edited);
  const incoming = asAssumptions(next.assumptions);
  // AI rarely emits assumptions; keep the person's list when the redraw has none.
  if (!incoming.length && prev.length) return { ...next, assumptions: prev };
  if (!edits.length) return next.assumptions ? next : { ...next, assumptions: prev };
  const assumptions = incoming.map((a) => ({ ...a }));
  const used = new Set<string>();
  for (const edit of edits) {
    const i = assumptions.findIndex(
      (a) => !used.has(assumptionKey(a)) && assumptionKey(a) === assumptionKey(edit),
    );
    if (i < 0) {
      // User-added assumption not in the redraw — keep it.
      assumptions.push({ ...edit });
      used.add(assumptionKey(edit));
      continue;
    }
    used.add(assumptionKey(assumptions[i]!));
    assumptions[i] = { ...assumptions[i]!, ...edit, text: edit.text, edited: true };
  }
  return { ...next, assumptions };
}

/** Re-apply every kind of in-place edit after a redraw. */
export function mergeMapEdits(previous: PartialMap | undefined, next: PartialMap): PartialMap {
  return mergeAssumptions(
    previous,
    mergeQuestions(previous, mergePains(previous, mergeStepEdits(previous, next))),
  );
}

function patchRunStep(runId: string, stepId: string, note: string, apply: (step: Step) => Step) {
  patchRunMap(runId, note, (map) => {
    if (!map.steps?.length) return null;
    let changed = false;
    const steps = map.steps.map((s) => {
      if (!s || s.id !== stepId) return s;
      changed = true;
      return apply(s);
    });
    if (!changed) return null;
    return { ...map, steps };
  });
}

function withEditMeta(step: Step, fields: StepEditFields): Step {
  const title = fields.title.trim();
  return {
    ...step,
    title: title || step.title,
    detail: fields.detail.trim(),
    pain: (fields.pain ?? step.pain ?? "").trim(),
    severity: fields.severity ?? step.severity ?? "",
    strategies: (fields.strategies ?? step.strategies ?? "").trim(),
    resolution: (fields.resolution ?? step.resolution ?? "").trim(),
    ...(fields.sources ? { sources: fields.sources } : {}),
    edited: true,
    wasTitle: step.wasTitle ?? step.title,
  };
}

/** Update any step's wording (and optional pain). Kind unchanged. */
export function updateStep(runId: string, stepId: string, fields: StepEditFields) {
  if (!fields.title.trim()) return;
  patchRunStep(runId, stepId, "Edited step", (step) => withEditMeta(step, fields));
}

const RENAMED = "Renamed map";

/** Update the map's display name (process title). */
export function updateMapName(runId: string, name: string) {
  const trimmed = name.trim();
  if (!trimmed) return;
  setSession((cur) => {
    const run = cur.runs.find((r) => r.id === runId);
    if (!run || run.status !== "done") return {};
    return {
      runs: cur.runs.map((r) =>
        r.id === runId
          ? {
              ...r,
              name: trimmed,
              // A new name is wording, not a new input: it doesn't put the map out of date.
              drawnAs: r.drawnAs ?? r.name,
              map: { ...r.map, name: trimmed },
              history: pushMapSnapshot(run, RENAMED),
              madeAt: new Date().toISOString(),
            }
          : r,
      ),
    };
  });
}

/**
 * Close a gap by turning it into a normal task with the person's wording.
 * Leaves the open-gap list and counts as a step.
 */
export function fillGap(runId: string, stepId: string, fields: StepEditFields) {
  if (!fields.title.trim()) return;
  patchRunStep(runId, stepId, "Turned gap into a step", (step) => ({
    ...withEditMeta(step, {
      ...fields,
      detail: fields.detail.trim() || "Filled during validation",
    }),
    kind: "task",
    closed: false,
    filledFromGap: true,
  }));
}

/**
 * Mark a gap validated — not needed. Stays on the map as a closed gap
 * (solid styling); removed from the open “Gaps to validate” count.
 */
export function closeGap(runId: string, stepId: string, fields?: StepEditFields) {
  patchRunStep(runId, stepId, "Validated gap — not needed", (step) => ({
    ...withEditMeta(step, {
      title: fields?.title ?? step.title,
      detail: (fields?.detail ?? step.detail).trim() || "Validated — not needed",
      pain: fields?.pain ?? step.pain,
      severity: fields?.severity ?? step.severity,
      strategies: fields?.strategies ?? step.strategies ?? "",
      resolution: fields?.resolution ?? step.resolution ?? "",
    }),
    kind: "gap",
    closed: true,
    filledFromGap: false,
  }));
}

/** Put a filled or closed gap back to an open gap. */
export function reopenGap(runId: string, stepId: string, fields?: StepEditFields) {
  patchRunStep(runId, stepId, "Reopened gap", (step) => ({
    ...withEditMeta(step, {
      title: fields?.title ?? step.title,
      detail: (fields?.detail ?? "Gap: still open").trim() || "Gap: still open",
      pain: fields?.pain ?? step.pain,
      severity: fields?.severity ?? step.severity,
      strategies: fields?.strategies ?? step.strategies ?? "",
      resolution: fields?.resolution ?? step.resolution ?? "",
    }),
    kind: "gap",
    closed: false,
    filledFromGap: false,
  }));
}

/**
 * Add a missing gap the notes never surfaced. Appended on the chosen lane
 * with no sources, tagged as a user edit for re-import merge.
 */
export function addGap(
  runId: string,
  fields: { title: string; detail?: string; lane: string },
): string | null {
  const title = fields.title.trim();
  if (!title || !fields.lane) return null;
  const id = `${OWN_GAP}${Date.now().toString(36)}`;
  let created: string | null = null;
  patchRunMap(runId, "Added a gap", (map, run) => {
    const lanes = map.lanes ?? run.map.lanes ?? [];
    if (!lanes.some((l) => l?.id === fields.lane)) return null;
    const step: Step = {
      id,
      lane: fields.lane,
      kind: "gap",
      title,
      detail: (fields.detail ?? "Gap: still open").trim() || "Gap: still open",
      doneBy: "",
      tag: "",
      pain: "",
      severity: "",
      sources: [],
      edited: true,
      wasTitle: title,
    };
    created = id;
    return { ...map, steps: [...(map.steps ?? []), step] };
  });
  return created;
}

/** Save strategies / notes / close state on a “Where it goes wrong” card. */
export function updatePain(runId: string, index: number, fields: PainEditFields) {
  const title = fields.title.trim();
  if (!title) return;
  patchRunMap(runId, fields.closed ? "Closed pain" : "Edited pain", (map) => {
    const pains = asPains(map.whereItGoesWrong);
    if (!pains[index]) return null;
    pains[index] = {
      ...pains[index]!,
      title,
      text: fields.text.trim(),
      strategies: (fields.strategies ?? "").trim(),
      notes: (fields.notes ?? "").trim(),
      closed: !!fields.closed,
      edited: true,
    };
    return { ...map, whereItGoesWrong: pains };
  });
}

/** Save answer / notes / status on an open question. */
export function updateQuestion(runId: string, index: number, fields: QuestionEditFields) {
  const text = fields.text.trim();
  if (!text) return;
  patchRunMap(runId, "Updated open question", (map) => {
    const questions = asQuestions(map.openQuestions);
    if (!questions[index]) return null;
    questions[index] = {
      ...questions[index]!,
      text,
      answer: (fields.answer ?? "").trim(),
      notes: (fields.notes ?? "").trim(),
      status: fields.status ?? questions[index]!.status ?? "open",
      edited: true,
    };
    return { ...map, openQuestions: questions };
  });
}

/** Save or add an assumption (confirm / challenge / strategies / notes). */
export function updateAssumption(runId: string, index: number, fields: AssumptionEditFields) {
  const text = fields.text.trim();
  if (!text) return;
  patchRunMap(runId, "Updated assumption", (map) => {
    const assumptions = asAssumptions(map.assumptions);
    if (!assumptions[index]) return null;
    assumptions[index] = {
      ...assumptions[index]!,
      text,
      strategies: (fields.strategies ?? "").trim(),
      notes: (fields.notes ?? "").trim(),
      status: fields.status ?? assumptions[index]!.status ?? "assumed",
      edited: true,
    };
    return { ...map, assumptions };
  });
}

export function addAssumption(runId: string, fields: AssumptionEditFields): number | null {
  const text = fields.text.trim();
  if (!text) return null;
  let index: number | null = null;
  patchRunMap(runId, "Added assumption", (map) => {
    const assumptions = asAssumptions(map.assumptions);
    assumptions.push({
      text,
      strategies: (fields.strategies ?? "").trim(),
      notes: (fields.notes ?? "").trim(),
      status: fields.status ?? "assumed",
      edited: true,
    });
    index = assumptions.length - 1;
    return { ...map, assumptions };
  });
  return index;
}

/** Edits carry a note saying what they were; a redraw or a restore is a version of its own. */
const isEdit = (v: Version<PartialMap>) => !!v.note && v.note !== BEFORE_RESTORE;
const BEFORE_RESTORE = "Before restore";

/**
 * Undo the latest map edit. Each press steps back one edit. A redraw is put
 * back as a version instead, so a drawing is never thrown away.
 */
export function undoMapEdit(runId: string): boolean {
  const run = getSession().runs.find((r) => r.id === runId);
  const last = run?.history?.[0];
  if (!run || !last) return false;
  if (!isEdit(last)) {
    restoreMapVersion(runId, 0);
    return true;
  }
  setSession((s) => ({
    runs: s.runs.map((r) =>
      r.id === runId
        ? {
            ...r,
            map: last.data,
            madeAt: last.at,
            ...(last.note === RENAMED && last.data.name ? { name: last.data.name } : {}),
            ...(last.inputs ? { inputs: last.inputs } : {}),
            history: (r.history ?? []).slice(1),
          }
        : r,
    ),
  }));
  return true;
}

/** Restore a specific earlier map version (keeps the current one in history). */
export function restoreMapVersion(runId: string, index: number) {
  const run = getSession().runs.find((r) => r.id === runId);
  const pick = run?.history?.[index];
  if (!run || !pick) return;
  const rest = (run.history ?? []).filter((_, i) => i !== index);
  const history = pushMapSnapshot({ ...run, history: rest }, BEFORE_RESTORE);
  setSession((s) => ({
    runs: s.runs.map((r) => {
      if (r.id !== runId) return r;
      const { error: _e, inputs: _i, ...keep } = r;
      return {
        ...keep,
        status: "done" as const,
        map: pick.data,
        madeAt: pick.at,
        ...(pick.inputs ? { inputs: pick.inputs } : {}),
        history,
      };
    }),
  }));
  logActivity(
    "version-restored",
    "Map",
    `Restored an earlier version of the map ${run.name}`,
    `The version made on ${new Date(pick.at).toLocaleString("en-AU")}`,
  );
}

export function mapEditHistory(runId: string): Version<PartialMap>[] {
  return getSession().runs.find((r) => r.id === runId)?.history ?? [];
}

/** Open gaps only — closed gaps stay on the diagram but leave this list. */
export function isOpenGap(step: Step): boolean {
  return step.kind === "gap" && !step.closed;
}

export function isGapLike(step: Step): boolean {
  return step.kind === "gap" || !!step.filledFromGap;
}

export function isOpenPain(pain: MapPain): boolean {
  return !pain.closed;
}

export function isOpenQuestion(q: MapQuestion): boolean {
  return (q.status ?? "open") === "open";
}
