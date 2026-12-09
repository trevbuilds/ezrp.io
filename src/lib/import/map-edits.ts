import type { PartialMap, Step } from "./process-map";
import { getSession, setSession } from "./session";

/**
 * In-place edits on a saved current-state map. Any step can be rewritten
 * (title, note/detail, pain). Gaps can be filled into a task, or marked
 * closed (validated — not needed) while staying on the diagram. Edits are
 * tagged so a later redraw can re-apply them instead of wiping validation.
 */

export type StepEditFields = {
  title: string;
  detail: string;
  pain?: string;
  severity?: Step["severity"];
};

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

const sourcesKey = (sources: string[] | undefined) =>
  (sources ?? [])
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean)
    .sort()
    .join("|");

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
  const byId = free.find((s) => s.id === edit.id);
  if (byId) return byId;

  const titles = matchTitles(edit);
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
 * Re-apply user step edits onto a newly drawn map. Unmatched edits stay only
 * in Versions (the previous drawing); we never invent steps to carry them.
 */
export function mergeStepEdits(previous: PartialMap | undefined, next: PartialMap): PartialMap {
  const edits = (previous?.steps ?? []).filter((s): s is Step => !!s?.edited && !!s.id);
  if (!edits.length || !next.steps?.length) return next;

  const steps = next.steps.map((s) => (s ? { ...s } : s));
  const concrete = steps.filter((s): s is Step => !!s?.id);
  const used = new Set<string>();

  for (const edit of edits) {
    const match = matchEditedStep(edit, concrete, used);
    if (!match) continue;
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

function patchRunStep(runId: string, stepId: string, apply: (step: Step) => Step) {
  setSession((cur) => {
    const run = cur.runs.find((r) => r.id === runId);
    if (!run?.map.steps?.length) return {};
    let changed = false;
    const steps = run.map.steps.map((s) => {
      if (!s || s.id !== stepId) return s;
      changed = true;
      return apply(s);
    });
    if (!changed) return {};
    return {
      runs: cur.runs.map((r) =>
        r.id === runId
          ? { ...r, map: { ...r.map, steps }, madeAt: new Date().toISOString() }
          : r,
      ),
    };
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
    edited: true,
    wasTitle: step.wasTitle ?? step.title,
  };
}

/** Update any step's wording (and optional pain). Kind unchanged. */
export function updateStep(runId: string, stepId: string, fields: StepEditFields) {
  if (!fields.title.trim()) return;
  patchRunStep(runId, stepId, (step) => withEditMeta(step, fields));
}

/** Update the map's display name (process title). */
export function updateMapName(runId: string, name: string) {
  const trimmed = name.trim();
  if (!trimmed) return;
  setSession((cur) => ({
    runs: cur.runs.map((r) =>
      r.id === runId
        ? {
            ...r,
            name: trimmed,
            map: { ...r.map, name: trimmed },
            madeAt: new Date().toISOString(),
          }
        : r,
    ),
  }));
}

/**
 * Close a gap by turning it into a normal task with the person's wording.
 * Leaves the open-gap list and counts as a step.
 */
export function fillGap(runId: string, stepId: string, fields: StepEditFields) {
  if (!fields.title.trim()) return;
  patchRunStep(runId, stepId, (step) => ({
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
  patchRunStep(runId, stepId, (step) => ({
    ...withEditMeta(step, {
      title: fields?.title ?? step.title,
      detail: (fields?.detail ?? step.detail).trim() || "Validated — not needed",
      pain: fields?.pain ?? step.pain,
      severity: fields?.severity ?? step.severity,
    }),
    kind: "gap",
    closed: true,
    filledFromGap: false,
  }));
}

/** Put a filled or closed gap back to an open gap. */
export function reopenGap(runId: string, stepId: string, fields?: StepEditFields) {
  patchRunStep(runId, stepId, (step) => ({
    ...withEditMeta(step, {
      title: fields?.title ?? step.title,
      detail: (fields?.detail ?? "Gap: still open").trim() || "Gap: still open",
      pain: fields?.pain ?? step.pain,
      severity: fields?.severity ?? step.severity,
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
  const id = `user-gap-${Date.now().toString(36)}`;
  let created: string | null = null;
  setSession((cur) => {
    const run = cur.runs.find((r) => r.id === runId);
    if (!run || run.status !== "done") return {};
    const lanes = run.map.lanes ?? [];
    if (!lanes.some((l) => l?.id === fields.lane)) return {};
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
    return {
      runs: cur.runs.map((r) =>
        r.id === runId
          ? {
              ...r,
              map: { ...r.map, steps: [...(r.map.steps ?? []), step] },
              madeAt: new Date().toISOString(),
            }
          : r,
      ),
    };
  });
  return created;
}

/** Open gaps only — closed gaps stay on the diagram but leave this list. */
export function isOpenGap(step: Step): boolean {
  return step.kind === "gap" && !step.closed;
}

export function isGapLike(step: Step): boolean {
  return step.kind === "gap" || !!step.filledFromGap;
}
