import {
  drawable,
  numberSteps,
  type Flow,
  type Lane,
  type PartialMap,
  type Step,
} from "./process-map";

/**
 * Lays a process out the way Trev's client maps in Miro do: one vertical lane
 * per actor, the flow running top to bottom, one step per row. Every step sits
 * in its own row, so nothing overlaps, and connectors travel along the empty
 * channels between rows and down the edges of lanes, so they never cut
 * through a step.
 *
 * Pure data, so it can be tested and exported without a browser.
 */

export const L = {
  laneW: 252,
  laneGap: 10,
  boxW: 188,
  boxH: 64,
  diaW: 184,
  diaH: 92,
  headH: 62,
  /** Default band height for an empty/placeholder row (box + gap). */
  rowH: 112,
  /** Vertical gap between successive step boxes. */
  rowGap: 48,
  pad: 36,
  gutter: 14,
} as const;

/** Soft-wraps text to about `width` characters per line. Keeps every word — no ellipsis. */
export function wrap(text: string, width: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  const pushChunks = (w: string) => {
    // Hard-break overlong tokens so they don't overflow the box (break-words).
    for (let i = 0; i < w.length; i += width) {
      lines.push(w.slice(i, i + width));
    }
  };
  for (const w of words) {
    if (w.length > width) {
      if (line) {
        lines.push(line);
        line = "";
      }
      pushChunks(w);
      continue;
    }
    if (line && `${line} ${w}`.length > width) {
      lines.push(line);
      line = w;
    } else line = line ? `${line} ${w}` : w;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

/** Soft-wrap with a line cap; the last kept line ends in an ellipsis when cut. */
export function wrapClamp(text: string, width: number, max: number): string[] {
  const lines = wrap(text, width);
  if (lines.length <= max) return lines;
  const kept = lines.slice(0, max);
  kept[max - 1] = `${kept[max - 1]!.replace(/\s*\S*$/, "")}…`;
  return kept;
}

const TITLE_CHARS = 24;
const DETAIL_CHARS = 32;
const DEC_CHARS = 17;
const TITLE_LH = 15;
const DETAIL_LH = 14;
const DEC_LH = 14;
const BOX_PAD_Y = 20;
const DEC_PAD_Y = 28;

/** Box size needed so title + detail wrap fully without clipping. */
export function stepSize(s: Step, num: string): { w: number; h: number } {
  if (s.kind === "decision") {
    const lines = wrap(`${num}. ${s.title}`, DEC_CHARS);
    return { w: L.diaW, h: Math.max(L.diaH, lines.length * DEC_LH + DEC_PAD_Y) };
  }
  const isGap = s.kind === "gap";
  const gapClosed = isGap && !!s.closed;
  const detail = gapClosed
    ? s.detail || "Closed"
    : isGap
      ? s.detail || "Gap: not in the notes"
      : s.detail;
  const detailText = detail
    ? gapClosed
      ? `Closed · ${detail}`
      : detail
    : "";
  const titleLines = wrap(`${num}. ${s.title}`, TITLE_CHARS);
  const detailLines = detailText ? wrap(detailText, DETAIL_CHARS) : [];
  const textH =
    titleLines.length * TITLE_LH +
    (detailLines.length ? 2 + detailLines.length * DETAIL_LH : 0);
  return { w: L.boxW, h: Math.max(L.boxH, textH + BOX_PAD_Y) };
}

export type Point = [number, number];
export type PlacedStep = Step & {
  num: string;
  col: number;
  row: number;
  cx: number;
  cy: number;
  w: number;
  h: number;
};
export type PlacedFlow = {
  from: string;
  to: string;
  label: string;
  points: Point[];
  labelAt: Point | null;
  labelAlign: "middle" | "start";
  back: boolean;
  toGap: boolean;
};
export type Layout = {
  width: number;
  /** Lane width: at least L.laneW, wider when the map is given room to fill. */
  laneW: number;
  height: number;
  lanes: (Lane & { x: number })[];
  steps: PlacedStep[];
  flows: PlacedFlow[];
};

/** Flow order: steps sorted so every step comes after the steps that feed it (loops ignored). */
export function flowOrder(steps: Step[], flows: Flow[]): { order: Step[]; back: Set<string> } {
  const index = new Map(steps.map((s, i) => [s.id, i]));
  const out = new Map<string, string[]>();
  for (const f of flows) out.set(f.from, [...(out.get(f.from) ?? []), f.to]);

  // Edges that close a loop, found walking from the start in the notes' order.
  const back = new Set<string>();
  const state = new Map<string, 1 | 2>();
  const visit = (id: string) => {
    state.set(id, 1);
    for (const to of out.get(id) ?? []) {
      if (state.get(to) === 1) back.add(`${id}>${to}`);
      else if (!state.has(to)) visit(to);
    }
    state.set(id, 2);
  };
  for (const s of [...steps.filter((s) => s.kind === "start"), ...steps]) {
    if (!state.has(s.id)) visit(s.id);
  }

  const indeg = new Map(steps.map((s) => [s.id, 0]));
  for (const f of flows) {
    if (!back.has(`${f.from}>${f.to}`)) indeg.set(f.to, (indeg.get(f.to) ?? 0) + 1);
  }
  const ready = steps.filter((s) => indeg.get(s.id) === 0).map((s) => s.id);
  const order: string[] = [];
  while (ready.length) {
    ready.sort((a, b) => index.get(a)! - index.get(b)!);
    const id = ready.shift()!;
    order.push(id);
    for (const to of out.get(id) ?? []) {
      if (back.has(`${id}>${to}`)) continue;
      indeg.set(to, indeg.get(to)! - 1);
      if (indeg.get(to) === 0) ready.push(to);
    }
  }
  const byId = new Map(steps.map((s) => [s.id, s]));
  return { order: order.map((id) => byId.get(id)!), back };
}

/** Widest a lane grows when filling the page, so steps don't float in space. */
const MAX_LANE_W = 360;

export function layoutMap(lanes: Lane[], steps: Step[], flows: Flow[], fill = 0): Layout {
  const n = Math.max(1, lanes.length);
  const laneW = Math.max(
    L.laneW,
    Math.min(MAX_LANE_W, Math.floor((fill + L.laneGap) / n - L.laneGap)),
  );
  const laneX = (c: number) => c * (laneW + L.laneGap);
  const colX = (c: number) => laneX(c) + laneW / 2;
  const col = new Map(lanes.map((l, i) => [l.id, i]));
  const { order } = flowOrder(steps, flows);
  const nums = numberSteps(order);

  // Stack each step under the last, growing the box when title/detail need more lines.
  let yCursor = L.headH + L.pad;
  const placed: PlacedStep[] = order.map((s, row) => {
    const c = col.get(s.lane) ?? 0;
    const num = nums.get(s.id)!;
    const { w, h } = stepSize(s, num);
    const cy = yCursor + h / 2;
    yCursor += h + L.rowGap;
    return {
      ...s,
      num,
      col: c,
      row,
      cx: colX(c),
      cy,
      w,
      h,
    };
  });
  const at = new Map(placed.map((p) => [p.id, p]));
  const occupied = new Set(placed.map((p) => `${p.col}:${p.row}`));
  const clearBetween = (c: number, r1: number, r2: number) => {
    for (let r = Math.min(r1, r2) + 1; r < Math.max(r1, r2); r++) {
      if (occupied.has(`${c}:${r}`)) return false;
    }
    return true;
  };

  // Lane-edge channels get a small offset per use so parallel wires don't merge.
  const channelUse = new Map<string, number>();
  const channel = (c: number, side: "left" | "right") => {
    const key = `${c}${side}`;
    const n = channelUse.get(key) ?? 0;
    channelUse.set(key, n + 1);
    const off = Math.min(n, 3) * 6;
    return side === "left" ? laneX(c) + L.gutter + off : laneX(c) + laneW - L.gutter - off;
  };
  const sideX = (p: PlacedStep, dir: 1 | -1) => p.cx + (dir * p.w) / 2;
  const top = (p: PlacedStep) => p.cy - p.h / 2;
  const bottom = (p: PlacedStep) => p.cy + p.h / 2;
  const gapAbove = (p: PlacedStep) => top(p) - L.rowGap / 2;
  const gapBelow = (p: PlacedStep) => bottom(p) + L.rowGap / 2;

  // A step with several exits: only the first that can go straight down takes the bottom.
  const usedBottom = new Set<string>();
  // Two exits out of the same side would draw on top of each other.
  const usedSide = new Set<string>();

  const placedFlows: PlacedFlow[] = flows.map((f) => {
    const a = at.get(f.from)!;
    const b = at.get(f.to)!;
    const isBack = b.row < a.row;
    let points: Point[];
    let labelAt: Point;
    let labelAlign: "middle" | "start" = "middle";

    if (isBack) {
      // Out of the left side, up the lane's left channel, into the target.
      const gx = channel(a.col, "left");
      if (a.col === b.col) {
        points = [
          [sideX(a, -1), a.cy],
          [gx, a.cy],
          [gx, b.cy],
          [sideX(b, -1), b.cy],
        ];
        labelAt = [gx + 6, (a.cy + b.cy) / 2];
      } else {
        const y = gapBelow(b);
        points = [
          [sideX(a, -1), a.cy],
          [gx, a.cy],
          [gx, y],
          [b.cx, y],
          [b.cx, bottom(b)],
        ];
        labelAt = [gx + 6, (a.cy + y) / 2];
      }
      labelAlign = "start";
    } else if (a.col === b.col && clearBetween(a.col, a.row, b.row) && !usedBottom.has(a.id)) {
      usedBottom.add(a.id);
      points = [
        [a.cx, bottom(a)],
        [b.cx, top(b)],
      ];
      labelAt = [a.cx + 8, (bottom(a) + top(b)) / 2];
      labelAlign = "start";
    } else if (a.col === b.col) {
      const gx = channel(a.col, "right");
      points = [
        [sideX(a, 1), a.cy],
        [gx, a.cy],
        [gx, b.cy],
        [sideX(b, 1), b.cy],
      ];
      labelAt = [gx - 30, (a.cy + b.cy) / 2];
    } else {
      const dir: 1 | -1 = b.col > a.col ? 1 : -1;
      const sideKey = `${a.id}:${dir}`;
      if (usedSide.has(sideKey) && !usedBottom.has(a.id) && clearBetween(b.col, a.row, b.row)) {
        // The side is taken: leave from the bottom, across the gap below, then down.
        usedBottom.add(a.id);
        const y = gapBelow(a);
        points = [
          [a.cx, bottom(a)],
          [a.cx, y],
          [b.cx, y],
          [b.cx, top(b)],
        ];
        // Near the source, so it can't sit on a wire crossing further along.
        labelAt = [a.cx + 10 * dir, y - 7];
        labelAlign = "start";
      } else if (!usedSide.has(sideKey) && clearBetween(b.col, a.row, b.row)) {
        usedSide.add(sideKey);
        // Across on the source's row, then down into the target.
        points = [
          [sideX(a, dir), a.cy],
          [b.cx, a.cy],
          [b.cx, top(b)],
        ];
        labelAt = [(sideX(a, dir) + b.cx) / 2, a.cy - 7];
      } else {
        // Down the source lane's channel, across the gap above the target, then in.
        const gx = channel(a.col, dir === 1 ? "right" : "left");
        const y = gapAbove(b);
        points = [
          [sideX(a, dir), a.cy],
          [gx, a.cy],
          [gx, y],
          [b.cx, y],
          [b.cx, top(b)],
        ];
        labelAt = [(gx + b.cx) / 2, y - 7];
      }
    }
    return {
      from: f.from,
      to: f.to,
      label: f.label,
      points,
      labelAt: f.label ? labelAt : null,
      labelAlign,
      back: isBack,
      toGap: b.kind === "gap",
    };
  });

  const width = n * (laneW + L.laneGap) - L.laneGap;
  const last = placed[placed.length - 1];
  const height = last ? bottom(last) + L.pad + 10 : L.headH + L.pad * 2;
  return {
    width,
    laneW,
    height,
    lanes: lanes.map((l, i) => ({ ...l, x: laneX(i) })),
    steps: placed,
    flows: placedFlows,
  };
}

/** Rounded-corner path through orthogonal points. */
export function roundedPath(pts: Point[], r = 9): string {
  const f = (n: number) => n.toFixed(1);
  const out = [`M${f(pts[0]![0])} ${f(pts[0]![1])}`];
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1]!;
    const q = pts[i]!;
    const n = pts[i + 1];
    if (!n) {
      out.push(`L${f(q[0])} ${f(q[1])}`);
      continue;
    }
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const len = Math.max(Math.abs(dx), Math.abs(dy)) || 1;
    const ex = n[0] - q[0];
    const ey = n[1] - q[1];
    const len2 = Math.max(Math.abs(ex), Math.abs(ey)) || 1;
    const rr = Math.min(r, len / 2, len2 / 2);
    out.push(
      `L${f(q[0] - (dx / len) * rr)} ${f(q[1] - (dy / len) * rr)} Q${f(q[0])} ${f(q[1])} ${f(q[0] + (ex / len2) * rr)} ${f(q[1] + (ey / len2) * rr)}`,
    );
  }
  return out.join(" ");
}

/** The drawn steps as numbered lines, for a request that has to cite them. */
export function stepLines(map: PartialMap): string {
  const { lanes, steps, flows } = drawable(map);
  const { order } = flowOrder(steps, flows);
  const nums = numberSteps(order);
  const lane = new Map(lanes.map((l) => [l.id, l.name]));
  return order
    .map((s) => {
      const n = nums.get(s.id)!;
      const pain = s.pain ? ` Pain point: ${s.pain}` : "";
      return `${s.kind === "gap" ? n : `Step ${n}`} (${lane.get(s.lane) ?? s.lane}): ${s.title}${s.detail ? `. ${s.detail}` : ""}${pain}`;
    })
    .join("\n");
}
