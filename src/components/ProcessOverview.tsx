import { useMemo } from "react";

import { roundedPath, type Point } from "@/lib/import/swimlane-layout";
import { counts, type Outline } from "@/lib/import/process-map";
import type { MapRun } from "@/lib/import/session";

/**
 * The high-level map: every process the notes cover, grouped into value
 * streams left to right, with the hand-offs between them. It is there from
 * the moment the notes are read, and each box fills in as its map is drawn.
 */

const W = 228;
const H = 78;
const COL_GAP = 176;
const ROW_GAP = 44;
const HEAD = 34;
const PAD = 14;

const C = {
  ink: "#1a1a1a",
  muted: "#5b6478",
  wire: "#313131",
  col: "#f0f5fd",
  colLine: "#c6dcff",
  head: "#33415c",
  done: "#2dc75c",
  doneBg: "#effcf4",
  live: "oklch(0.57 0.17 40)",
  liveBg: "#fff6ef",
  idle: "#b0b0b0",
};

type Props = {
  outline: Outline;
  runs: MapRun[];
  active?: string | null;
  onOpen?: (id: string) => void;
};

export function ProcessOverview({ outline, runs, active, onOpen }: Props) {
  const layout = useMemo(() => {
    const procs = (outline.processes ?? []).filter((p) => p?.id && p.name);
    const streams: string[] = [];
    for (const p of procs) {
      const v = p.valueStream || "Other";
      if (!streams.includes(v)) streams.push(v);
    }
    const rowsIn = new Map<string, number>();
    const boxes = procs.map((p) => {
      const v = p.valueStream || "Other";
      const col = streams.indexOf(v);
      const row = rowsIn.get(v) ?? 0;
      rowsIn.set(v, row + 1);
      return { p, col, row, x: PAD + col * (W + COL_GAP), y: HEAD + PAD + row * (H + ROW_GAP) };
    });
    const maxRows = Math.max(1, ...rowsIn.values());
    const height = HEAD + PAD * 2 + maxRows * (H + ROW_GAP) - ROW_GAP;
    const width = PAD * 2 + streams.length * (W + COL_GAP) - COL_GAP;
    const at = new Map(boxes.map((b) => [b.p.id, b]));
    const valid = (outline.links ?? []).filter(
      (l) => l && at.has(l.from) && at.has(l.to) && l.from !== l.to,
    );
    // Spread the arrows that enter a box down its side, and the vertical runs
    // in each gap, so no two wires share a line.
    const incoming = new Map<string, number>();
    for (const l of valid) incoming.set(l.to, (incoming.get(l.to) ?? 0) + 1);
    const entered = new Map<string, number>();
    const gapUse = new Map<number, number>();
    const links = valid.map((l) => {
      const a = at.get(l.from)!;
      const b = at.get(l.to)!;
      const k = entered.get(l.to) ?? 0;
      entered.set(l.to, k + 1);
      const m = incoming.get(l.to)!;
      const ey = b.y + (H * (k + 1)) / (m + 1);
      let pts: Point[];
      let labelAt: Point;
      let anchor: "end" | "start" | "middle" = "end";
      if (b.col > a.col) {
        const n = gapUse.get(a.col) ?? 0;
        gapUse.set(a.col, n + 1);
        const mx = a.x + W + 18 + Math.min(n, 3) * 12;
        pts = [
          [a.x + W, a.y + H / 2],
          [mx, a.y + H / 2],
          [mx, ey],
          [b.x, ey],
        ];
        labelAt = [b.x - 8, ey - 9];
      } else if (b.col === a.col && b.row === a.row + 1) {
        pts = [
          [a.x + W / 2, a.y + H],
          [b.x + W / 2, b.y],
        ];
        labelAt = [a.x + W / 2 + 8, a.y + H + ROW_GAP / 2 + 4];
        anchor = "start";
      } else if (b.col === a.col) {
        const gx = a.x + W + 14;
        pts = [
          [a.x + W, a.y + H / 2],
          [gx, a.y + H / 2],
          [gx, ey],
          [b.x + W, ey],
        ];
        labelAt = [gx + 6, (a.y + ey) / 2];
        anchor = "start";
      } else {
        const ly = height - 6;
        pts = [
          [a.x + W / 2, a.y + H],
          [a.x + W / 2, ly],
          [b.x + W / 2, ly],
          [b.x + W / 2, b.y + H],
        ];
        labelAt = [(a.x + b.x + W) / 2, ly - 9];
        anchor = "middle";
      }
      return { ...l, pts, labelAt, anchor };
    });
    return { streams, boxes, links, width, height };
  }, [outline]);

  const runById = new Map(runs.map((r) => [r.id, r]));

  return (
    <div className="overflow-x-auto">
      <svg
        width={layout.width}
        height={layout.height}
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        fontFamily="'DM Sans', ui-sans-serif, system-ui, sans-serif"
        role="img"
        aria-label="How the processes tie together"
        style={{ display: "block" }}
      >
        <defs>
          <marker
            id="ezrp-ov-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M0 0.8 L10 5 L0 9.2 Z" fill={C.wire} />
          </marker>
        </defs>
        {layout.streams.map((v, i) => (
          <g key={v}>
            <rect
              x={PAD + i * (W + COL_GAP) - 8}
              y={4}
              width={W + 16}
              height={layout.height - 8}
              rx={10}
              fill={C.col}
              stroke={C.colLine}
            />
            <text
              x={PAD + i * (W + COL_GAP) + W / 2}
              y={24}
              textAnchor="middle"
              fontSize={12}
              fontWeight={700}
              fill={C.head}
            >
              {v.toUpperCase()}
            </text>
          </g>
        ))}
        {layout.links.map((l) => (
          <path
            key={`${l.from}>${l.to}`}
            d={roundedPath(l.pts)}
            fill="none"
            stroke={C.wire}
            strokeWidth={1.5}
            markerEnd="url(#ezrp-ov-arrow)"
          />
        ))}
        {layout.boxes.map(({ p, x, y }) => {
          const run = runById.get(p.id);
          const status = run?.status ?? "none";
          const c = run ? counts(run.map) : null;
          const stroke =
            status === "done"
              ? C.done
              : status === "drawing"
                ? C.live
                : status === "queued"
                  ? C.idle
                  : C.idle;
          const fill = status === "done" ? C.doneBg : status === "drawing" ? C.liveBg : "#fff";
          const sub =
            status === "done" || status === "drawing"
              ? `${plural(c!.steps, "step")} · ${plural(c!.pains, "pain point")} · ${plural(c!.gaps, "gap")}`
              : status === "queued"
                ? "Waiting its turn"
                : status === "error"
                  ? "Didn't finish"
                  : p.enough
                    ? "Not mapped"
                    : "Only mentioned in passing";
          const clickable = !!run && !!onOpen;
          return (
            <g
              key={p.id}
              onClick={clickable ? () => onOpen!(p.id) : undefined}
              style={clickable ? { cursor: "pointer" } : undefined}
            >
              <rect
                x={x}
                y={y}
                width={W}
                height={H}
                rx={10}
                fill={fill}
                stroke={stroke}
                strokeWidth={active === p.id ? 2.6 : 1.5}
                strokeDasharray={run ? undefined : "5 4"}
              >
                {status === "drawing" && (
                  <animate
                    attributeName="stroke-opacity"
                    values="1;0.35;1"
                    dur="1.4s"
                    repeatCount="indefinite"
                  />
                )}
              </rect>
              {wrapTwo(p.name).map((t, i) => (
                <text
                  key={i}
                  x={x + 14}
                  y={y + 24 + i * 16}
                  fontSize={13.5}
                  fontWeight={700}
                  fill={C.ink}
                >
                  {t}
                </text>
              ))}
              <text x={x + 14} y={y + H - 12} fontSize={11.5} fill={C.muted}>
                {sub}
              </text>
            </g>
          );
        })}
        {layout.links.map((l) => {
          if (!l.label) return null;
          const w = l.label.length * 6.1 + 10;
          const x0 =
            l.anchor === "end"
              ? l.labelAt[0] - w
              : l.anchor === "start"
                ? l.labelAt[0]
                : l.labelAt[0] - w / 2;
          return (
            <g key={`l${l.from}>${l.to}`}>
              <rect
                x={x0}
                y={l.labelAt[1] - 9}
                width={w}
                height={17}
                rx={4}
                fill="#fff"
                stroke="#e3e8f0"
              />
              <text
                x={x0 + w / 2}
                y={l.labelAt[1] + 4}
                textAnchor="middle"
                fontSize={11}
                fontWeight={600}
                fill={C.wire}
              >
                {l.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function wrapTwo(text: string): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [""];
  for (const w of words) {
    const cur = lines[lines.length - 1]!;
    if (cur && `${cur} ${w}`.length > 27) {
      if (lines.length === 2) {
        lines[1] = `${lines[1]!.replace(/\s*\S*$/, "")}…`;
        return lines;
      }
      lines.push(w);
    } else lines[lines.length - 1] = cur ? `${cur} ${w}` : w;
  }
  return lines;
}

/** Roles that turn up in more than one map: where the processes share people. */
export function sharedRoles(runs: MapRun[]): { name: string; maps: string[] }[] {
  const seen = new Map<string, { name: string; maps: Set<string> }>();
  for (const r of runs) {
    for (const lane of r.map.lanes ?? []) {
      if (!lane?.name) continue;
      const key = lane.name.trim().toLowerCase();
      const entry = seen.get(key) ?? { name: lane.name.trim(), maps: new Set<string>() };
      entry.maps.add(r.name);
      seen.set(key, entry);
    }
  }
  return [...seen.values()]
    .filter((e) => e.maps.size > 1)
    .map((e) => ({ name: e.name, maps: [...e.maps] }))
    .sort((a, b) => b.maps.length - a.maps.length);
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
