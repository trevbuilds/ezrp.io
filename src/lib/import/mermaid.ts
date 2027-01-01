/**
 * A map as Mermaid flowchart text, and back again. Lanes are subgraphs. The
 * text only carries lanes, steps, their shape and the arrows, so reading it
 * back keeps everything else (detail, pain points, sources) from the map it
 * started as.
 */
import { flowsOf, freeId, newStep, toDraft, type Draft } from "./map-structure";
import type { Lane, PartialMap, Step } from "./process-map";

const enc = (s: string) => s.replace(/\s+/g, " ").replace(/"/g, "#quot;").replace(/\|/g, "#124;");
const dec = (s: string) =>
  s
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/#quot;|&quot;/g, '"')
    .replace(/#124;/g, "|")
    .replace(/#35;/g, "#")
    .replace(/\s+/g, " ")
    .trim();

/** Words Mermaid keeps for itself, so they can't be ids. */
const RESERVED = /^(end|subgraph|graph|flowchart|class|classDef|click|style|linkStyle|direction)$/i;

/** Mermaid ids for the map's lanes and steps, unique across both. */
function ids(d: Draft) {
  const used = new Set<string>();
  const safe = (id: string, prefix: string) => {
    let base = id.replace(/[^A-Za-z0-9_]+/g, "_") || prefix;
    if (RESERVED.test(base)) base = `${prefix}_${base}`;
    let out = base;
    for (let i = 2; used.has(out); i++) out = `${base}_${i}`;
    used.add(out);
    return out;
  };
  const steps = new Map(d.steps.map((s) => [s.id, safe(s.id, "s")]));
  const lanes = new Map(d.lanes.map((l) => [l.id, safe(l.id, "lane")]));
  return { steps, lanes };
}

function node(s: Step, id: string): string {
  const t = `"${enc(s.title) || " "}"`;
  if (s.kind === "decision") return `${id}{${t}}`;
  if (s.kind === "wait") return `${id}(${t})`;
  if (s.kind === "start") return `${id}([${t}]):::start`;
  if (s.kind === "end") return `${id}([${t}]):::finish`;
  return s.kind === "gap" ? `${id}[${t}]:::gap` : `${id}[${t}]`;
}

export function toMermaid(map: PartialMap): string {
  const d = toDraft(map);
  const id = ids(d);
  const out = ["flowchart TD"];
  for (const lane of d.lanes) {
    out.push(`  subgraph ${id.lanes.get(lane.id)}["${enc(lane.name)}"]`);
    for (const s of d.steps) {
      if (s.lane === lane.id) out.push(`    ${node(s, id.steps.get(s.id)!)}`);
    }
    out.push("  end");
  }
  for (const f of flowsOf(d.steps)) {
    const label = f.label ? `|"${enc(f.label)}"|` : "";
    out.push(`  ${id.steps.get(f.from)} -->${label} ${id.steps.get(f.to)}`);
  }
  if (d.steps.some((s) => s.kind === "gap")) out.push("  classDef gap stroke-dasharray:5 4");
  return `${out.join("\n")}\n`;
}

type Shape = "box" | "round" | "stadium" | "diamond" | "none";
type Node = { key: string; title?: string; shape: Shape; cls?: string; lane?: string };
type Edge = { from: string; to: string; label: string };

/** Openers, longest first. */
const SHAPES: [string, string, Shape][] = [
  ["([", "])", "stadium"],
  ["((", "))", "stadium"],
  ["[[", "]]", "box"],
  ["[(", ")]", "box"],
  ["{{", "}}", "diamond"],
  ["[/", "/]", "box"],
  ["[\\", "\\]", "box"],
  ["[", "]", "box"],
  ["(", ")", "round"],
  ["{", "}", "diamond"],
  [">", "]", "box"],
];

const ID = /^[\p{L}\p{N}_]+(?:[-.][\p{L}\p{N}_]+)*/u;
const LINK =
  /^\s*(?:(?:<?-{2,}>|<?={2,}>|<?-\.+->|-{3,}|={3,}|-\.+-|--[ox](?=\s))(?:\s*\|([^|]*)\|)?|(?:--|==|-\.)\s+(.+?)\s+(?:-{2,}>|={2,}>|\.+->|-{3,}))\s*/;

/** One `id`, `id["title"]` or `id{title}:::class` at the start of `src`. */
function readNode(src: string): { node: Node; rest: string } | null {
  const id = ID.exec(src)?.[0];
  if (!id) return null;
  let rest = src.slice(id.length);
  const node: Node = { key: id, shape: "none" };
  const shape = SHAPES.find(([open]) => rest.startsWith(open));
  if (shape) {
    const [open, close, kind] = shape;
    const body = rest.slice(open.length);
    const quoted = /^\s*"([^"]*)"\s*/.exec(body);
    const end = body.indexOf(close, quoted ? quoted[0].length : 0);
    if (end < 0) return null;
    node.shape = kind;
    node.title = dec(quoted ? quoted[1]! : body.slice(0, end));
    rest = body.slice(end + close.length);
  }
  const cls = /^:::([\w-]+)/.exec(rest);
  if (cls) {
    node.cls = cls[1]!;
    rest = rest.slice(cls[0].length);
  }
  return { node, rest };
}

/** `a & b` */
function readGroup(src: string): { nodes: Node[]; rest: string } | null {
  const nodes: Node[] = [];
  let rest = src;
  for (;;) {
    const one = readNode(rest);
    if (!one) return null;
    nodes.push(one.node);
    rest = one.rest;
    const and = /^\s*&\s*/.exec(rest);
    if (!and) return { nodes, rest };
    rest = rest.slice(and[0].length);
  }
}

export type MermaidError = { line: number; text: string };

export function parseMermaid(text: string) {
  const nodes = new Map<string, Node>();
  const edges: Edge[] = [];
  const lanes: { key: string; name: string }[] = [];
  const stack: string[] = [];
  const errors: MermaidError[] = [];

  const see = (n: Node) => {
    const was = nodes.get(n.key);
    const next: Node = was ?? { key: n.key, shape: "none" };
    if (n.shape !== "none") {
      next.shape = n.shape;
      if (n.title !== undefined) next.title = n.title;
    }
    if (n.cls) next.cls = n.cls;
    const lane = stack[stack.length - 1];
    if (lane && !next.lane) next.lane = lane;
    nodes.set(n.key, next);
  };

  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw
      .replace(/^\s*%%.*$/, "")
      .trim()
      .replace(/;$/, "");
    const fail = () => errors.push({ line: i + 1, text: raw.trim() });
    if (!line || line.startsWith("```")) return;
    if (/^(flowchart|graph)(\s|$)/.test(line)) return;
    if (/^(classDef|style|linkStyle|click|direction|accTitle|accDescr|---)/.test(line)) return;
    const cls = /^class\s+([\w,.-]+)\s+([\w-]+)$/.exec(line);
    if (cls) {
      for (const key of cls[1]!.split(",")) {
        const n = nodes.get(key);
        if (n) n.cls = cls[2]!;
      }
      return;
    }
    if (/^end$/.test(line)) {
      if (!stack.pop()) fail();
      return;
    }
    const sub = /^subgraph\s+(.+)$/.exec(line);
    if (sub) {
      const titled = /^([^\s["]+)\s*\[\s*"?(.*?)"?\s*\]$/.exec(sub[1]!);
      const key = titled ? titled[1]! : sub[1]!.replace(/^"|"$/g, "");
      const name = dec(titled ? titled[2]! : key);
      if (!lanes.some((l) => l.key === key)) lanes.push({ key, name });
      stack.push(key);
      return;
    }

    let group = readGroup(line);
    if (!group) return void fail();
    const found: Node[] = [...group.nodes];
    const links: Edge[] = [];
    let rest = group.rest;
    while (rest.trim()) {
      const link = LINK.exec(rest);
      const onward = link && readGroup(rest.slice(link[0].length));
      if (!link || !onward) return void fail();
      const label = dec((link[1] ?? link[2] ?? "").replace(/^\s*"|"\s*$/g, ""));
      for (const a of group.nodes)
        for (const b of onward.nodes) links.push({ from: a.key, to: b.key, label });
      found.push(...onward.nodes);
      group = onward;
      rest = onward.rest;
    }
    found.forEach(see);
    edges.push(...links);
  });
  if (stack.length) errors.push({ line: text.split("\n").length, text: "A subgraph has no “end”" });
  return { nodes: [...nodes.values()], edges, lanes, errors };
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Read the text back over `base`, keeping what the text can't say. */
export function fromMermaid(
  text: string,
  base: PartialMap,
): { map: Draft; errors: MermaidError[] } {
  const read = parseMermaid(text);
  const d = toDraft(base);
  const known = ids(d);

  // Lanes: by id, then by name; a subgraph nobody sits in directly still shows.
  const laneFor = new Map<string, Lane>();
  const taken = new Set<string>();
  for (const l of read.lanes) {
    const old =
      d.lanes.find((x) => !taken.has(x.id) && known.lanes.get(x.id) === l.key) ??
      d.lanes.find((x) => !taken.has(x.id) && same(x.name, l.name));
    const id = old?.id ?? freeId([...d.lanes.map((x) => x.id), ...taken], "lane");
    taken.add(id);
    laneFor.set(
      l.key,
      old ? { ...old, name: l.name } : { id, name: l.name, sub: "", kind: "role" },
    );
  }
  const lanes = [...laneFor.values()];

  // Steps: the same id in the same lane or with the same words is the same step.
  const old = new Map<string, Step>();
  const used = new Set<string>();
  const claim = (n: Node, s: Step | undefined) => {
    if (!s || used.has(s.id) || old.has(n.key)) return;
    old.set(n.key, s);
    used.add(s.id);
  };
  for (const n of read.nodes) {
    const s = d.steps.find((x) => known.steps.get(x.id) === n.key);
    const lane = n.lane ? laneFor.get(n.lane)?.id : s?.lane;
    if (s && (s.lane === lane || n.title === undefined || same(s.title, n.title))) claim(n, s);
  }
  for (const n of read.nodes) {
    claim(
      n,
      d.steps.find((x) => !used.has(x.id) && !!n.title && same(x.title, n.title)),
    );
  }

  const idFor = new Map<string, string>();
  const allIds = new Set(d.steps.map((s) => s.id));
  for (const n of read.nodes) {
    let id = old.get(n.key)?.id;
    if (!id) {
      id = freeId(allIds, "a");
      allIds.add(id);
    }
    idFor.set(n.key, id);
  }

  const fed = new Set(read.edges.map((e) => e.to));
  const steps = read.nodes.map((n): Step => {
    const was = old.get(n.key);
    const id = idFor.get(n.key)!;
    let lane = n.lane ? laneFor.get(n.lane)?.id : undefined;
    if (!lane) {
      // Outside every subgraph: where it was, else beside what feeds it.
      const feeder = read.edges.find((e) => e.to === n.key);
      const beside = read.nodes.find((x) => x.key === feeder?.from)?.lane;
      lane = was?.lane ?? (beside ? laneFor.get(beside)?.id : undefined) ?? lanes[0]?.id;
      if (!lane) {
        lane = "lane1";
        lanes.push({ id: lane, name: "Process", sub: "", kind: "role" });
      }
      if (!lanes.some((l) => l.id === lane)) {
        lanes.push(d.lanes.find((l) => l.id === lane)!);
      }
    }
    const kind: Step["kind"] =
      n.cls === "gap"
        ? "gap"
        : n.shape === "none"
          ? (was?.kind ?? "task")
          : n.shape === "diamond"
            ? "decision"
            : n.shape === "round"
              ? "wait"
              : n.shape === "stadium"
                ? n.cls === "start"
                  ? "start"
                  : n.cls === "finish"
                    ? "end"
                    : fed.has(n.key)
                      ? "end"
                      : "start"
                : "task";
    const title = n.title ?? was?.title ?? n.key;
    const next = read.edges
      .filter((e) => e.from === n.key && e.to !== n.key)
      .map((e) => ({ to: idFor.get(e.to)!, label: e.label }))
      .filter((e, i, all) => all.findIndex((x) => x.to === e.to) === i);
    return was ? { ...was, lane, kind, title, next } : { ...newStep(id, lane, title, kind), next };
  });

  return { map: { ...d, lanes, steps }, errors: read.errors };
}
