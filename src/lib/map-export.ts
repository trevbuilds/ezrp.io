/**
 * Branded exports for one map, current or future state: the swimlane framed with the
 * ezrp logo, title and provenance (SVG and PNG), the steps as a workbook with
 * a README sheet, and a zipped map pack with a README.md that says what each
 * file is and how to use it.
 */

import { toMermaid } from "@/lib/import/mermaid";
import { BRAND, LOCKUP_SVG_INNER } from "@/lib/brand-assets";
import { exportMark } from "@/lib/partner";
import {
  asAssumptions,
  asImpacts,
  asPains,
  asQuestions,
  asRequirements,
  asStakeholders,
  asWorkshops,
  counts,
  type PartialMap,
  type Step,
} from "@/lib/import/process-map";
import { changeCounts, changeLabel, type fromToday, type FutureMap } from "@/lib/import/future-map";
import { comesFrom, type DesignDecision } from "@/lib/import/phase2";
import {
  exportStem,
  longDate,
  readmeMarkdown,
  xlsxBlob,
  type Readme,
  type SheetOut,
} from "@/lib/xlsx-write";
import { mapBpmn, mapDrawio } from "@/lib/map-diagram";
import { downloadBlob, zipBlob } from "@/lib/zip-write";
import { byCategory } from "./import/question-groups";

export type MapExport = {
  svg: SVGSVGElement;
  map: PartialMap;
  order: Step[];
  nums: Map<string, string>;
  organisation: string;
  files: string[];
  preparedAt: string;
  /** Set for a future state map: what goes with the drawing. */
  future?: FutureExtras | undefined;
};

export type FutureExtras = {
  data: FutureMap;
  /** Each decision with what has been picked for it, or "" while it is open. */
  decisions: { d: DesignDecision; picked: string }[];
  changes: ReturnType<typeof fromToday>;
};

/** Both states of one process share a name, so every file says which it is. */
const stateOf = (m: MapExport) => (m.future ? "Future state" : "Current state");
const stated = (m: MapExport): PartialMap => ({
  ...m.map,
  name: `${m.map.name ?? "Process map"} (${stateOf(m).toLowerCase()})`,
});

const FONT = "'DM Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Arial, sans-serif";

const xml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "map";

export const mapBase = (m: MapExport) =>
  exportStem(
    m.organisation,
    `${m.future ? "future" : "current"}-state-map-${slug(m.map.name ?? "map")}`,
  );

const stats = (m: MapExport) => {
  const c = counts(m.map);
  return { ...c, lanes: c.roles };
};

/** The swimlane inside a branded frame: logo, title, provenance, footer. */
export function brandedSvg(m: MapExport): { text: string; w: number; h: number } {
  const inner = m.svg.cloneNode(true) as SVGSVGElement;
  inner.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  const mw = m.svg.width.baseVal.value;
  const mh = m.svg.height.baseVal.value;
  const pad = 32;
  const w = Math.max(mw + pad * 2, 760);
  const head = 150;
  const foot = 56;
  const h = head + mh + foot;
  inner.setAttribute("x", String(pad));
  inner.setAttribute("y", String(head));
  inner.removeAttribute("style");
  const c = stats(m);
  const name = m.map.name ?? `${stateOf(m)} map`;
  const kicker = [
    m.organisation ? `${m.organisation} ERP programme` : "ERP programme",
    `${stateOf(m)} process map`,
    m.map.valueStream,
  ]
    .filter(Boolean)
    .join("  ·  ");
  const f = m.future && changeCounts(m.future.data);
  const facts = f
    ? `As at ${longDate(new Date(m.preparedAt))}  ·  ${f.steps} steps: ${f.new} new, ${f.changed} changed, ${f.same} the same  ·  Good-practice draft, not your agreed design`
    : `As at ${longDate(new Date(m.preparedAt))}  ·  ${c.steps} steps, ${c.pains} pain points, ${c.gaps} gaps  ·  Draft for revalidation`;
  const scale = 0.5;
  const mark = exportMark();
  const logo = mark.branded
    ? `<g transform="translate(${pad} 24) scale(${scale})">${LOCKUP_SVG_INNER}</g>`
    : `<text x="${pad}" y="44" font-size="14" font-weight="700" fill="${BRAND.ink}">${xml(mark.short)}</text>`;
  const text = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="${xml(FONT)}"><title>${xml(name)}</title><rect width="${w}" height="${h}" fill="#ffffff"/>${logo}<text x="${w - pad}" y="44" text-anchor="end" font-size="12" fill="${BRAND.muted}">${xml(kicker)}</text><text x="${pad}" y="96" font-size="26" font-weight="700" fill="${BRAND.ink}">${xml(name)}</text><text x="${pad}" y="120" font-size="12.5" fill="${BRAND.muted}">${xml(facts)}</text><rect x="${pad}" y="132" width="${w - pad * 2}" height="3" fill="${BRAND.accent}"/>${new XMLSerializer().serializeToString(inner)}<line x1="${pad}" y1="${h - foot + 16}" x2="${w - pad}" y2="${h - foot + 16}" stroke="${BRAND.line}"/><text x="${pad}" y="${h - 18}" font-size="11.5" fill="${BRAND.muted}">${xml(mark.madeBy)}</text><text x="${w - pad}" y="${h - 18}" text-anchor="end" font-size="11.5" fill="${BRAND.muted}">${m.future ? "Generic good practice to decide from: your team settles the real future state." : "A draft from your notes: check it with the people in each lane before design."}</text></svg>`;
  return { text, w, h };
}

export function brandedPng(m: MapExport, scale = 2): Promise<Blob> {
  const { text, w, h } = brandedSvg(m);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = w * scale;
      canvas.height = h * scale;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG failed"))), "image/png");
    };
    img.onerror = () => reject(new Error("PNG failed"));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
  });
}

const HEAD = [
  "#",
  "Lane",
  "Kind",
  "Step",
  "Detail",
  "Done by",
  "System",
  "Pain point",
  "Severity",
  "Options for the pain",
  "How it will be resolved",
  "Checked",
  "Sources",
];

/** What people did with a gap or a step while validating the map. */
const checked = (s: Step) =>
  s.kind === "gap"
    ? s.closed
      ? "Gap closed: not needed"
      : "Gap still open"
    : s.filledFromGap
      ? "Was a gap, now filled"
      : s.edited
        ? "Edited by hand"
        : "";

function stepRows(m: MapExport): (string | number)[][] {
  const lanes = new Map((m.map.lanes ?? []).map((l) => [l.id, l.name]));
  return m.order.map((s) => [
    m.nums.get(s.id) ?? "",
    lanes.get(s.lane) ?? s.lane,
    s.kind,
    s.title,
    s.detail ?? "",
    s.doneBy ?? "",
    s.tag ?? "",
    s.pain ?? "",
    s.severity ?? "",
    s.strategies ?? "",
    s.resolution ?? "",
    checked(s),
    (s.sources ?? []).join(" "),
  ]);
}

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

const FUTURE_HEAD = [
  "#",
  "Lane",
  "Kind",
  "Step",
  "Detail",
  "Done by",
  "System",
  "Change from today",
  "Today's steps",
  "Still to decide",
];

function futureRows(m: MapExport): (string | number)[][] {
  const lanes = new Map((m.map.lanes ?? []).map((l) => [l.id, l.name]));
  return m.order.map((s) => [
    m.nums.get(s.id) ?? "",
    lanes.get(s.lane) ?? s.lane,
    s.kind,
    s.title,
    s.detail ?? "",
    s.doneBy ?? "",
    s.tag ?? "",
    changeLabel[s.change ?? "same"],
    (s.today ?? []).join(", "),
    (m.future?.data.decisions ?? [])
      .filter((d) => d.step === s.id)
      .map((d) => d.question)
      .join(" "),
  ]);
}

const table = (m: MapExport) =>
  m.future ? [FUTURE_HEAD, ...futureRows(m)] : [HEAD, ...stepRows(m)];

export const stepsCsv = (m: MapExport) =>
  table(m)
    .map((r) => r.map((v) => csvCell(String(v ?? ""))).join(","))
    .join("\n");

function futureReadme(m: MapExport, f: FutureExtras): Readme {
  const c = changeCounts(f.data);
  const open = f.decisions.filter((x) => !x.picked).length;
  return {
    title: `Future state map: ${m.map.name ?? "Process"}`,
    project: m.organisation,
    summary: `${m.map.whatThisIs ? `${m.map.whatThisIs} ` : ""}${f.data.basis ? `${f.data.basis} ` : ""}This is a good-practice starting point, not your agreed design, and it is not drawn from how you work today. The current-state map is used only to show which of today's steps each one takes over from, what stops, and the recommendations.`,
    stats: [
      ["Steps", c.steps],
      ["New steps", c.new],
      ["Changed steps", c.changed],
      ["Same as today", c.same],
      ["Decisions still open", open],
      ["As at", longDate(new Date(m.preparedAt))],
    ],
    howTo: [
      "Lay it beside the current-state map of the same process and walk both with the people in each lane.",
      "Settle the decisions first. A question mark on the drawing means the step hangs on one.",
      "Use What changes to brief the people affected: it takes today's steps one by one and says what becomes of each.",
      "Prove the flow in the vendor's standard set-up before you sign it off.",
      "To keep working on it in your own tool, open the .drawio file in draw.io (diagrams.net) or import the .bpmn file into a BPMN modelling tool.",
    ],
    notes: [
      "Limits, tolerances and timeframes are yours to set. The map leaves them as decisions rather than stating one.",
      "Today's steps are numbered as they are on the current-state map.",
    ],
  };
}

function futureSheets(m: MapExport, f: FutureExtras): SheetOut[] {
  const sheets: SheetOut[] = [
    {
      name: "Steps",
      about: "Every future step in flow order, and how it compares with today",
      widths: [7, 24, 10, 38, 44, 12, 22, 18, 16, 50],
      columns: [
        ["#", "Step number, the same as on the future state map."],
        ["Change from today", "Same as today, changed (done differently) or new (not done today)."],
        ["Today's steps", "Step and gap numbers on the current-state map it takes over from."],
        ["Still to decide", "The choice this step hangs on. See the Decisions sheet."],
      ],
      rows: table(m),
    },
    {
      name: "What changes",
      about: "Today's steps one by one, and what becomes of each",
      widths: [10, 40, 44, 50, 44],
      rows: [
        ["Today", "Step today", "Pain point", "Becomes", "Or stops because"],
        ...f.changes.rows.map((r) => [
          r.num,
          r.title,
          r.pain,
          r.becomes.map((b) => `${b.num}. ${b.title}`).join("; "),
          r.stop?.why ?? "",
        ]),
        ...f.changes.added.map((a) => ["New", "Not done today", "", `${a.num}. ${a.title}`, ""]),
      ],
    },
    {
      name: "Decisions",
      about: "The choices this flow hangs on, our recommendation and what you picked",
      widths: [50, 50, 50, 14, 16, 44],
      rows: [
        ["Decision", "We'd suggest", "Why", "Evidence", "Today's steps", "What you picked"],
        ...f.decisions.map(({ d, picked }) => [
          d.question,
          d.recommendation,
          d.why,
          d.confidence,
          d.steps.join(", "),
          picked || "Open",
        ]),
      ],
    },
    {
      name: "Decide your own",
      about: "What your team does in the real world to settle its own future state",
      widths: [6, 60, 50, 44],
      rows: [
        ["#", "Step", "Who", "You end with"],
        ...f.data.decide.map((x, i) => [i + 1, x.step, x.who, x.output]),
      ],
    },
  ];
  return sheets.filter((s) => s.rows.length > 1);
}

function mapReadme(m: MapExport): Readme {
  if (m.future) return futureReadme(m, m.future);
  const c = stats(m);
  const name = m.map.name ?? "Current-state map";
  return {
    title: `Current-state map: ${name}`,
    project: m.organisation,
    summary: `${m.map.whatThisIs ? `${m.map.whatThisIs} ` : ""}This is how the process works today, drawn from ${m.files.length ? m.files.join(", ") : "your notes"}. It shows who does each step, in which system, where it hurts and where the notes are silent (gaps). It is a draft for revalidation, not a requirement.`,
    stats: [
      ["Steps", c.steps],
      ["Lanes (who is involved)", c.lanes],
      ["Pain points", c.pains],
      ["Gaps to fill", c.gaps],
      ["As at", longDate(new Date(m.preparedAt))],
    ],
    howTo: [
      "Walk the map with the people in each lane. Correct anything that is wrong in the project, then export again.",
      "Fill the gaps: each one is a question the notes did not answer.",
      "Rank the pain points by severity. They become the case for change and the benefits you will measure.",
      "Use the step numbers when you talk about the process: scope lines, the plan and benefits all cite them.",
      "Drop the PNG or SVG into slides or a workshop board. The SVG stays sharp at any size and can be edited in most drawing tools.",
      "To keep working on the map in your own tool, open the .drawio file in draw.io (diagrams.net) or import the .bpmn file into a BPMN modelling tool.",
    ],
    notes: [
      "Sources points to the sheet and cell in your files that each step came from.",
      "Nothing is invented: when the notes don't say, the map shows a gap rather than a guess.",
    ],
  };
}

const stepsSheet = (m: MapExport): SheetOut => ({
  name: "Steps",
  about: "Every step in flow order, with its lane, system, pain point and source",
  widths: [7, 22, 10, 40, 50, 22, 18, 44, 10, 34, 34, 20, 24],
  columns: [
    ["#", "Step number, the same as on the map."],
    ["Lane", "Who does the step: a role, team or outside party."],
    ["Kind", "Step, decision, start, end, or gap (the notes don't say)."],
    ["Done by", "The named role or person, where the notes give one."],
    ["System", "The system or tool used for the step."],
    ["Pain point", "What goes wrong at this step today. Severity is high, medium or low."],
    ["Checked", "What was decided in validation: gaps closed or filled, steps edited."],
    ["Sources", "Sheet and cell references in your files."],
  ],
  rows: [HEAD, ...stepRows(m)],
});

/** Everything under the diagram, one sheet per kind. Kinds with nothing in them are left out. */
export function layerSheets(m: Pick<MapExport, "map" | "nums">): SheetOut[] {
  const { map, nums } = m;
  const src = (x: { sources?: string[] }) => (x.sources ?? []).join(" ");
  const sheets: SheetOut[] = [
    {
      name: "Pain points",
      about: "The biggest problems with the process today, and what was agreed about each",
      widths: [36, 70, 40, 40, 12],
      rows: [
        ["Pain point", "What happens", "Options", "Notes", "Status"],
        ...asPains(map.whereItGoesWrong).map((p) => [
          p.title,
          p.text,
          p.strategies ?? "",
          p.notes ?? "",
          p.closed ? "Closed" : "Open",
        ]),
      ],
    },
    {
      name: "Questions",
      about: "What someone still has to ask to finish the map, with the answers so far",
      widths: [60, 60, 36, 12, 24],
      rows: [
        ["Question", "Answer", "Notes", "Status", "Category"],
        ...byCategory(asQuestions(map.openQuestions), (q) => q.text).flatMap((g) =>
          g.items.map((q) => [
            q.text,
            q.answer ?? "",
            q.notes ?? "",
            (q.status ?? "open").replace(/^./, (c) => c.toUpperCase()),
            g.category,
          ]),
        ),
      ],
    },
    {
      name: "Assumptions",
      about: "Facts the map rests on that someone should confirm",
      widths: [60, 40, 40, 14],
      rows: [
        ["Assumption", "Options", "Notes", "Status"],
        ...asAssumptions(map.assumptions).map((a) => [
          a.text,
          a.strategies ?? "",
          a.notes ?? "",
          (a.status ?? "assumed").replace(/^./, (c) => c.toUpperCase()),
        ]),
      ],
    },
    {
      name: "Stakeholders",
      about: "Who is involved or affected, and how hard the change lands on them",
      columns: [["RACI", "Responsible, accountable, consulted or informed, where the notes say."]],
      widths: [30, 24, 8, 10, 56, 40, 24],
      rows: [
        ["Name", "Area", "RACI", "Impact", "What they do here", "Note", "Sources"],
        ...asStakeholders(map).map((s) => [
          s.name,
          s.area,
          s.raci,
          s.impact,
          s.does,
          s.note,
          src(s),
        ]),
      ],
    },
    {
      name: "Change impacts",
      about: "What changes for each group, and what they need before go-live",
      widths: [28, 22, 10, 44, 44, 36, 36, 24],
      rows: [
        ["Who", "Area", "Severity", "Today", "Tomorrow", "Training", "Ready when", "Sources"],
        ...asImpacts(map).map((i) => [
          i.who,
          i.area,
          i.severity,
          i.today,
          i.tomorrow,
          i.training,
          i.readiness,
          src(i),
        ]),
      ],
    },
    {
      name: "Requirements",
      about: "Draft requirements the process already implies, each traced to a step, gap or pain",
      widths: [70, 16, 12, 24, 24],
      rows: [
        ["Requirement", "Kind", "Status", "Comes from", "Sources"],
        ...asRequirements(map).map((r) => [
          r.text,
          r.kind,
          r.status,
          comesFrom(r.from, nums),
          src(r),
        ]),
      ],
    },
    {
      name: "Workshops",
      about: "The sessions still needed to finish and confirm the map",
      widths: [36, 50, 14, 40, 44],
      rows: [
        ["Workshop", "Purpose", "Phase", "Who to invite", "You leave with"],
        ...asWorkshops(map).map((w) => [w.name, w.purpose, w.phase, w.attendees, w.outputs]),
      ],
    },
  ];
  return sheets.filter((s) => s.rows.length > 1);
}

export const stepsXlsx = (m: MapExport) =>
  xlsxBlob(m.future ? futureSheets(m, m.future) : [stepsSheet(m), ...layerSheets(m)], mapReadme(m));

export async function downloadMapPng(m: MapExport) {
  downloadBlob(`${mapBase(m)}.png`, await brandedPng(m));
}

export function downloadMapSvg(m: MapExport) {
  downloadBlob(`${mapBase(m)}.svg`, new Blob([brandedSvg(m).text], { type: "image/svg+xml" }));
}

export function downloadMapXlsx(m: MapExport) {
  downloadBlob(`${mapBase(m)}-steps.xlsx`, stepsXlsx(m));
}

type PackFile = { name: string; about: string; data: string | Uint8Array };

/** The files that make up one map, each with a line saying what it is for. */
export async function mapFiles(m: MapExport, lean = false): Promise<PackFile[]> {
  const base = mapBase(m);
  const png = new Uint8Array(await (await brandedPng(m)).arrayBuffer());
  const xlsx = new Uint8Array(await stepsXlsx(m).arrayBuffer());
  const files: PackFile[] = [
    {
      name: `${base}.png`,
      about: "The map as a picture, ready for slides, documents and email.",
      data: png,
    },
    {
      name: `${base}.svg`,
      about: "The map as a vector drawing: sharp at any size, editable in drawing tools.",
      data: brandedSvg(m).text,
    },
    {
      name: `${base}.drawio`,
      about:
        "The map as an editable diagram for draw.io (diagrams.net): lanes, steps and arrows you can move and relabel.",
      data: mapDrawio(stated(m)),
    },
    {
      name: `${base}.bpmn`,
      about:
        "The map as BPMN 2.0, for process modelling tools that import BPMN. Lanes run across the page.",
      data: mapBpmn(stated(m)),
    },
    {
      name: `${base}-steps.xlsx`,
      about: m.future
        ? "Every future step, what changes from today and the decisions left to make, with a README sheet."
        : "Every step, pain point, question, stakeholder and requirement as tables, with a README sheet.",
      data: xlsx,
    },
  ];
  if (lean) return files;
  return [
    ...files,
    {
      name: `${base}.mmd`,
      about: "The map as Mermaid text, for wikis and documents that draw Mermaid.",
      data: toMermaid(stated(m)),
    },
    {
      name: `${base}-steps.csv`,
      about: "The same steps as plain CSV, for importing into other tools.",
      data: stepsCsv(m),
    },
    {
      name: `${base}.json`,
      about: "The full map data, for loading into other tools.",
      data: JSON.stringify(m.future ? m.future.data : m.map, null, 2),
    },
  ];
}

/** Everything for one map in a zip, with a README.md that explains each file. */
export async function downloadMapPack(m: MapExport) {
  const base = mapBase(m);
  const files = await mapFiles(m);
  const readme = readmeMarkdown(
    mapReadme(m),
    files.map((f) => [f.name, f.about]),
  );
  downloadBlob(
    `${base}.zip`,
    zipBlob([
      [`${base}/README.md`, readme],
      ...files.map((f): [string, string | Uint8Array] => [`${base}/${f.name}`, f.data]),
    ]),
  );
}

export function downloadMapDrawio(m: MapExport) {
  downloadBlob(
    `${mapBase(m)}.drawio`,
    new Blob([mapDrawio(stated(m))], { type: "application/vnd.jgraph.mxfile" }),
  );
}

export function downloadMapBpmn(m: MapExport) {
  downloadBlob(`${mapBase(m)}.bpmn`, new Blob([mapBpmn(stated(m))], { type: "application/xml" }));
}

export function downloadMapMermaid(m: MapExport) {
  downloadBlob(`${mapBase(m)}.mmd`, new Blob([toMermaid(stated(m))], { type: "text/plain" }));
}

export function downloadMapCsv(m: MapExport) {
  downloadBlob(`${mapBase(m)}-steps.csv`, new Blob([stepsCsv(m)], { type: "text/csv" }));
}

export function downloadMapJson(m: MapExport) {
  downloadBlob(
    `${mapBase(m)}.json`,
    new Blob([JSON.stringify(m.future ? m.future.data : m.map, null, 2)], {
      type: "application/json",
    }),
  );
}
