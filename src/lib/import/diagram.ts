/**
 * Reads process maps people already have, straight from the file: Visio
 * (.vsdx), draw.io / diagrams.net (.drawio) and BPMN (.bpmn, from Signavio,
 * Camunda, Bizagi, ARIS and the like). No model call is needed for these, so
 * the boxes, lanes and arrows come through exactly as drawn.
 *
 * Every diagram becomes the same plain structure, one line each, with a
 * reference a map step can cite:
 *
 *   [L1] Lane: Accounts Payable
 *   [S3] Step: Match invoice to PO (lane: Accounts Payable; shape: task)
 *   [A2] Arrow: S3 Match invoice to PO → S4 Approve? (Over $10k)
 *   [N1] Note: Backlog builds up at month end
 *
 * The same shape is asked of the AI model when it reads a diagram from a PDF
 * or an image, so the mapping prompt only has to understand one form.
 */

import { decodeXml, listZip, readEntry } from "./zip";

export type Shape = "start" | "end" | "task" | "decision" | "document" | "data" | "event" | "other";

export type Diagram = {
  name: string;
  lanes: { id: string; name: string }[];
  steps: { id: string; text: string; lane?: string | undefined; shape: Shape; x?: number; y?: number }[];
  arrows: { from: string; to: string; label: string }[];
  notes: string[];
};

export type DiagramSheet = { name: string; rows: string[][]; refs: string[] };

const clean = (s: string) =>
  s
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[\u2028\u2029]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Lays a diagram out as cite-able lines. Steps are numbered in reading order. */
export function diagramToSheet(d: Diagram): DiagramSheet {
  const rows: string[][] = [];
  const refs: string[] = [];
  const push = (ref: string, line: string) => {
    rows.push([line]);
    refs.push(ref);
  };
  const laneRef = new Map<string, string>();
  d.lanes.forEach((l, i) => {
    laneRef.set(l.id, l.name);
    push(`L${i + 1}`, `Lane: ${l.name}`);
  });
  const laneOrder = new Map(d.lanes.map((l, i) => [l.id, i]));
  const ordered = d.steps.map((s) => ({ ...s })).sort(
    (a, b) =>
      (a.x ?? 0) - (b.x ?? 0) ||
      (a.y ?? 0) - (b.y ?? 0) ||
      (laneOrder.get(a.lane ?? "") ?? 0) - (laneOrder.get(b.lane ?? "") ?? 0),
  );
  // A rounded "start/end" box is a start when nothing flows into it, an end when nothing leaves it.
  const into = new Set(d.arrows.map((a) => a.to));
  const outOf = new Set(d.arrows.map((a) => a.from));
  for (const s of ordered)
    if (s.shape === "event" && d.arrows.length) {
      if (!into.has(s.id)) s.shape = "start";
      else if (!outOf.has(s.id)) s.shape = "end";
    }
  const stepRef = new Map<string, string>();
  const title = new Map<string, string>();
  ordered.forEach((s, i) => {
    const ref = `S${i + 1}`;
    stepRef.set(s.id, ref);
    title.set(s.id, s.text);
    const lane = s.lane && laneRef.get(s.lane);
    push(ref, `Step: ${s.text} (${lane ? `lane: ${lane}; ` : ""}shape: ${s.shape})`);
  });
  let a = 0;
  for (const arrow of d.arrows) {
    const from = stepRef.get(arrow.from);
    const to = stepRef.get(arrow.to);
    if (!from || !to) continue;
    const short = (id: string) => (title.get(id) ?? "").slice(0, 50);
    push(
      `A${++a}`,
      `Arrow: ${from} ${short(arrow.from)} → ${to} ${short(arrow.to)}${arrow.label ? ` (${arrow.label})` : ""}`,
    );
  }
  d.notes.forEach((n, i) => push(`N${i + 1}`, `Note: ${n}`));
  return { name: d.name, rows, refs };
}

// ---------------------------------------------------------------- a tiny XML walker

type Tag = { name: string; attrs: Record<string, string>; close: boolean; selfClose: boolean };

function* walk(xml: string): Generator<Tag | string> {
  const re = /<(\/?)([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|<!\[CDATA\[([\s\S]*?)\]\]>|<[!?][^>]*>|([^<]+)/g;
  for (const m of xml.matchAll(re)) {
    if (m[2]) {
      const attrs: Record<string, string> = {};
      for (const a of (m[3] ?? "").matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g))
        attrs[a[1]!] = decodeXml(a[2] ?? a[3] ?? "");
      yield { name: m[2].replace(/^[\w-]+:/, ""), attrs, close: m[1] === "/", selfClose: m[4] === "/" };
    } else if (m[5] !== undefined) yield m[5];
    else if (m[6] !== undefined) yield decodeXml(m[6]);
  }
}

const shapeFrom = (s: string): Shape =>
  /start\/end|terminat/i.test(s)
    ? "event"
    : /decision|rhombus|gateway|diamond/i.test(s)
    ? "decision"
    : /start/i.test(s)
      ? "start"
      : /\bend\b|endevent|stop/i.test(s)
        ? "end"
        : /terminat|ellipse|event|circle/i.test(s)
          ? "event"
          : /document|multidoc/i.test(s)
            ? "document"
            : /data|cylinder|database|store/i.test(s)
              ? "data"
              : "task";

// ---------------------------------------------------------------- Visio

export async function readVsdx(bytes: Uint8Array): Promise<DiagramSheet[]> {
  const entries = listZip(bytes, ".vsdx drawing");
  const byName = new Map(entries.map((e) => [e.name.replace(/^\//, ""), e]));
  const get = async (p: string) => {
    const e = byName.get(p);
    return e ? readEntry(bytes, e) : null;
  };
  const pagesXml = await get("visio/pages/pages.xml");
  if (!pagesXml) throw new Error("This file isn't a readable Visio .vsdx drawing.");
  const rels = new Map<string, string>();
  for (const m of ((await get("visio/pages/_rels/pages.xml.rels")) ?? "").matchAll(/<Relationship\b[^>]*>/g)) {
    const id = m[0].match(/\sId="([^"]*)"/)?.[1];
    const target = m[0].match(/\sTarget="([^"]*)"/)?.[1];
    if (id && target) rels.set(id, `visio/pages/${target.replace(/^.*\//, "")}`);
  }
  const masters = new Map<string, string>();
  for (const m of ((await get("visio/masters/masters.xml")) ?? "").matchAll(/<Master\b[^>]*>/g)) {
    const id = m[0].match(/\sID="([^"]*)"/)?.[1];
    const name = m[0].match(/\sNameU="([^"]*)"/)?.[1] ?? m[0].match(/\sName="([^"]*)"/)?.[1];
    if (id && name) masters.set(id, decodeXml(name));
  }

  const out: DiagramSheet[] = [];
  const pageTags = Array.from(pagesXml.matchAll(/<Page\b([^>]*)>([\s\S]*?)<\/Page>/g));
  for (const [i, pm] of pageTags.entries()) {
    if (/\sBackground="1"/.test(pm[1]!)) continue;
    const name =
      decodeXml(pm[1]!.match(/\sName="([^"]*)"/)?.[1] ?? pm[1]!.match(/\sNameU="([^"]*)"/)?.[1] ?? "") ||
      `Page ${i + 1}`;
    const rid = pm[2]!.match(/r:id="([^"]*)"/)?.[1];
    const xml = await get((rid && rels.get(rid)) || `visio/pages/page${i + 1}.xml`);
    if (!xml) continue;
    const d = parseVisioPage(xml, masters, name);
    const sheet = diagramToSheet(d);
    if (sheet.rows.length) out.push(sheet);
  }
  return out;
}

type VShape = {
  id: string;
  master: string;
  text: string;
  pinX?: number;
  pinY?: number;
  w?: number;
  h?: number;
  depth: number;
};

function parseVisioPage(xml: string, masters: Map<string, string>, name: string): Diagram {
  const shapes: VShape[] = [];
  const stack: VShape[] = [];
  let inText = 0;
  let inSection = 0;
  const connects: { from: string; cell: string; to: string }[] = [];
  for (const t of walk(xml)) {
    if (typeof t === "string") {
      if (inText && stack.length) stack[stack.length - 1]!.text += t;
      continue;
    }
    if (t.name === "Shape" && !t.close) {
      const parent = stack[stack.length - 1];
      const s: VShape = {
        id: t.attrs["ID"] ?? "",
        master: masters.get(t.attrs["Master"] ?? "") ?? parent?.master ?? "",
        text: "",
        depth: stack.length,
      };
      shapes.push(s);
      if (!t.selfClose) stack.push(s);
    } else if (t.name === "Shape" && t.close) stack.pop();
    else if (t.name === "Section") {
      if (!t.close && !t.selfClose) inSection++;
      else if (t.close) inSection--;
    } else if (t.name === "Text") {
      if (!t.close && !t.selfClose) inText++;
      else if (t.close) inText--;
    } else if (t.name === "Cell" && !inSection && stack.length) {
      const s = stack[stack.length - 1]!;
      const v = Number(t.attrs["V"]);
      if (Number.isNaN(v)) continue;
      const n = t.attrs["N"];
      if (n === "PinX") s.pinX = v;
      else if (n === "PinY") s.pinY = v;
      else if (n === "Width") s.w = v;
      else if (n === "Height") s.h = v;
    } else if (t.name === "Connect" && !t.close) {
      connects.push({ from: t.attrs["FromSheet"] ?? "", cell: t.attrs["FromCell"] ?? "", to: t.attrs["ToSheet"] ?? "" });
    }
  }
  for (const s of shapes) s.text = clean(s.text);

  // Connectors: shapes glued at a begin or end point.
  const ends = new Map<string, { begin?: string; end?: string }>();
  for (const c of connects) {
    const e = ends.get(c.from) ?? {};
    if (/^Begin/.test(c.cell)) e.begin = c.to;
    else if (/^End/.test(c.cell)) e.end = c.to;
    ends.set(c.from, e);
  }
  const isConnector = (s: VShape) => ends.has(s.id) || /connector|dynamic|line|arrow/i.test(s.master);
  const isLane = (s: VShape) => /swimlane|lane|pool/i.test(s.master);
  const isFrame = (s: VShape) => /cff container|separator|phase|title|legend|container/i.test(s.master);

  const lanes = shapes.filter((s) => isLane(s) && s.text);
  const connected = new Set<string>();
  for (const e of ends.values()) {
    if (e.begin) connected.add(e.begin);
    if (e.end) connected.add(e.end);
  }
  const anyConnectors = connected.size > 0;
  const laneOf = (s: VShape) => {
    if (s.depth > 0 || s.pinX === undefined || s.pinY === undefined) return undefined;
    return lanes.find(
      (l) =>
        l.pinX !== undefined &&
        l.pinY !== undefined &&
        l.w !== undefined &&
        l.h !== undefined &&
        Math.abs(s.pinX! - l.pinX) <= l.w / 2 &&
        Math.abs(s.pinY! - l.pinY) <= l.h / 2,
    )?.id;
  };

  const steps: Diagram["steps"] = [];
  const notes: string[] = [];
  for (const s of shapes) {
    if (!s.text || isConnector(s) || isLane(s)) continue;
    if (isFrame(s)) {
      notes.push(s.text);
      continue;
    }
    if (anyConnectors && !connected.has(s.id)) {
      notes.push(s.text);
      continue;
    }
    steps.push({
      id: s.id,
      text: s.text,
      lane: laneOf(s),
      shape: shapeFrom(s.master),
      x: s.pinX ?? 0,
      // Visio's y axis runs upwards.
      y: -(s.pinY ?? 0),
    });
  }
  const arrows: Diagram["arrows"] = [];
  for (const s of shapes) {
    const e = ends.get(s.id);
    if (e?.begin && e.end) arrows.push({ from: e.begin, to: e.end, label: s.text });
  }
  return { name, lanes: lanes.map((l) => ({ id: l.id, name: l.text })), steps, arrows, notes };
}

// ---------------------------------------------------------------- draw.io

export async function readDrawio(text: string): Promise<DiagramSheet[]> {
  const out: DiagramSheet[] = [];
  const diagrams = Array.from(text.matchAll(/<diagram\b([^>]*)>([\s\S]*?)<\/diagram>/g));
  const pages = diagrams.length
    ? diagrams.map((m, i) => ({ name: decodeXml(m[1]!.match(/\sname="([^"]*)"/)?.[1] ?? "") || `Page ${i + 1}`, body: m[2]!.trim() }))
    : [{ name: "Page 1", body: text }];
  for (const p of pages) {
    let xml = p.body;
    if (!xml.startsWith("<")) xml = await inflateDrawio(xml);
    const sheet = diagramToSheet(parseMxGraph(xml, p.name));
    if (sheet.rows.length) out.push(sheet);
  }
  return out;
}

async function inflateDrawio(b64: string): Promise<string> {
  const bin = Uint8Array.from(atob(b64.replace(/\s+/g, "")), (c) => c.charCodeAt(0));
  const stream = new Blob([bin]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return decodeURIComponent(await new Response(stream).text());
}

function parseMxGraph(xml: string, name: string): Diagram {
  type Cell = {
    id: string;
    value: string;
    style: string;
    parent: string;
    vertex: boolean;
    edge: boolean;
    source: string;
    target: string;
    x: number;
    y: number;
  };
  const cells: Cell[] = [];
  let wrapper: Record<string, string> | null = null;
  let current: Cell | null = null;
  for (const t of walk(xml)) {
    if (typeof t === "string") continue;
    if ((t.name === "UserObject" || t.name === "object") && !t.close) wrapper = t.attrs;
    else if ((t.name === "UserObject" || t.name === "object") && t.close) wrapper = null;
    else if (t.name === "mxCell" && !t.close) {
      const a = t.attrs;
      current = {
        id: wrapper?.["id"] ?? a["id"] ?? "",
        value: wrapper?.["label"] ?? a["value"] ?? "",
        style: a["style"] ?? "",
        parent: a["parent"] ?? "",
        vertex: a["vertex"] === "1",
        edge: a["edge"] === "1",
        source: a["source"] ?? "",
        target: a["target"] ?? "",
        x: 0,
        y: 0,
      };
      cells.push(current);
      if (t.selfClose) current = null;
    } else if (t.name === "mxCell" && t.close) current = null;
    else if (t.name === "mxGeometry" && current && !t.close && (t.attrs["as"] ?? "geometry") === "geometry") {
      current.x = Number(t.attrs["x"] ?? 0) || 0;
      current.y = Number(t.attrs["y"] ?? 0) || 0;
    }
  }
  const byId = new Map(cells.map((c) => [c.id, c]));
  const isLane = (c: Cell) => c.vertex && /(^|;)(swimlane|shape=(table|pool|lane))/i.test(c.style);
  const absolute = (c: Cell) => {
    let x = c.x;
    let y = c.y;
    for (let p = byId.get(c.parent), n = 0; p && n < 20; p = byId.get(p.parent), n++) {
      x += p.x;
      y += p.y;
    }
    return { x, y };
  };
  const laneOf = (c: Cell) => {
    for (let p = byId.get(c.parent), n = 0; p && n < 20; p = byId.get(p.parent), n++)
      if (isLane(p) && clean(p.value)) return p.id;
    return undefined;
  };
  const lanes = cells.filter((c) => isLane(c) && clean(c.value));
  const edges = cells.filter((c) => c.edge);
  const edgeLabel = new Map<string, string>();
  for (const c of cells)
    if (c.vertex && byId.get(c.parent)?.edge && clean(c.value))
      edgeLabel.set(c.parent, [edgeLabel.get(c.parent), clean(c.value)].filter(Boolean).join(" "));
  const connected = new Set(edges.flatMap((e) => [e.source, e.target]));
  const steps: Diagram["steps"] = [];
  const notes: string[] = [];
  for (const c of cells) {
    const text = clean(c.value);
    if (!c.vertex || !text || isLane(c) || byId.get(c.parent)?.edge) continue;
    if (connected.size && !connected.has(c.id)) {
      notes.push(text);
      continue;
    }
    const pos = absolute(c);
    const shape: Shape = /rhombus/.test(c.style)
      ? "decision"
      : /ellipse|shape=(mxgraph\.(flowchart|bpmn)\.)?(start|terminator|event)/i.test(c.style)
        ? /end/i.test(text) ? "end" : /start|begin|receive|trigger/i.test(text) ? "start" : "event"
        : shapeFrom(c.style.match(/shape=([\w.]+)/)?.[1] ?? "task");
    steps.push({ id: c.id, text, lane: laneOf(c), shape, ...pos });
  }
  return {
    name,
    lanes: lanes.map((l) => ({ id: l.id, name: clean(l.value) })),
    steps,
    arrows: edges.map((e) => ({ from: e.source, to: e.target, label: clean(e.value) || edgeLabel.get(e.id) || "" })),
    notes,
  };
}

// ---------------------------------------------------------------- BPMN

const BPMN_TASK = /^(task|userTask|serviceTask|manualTask|scriptTask|businessRuleTask|sendTask|receiveTask|subProcess|callActivity|transaction|adHocSubProcess)$/;
const BPMN_EVENT = /^(startEvent|endEvent|intermediateCatchEvent|intermediateThrowEvent|boundaryEvent)$/;
const BPMN_GATEWAY = /Gateway$/;

export function readBpmn(xml: string): DiagramSheet[] {
  const lanes: { id: string; name: string }[] = [];
  const laneOfNode = new Map<string, string>();
  for (const m of xml.matchAll(/<(?:[\w-]+:)?lane\b([^>]*)>([\s\S]*?)<\/(?:[\w-]+:)?lane>/g)) {
    const id = m[1]!.match(/\sid="([^"]*)"/)?.[1] ?? `lane${lanes.length}`;
    const name = clean(decodeXml(m[1]!.match(/\sname="([^"]*)"/)?.[1] ?? ""));
    if (!name) continue;
    lanes.push({ id, name });
    for (const r of m[2]!.matchAll(/<(?:[\w-]+:)?flowNodeRef>\s*([^<\s]+)\s*</g)) laneOfNode.set(r[1]!, id);
  }
  // Pools with no lanes act as a lane each.
  const pools = new Map<string, string>();
  for (const m of xml.matchAll(/<(?:[\w-]+:)?participant\b([^>]*)\/?>/g)) {
    const name = clean(decodeXml(m[1]!.match(/\sname="([^"]*)"/)?.[1] ?? ""));
    const proc = m[1]!.match(/\sprocessRef="([^"]*)"/)?.[1];
    if (name && proc) pools.set(proc, name);
  }

  const steps: Diagram["steps"] = [];
  const arrows: Diagram["arrows"] = [];
  const notes: string[] = [];
  let processId = "";
  let annotation: string | null = null;
  let n = 0;
  for (const t of walk(xml)) {
    if (typeof t === "string") {
      if (annotation !== null) annotation += t;
      continue;
    }
    if (t.name === "process" && !t.close) {
      processId = t.attrs["id"] ?? "";
    } else if (t.close) {
      if (t.name === "textAnnotation" && annotation !== null) {
        if (clean(annotation)) notes.push(clean(annotation));
        annotation = null;
      }
    } else if (BPMN_TASK.test(t.name) || BPMN_EVENT.test(t.name) || BPMN_GATEWAY.test(t.name)) {
      const id = t.attrs["id"] ?? `n${n}`;
      const name = clean(t.attrs["name"] ?? "");
      const shape: Shape = BPMN_GATEWAY.test(t.name)
        ? "decision"
        : t.name === "startEvent"
          ? "start"
          : t.name === "endEvent"
            ? "end"
            : BPMN_EVENT.test(t.name)
              ? "event"
              : "task";
      // A pool with no lanes of its own is the lane: every pool, not just the first.
      const pool = `pool:${processId}`;
      const own = laneOfNode.get(id);
      if (!own && pools.has(processId) && !lanes.some((l) => l.id === pool))
        lanes.push({ id: pool, name: pools.get(processId)! });
      steps.push({
        id,
        text: name || (shape === "start" ? "Start" : shape === "end" ? "End" : shape === "decision" ? "Decision" : t.name),
        lane: own ?? (pools.has(processId) ? pool : undefined),
        shape,
        x: n++,
        y: 0,
      });
    } else if (t.name === "sequenceFlow" || t.name === "messageFlow") {
      arrows.push({
        from: t.attrs["sourceRef"] ?? "",
        to: t.attrs["targetRef"] ?? "",
        label: clean(t.attrs["name"] ?? ""),
      });
    } else if (t.name === "textAnnotation" && !t.selfClose) annotation = "";
    else if (/^(dataObjectReference|dataStoreReference)$/.test(t.name) && t.attrs["name"]) {
      notes.push(`Data: ${clean(t.attrs["name"])}`);
    }
  }
  const sheet = diagramToSheet({ name: "Process", lanes, steps, arrows, notes });
  return sheet.rows.length ? [sheet] : [];
}
