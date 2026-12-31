/**
 * Branded exports for one current-state map: the swimlane framed with the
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
import { comesFrom } from "@/lib/import/phase2";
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

export type MapExport = {
  svg: SVGSVGElement;
  map: PartialMap;
  order: Step[];
  nums: Map<string, string>;
  organisation: string;
  files: string[];
  preparedAt: string;
};

const FONT = "'DM Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Arial, sans-serif";

const xml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "map";

export const mapBase = (m: MapExport) =>
  exportStem(m.organisation, `map-${slug(m.map.name ?? "map")}`);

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
  const name = m.map.name ?? "Current-state map";
  const kicker = [
    m.organisation ? `${m.organisation} ERP programme` : "ERP programme",
    "Current-state process map",
    m.map.valueStream,
  ]
    .filter(Boolean)
    .join("  ·  ");
  const facts = `As at ${longDate(new Date(m.preparedAt))}  ·  ${c.steps} steps, ${c.pains} pain points, ${c.gaps} gaps  ·  Draft for revalidation`;
  const scale = 0.5;
  const mark = exportMark();
  const logo = mark.branded
    ? `<g transform="translate(${pad} 24) scale(${scale})">${LOCKUP_SVG_INNER}</g>`
    : `<text x="${pad}" y="44" font-size="14" font-weight="700" fill="${BRAND.ink}">${xml(mark.short)}</text>`;
  const text = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="${xml(FONT)}"><title>${xml(name)}</title><rect width="${w}" height="${h}" fill="#ffffff"/>${logo}<text x="${w - pad}" y="44" text-anchor="end" font-size="12" fill="${BRAND.muted}">${xml(kicker)}</text><text x="${pad}" y="96" font-size="26" font-weight="700" fill="${BRAND.ink}">${xml(name)}</text><text x="${pad}" y="120" font-size="12.5" fill="${BRAND.muted}">${xml(facts)}</text><rect x="${pad}" y="132" width="${w - pad * 2}" height="3" fill="${BRAND.accent}"/>${new XMLSerializer().serializeToString(inner)}<line x1="${pad}" y1="${h - foot + 16}" x2="${w - pad}" y2="${h - foot + 16}" stroke="${BRAND.line}"/><text x="${pad}" y="${h - 18}" font-size="11.5" fill="${BRAND.muted}">${xml(mark.madeBy)}</text><text x="${w - pad}" y="${h - 18}" text-anchor="end" font-size="11.5" fill="${BRAND.muted}">A draft from your notes: check it with the people in each lane before design.</text></svg>`;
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

export const stepsCsv = (m: MapExport) =>
  [HEAD, ...stepRows(m)].map((r) => r.map((v) => csvCell(String(v ?? ""))).join(",")).join("\n");

function mapReadme(m: MapExport): Readme {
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
      widths: [60, 60, 36, 12],
      rows: [
        ["Question", "Answer", "Notes", "Status"],
        ...asQuestions(map.openQuestions).map((q) => [
          q.text,
          q.answer ?? "",
          q.notes ?? "",
          (q.status ?? "open").replace(/^./, (c) => c.toUpperCase()),
        ]),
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
  xlsxBlob([stepsSheet(m), ...layerSheets(m)], mapReadme(m));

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
      data: mapDrawio(m.map),
    },
    {
      name: `${base}.bpmn`,
      about:
        "The map as BPMN 2.0, for process modelling tools that import BPMN. Lanes run across the page.",
      data: mapBpmn(m.map),
    },
    {
      name: `${base}-steps.xlsx`,
      about:
        "Every step, pain point, question, stakeholder and requirement as tables, with a README sheet.",
      data: xlsx,
    },
  ];
  if (lean) return files;
  return [
    ...files,
    {
      name: `${base}.mmd`,
      about: "The map as Mermaid text, for wikis and documents that draw Mermaid.",
      data: toMermaid(m.map),
    },
    {
      name: `${base}-steps.csv`,
      about: "The same steps as plain CSV, for importing into other tools.",
      data: stepsCsv(m),
    },
    {
      name: `${base}.json`,
      about: "The full map data, for loading into other tools.",
      data: JSON.stringify(m.map, null, 2),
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
    new Blob([mapDrawio(m.map)], { type: "application/vnd.jgraph.mxfile" }),
  );
}

export function downloadMapBpmn(m: MapExport) {
  downloadBlob(`${mapBase(m)}.bpmn`, new Blob([mapBpmn(m.map)], { type: "application/xml" }));
}

export function downloadMapMermaid(m: MapExport) {
  downloadBlob(`${mapBase(m)}.mmd`, new Blob([toMermaid(m.map)], { type: "text/plain" }));
}

export function downloadMapCsv(m: MapExport) {
  downloadBlob(`${mapBase(m)}-steps.csv`, new Blob([stepsCsv(m)], { type: "text/csv" }));
}

export function downloadMapJson(m: MapExport) {
  downloadBlob(
    `${mapBase(m)}.json`,
    new Blob([JSON.stringify(m.map, null, 2)], { type: "application/json" }),
  );
}
