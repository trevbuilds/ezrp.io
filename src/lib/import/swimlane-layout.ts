import type { Process, Step } from "./process-map";

/**
 * Lays a process out as a left-to-right swimlane: one horizontal lane per
 * role, team or system, steps placed in columns by their order in the flow.
 * A step sits one column after the latest step that feeds it; two steps never
 * share a cell. Flows that point backwards (rework loops) are routed under
 * their lanes so they stay readable. Pure data, so it can be tested and
 * exported without a browser.
 */

export const LAYOUT = {
  laneHeader: 150,
  laneHeight: 120,
  trackHeight: 96,
  colWidth: 200,
  nodeWidth: 156,
  nodeHeight: 64,
  padTop: 16,
  padRight: 40,
} as const;

export type PlacedStep = Step & {
  col: number;
  row: number;
  x: number;
  y: number;
  w: number;
  h: number;
};
export type PlacedFlow = {
  from: string;
  to: string;
  label: string;
  path: string;
  labelX: number;
  labelY: number;
  anchor: "start" | "end";
  back: boolean;
};
export type SwimlaneLayout = {
  width: number;
  height: number;
  lanes: { id: string; name: string; kind: string; y: number; h: number }[];
  steps: PlacedStep[];
  flows: PlacedFlow[];
};

export function layoutProcess(process: Process): SwimlaneLayout {
  const { laneHeader, laneHeight, trackHeight, colWidth, nodeWidth, nodeHeight, padTop, padRight } =
    LAYOUT;
  const laneRow = new Map(process.lanes.map((l, i) => [l.id, i]));
  const order = new Map(process.steps.map((s, i) => [s.id, i]));

  // Forward edges only: drop any edge that closes a cycle (found by DFS in the
  // order the notes list the steps), so a rework loop doesn't push the layout.
  const out = new Map<string, string[]>();
  for (const f of process.flows) out.set(f.from, [...(out.get(f.from) ?? []), f.to]);
  const back = new Set<string>();
  const state = new Map<string, 1 | 2>();
  const visit = (id: string) => {
    state.set(id, 1);
    for (const to of out.get(id) ?? []) {
      if (state.get(to) === 1) back.add(`${id}->${to}`);
      else if (!state.has(to)) visit(to);
    }
    state.set(id, 2);
  };
  const starts = process.steps.filter((s) => s.kind === "start");
  for (const s of [...starts, ...process.steps]) if (!state.has(s.id)) visit(s.id);

  const preds = new Map<string, string[]>();
  const indeg = new Map(process.steps.map((s) => [s.id, 0]));
  for (const f of process.flows) {
    if (back.has(`${f.from}->${f.to}`)) continue;
    preds.set(f.to, [...(preds.get(f.to) ?? []), f.from]);
    indeg.set(f.to, (indeg.get(f.to) ?? 0) + 1);
  }

  // Kahn's order, ties broken by the order in the notes.
  const ready = process.steps.filter((s) => indeg.get(s.id) === 0).map((s) => s.id);
  const topo: string[] = [];
  while (ready.length) {
    ready.sort((a, b) => order.get(a)! - order.get(b)!);
    const id = ready.shift()!;
    topo.push(id);
    for (const f of process.flows) {
      if (f.from !== id || back.has(`${f.from}->${f.to}`)) continue;
      indeg.set(f.to, indeg.get(f.to)! - 1);
      if (indeg.get(f.to) === 0) ready.push(f.to);
    }
  }

  // Column = one after the latest step feeding it. Parallel branches that land
  // in the same lane and column stack on extra tracks inside the lane, rather
  // than being pushed right, which would read as a sequence that isn't there.
  const byId = new Map(process.steps.map((s) => [s.id, s]));
  const col = new Map<string, number>();
  const track = new Map<string, number>();
  const taken = new Set<string>();
  const tracks = new Map<number, number>();
  for (const id of topo) {
    const step = byId.get(id)!;
    const row = laneRow.get(step.lane) ?? 0;
    const c = Math.max(-1, ...(preds.get(id) ?? []).map((p) => col.get(p) ?? -1)) + 1;
    let t = 0;
    while (taken.has(`${row}:${c}:${t}`)) t++;
    taken.add(`${row}:${c}:${t}`);
    col.set(id, c);
    track.set(id, t);
    tracks.set(row, Math.max(tracks.get(row) ?? 1, t + 1));
  }

  const laneTop: number[] = [];
  const laneH: number[] = [];
  let y = padTop;
  process.lanes.forEach((_, i) => {
    laneTop[i] = y;
    laneH[i] = laneHeight + ((tracks.get(i) ?? 1) - 1) * trackHeight;
    y += laneH[i]!;
  });

  const steps: PlacedStep[] = topo.map((id) => {
    const s = byId.get(id)!;
    const row = laneRow.get(s.lane) ?? 0;
    const c = col.get(id)!;
    const w =
      s.kind === "decision"
        ? nodeWidth - 16
        : s.kind === "start" || s.kind === "end"
          ? nodeWidth - 40
          : nodeWidth;
    const h = s.kind === "decision" ? nodeHeight + 16 : nodeHeight;
    const cx = laneHeader + c * colWidth + colWidth / 2;
    const cy = laneTop[row]! + laneHeight / 2 + track.get(id)! * trackHeight;
    return { ...s, col: c, row, x: cx - w / 2, y: cy - h / 2, w, h };
  });
  const placed = new Map(steps.map((s) => [s.id, s]));

  const flows: PlacedFlow[] = process.flows.map((f) => {
    const a = placed.get(f.from)!;
    const b = placed.get(f.to)!;
    const isBack = b.col <= a.col && !(b.col === a.col && (b.row !== a.row || b.y !== a.y));
    if (isBack) {
      // Down out of the source, along the bottom of its lane, up into the target.
      const sx = a.x + a.w / 2;
      const tx = b.x + b.w / 2;
      const lower = Math.max(a.row, b.row);
      const yBase = laneTop[lower]! + laneH[lower]! - 10;
      const path = `M ${sx} ${a.y + a.h} V ${yBase} H ${tx} V ${b.y + b.h}`;
      return { ...f, path, labelX: (sx + tx) / 2, labelY: yBase - 4, anchor: "start", back: true };
    }
    if (a.col === b.col) {
      // Same column, different lanes: straight up or down.
      const x = a.x + a.w / 2;
      const down = b.y > a.y;
      const y1 = down ? a.y + a.h : a.y;
      const y2 = down ? b.y : b.y + b.h;
      return {
        ...f,
        path: `M ${x} ${y1} V ${y2}`,
        labelX: x + 6,
        labelY: (y1 + y2) / 2,
        anchor: "start",
        back: false,
      };
    }
    const sx = a.x + a.w;
    const sy = a.y + a.h / 2;
    const tx = b.x;
    const ty = b.y + b.h / 2;
    if (sy === ty)
      return {
        ...f,
        path: `M ${sx} ${sy} H ${tx}`,
        labelX: (sx + tx) / 2,
        labelY: sy - 6,
        anchor: "start",
        back: false,
      };
    const mx = sx + (LAYOUT.colWidth - LAYOUT.nodeWidth) / 2;
    return {
      ...f,
      path: `M ${sx} ${sy} H ${mx} V ${ty} H ${tx}`,
      labelX: mx - 4,
      labelY: ty - 4,
      anchor: "end",
      back: false,
    };
  });

  const cols = Math.max(1, ...steps.map((s) => s.col + 1));
  const lanes = process.lanes.map((l, i) => ({ ...l, y: laneTop[i]!, h: laneH[i]! }));
  return {
    width: laneHeader + cols * colWidth + padRight,
    height: y + padTop,
    lanes,
    steps,
    flows,
  };
}
