import { forwardRef } from "react";

import type { PainPoint, Process } from "@/lib/import/process-map";
import { LAYOUT, layoutProcess } from "@/lib/import/swimlane-layout";

/**
 * A current-state swimlane drawn as plain SVG with fixed colours, so what is
 * on screen is exactly what downloads as SVG or PNG and opens the same in
 * PowerPoint, Visio or a browser.
 */

const C = {
  ink: "#1b2142",
  muted: "#5d6479",
  line: "#7a8194",
  laneA: "#fbf8f3",
  laneB: "#f4efe7",
  header: "#ebe4d8",
  border: "#ddd4c6",
  node: "#ffffff",
  system: "#3f5c8f",
  primary: "#c2581f",
  pain: "#c8312b",
};

const FONT = "'DM Sans', ui-sans-serif, system-ui, sans-serif";

/** Breaks a label into at most `max` lines of roughly `width` characters. */
function wrap(text: string, width: number, max = 3): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > width && line) {
      lines.push(line);
      line = w;
    } else line = (line + " " + w).trim();
  }
  if (line) lines.push(line);
  if (lines.length > max) {
    const kept = lines.slice(0, max);
    kept[max - 1] = `${kept[max - 1]!.replace(/\s*\S*$/, "")}…`;
    return kept;
  }
  return lines;
}

type Props = { process: Process; painPoints: PainPoint[]; onSelectStep?: (stepId: string) => void };

export const Swimlane = forwardRef<SVGSVGElement, Props>(function Swimlane(
  { process, painPoints, onSelectStep },
  ref,
) {
  const layout = layoutProcess(process);
  const painByStep = new Map<string, number>();
  painPoints.forEach((p) => {
    if (p.processId === process.id && p.stepId)
      painByStep.set(p.stepId, (painByStep.get(p.stepId) ?? 0) + 1);
  });
  const markerId = `arrow-${process.id.replace(/[^a-z0-9_-]/gi, "")}`;

  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      width={layout.width}
      height={layout.height}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      fontFamily={FONT}
      role="img"
      aria-label={`Swimlane: ${process.name}`}
    >
      <defs>
        <marker
          id={markerId}
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 0 L 10 5 L 0 10 z" fill={C.line} />
        </marker>
      </defs>
      <rect width={layout.width} height={layout.height} fill="#ffffff" />

      {layout.lanes.map((lane, i) => (
        <g key={lane.id}>
          <rect
            x={0}
            y={lane.y}
            width={layout.width}
            height={lane.h}
            fill={i % 2 ? C.laneB : C.laneA}
            stroke={C.border}
          />
          <rect
            x={0}
            y={lane.y}
            width={LAYOUT.laneHeader - 12}
            height={lane.h}
            fill={C.header}
            stroke={C.border}
          />
          {wrap(lane.name, 16, 3).map((t, j, all) => (
            <text
              key={j}
              x={14}
              y={lane.y + lane.h / 2 + (j - (all.length - 1) / 2) * 16 + 4}
              fontSize={13}
              fontWeight={600}
              fill={C.ink}
            >
              {t}
            </text>
          ))}
          <text x={14} y={lane.y + lane.h - 10} fontSize={10} fill={C.muted} letterSpacing={0.6}>
            {lane.kind.toUpperCase()}
          </text>
        </g>
      ))}

      {layout.flows.map((f) => (
        <g key={`${f.from}-${f.to}`}>
          <path
            d={f.path}
            fill="none"
            stroke={C.line}
            strokeWidth={1.5}
            strokeDasharray={f.back ? "5 4" : undefined}
            markerEnd={`url(#${markerId})`}
          />
          {f.label && (
            <text
              x={f.labelX}
              y={f.labelY}
              fontSize={11}
              fill={C.primary}
              fontWeight={600}
              textAnchor={f.anchor}
            >
              {f.label}
            </text>
          )}
        </g>
      ))}

      {layout.steps.map((s) => {
        const cx = s.x + s.w / 2;
        const cy = s.y + s.h / 2;
        const lines = wrap(s.label, s.kind === "decision" ? 16 : 20, s.kind === "decision" ? 3 : 3);
        const pains = painByStep.get(s.id) ?? 0;
        const shape =
          s.kind === "decision" ? (
            <polygon
              points={`${cx},${s.y} ${s.x + s.w},${cy} ${cx},${s.y + s.h} ${s.x},${cy}`}
              fill={C.node}
              stroke={C.primary}
              strokeWidth={1.5}
            />
          ) : s.kind === "start" || s.kind === "end" ? (
            <rect
              x={s.x}
              y={s.y}
              width={s.w}
              height={s.h}
              rx={s.h / 2}
              fill={s.kind === "start" ? C.ink : C.node}
              stroke={C.ink}
              strokeWidth={1.5}
            />
          ) : (
            <rect
              x={s.x}
              y={s.y}
              width={s.w}
              height={s.h}
              rx={6}
              fill={C.node}
              stroke={pains ? C.pain : C.line}
              strokeWidth={pains ? 2 : 1.2}
              strokeDasharray={s.kind === "wait" ? "4 3" : undefined}
            />
          );
        const textFill = s.kind === "start" ? "#ffffff" : C.ink;
        return (
          <g
            key={s.id}
            onClick={onSelectStep ? () => onSelectStep(s.id) : undefined}
            style={onSelectStep ? { cursor: "pointer" } : undefined}
          >
            <title>
              {[
                s.label,
                s.system && `System: ${s.system}`,
                s.note,
                s.sources.length ? `Source: ${s.sources.join(", ")}` : "",
              ]
                .filter(Boolean)
                .join("\n")}
            </title>
            {shape}
            {lines.map((t, j) => (
              <text
                key={j}
                x={cx}
                y={
                  cy +
                  (j - (lines.length - 1) / 2) * 14 +
                  4 -
                  (s.system && s.kind === "task" ? 6 : 0)
                }
                fontSize={12}
                textAnchor="middle"
                fill={textFill}
              >
                {t}
              </text>
            ))}
            {s.system && s.kind === "task" && (
              <text
                x={cx}
                y={s.y + s.h - 7}
                fontSize={10}
                textAnchor="middle"
                fill={C.system}
                fontWeight={600}
              >
                {s.system.length > 24 ? `${s.system.slice(0, 23)}…` : s.system}
              </text>
            )}
            {pains > 0 && (
              <g>
                <circle cx={s.x + s.w - 2} cy={s.y + 2} r={9} fill={C.pain} />
                <text
                  x={s.x + s.w - 2}
                  y={s.y + 6}
                  fontSize={11}
                  fontWeight={700}
                  textAnchor="middle"
                  fill="#ffffff"
                >
                  {pains}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
});
