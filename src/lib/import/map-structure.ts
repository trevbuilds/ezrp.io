/**
 * Changes to the shape of a map (steps, arrows, lanes) made in the map editor.
 * Pure: each takes a draft and returns a new one. In a draft every arrow sits
 * on the step it leaves (`next`), and every lane is listed, empty ones too.
 */
import { drawable, type Lane, type PartialMap, type Step } from "./process-map";
import { flowOrder } from "./swimlane-layout";

export type Draft = PartialMap & { lanes: Lane[]; steps: Step[] };

export function toDraft(map: PartialMap): Draft {
  const { lanes: used, steps, flows } = drawable(map);
  const own = (map.lanes ?? []).filter((l) => !!l?.id && !!l.name);
  const lanes = [...own, ...used.filter((l) => !own.some((o) => o.id === l.id))];
  const { flows: _old, ...rest } = map;
  return {
    ...rest,
    lanes,
    steps: steps.map((s) => ({
      ...s,
      next: flows.filter((f) => f.from === s.id).map((f) => ({ to: f.to, label: f.label })),
    })),
  };
}

export const flowsOf = (steps: Step[]) =>
  steps.flatMap((s) => (s.next ?? []).map((n) => ({ from: s.id, to: n.to, label: n.label })));

export function freeId(taken: Iterable<string>, prefix: string): string {
  const used = new Set(taken);
  let n = 1;
  while (used.has(`${prefix}${n}`)) n++;
  return `${prefix}${n}`;
}

export function newStep(
  id: string,
  lane: string,
  title: string,
  kind: Step["kind"] = "task",
): Step {
  return {
    id,
    lane,
    kind,
    title,
    detail: "",
    doneBy: "",
    tag: "",
    pain: "",
    severity: "",
    sources: [],
    next: [],
    added: true,
    edited: true,
  };
}

const map = (d: Draft, id: string, f: (s: Step) => Step): Draft => ({
  ...d,
  steps: d.steps.map((s) => (s.id === id ? f(s) : s)),
});

export const patchStep = (d: Draft, id: string, fields: Partial<Step>): Draft =>
  map(d, id, (s) => ({ ...s, ...fields }));

export function connect(d: Draft, from: string, to: string): Draft {
  if (from === to) return d;
  return map(d, from, (s) =>
    (s.next ?? []).some((n) => n.to === to)
      ? s
      : { ...s, next: [...(s.next ?? []), { to, label: "" }] },
  );
}

export const disconnect = (d: Draft, from: string, to: string): Draft =>
  map(d, from, (s) => ({ ...s, next: (s.next ?? []).filter((n) => n.to !== to) }));

export const relabel = (d: Draft, from: string, to: string, label: string): Draft =>
  map(d, from, (s) => ({
    ...s,
    next: (s.next ?? []).map((n) => (n.to === to ? { ...n, label } : n)),
  }));

/**
 * A new step, joined in after `after`. A step with one exit passes it on; a
 * branching step just gains another branch.
 */
export function addStep(d: Draft, lane: string, after?: string): { draft: Draft; id: string } {
  const id = freeId(
    d.steps.map((s) => s.id),
    "a",
  );
  const step = newStep(id, lane, "New step");
  const i = d.steps.findIndex((s) => s.id === after);
  if (i < 0) return { draft: { ...d, steps: [...d.steps, step] }, id };
  const prev = d.steps[i]!;
  const out = prev.next ?? [];
  const branches = prev.kind === "decision" || out.length > 1;
  step.next = branches ? [] : out.map((n) => ({ to: n.to, label: "" }));
  const joined: Step = {
    ...prev,
    next: branches ? [...out, { to: id, label: "" }] : [{ to: id, label: out[0]?.label ?? "" }],
  };
  const steps = [...d.steps];
  steps.splice(i, 1, joined, step);
  return { draft: { ...d, steps }, id };
}

/** Take a step out, joining what fed it to what it fed where that is unambiguous. */
export function removeStep(d: Draft, id: string): Draft {
  const gone = d.steps.find((s) => s.id === id);
  if (!gone) return d;
  const out = gone.next ?? [];
  const feeders = d.steps.filter((s) => s.next?.some((n) => n.to === id)).length;
  const bridge = out.length === 1 || feeders === 1;
  return {
    ...d,
    steps: d.steps
      .filter((s) => s.id !== id)
      .map((s) => {
        const into = s.next?.find((n) => n.to === id);
        if (!into) return s;
        const kept = s.next!.filter((n) => n.to !== id);
        if (bridge) {
          for (const n of out) {
            if (n.to !== s.id && !kept.some((k) => k.to === n.to))
              kept.push({ to: n.to, label: into.label || n.label });
          }
        }
        return { ...s, next: kept };
      }),
  };
}

/** The steps in the order they are drawn, top to bottom. */
export const drawnOrder = (d: Draft) => flowOrder(d.steps, flowsOf(d.steps)).order;

/**
 * Move a step to a lane and, when it is dropped somewhere else down the page,
 * into the chain after `after` (null is the very top). Branches are left
 * alone: reordering around one would have to guess which arrow was meant.
 */
export function moveStep(
  d: Draft,
  id: string,
  lane: string,
  after: string | null,
): { draft: Draft; note?: string } {
  const moved = d.steps.find((s) => s.id === id);
  if (!moved) return { draft: d };
  const relaned = patchStep(d, id, { lane });
  const order = drawnOrder(d);
  const at = order.findIndex((s) => s.id === id);
  if ((order[at - 1]?.id ?? null) === after || after === id) return { draft: relaned };

  const feeders = d.steps.filter((s) => s.next?.some((n) => n.to === id)).length;
  const target = after ? d.steps.find((s) => s.id === after) : null;
  if (feeders > 1 || (moved.next?.length ?? 0) > 1 || (target?.next?.length ?? 0) > 1) {
    return {
      draft: relaned,
      note: "Changed the lane only. To reorder around a branch, change the arrows.",
    };
  }

  const out = removeStep(relaned, id);
  const self: Step = { ...moved, lane, next: [] };
  const steps = [...out.steps];
  if (!after) {
    const first = drawnOrder(out)[0];
    if (first) self.next = [{ to: first.id, label: "" }];
    steps.unshift(self);
  } else {
    const i = steps.findIndex((s) => s.id === after);
    const prev = steps[i]!;
    const onward = prev.next?.[0];
    if (onward) self.next = [{ to: onward.to, label: "" }];
    steps.splice(i, 1, { ...prev, next: [{ to: id, label: onward?.label ?? "" }] }, self);
  }
  return { draft: { ...out, steps } };
}

export function addLane(d: Draft, name: string): Draft {
  const id = freeId([...d.lanes.map((l) => l.id), ...d.steps.map((s) => s.id)], "lane");
  return { ...d, lanes: [...d.lanes, { id, name, sub: "", kind: "role" }] };
}

export const renameLane = (d: Draft, id: string, name: string): Draft => ({
  ...d,
  lanes: d.lanes.map((l) => (l.id === id ? { ...l, name } : l)),
});

export function shiftLane(d: Draft, id: string, by: -1 | 1): Draft {
  const i = d.lanes.findIndex((l) => l.id === id);
  const j = i + by;
  if (i < 0 || j < 0 || j >= d.lanes.length) return d;
  const lanes = [...d.lanes];
  [lanes[i], lanes[j]] = [lanes[j]!, lanes[i]!];
  return { ...d, lanes };
}

/** Only an empty lane can go. */
export const removeLane = (d: Draft, id: string): Draft =>
  d.steps.some((s) => s.lane === id) ? d : { ...d, lanes: d.lanes.filter((l) => l.id !== id) };

const worded = (s: Step) => JSON.stringify([s.kind, s.title, s.detail]);
const shaped = (s: Step) => JSON.stringify([s.lane, (s.next ?? []).map((n) => [n.to, n.label])]);

/**
 * A draft ready to save over `base`: untitled things named, reworded steps
 * marked so a redraw keeps the wording, and the ids of everything that changed.
 */
export function finishDraft(
  base: PartialMap,
  draft: Draft,
): { map: PartialMap; changed: string[] } {
  const before = new Map(toDraft(base).steps.map((s) => [s.id, s]));
  const changed: string[] = [];
  const steps = draft.steps.map((s) => {
    const was = before.get(s.id);
    const title = s.title.trim() || was?.title || "Untitled step";
    const next = { ...s, title };
    if (!was) {
      changed.push(s.id);
      return { ...next, added: true, edited: true };
    }
    const reworded = worded(was) !== worded(next);
    if (reworded || shaped(was) !== shaped(next)) changed.push(s.id);
    return reworded ? { ...next, edited: true, wasTitle: was.wasTitle ?? was.title } : next;
  });
  const ids = new Set(steps.map((s) => s.id));
  for (const id of before.keys()) if (!ids.has(id)) changed.push(id);
  return {
    changed,
    map: {
      ...draft,
      lanes: draft.lanes.map((l) => ({ ...l, name: l.name.trim() || "Unnamed lane" })),
      steps,
      ...(draft.howItWorksToday
        ? { howItWorksToday: draft.howItWorksToday.filter((h) => ids.has(h.stepId)) }
        : {}),
    },
  };
}
