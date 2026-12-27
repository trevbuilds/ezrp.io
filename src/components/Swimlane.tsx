import { forwardRef, useEffect, useMemo, useState } from "react";

import { useWidth } from "@/hooks/use-width";

import type { Flow, Lane, Step } from "@/lib/import/process-map";
import {
  L,
  layoutMap,
  roundedPath,
  wrap,
  wrapClamp,
  type PlacedStep,
} from "@/lib/import/swimlane-layout";

/**
 * A current-state swimlane in the palette of Trev's client maps in Miro:
 * green lane headers, white steps, pink pain points, yellow decisions, empty
 * dashed boxes for gaps, and small purple or green tags for "done by a person" and
 * "done by a system". Drawn as one SVG with fixed colours, so what is on
 * screen is exactly what downloads, and it opens the same in PowerPoint,
 * Visio or a browser.
 */

export { wrap } from "@/lib/import/swimlane-layout";

export const MAP_COLOURS = {
  ink: "#1a1a1a",
  sub: "#2d483b",
  muted: "#4a4a4a",
  wire: "#313131",
  laneBody: "#f1fbf6",
  laneLine: "#bfe8d3",
  laneHead: "#6fe3ab",
  laneHeadLine: "#00a862",
  box: "#ffffff",
  boxLine: "#b0b0b0",
  pain: "#ffc6c6",
  painLine: "#ff6464",
  dec: "#fff6b6",
  decLine: "#ffdc4a",
  gap: "#ffffff",
  gapLine: "#5f7168",
  gapText: "#33433a",
  gapClosed: "#eef3ef",
  gapClosedLine: "#7a9280",
  gapClosedText: "#3d5345",
  per: "#dedaff",
  perLine: "#8f7fee",
  perText: "#2e2573",
  sys: "#adf0c7",
  sysLine: "#2dc75c",
  sysText: "#0c4a22",
} as const;
const C = MAP_COLOURS;
const FONT = "'IBM Plex Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";

type Props = {
  lanes: Lane[];
  steps: Step[];
  flows: Flow[];
  /** Steps still being written: drawn as soft placeholders below the last real step. */
  pendingRows?: number;
  activeStep?: string | null;
  /** While streaming: new boxes fade in and new arrows draw along their path. */
  live?: boolean;
  onStep?: (step: PlacedStep, rect: { x: number; y: number; w: number; h: number }) => void;
  /** Widen the lanes to fill the space the map is given. */
  fill?: boolean | undefined;
};

export const Swimlane = forwardRef<SVGSVGElement, Props>(function Swimlane(
  { lanes, steps, flows, pendingRows = 0, activeStep, onStep, live = false, fill = false },
  ref,
) {
  const [box, room] = useWidth<HTMLDivElement>();
  // The first time a finished map appears it draws itself in, step by step,
  // rather than arriving as a finished sheet. After that it stays still.
  const [intro, setIntro] = useState(!live);
  useEffect(() => {
    const t = setTimeout(() => setIntro(false), 2600);
    return () => clearTimeout(t);
  }, []);
  const stagger = (i: number) =>
    intro && !live ? { style: { animationDelay: `${Math.min(i * 45, 1300)}ms` } } : {};
  const anim = live || intro;
  const target = fill ? room : 0;
  const layout = useMemo(
    () => layoutMap(lanes, steps, flows, target),
    [lanes, steps, flows, target],
  );
  const lw = layout.laneW;
  const chars = Math.round(lw / 9.7);
  const height = layout.height + pendingRows * L.rowH;
  const lastRow = layout.steps.length;

  return (
    <div ref={box}>
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        width={layout.width}
        height={height}
        viewBox={`0 0 ${layout.width} ${height}`}
        fontFamily={FONT}
        role="img"
        aria-label="Current-state swimlane"
        className="ezrp-map-svg"
        style={{ display: "block" }}
      >
        <defs>
          <marker
            id="ezrp-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7.5"
            markerHeight="7.5"
            orient="auto"
          >
            <path d="M0 0.8 L10 5 L0 9.2 Z" fill={C.wire} />
          </marker>
        </defs>

        {layout.lanes.map((lane) => (
          <g key={lane.id}>
            <rect
              x={lane.x + 0.5}
              y={0.5}
              width={lw - 1}
              height={height - 1}
              rx={10}
              fill={C.laneBody}
              stroke={C.laneLine}
            />
            <rect
              x={lane.x + 0.5}
              y={0.5}
              width={lw - 1}
              height={L.headH}
              rx={9}
              fill={C.laneHead}
              stroke={C.laneHeadLine}
            />
            {wrapClamp(lane.name, chars, 1).map((t) => (
              <text
                key={t}
                x={lane.x + lw / 2}
                y={lane.sub ? 27 : 36}
                textAnchor="middle"
                fontSize={15}
                fontWeight={700}
                fill={C.ink}
              >
                {t}
              </text>
            ))}
            {lane.sub && (
              <text x={lane.x + lw / 2} y={45} textAnchor="middle" fontSize={12} fill={C.sub}>
                {wrapClamp(lane.sub, Math.round(lw / 7.4), 1)[0]}
              </text>
            )}
          </g>
        ))}

        {layout.flows.map((f, i) => (
          <path
            key={`${f.from}-${f.to}`}
            d={roundedPath(f.points)}
            fill="none"
            stroke={C.wire}
            strokeWidth={1.6}
            strokeDasharray={f.toGap ? "5 4" : undefined}
            markerEnd="url(#ezrp-arrow)"
            {...(anim && !f.toGap ? { pathLength: 1, className: "ezrp-draw" } : {})}
            {...(anim && f.toGap ? { className: "ezrp-fade" } : {})}
            {...stagger(i + 1)}
          />
        ))}

        {layout.steps.map((s, i) => (
          <g key={s.id} data-step={s.id} className={anim ? "ezrp-pop" : undefined} {...stagger(i)}>
            <StepShape
              s={s}
              active={activeStep === s.id}
              onClick={
                onStep
                  ? () => onStep(s, { x: s.cx - s.w / 2, y: s.cy - s.h / 2, w: s.w, h: s.h })
                  : undefined
              }
            />
          </g>
        ))}

        {layout.flows.map((f) =>
          f.labelAt ? (
            <g key={`l-${f.from}-${f.to}`} className={anim ? "ezrp-fade-late" : undefined}>
              <FlowLabel text={f.label} at={f.labelAt} align={f.labelAlign} />
            </g>
          ) : null,
        )}

        {Array.from({ length: pendingRows }, (_, i) => {
          const last = layout.steps[layout.steps.length - 1];
          const baseY = last ? last.cy + last.h / 2 + L.rowGap : L.headH + L.pad;
          const y = baseY + i * L.rowH;
          const x = (layout.lanes[(lastRow + i) % Math.max(1, layout.lanes.length)]?.x ?? 0) + 32;
          return (
            <rect
              key={`p${i}`}
              x={x}
              y={y}
              width={L.boxW}
              height={L.boxH}
              rx={9}
              fill="#eae3f9"
              opacity={0.7 - i * 0.2}
            >
              <animate
                attributeName="opacity"
                values="0.35;0.75;0.35"
                dur="1.6s"
                repeatCount="indefinite"
              />
            </rect>
          );
        })}
      </svg>
    </div>
  );
});

function FlowLabel({
  text,
  at,
  align,
}: {
  text: string;
  at: [number, number];
  align: "middle" | "start";
}) {
  const t = text.length > 22 ? `${text.slice(0, 21)}…` : text;
  const w = t.length * 6.2 + 10;
  const x = align === "middle" ? at[0] - w / 2 : at[0];
  return (
    <g>
      <rect x={x} y={at[1] - 9} width={w} height={17} rx={3} fill={C.laneBody} />
      <text x={x + 5} y={at[1] + 3.5} fontSize={11} fontWeight={600} fill={C.wire}>
        {t}
      </text>
    </g>
  );
}

function StepShape({
  s,
  active,
  onClick,
}: {
  s: PlacedStep;
  active: boolean;
  onClick?: (() => void) | undefined;
}) {
  const x = s.cx - s.w / 2;
  const y = s.cy - s.h / 2;
  const isPain = !!s.pain && s.kind !== "gap";
  const title = `${s.num}. ${s.title}`;
  const common = { onClick, style: onClick ? { cursor: "pointer" } : undefined };
  const focus = active ? { filter: "drop-shadow(0 0 0 #00784a)" } : undefined;

  if (s.kind === "decision") {
    const lines = wrap(title, 17);
    return (
      <g {...common} style={{ ...common.style, ...focus }}>
        <title>{tooltip(s)}</title>
        <polygon
          points={`${s.cx},${y} ${x + s.w},${s.cy} ${s.cx},${y + s.h} ${x},${s.cy}`}
          fill={isPain ? C.pain : C.dec}
          stroke={active ? "#00784a" : isPain ? C.painLine : C.decLine}
          strokeWidth={active ? 2.6 : 1.6}
        />
        {lines.map((t, i) => (
          <text
            key={i}
            x={s.cx}
            y={s.cy + (i - (lines.length - 1) / 2) * 14 + 4}
            textAnchor="middle"
            fontSize={12.5}
            fontWeight={700}
            fill={C.ink}
          >
            {t}
          </text>
        ))}
      </g>
    );
  }

  const isGap = s.kind === "gap";
  const gapClosed = isGap && !!s.closed;
  const fill = gapClosed ? C.gapClosed : isGap ? C.gap : isPain ? C.pain : C.box;
  const stroke = gapClosed
    ? C.gapClosedLine
    : isGap
      ? C.gapLine
      : isPain
        ? C.painLine
        : s.kind === "end"
          ? C.wire
          : C.boxLine;
  const detail = gapClosed
    ? s.detail || "Closed"
    : isGap
      ? s.detail || "Gap: not in the notes"
      : s.detail;
  const detailText = detail ? (gapClosed ? `Closed · ${detail}` : detail) : "";
  const titleLines = wrap(title, 24);
  const detailLines = detailText ? wrap(detailText, 32) : [];
  const block = titleLines.length * 15 + (detailLines.length ? 2 + detailLines.length * 14 : 0);
  const y0 = s.cy - block / 2 + 11;

  return (
    <g {...common}>
      <title>{tooltip(s)}</title>
      <rect
        x={x}
        y={y}
        width={s.w}
        height={s.h}
        rx={s.kind === "start" || s.kind === "end" ? 18 : 9}
        fill={fill}
        stroke={active ? "#00784a" : stroke}
        strokeWidth={active ? 2.6 : s.kind === "end" ? 2.2 : isGap ? 1.6 : 1.4}
        strokeDasharray={!gapClosed && (isGap || s.kind === "wait") ? "5 4" : undefined}
      />
      {titleLines.map((t, i) => (
        <text
          key={i}
          x={s.cx}
          y={y0 + i * 15}
          textAnchor="middle"
          fontSize={13}
          fontWeight={700}
          fill={C.ink}
        >
          {t}
        </text>
      ))}
      {detailLines.map((t, i) => (
        <text
          key={`d${i}`}
          x={s.cx}
          y={y0 + titleLines.length * 15 + 2 + i * 14}
          textAnchor="middle"
          fontSize={11.5}
          fontWeight={isGap ? 600 : 400}
          fill={gapClosed ? C.gapClosedText : isGap ? C.gapText : C.muted}
        >
          {t}
        </text>
      ))}
      {s.tag && s.doneBy && <Pill x={x - 9} y={y - 11} text={s.tag} kind={s.doneBy} />}
    </g>
  );
}

function Pill({
  x,
  y,
  text,
  kind,
}: {
  x: number;
  y: number;
  text: string;
  kind: "person" | "system";
}) {
  const t = text.length > 24 ? `${text.slice(0, 23)}…` : text;
  const w = t.length * 6.1 + 16;
  const per = kind === "person";
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={20}
        rx={10}
        fill={per ? C.per : C.sys}
        stroke={per ? C.perLine : C.sysLine}
        strokeWidth={1.2}
      />
      <text
        x={x + 8}
        y={y + 13.5}
        fontSize={10.5}
        fontWeight={700}
        fill={per ? C.perText : C.sysText}
      >
        {t}
      </text>
    </g>
  );
}

const tooltip = (s: Step) =>
  [
    s.title,
    s.detail,
    s.resolution && `How addressed: ${s.resolution}`,
    s.pain && `Pain point: ${s.pain}`,
    s.strategies && `Strategies / options: ${s.strategies}`,
    s.sources.length ? `Source: ${s.sources.join(", ")}` : "",
  ]
    .filter(Boolean)
    .join("\n");

export function MapLegend() {
  const item = "inline-flex items-center gap-2";
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#333]">
      <span className={item}>
        <i className="inline-block h-4 w-6 rounded border-[1.4px] border-[#b0b0b0] bg-white" />
        Step
      </span>
      <span className={item}>
        <i className="inline-block h-4 w-6 rounded border-[1.4px] border-[#ff6464] bg-[#ffc6c6]" />
        Pain point
      </span>
      <span className={item}>
        <i className="mx-1 inline-block size-3.5 rotate-45 border-[1.4px] border-[#ffdc4a] bg-[#fff6b6]" />
        Decision
      </span>
      <span className={item}>
        <i className="inline-block h-4 w-6 rounded border-[1.6px] border-dashed border-[#5f7168] bg-[#ffffff]" />
        Gap (not in the notes)
      </span>
      <span className={item}>
        <i className="inline-block h-4 w-6 rounded border-[1.6px] border-[#7a9280] bg-[#eef3ef]" />
        Closed gap
      </span>
      <span className={item}>
        <i className="inline-block h-3.5 w-7 rounded-full border-[1.2px] border-[#8f7fee] bg-[#dedaff]" />
        Done by a person
      </span>
      <span className={item}>
        <i className="inline-block h-3.5 w-7 rounded-full border-[1.2px] border-[#2dc75c] bg-[#adf0c7]" />
        Done by a system
      </span>
    </div>
  );
}
