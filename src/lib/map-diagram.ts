/**
 * A current-state map as a file other drawing tools open: draw.io
 * (diagrams.net) and BPMN 2.0. Both keep the lanes, every step, every arrow
 * and its label, so the map can be carried on in the tool a team already uses
 * rather than redrawn there.
 */
import { drawable, numberSteps, type PartialMap, type Step } from "@/lib/import/process-map";
import { flowOrder, L, layoutMap } from "@/lib/import/swimlane-layout";
import { exportMark } from "@/lib/partner";

const xml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");

/** Ids from the map can hold anything; XML ids can't. */
function safeIds(ids: string[], prefix: string): Map<string, string> {
  const out = new Map<string, string>();
  const used = new Set<string>();
  for (const id of ids) {
    const base = `${prefix}_${id.replace(/[^A-Za-z0-9_-]+/g, "_") || "x"}`;
    let next = base;
    for (let i = 2; used.has(next); i++) next = `${base}_${i}`;
    used.add(next);
    out.set(id, next);
  }
  return out;
}

/** Text that goes inside an HTML label. */
const html = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const titleOf = (s: Step, num: string) =>
  `${num}. ${s.kind === "gap" ? `Gap: ${s.title}` : s.title}`;

// ---------------------------------------------------------------- draw.io

const BOX: Record<Step["kind"], string> = {
  start: "rounded=1;arcSize=50;fillColor=#e6edf7;strokeColor=#7f97bd;",
  end: "rounded=1;arcSize=50;fillColor=#e6edf7;strokeColor=#7f97bd;",
  task: "rounded=1;arcSize=12;fillColor=#ffffff;strokeColor=#8aa0c2;",
  decision: "shape=rhombus;perimeter=rhombusPerimeter;fillColor=#fff6c9;strokeColor=#e0b400;",
  wait: "rounded=1;arcSize=12;dashed=1;fillColor=#f4f6fa;strokeColor=#8aa0c2;",
  gap: "rounded=1;arcSize=12;dashed=1;fillColor=#fff5ed;strokeColor=#fe9f4d;fontColor=#b25a12;",
};
/** A step with a pain point keeps its shape and turns red. Later keys win in a draw.io style. */
const PAIN = "fillColor=#ffe3e3;strokeColor=#e05252;";

/** The map as an uncompressed draw.io file: one page, a pool with a lane per role. */
export function mapDrawio(map: PartialMap): string {
  const { lanes, steps, flows } = drawable(map);
  const layout = layoutMap(lanes, steps, flows);
  const laneId = safeIds(
    lanes.map((l) => l.id),
    "lane",
  );
  const stepId = safeIds(
    steps.map((s) => s.id),
    "step",
  );
  const name = map.name ?? "Current-state map";
  const poolHead = 30;
  const cells: string[] = [
    `<mxCell id="0"/>`,
    `<mxCell id="1" parent="0"/>`,
    `<mxCell id="pool" value="${xml(html(name))}" style="swimlane;shape=swimlane;html=1;startSize=${poolHead};horizontal=1;fontStyle=1;fontSize=14;fillColor=#08122c;fontColor=#ffffff;strokeColor=#08122c;swimlaneFillColor=#ffffff;collapsible=0;" vertex="1" parent="1"><mxGeometry x="40" y="40" width="${layout.width}" height="@POOLH@" as="geometry"/></mxCell>`,
  ];
  for (const l of layout.lanes) {
    const label = l.sub
      ? `${html(l.name)}<br><font style="font-size:10px">${html(l.sub)}</font>`
      : html(l.name);
    cells.push(
      `<mxCell id="${laneId.get(l.id)}" value="${xml(label)}" style="swimlane;shape=swimlane;html=1;startSize=${L.headH};horizontal=1;fontStyle=1;fillColor=#dbe7fb;strokeColor=#8aa0c2;swimlaneFillColor=#f7f9fd;collapsible=0;" vertex="1" parent="pool"><mxGeometry x="${l.x}" y="${poolHead}" width="${layout.laneW}" height="@LANEH@" as="geometry"/></mxCell>`,
    );
  }
  const laneX = new Map(layout.lanes.map((l) => [l.id, l.x]));
  // Boxes here hold more words than on the site (the pain point is written in),
  // so they are stacked afresh rather than placed where the site drew them.
  let y = L.headH + 24;
  const placed = layout.steps.map((s) => {
    const lines = [`<b>${html(titleOf(s, s.num))}</b>`];
    if (s.detail) lines.push(html(s.detail));
    if (s.tag) lines.push(`<i>${html(s.tag)}</i>`);
    if (s.pain) lines.push(html(`Pain point: ${s.pain}`));
    const grow = s.kind === "decision" ? 1.6 : 1;
    const painLines = s.pain ? Math.ceil((s.pain.length + 12) / 34) : 0;
    const h = Math.round((s.h + painLines * 14 + (s.tag ? 14 : 0)) * grow);
    const top = y;
    y += h + 36;
    return { s, lines, h, top };
  });
  const bodyH = y;
  for (const { s, lines, h, top } of placed) {
    const style = `${BOX[s.kind]}${s.pain && s.kind !== "gap" ? PAIN : ""}whiteSpace=wrap;html=1;fontSize=11;spacing=6;`;
    const x = Math.round(s.cx - s.w / 2 - (laneX.get(s.lane) ?? 0));
    cells.push(
      `<mxCell id="${stepId.get(s.id)}" value="${xml(lines.join("<br>"))}" style="${style}" vertex="1" parent="${laneId.get(s.lane) ?? "pool"}"><mxGeometry x="${x}" y="${top}" width="${Math.round(s.w)}" height="${h}" as="geometry"/></mxCell>`,
    );
  }
  flows.forEach((f, i) => {
    cells.push(
      `<mxCell id="flow_${i + 1}" value="${xml(html(f.label ?? ""))}" style="edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;fontSize=10;strokeColor=#33415c;labelBackgroundColor=#ffffff;endArrow=block;endFill=1;" edge="1" parent="1" source="${stepId.get(f.from)}" target="${stepId.get(f.to)}"><mxGeometry relative="1" as="geometry"/></mxCell>`,
    );
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<mxfile host="${xml(exportMark().short || "app.diagrams.net")}" type="device"><diagram id="map" name="${xml(name.slice(0, 60))}"><mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="0" pageScale="1" math="0" shadow="0"><root>${cells
    .join("")
    .replace("@POOLH@", String(bodyH + poolHead))
    .replaceAll("@LANEH@", String(bodyH))}</root></mxGraphModel></diagram></mxfile>\n`;
}

// ---------------------------------------------------------------- BPMN

const B = {
  poolHead: 30,
  laneHead: 30,
  laneH: 150,
  colW: 170,
  padX: 60,
  task: { w: 120, h: 80 },
  event: { w: 36, h: 36 },
  gateway: { w: 50, h: 50 },
} as const;

const bpmnTag = (s: Step) =>
  s.kind === "start"
    ? "startEvent"
    : s.kind === "end"
      ? "endEvent"
      : s.kind === "decision"
        ? "exclusiveGateway"
        : s.kind === "wait"
          ? "intermediateCatchEvent"
          : s.doneBy === "system"
            ? "serviceTask"
            : s.doneBy === "person"
              ? "userTask"
              : "task";

const bpmnSize = (s: Step) =>
  s.kind === "start" || s.kind === "end" || s.kind === "wait"
    ? B.event
    : s.kind === "decision"
      ? B.gateway
      : B.task;

/**
 * The map as BPMN 2.0 with a diagram, so modelling tools open it laid out.
 * Lanes run across the page, as BPMN tools expect, with one column per step
 * in flow order.
 */
export function mapBpmn(map: PartialMap): string {
  const { lanes, steps, flows } = drawable(map);
  const { order } = flowOrder(steps, flows);
  const nums = numberSteps(order);
  const laneId = safeIds(
    lanes.map((l) => l.id),
    "Lane",
  );
  const stepId = safeIds(
    steps.map((s) => s.id),
    "Step",
  );
  const name = map.name ?? "Current-state map";
  const laneRow = new Map(lanes.map((l, i) => [l.id, i]));
  const width = B.poolHead + B.laneHead + B.padX * 2 + Math.max(1, order.length) * B.colW;
  const height = Math.max(1, lanes.length) * B.laneH;

  const box = new Map<string, { x: number; y: number; w: number; h: number }>();
  order.forEach((s, i) => {
    const { w, h } = bpmnSize(s);
    const cx = B.poolHead + B.laneHead + B.padX + i * B.colW + B.task.w / 2;
    const cy = (laneRow.get(s.lane) ?? 0) * B.laneH + B.laneH / 2;
    box.set(s.id, { x: cx - w / 2, y: cy - h / 2, w, h });
  });

  const nodes = order.map((s) => {
    const tag = bpmnTag(s);
    const notes = [
      s.detail,
      s.tag && `System: ${s.tag}`,
      s.pain && `Pain point${s.severity ? ` (${s.severity})` : ""}: ${s.pain}`,
      s.kind === "gap" && "A gap in the notes: nobody has said what happens here yet.",
      s.sources?.length ? `Sources: ${s.sources.join(" ")}` : "",
    ].filter(Boolean);
    const doc = notes.length ? `<documentation>${xml(notes.join("\n"))}</documentation>` : "";
    const timer = s.kind === "wait" ? "<timerEventDefinition/>" : "";
    return `<${tag} id="${stepId.get(s.id)}" name="${xml(titleOf(s, nums.get(s.id) ?? ""))}">${doc}${timer}</${tag}>`;
  });
  const seq = flows.map(
    (f, i) =>
      `<sequenceFlow id="Flow_${i + 1}" ${f.label ? `name="${xml(f.label)}" ` : ""}sourceRef="${stepId.get(f.from)}" targetRef="${stepId.get(f.to)}"/>`,
  );
  const laneSet = lanes.map(
    (l) =>
      `<lane id="${laneId.get(l.id)}" name="${xml(l.name)}">${order
        .filter((s) => s.lane === l.id)
        .map((s) => `<flowNodeRef>${stepId.get(s.id)}</flowNodeRef>`)
        .join("")}</lane>`,
  );

  const bounds = (b: { x: number; y: number; w: number; h: number }) =>
    `<dc:Bounds x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}"/>`;
  const shapes = [
    `<bpmndi:BPMNShape id="Pool_di" bpmnElement="Pool" isHorizontal="true">${bounds({ x: 0, y: 0, w: width, h: height })}</bpmndi:BPMNShape>`,
    ...lanes.map(
      (l, i) =>
        `<bpmndi:BPMNShape id="${laneId.get(l.id)}_di" bpmnElement="${laneId.get(l.id)}" isHorizontal="true">${bounds({ x: B.poolHead, y: i * B.laneH, w: width - B.poolHead, h: B.laneH })}</bpmndi:BPMNShape>`,
    ),
    ...order.map((s) => {
      const gateway = s.kind === "decision" ? ' isMarkerVisible="true"' : "";
      return `<bpmndi:BPMNShape id="${stepId.get(s.id)}_di" bpmnElement="${stepId.get(s.id)}"${gateway}>${bounds(box.get(s.id)!)}</bpmndi:BPMNShape>`;
    }),
  ];
  const edges = flows.map((f, i) => {
    const a = box.get(f.from)!;
    const b = box.get(f.to)!;
    const ay = a.y + a.h / 2;
    const by = b.y + b.h / 2;
    const col = (id: string) => order.findIndex((s) => s.id === id);
    const forward = b.x >= a.x + a.w;
    const next = col(f.to) === col(f.from) + 1;
    const turn = b.x - 20;
    // Above the boxes in the lane it starts in, so a long arrow crosses nothing.
    const over = (laneRow.get(order[col(f.from)]!.lane) ?? 0) * B.laneH + 14;
    const under = Math.max(a.y + a.h, b.y + b.h) + 22;
    const pts: [number, number][] = !forward
      ? [
          [a.x + a.w / 2, a.y + a.h],
          [a.x + a.w / 2, under],
          [b.x + b.w / 2, under],
          [b.x + b.w / 2, b.y + b.h],
        ]
      : !next
        ? [
            [a.x + a.w / 2, a.y],
            [a.x + a.w / 2, over],
            [turn, over],
            [turn, by],
            [b.x, by],
          ]
        : ay === by
          ? [
              [a.x + a.w, ay],
              [b.x, by],
            ]
          : [
              [a.x + a.w, ay],
              [turn, ay],
              [turn, by],
              [b.x, by],
            ];
    return `<bpmndi:BPMNEdge id="Flow_${i + 1}_di" bpmnElement="Flow_${i + 1}">${pts.map(([x, y]) => `<di:waypoint x="${x}" y="${y}"/>`).join("")}</bpmndi:BPMNEdge>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" id="Definitions_1" targetNamespace="${exportMark().branded ? "https://ezrp.io/bpmn" : "http://bpmn.io/schema/bpmn"}" exporter="${xml(exportMark().short || "BPMN export")}" exporterVersion="1">
<collaboration id="Collaboration_1"><participant id="Pool" name="${xml(name)}" processRef="Process_1"/></collaboration>
<process id="Process_1" name="${xml(name)}" isExecutable="false">
<laneSet id="LaneSet_1">${laneSet.join("")}</laneSet>
${nodes.join("\n")}
${seq.join("\n")}
</process>
<bpmndi:BPMNDiagram id="Diagram_1"><bpmndi:BPMNPlane id="Plane_1" bpmnElement="Collaboration_1">
${shapes.join("\n")}
${edges.join("\n")}
</bpmndi:BPMNPlane></bpmndi:BPMNDiagram>
</definitions>
`;
}
