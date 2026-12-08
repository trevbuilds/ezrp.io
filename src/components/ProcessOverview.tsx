import { useMemo, useState } from "react";

import { roundedPath, type Point } from "@/lib/import/swimlane-layout";
import { counts, type Outline } from "@/lib/import/process-map";
import type { MapRun } from "@/lib/import/session";

/**
 * The high-level map: every process the notes cover, grouped into value
 * streams left to right, with the hand-offs between them. It is there from
 * the moment the notes are read, and each box fills in as its map is drawn.
 */

const W = 230;
const H = 64;
const COL_GAP = 156;
const ROW_GAP = 24;
const HEAD = 28;
const PAD = 10;
const MAX_LABEL = 24;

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
    const all = (outline.processes ?? []).filter((p) => p?.id && p.name);
    // Within a stream, put a process after the ones that hand work to it, so
    // most arrows inside a column run downwards to the next box.
    const procs = withinStreamOrder(all, outline.links ?? []);
    const firstSeen: string[] = [];
    for (const p of procs) {
      const v = p.valueStream || "Other";
      if (!firstSeen.includes(v)) firstSeen.push(v);
    }
    const streamOf = new Map(procs.map((p) => [p.id, p.valueStream || "Other"]));
    const rawLinks = (outline.links ?? []).filter(
      (l) => l && streamOf.has(l.from) && streamOf.has(l.to) && l.from !== l.to,
    );
    const streams = bestOrder(
      firstSeen,
      rawLinks.map((l) => [streamOf.get(l.from)!, streamOf.get(l.to)!]),
    );

    // A stream with many processes wraps into extra columns, so one busy
    // stream doesn't make every column tall. Every arrow that isn't a short
    // hop to the next column (or down to the next box) runs in a channel
    // under the stream names, so no wire crosses a box.
    const perStream = new Map<string, number>();
    for (const p of procs)
      perStream.set(streamOf.get(p.id)!, (perStream.get(streamOf.get(p.id)!) ?? 0) + 1);
    // Rows per column: whichever gives a shape closest to a wide panel.
    const tallest = Math.max(1, ...perStream.values());
    let maxRows = tallest;
    let bestScore = Infinity;
    for (let r = tallest; r >= 2; r--) {
      const cols = streams.reduce((n, v) => n + Math.ceil((perStream.get(v) ?? 0) / r), 0);
      const score = Math.abs((cols * (W + COL_GAP)) / (r * (H + ROW_GAP) + HEAD) - 2.6);
      if (score < bestScore) {
        bestScore = score;
        maxRows = r;
      }
    }
    const startCol = new Map<string, number>();
    const spanOf = new Map<string, number>();
    let nextCol = 0;
    for (const v of streams) {
      const span = Math.max(1, Math.ceil((perStream.get(v) ?? 0) / maxRows));
      startCol.set(v, nextCol);
      spanOf.set(v, span);
      nextCol += span;
    }
    const colOf = new Map<string, number>();
    const rowOf = new Map<string, number>();
    {
      const seen = new Map<string, number>();
      for (const p of procs) {
        const v = streamOf.get(p.id)!;
        const i = seen.get(v) ?? 0;
        seen.set(v, i + 1);
        colOf.set(p.id, startCol.get(v)! + Math.floor(i / maxRows));
        rowOf.set(p.id, i % maxRows);
      }
    }
    const columns = streams.map((v) => ({
      name: v,
      start: startCol.get(v)!,
      span: spanOf.get(v)!,
    }));
    const isChannel = (l: { from: string; to: string }) => {
      const ca = colOf.get(l.from)!;
      const cb = colOf.get(l.to)!;
      return cb !== ca && cb !== ca + 1;
    };
    const channelCount = rawLinks.filter(isChannel).length;
    const top = HEAD + (channelCount ? 10 + channelCount * 6 : 6);

    // Boxes grow to fit the arrows coming into them, so their labels never stack.
    const incoming = new Map<string, number>();
    for (const l of rawLinks) incoming.set(l.to, (incoming.get(l.to) ?? 0) + 1);
    const hOf = (id: string) => Math.max(H, ((incoming.get(id) ?? 0) + 1) * 20);
    const colY = new Map<number, number>();
    const boxes = procs.map((p) => {
      const col = colOf.get(p.id)!;
      const y = colY.get(col) ?? top;
      const h = hOf(p.id);
      colY.set(col, y + h + ROW_GAP);
      return { p, col, row: rowOf.get(p.id)!, h, x: PAD + col * (W + COL_GAP), y };
    });
    const height = Math.max(top + H, ...[...colY.values()].map((y) => y - ROW_GAP)) + PAD;
    // Extra room on the right for labels on arrows that loop back within the last stream.
    const width = PAD * 2 + nextCol * (W + COL_GAP) - COL_GAP + 150;
    const at = new Map(boxes.map((b) => [b.p.id, b]));

    const entered = new Map<string, number>();
    const track = new Map<string, number>();
    const nextTrack = (key: string) => {
      const n = track.get(key) ?? 0;
      track.set(key, n + 1);
      return Math.min(n, 6);
    };
    let lane = 0;
    const links = rawLinks.map((l) => {
      const a = at.get(l.from)!;
      const b = at.get(l.to)!;
      const k = entered.get(l.to) ?? 0;
      entered.set(l.to, k + 1);
      const m = incoming.get(l.to)!;
      const ey = b.y + (b.h * (k + 1)) / (m + 1);
      const label = l.label.length > MAX_LABEL ? `${l.label.slice(0, MAX_LABEL - 1)}…` : l.label;
      const ay = a.y + a.h / 2;
      let pts: Point[];
      let labelAt: Point = [b.x - 6, ey - 9];
      let anchor: "end" | "start" | "middle" = "end";
      if (b.col === a.col + 1) {
        const mx = a.x + W + 14 + nextTrack(`gap${a.col}`) * 8;
        pts = [
          [a.x + W, ay],
          [mx, ay],
          [mx, ey],
          [b.x, ey],
        ];
      } else if (b.col === a.col && b.y > a.y && b.row === a.row + 1) {
        pts = [
          [a.x + W / 2, a.y + a.h],
          [b.x + W / 2, b.y],
        ];
        labelAt = [a.x + W / 2, a.y + a.h + ROW_GAP / 2];
        anchor = "middle";
      } else if (b.col === a.col) {
        const gx = a.x + W + 10 + nextTrack(`gap${a.col}`) * 8;
        pts = [
          [a.x + W, ay],
          [gx, ay],
          [gx, ey],
          [b.x + W, ey],
        ];
        labelAt = [gx + 6, (ay + ey) / 2];
        anchor = "start";
      } else {
        const cy = HEAD + 8 + lane++ * 6;
        const ox = a.x + W + 14 + nextTrack(`gap${a.col}`) * 8;
        const ix = b.x - 14 - nextTrack(`gap${b.col - 1}`) * 8;
        pts = [
          [a.x + W, ay],
          [ox, ay],
          [ox, cy],
          [ix, cy],
          [ix, ey],
          [b.x, ey],
        ];
      }
      return { ...l, label, full: l.label, pts, labelAt, anchor };
    });
    return { columns, boxes, links, width, height };
  }, [outline]);

  const runById = new Map(runs.map((r) => [r.id, r]));
  const [hover, setHover] = useState<string | null>(null);
  const focus = hover ?? active ?? null;
  const touches = (l: { from: string; to: string }) =>
    !!focus && (l.from === focus || l.to === focus);
  const near = new Set<string>();
  if (focus) {
    near.add(focus);
    for (const l of layout.links) if (touches(l)) near.add(l.from === focus ? l.to : l.from);
  }
  const nameOf = new Map(layout.boxes.map((b) => [b.p.id, b.p.name]));
  const inbound = focus ? layout.links.filter((l) => l.to === focus) : [];
  const outbound = focus ? layout.links.filter((l) => l.from === focus) : [];
  // Focused links are drawn last so they sit above the faded ones.
  const ordered = [...layout.links].sort((a, b) => Number(touches(a)) - Number(touches(b)));

  return (
    <div>
      <svg
        width="100%"
        style={{ display: "block", maxWidth: layout.width, height: "auto" }}
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        fontFamily="'DM Sans', ui-sans-serif, system-ui, sans-serif"
        role="img"
        aria-label="How the processes tie together"
      >
        <defs>
          <marker
            id="ezrp-ov-arrow-on"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M0 0.8 L10 5 L0 9.2 Z" fill={C.live} />
          </marker>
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
        {layout.columns.map((c) => {
          const x = PAD + c.start * (W + COL_GAP);
          const w = c.span * W + (c.span - 1) * COL_GAP;
          return (
            <g key={c.name}>
              <rect
                x={x - 8}
                y={4}
                width={w + 16}
                height={layout.height - 8}
                rx={10}
                fill={C.col}
                stroke={C.colLine}
              />
              <text
                x={x + w / 2}
                y={19}
                textAnchor="middle"
                fontSize={12}
                fontWeight={700}
                fill={C.head}
              >
                {c.name.toUpperCase()}
              </text>
            </g>
          );
        })}
        {ordered.map((l) => {
          const on = touches(l);
          return (
            <path
              key={`${l.from}>${l.to}`}
              d={roundedPath(l.pts)}
              fill="none"
              stroke={on ? C.live : C.wire}
              strokeOpacity={on ? 1 : focus ? 0.08 : 0.22}
              strokeWidth={on ? 2.4 : 1.3}
              markerEnd={on ? "url(#ezrp-ov-arrow-on)" : "url(#ezrp-ov-arrow)"}
            />
          );
        })}
        {layout.boxes.map(({ p, x, y, h }) => {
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
              onMouseEnter={() => setHover(p.id)}
              onMouseLeave={() => setHover((h) => (h === p.id ? null : h))}
              opacity={focus && !near.has(p.id) ? 0.35 : 1}
              style={{ cursor: clickable ? "pointer" : "default", transition: "opacity .15s" }}
            >
              <rect
                x={x}
                y={y}
                width={W}
                height={h}
                rx={10}
                fill={fill}
                stroke={stroke}
                strokeWidth={focus === p.id ? 2.8 : 1.5}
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
              <title>{p.name}</title>
              {twoLines(p.name).map((t, i) => (
                <text
                  key={i}
                  x={x + 14}
                  y={y + 21 + i * 16}
                  fontSize={13}
                  fontWeight={700}
                  fill={C.ink}
                >
                  {t}
                </text>
              ))}
              <text
                x={x + 14}
                y={y + (twoLines(p.name).length > 1 ? 55 : 39)}
                fontSize={11.5}
                fill={C.muted}
              >
                {sub}
              </text>
            </g>
          );
        })}
        {layout.links.map((l) => {
          if (!l.label || !touches(l)) return null;
          const w = l.label.length * 6.1 + 10;
          const x0 =
            l.anchor === "end"
              ? l.labelAt[0] - w
              : l.anchor === "start"
                ? l.labelAt[0]
                : l.labelAt[0] - w / 2;
          return (
            <g key={`l${l.from}>${l.to}`}>
              <title>{l.full}</title>
              <rect
                x={x0}
                y={l.labelAt[1] - 9}
                width={w}
                height={17}
                rx={4}
                fill="#fff"
                stroke={C.live}
              />
              <text
                x={x0 + w / 2}
                y={l.labelAt[1] + 4}
                textAnchor="middle"
                fontSize={11}
                fontWeight={600}
                fill={C.ink}
              >
                {l.label}
              </text>
            </g>
          );
        })}
      </svg>
      <div
        className="mt-3 rounded-lg border border-border bg-card px-4 py-3 text-sm"
        aria-live="polite"
      >
        {!focus ? (
          <p className="text-muted-foreground">
            Point at (or tap) a process to see what it receives and what it sends on. Grey lines are
            every hand-off; the highlighted ones belong to the process you picked.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <p className="font-semibold sm:col-span-2">{nameOf.get(focus)}</p>
            <HandOffs
              title="Receives"
              items={inbound.map((l) => [l.full, nameOf.get(l.from) ?? l.from, "from"])}
            />
            <HandOffs
              title="Sends"
              items={outbound.map((l) => [l.full, nameOf.get(l.to) ?? l.to, "to"])}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function HandOffs({ title, items }: { title: string; items: [string, string, string][] }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
      {items.length === 0 ? (
        <p className="mt-1 text-muted-foreground">Nothing from the other processes.</p>
      ) : (
        <ul className="mt-1 space-y-1">
          {items.map(([what, who, dir], i) => (
            <li key={i}>
              {what || "A hand-off"} <span className="text-muted-foreground">{dir}</span> {who}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Splits a process name over at most two lines of about 29 characters. */
function twoLines(text: string, max = 29): string[] {
  if (text.length <= max) return [text];
  const words = text.split(/\s+/);
  let first = "";
  while (words.length && `${first} ${words[0]}`.trim().length <= max)
    first = `${first} ${words.shift()}`.trim();
  if (!first) first = words.shift() ?? "";
  let rest = words.join(" ");
  if (rest.length > max) rest = `${rest.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
  return rest ? [first, rest] : [first];
}

/** Orders processes so that, inside each value stream, senders come before receivers. */
function withinStreamOrder<P extends { id: string; valueStream?: string | undefined }>(
  procs: P[],
  links: { from: string; to: string }[],
): P[] {
  const stream = (p: P) => p.valueStream || "Other";
  const byId = new Map(procs.map((p) => [p.id, p]));
  const out: P[] = [];
  for (const s of [...new Set(procs.map(stream))]) {
    const members = procs.filter((p) => stream(p) === s);
    const inner = links.filter(
      (l) =>
        byId.has(l.from) &&
        byId.has(l.to) &&
        l.from !== l.to &&
        stream(byId.get(l.from)!) === s &&
        stream(byId.get(l.to)!) === s,
    );
    let rest = [...members];
    while (rest.length) {
      // Next: the first process none of the remaining ones hands work to
      // (or, in a loop, simply the first remaining).
      const next =
        rest.find((p) => !inner.some((l) => l.to === p.id && rest.some((r) => r.id === l.from))) ??
        rest[0]!;
      out.push(next);
      rest = rest.filter((p) => p.id !== next.id);
    }
  }
  return out;
}

/**
 * The left-to-right order of the value streams that sends the most
 * hand-offs forward, so few arrows have to run back. Brute force: there are
 * rarely more than six streams.
 */
function bestOrder(streams: string[], edges: [string, string][]): string[] {
  if (streams.length > 7 || !edges.length) return streams;
  let best = streams;
  let bestCost = Infinity;
  const permute = (rest: string[], acc: string[]) => {
    if (!rest.length) {
      const pos = new Map(acc.map((s, i) => [s, i]));
      let cost = 0;
      for (const [a, b] of edges) {
        const d = pos.get(b)! - pos.get(a)!;
        cost += d < 0 ? 10 + -d : d;
      }
      if (cost < bestCost) {
        bestCost = cost;
        best = acc;
      }
      return;
    }
    for (let i = 0; i < rest.length; i++)
      permute([...rest.slice(0, i), ...rest.slice(i + 1)], [...acc, rest[i]!]);
  };
  permute(streams, []);
  return best;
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
