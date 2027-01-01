/**
 * The workbooks each step hands over, built from the project alone so a page
 * and the whole-project pack download the same file.
 */
import type { ActivityEntry } from "./activity";
import { testKindLabel } from "./phase2";
import { caseBookReady, caseLines, caseSums, yearsOf } from "./business-case";
import { PAPER_KEYS, PAPERS, type Field as PaperField, type PaperKey } from "./paper-spec";
import { clashes, many, paperOf, rowsOf, shown, val } from "./papers";
import {
  registerId,
  requirementCounts,
  requirementStateLabel,
  tracedRequirements,
} from "./requirements";
import { latest, resultLabel, runsOf, testTally } from "./testing";
import { originLabel, priorityLabel } from "./selection";
import {
  deliverables,
  MADE,
  NEED_STATES,
  needLabel,
  rolesOf,
  stageOf,
  tally,
  type Deliverable,
  type InArea,
  type NeedState,
} from "./deliverables";
import { GATE_OF } from "@/content/deliverable-catalogue";
import { stageById } from "@/lib/journey";
import { docControl } from "./doc-control";
import type { Assessment, ImpactState } from "./impact";
import { sourceCheckOf, type SourceCheck } from "./gotcha-sources";
import { cleanBrief } from "@/lib/import/brief";
import {
  cleanPlan,
  currentGate,
  decisionKey,
  decisionStatusOf,
  dispositionLabel,
  dueDates,
  FITS,
  fitLabel,
  gateDates,
  gotchaLabel,
  integrationOpen,
  dataKindLabel,
  reportActionLabel,
  treatmentLabel,
  isRiskOpen,
  statusOf,
  toIso,
  type Blueprint,
  type BlueprintStage,
  type TestScenario,
  type DesignDecision,
} from "@/lib/import/phase2";
import type { DecisionChoice, Session } from "@/lib/import/session";
import type { StatusReportModel } from "@/lib/import/status-report";
import type { Readme, SheetOut } from "@/lib/xlsx-write";

export type Book = { sheets: SheetOut[]; readme: Readme };

/** Which value streams an export covers. The pages pass the Areas filter; the pack passes everything. */
export type Areas = {
  all: boolean;
  shown: string[];
  inLens: (mapRef: string | undefined) => boolean;
};
const EVERYTHING: Areas = { all: true, shown: [], inLens: () => true };

/** The chosen vendor, or nothing while it is still open. */
export const vendorOf = (s: Session) =>
  s.intake.vendor && !/not chosen|another/i.test(s.intake.vendor) ? s.intake.vendor : "";

const PLAN_AS = { decision: "Design decision", test: "Test", task: "Task", risk: "Risk" } as const;

/** How far each gotcha's source has been checked, as the file says it. */
export const SOURCE_STATUS: Record<SourceCheck["status"], string> = {
  found: "Found",
  partly: "Related",
  none: "None found",
};
const NOT_CHECKED = "Not checked";

/** Every gotcha with the question to ask and how it is carried into the plan. */
export function gotchaSheet(s: Session, areas: Areas = EVERYTHING): SheetOut {
  const done = s.runs.filter((r) => r.status === "done");
  const mapName = new Map(done.map((r) => [r.id, r.map.name ?? r.name]));
  const gotchas = (s.gotchas.data?.gotchas ?? []).filter(
    (g) => g?.id && g.title && areas.inLens(g.map),
  );
  return {
    name: "Gotchas",
    about: "What usually trips teams up on your steps, and the question to ask before you commit",
    columns: [
      ["Kind", "Decide before design, Check in a pilot, Validate first, or Good to know."],
      ["Ask the vendor or partner", "The question to put to them, in writing where you can."],
      [
        "In the plan as",
        "How the gotcha is carried into the plan, or Left out if you set it aside.",
      ],
      [
        "Source status",
        "Found: a recognised publisher's page supports the point. Related: a page covers the topic, not this exact point. None found: the search returned nothing that supports it. Not checked: no search has been run on this wording.",
      ],
      [
        "Source",
        "The page our web search returned, one address to a line, two at most. Empty when nothing was found or checked. Read it to confirm.",
      ],
      ["What it says", "One line on the first page, written by AI. The page itself is the source."],
      ["Checked on", "The day the search was run. Pages change after that."],
      [
        "Suggested search",
        "Words to search for, suggested by AI. A way to look further, not a source.",
      ],
    ],
    widths: [8, 20, 40, 60, 50, 30, 14, 18, 14, 50, 50, 13, 40],
    rows: [
      [
        "ID",
        "Kind",
        "Gotcha",
        "What happens",
        "Ask the vendor or partner",
        "Comes from (map)",
        "Steps",
        "In the plan as",
        "Source status",
        "Source",
        "What it says",
        "Checked on",
        "Suggested search",
      ],
      ...gotchas.map((g) => {
        const check = sourceCheckOf(s, g);
        return [
          g.id,
          gotchaLabel[g.kind] ?? g.kind,
          g.title,
          g.body,
          g.ask,
          mapName.get(g.map) ?? g.map,
          (g.steps ?? []).join(", "),
          s.leftOut.includes(g.id) ? "Left out" : PLAN_AS[s.gotchaAs?.[g.id] ?? g.planAs],
          check ? SOURCE_STATUS[check.status] : NOT_CHECKED,
          (check?.sources ?? []).map((x) => x.url).join("\n"),
          check?.note ?? "",
          check ? localDay(new Date(check.checkedAt)) : "",
          g.search || g.source || "",
        ];
      }),
    ],
  };
}

/** The gotchas on their own, for vendor demos and reference calls. */
export function gotchasBook(s: Session, areas: Areas = EVERYTHING): Book | null {
  const sheet = gotchaSheet(s, areas);
  if (sheet.rows.length < 2) return null;
  const vendor = vendorOf(s) || s.gotchas.data?.vendor || "";
  const left = sheet.rows.slice(1).filter((r) => r[7] === "Left out").length;
  return {
    sheets: [sheet],
    readme: {
      title: "Gotchas and vendor questions",
      project: s.intake.organisation || "",
      control: docControl(s),
      summary: `What usually trips teams up${vendor ? ` on ${vendor}` : ""}, matched to steps on your own maps, with the question to ask before you commit. Take it to vendor demos, reference calls and design workshops.${areas.all ? "" : ` This export covers the areas you had selected: ${areas.shown.join(", ")}.`}`,
      stats: [
        ["Gotchas", sheet.rows.length - 1],
        ["Carried into the plan", sheet.rows.length - 1 - left],
        ["Left out", left],
        ["With a published source", sheet.rows.slice(1).filter((r) => r[8] === "Found").length],
      ],
      howTo: [
        "Sort by Kind. Settle the Decide before design rows first: they change the design if you leave them.",
        "Send the questions to the vendor or partner ahead of a demo and ask for the answer on your own data.",
        "Filter Source status. Found rows give the address of a recognised publisher's page: read it to confirm it covers your case. Treat Related, None found and Not checked rows as unverified and ask your implementer.",
      ],
      notes: [
        "The gotchas are general advice written by AI, not a statement from the vendor. Products and licences change, so check the current position.",
        "Sources come from a web search limited to recognised publishers: standards bodies, regulators, professional bodies and ERP vendors' own documentation. Only pages that search returned are listed. None found means the search did not find one, not that none exists.",
        "Gotchas you leave out stay in this file marked Left out, so the decision to set them aside is on record.",
      ],
    },
  };
}

/** The scope workbook: lines, modules, what stays outside, gotchas and the notes log. */
export function scopeBook(s: Session, areas: Areas = EVERYTHING): Book | null {
  const scope = s.scope.data;
  if (!scope) return null;
  const done = s.runs.filter((r) => r.status === "done");
  const out = new Set(s.modulesOut ?? []);
  const inArea = (scope.lines ?? []).filter(
    (l) => l?.id && l.text && l.module && areas.inLens(l.map),
  );
  const lines = inArea.filter((l) => !out.has(l.module));
  const modules = (scope.modules ?? []).filter(
    (m) =>
      m?.id && m.name && !out.has(m.id) && (areas.all || inArea.some((l) => l.module === m.id)),
  );
  const tally = FITS.map((f) => ({ f, n: lines.filter((l) => l.fit === f).length }));
  const vendor = vendorOf(s);
  const notesLog = s.scopeNotes ?? [];
  const modName = new Map(modules.map((m) => [m.id, m.name]));
  const mapName = new Map(done.map((r) => [r.id, r.map.name ?? r.name]));
  const org = s.intake.organisation || "";
  const lens = areas;
  const gotchas = gotchaSheet(s, areas);
  const sheets: SheetOut[] = [
    {
      name: "Scope lines",
      about: "Every line in scope, the map step it came from and a first-pass fit",
      columns: [
        [
          "ID",
          "Reference for the scope line. Quote it in workshops, the plan and change requests.",
        ],
        ["Module", "The ERP module the line sits in."],
        ["Scope line", "What the new system or process has to do."],
        ["Comes from (map)", "The current-state map that put this line in scope."],
        ["Steps", "Step numbers on that map. Open the map to see the evidence."],
        [
          "First-pass fit",
          "Fits as standard, Needs configuring, Gap, or Validate first. A first view to test with the vendor, not a verdict.",
        ],
        ["What to do", "The next action to settle the line."],
        ["Actions", "Actions agreed for the line, as recorded in the project."],
        ["Comments", "Comments on the line, as recorded in the project."],
      ],
      widths: [8, 22, 60, 36, 14, 20, 50, 40, 40],
      rows: [
        [
          "ID",
          "Module",
          "Scope line",
          "Comes from (map)",
          "Steps",
          "First-pass fit",
          "What to do",
          "Actions",
          "Comments",
        ],
        ...lines.map((l) => [
          l.id,
          modName.get(l.module) ?? l.module,
          l.text,
          mapName.get(l.map) ?? l.map,
          (l.steps ?? []).join(", "),
          fitLabel[l.fit] ?? l.fit,
          l.todo ?? "",
          l.actions ?? "",
          l.comments ?? "",
        ]),
      ],
    },
    {
      name: "Modules",
      about: "The modules in scope, why each is in and how many lines it holds",
      widths: [26, 60, 12],
      rows: [
        ["Module", "Why it's in", "Scope lines"],
        ...modules.map((m) => [m.name, m.why, lines.filter((l) => l.module === m.id).length]),
      ],
    },
    {
      name: "Outside the programme",
      about: "Areas that stay as they are or are still to be decided",
      widths: [26, 14, 60],
      rows: [
        ["Area", "Status", "Note"],
        ...(scope.outside ?? []).map((o) => [
          o.name,
          o.kind === "stays" ? "Stays as it is" : "Not decided",
          o.note,
        ]),
      ],
    },
    {
      name: "Actions and comments log",
      about: "Every action and comment recorded against a scope line",
      widths: [22, 12, 40, 50, 40],
      rows: [
        ["When", "Kind", "Scope line", "Entry", "Previous"],
        ...notesLog.map((n) => [n.at, n.kind, n.lineText, n.text, n.prev ?? ""]),
      ],
    },
  ];
  if (gotchas.rows.length > 1) sheets.splice(3, 0, gotchas);
  const readme: Readme = {
    title: "Scope pack",
    project: org,
    control: docControl(s, "scope"),
    summary: `What your current-state maps pull into scope for the new ERP${vendor ? ` (${vendor})` : ""}. Every scope line traces back to a step, a pain point or a gap on one of your ${done.length} maps, with a first-pass view of how well a standard system fits it. Use it to brief vendors, run fit-gap workshops and agree the scope baseline.${lens.all ? "" : ` This export covers the areas you had selected: ${lens.shown.join(", ")}.`}`,
    stats: [
      ["Scope lines", lines.length],
      ["Modules", modules.length],
      ...tally.map(({ f, n }): [string, number] => [fitLabel[f], n]),
      ["Maps it is built from", done.length],
    ],
    howTo: [
      "Start with Modules to see the shape of the scope, then filter Scope lines by module.",
      "Walk each line with the people who own the process. Check the map steps it cites still hold.",
      "Take the Gap and Validate first lines to the vendor first: they carry the most risk and cost.",
      "Settle each line's fit and next action, then agree the scope with your sponsor. That becomes your scope baseline.",
      "After the baseline, change scope through a change request rather than by editing this file, so the plan and costs move with it.",
    ],
    notes: [
      "First-pass fit is a starting view from general ERP knowledge, not a vendor's answer. Confirm it in demos or fit-gap workshops.",
      "Outside the programme lists what stays as it is or is still to be decided. Undecided areas are scope risk until someone decides them.",
      "IDs stay the same when you export again, so you can compare versions line by line.",
    ],
  };
  return { sheets, readme };
}

function blueprintSheet(stream: string, b: Blueprint, choices: DecisionChoice = {}) {
  const yours = (d: DesignDecision) => {
    const c = choices[decisionKey(stream, d)];
    if (c?.status === "accepted") return "Accepted";
    if (c?.status === "alternative") return c.note?.trim() || "Decided differently";
    return "Still to decide";
  };
  const stages = b.stages ?? [];
  const r = (label: string, f: (st: BlueprintStage) => string) => [label, ...stages.map(f)];
  const rows: SheetOut["rows"] = [
    r("Stage", (st) => `${st.name}: ${st.goal}`),
    r("Touchpoints", (st) => st.touch),
    r(`${b.actor} does`, (st) => st.does),
    r(`${b.actor} feels`, (st) => st.feels),
    r(`Frontstage (${b.frontActor})`, (st) => st.front),
    r(`Backstage (${b.backActor})`, (st) => st.back),
    r("Systems and records", (st) => `${dispositionLabel[st.disposition] ?? ""}: ${st.system}`),
    r("Today, from the maps", (st) => `${st.today} (${(st.steps ?? []).join(", ")})`),
    r("Moment that matters", (st) => st.moment),
    r("What good looks like", (st) => st.good),
    [],
    ["Basis", b.basis ?? "Generic good practice, not drawn from the current state."],
    [],
    ["Decide your future state", "Who", "You end with"],
    ...(b.decide ?? []).map((d, i) => [`${i + 1}. ${d.step}`, d.who, d.output]),
    [],
    ["Decision", "Stage", "Our recommendation", "Your decision", "Why", "Confidence", "Evidence"],
    ...(b.decisions ?? []).map((d) => [
      d.question,
      d.stage,
      d.recommendation,
      yours(d),
      d.why,
      d.confidence,
      (d.steps ?? []).join(", "),
    ]),
  ];
  const sections = rows
    .map((row, i) =>
      i > 0 && (row[0] === "Decide your future state" || row[0] === "Decision") ? i : -1,
    )
    .filter((i) => i > 0);
  return {
    name: `Blueprint ${stream}`.slice(0, 31).replace(/[\\/?*[\]:]/g, " "),
    about: `Future-state service blueprint for ${stream}, stage by stage`,
    widths: [26, ...stages.map(() => 34)],
    labelCol: true,
    sections,
    rows,
  };
}

/** The service design workbook: a sheet per blueprint, the systems and the integration register. */
export function designBook(s: Session, areas: Areas = EVERYTHING): Book | null {
  const connects = s.connects.data;
  const done = s.runs.filter((r) => r.status === "done");
  const ints = (connects?.integrations ?? []).filter(
    (i) => i?.id && i.what && i.from && i.to && areas.inLens(i.map),
  );
  const touched = new Set(ints.flatMap((i) => [i.from, i.to]));
  const systems = (connects?.systems ?? []).filter(
    (x) => x?.id && x.name && (areas.all || touched.has(x.id)),
  );
  const open = ints.filter(integrationOpen).length;
  const name = (id: string) =>
    id === "erp" ? "ERP" : (systems.find((x) => x.id === id)?.name ?? id);
  const mapName = new Map(done.map((r) => [r.id, r.map.name ?? r.name]));
  const blueprints = Object.entries(s.blueprints)
    .filter(([, p]) => p.status === "done" && p.data)
    .map(([v, p]) => ({ v, b: p.data! }));
  const objects = (s.registers?.data?.objects ?? []).filter(
    (o) => o?.id && o.name && areas.inLens(o.map),
  );
  const reports = (s.registers?.data?.reports ?? []).filter(
    (r) => r?.id && r.name && areas.inLens(r.map),
  );
  if (!blueprints.length && !systems.length && !ints.length && !objects.length && !reports.length)
    return null;
  const org = s.intake.organisation || "";
  const lens = areas;
  const sheets: SheetOut[] = [
    ...blueprints.map(({ v, b }) => blueprintSheet(v, b, s.decisionChoice)),
    {
      name: "Systems",
      about: "Every system around the ERP and what happens to it",
      columns: [
        ["Side", "Sends in: the system feeds the ERP. Receives: the ERP feeds it."],
        ["Disposition", "Adopt, configure, integrate, retain, retire, or still to decide."],
      ],
      widths: [26, 30, 10, 14, 60],
      rows: [
        ["System", "What it does", "Side", "Disposition", "Note"],
        ...systems.map((x) => [
          x.name,
          x.role,
          x.side === "in" ? "Sends in" : "Receives",
          dispositionLabel[x.disposition] ?? x.disposition,
          x.note,
        ]),
      ],
    },
    {
      name: "Integrations",
      about:
        "The integration register: what moves between systems, how, and what is still to decide",
      columns: [
        ["ID", "Reference for the integration. Use it in design documents and the plan."],
        ["What moves", "The data or document that crosses between the two systems."],
        [
          "How it works today",
          "Today's method, taken from your maps (file, re-keying, manual upload and so on).",
        ],
        ["Pattern", "The suggested integration pattern for the future state."],
        ["Agreed", "Yes once the design authority has agreed it; To decide until then."],
        ["Decision needed", "The open question that blocks the integration design."],
        ["Volume", "Only a number your notes state. Nothing is estimated."],
        ["Owner", "The role that answers for the integration working."],
        ["On failure", "How a failed or repeated message is noticed, and who fixes it."],
      ],
      widths: [7, 22, 22, 40, 34, 22, 16, 26, 10, 30, 12, 50, 18, 22, 24, 50],
      rows: [
        [
          "ID",
          "From",
          "To",
          "What moves",
          "How it works today",
          "Pattern",
          "Disposition",
          "Note",
          "Agreed",
          "Comes from (map)",
          "Steps",
          "Decision needed",
          "Frequency",
          "Volume",
          "Owner",
          "On failure",
        ],
        ...ints.map((i) => [
          i.id,
          name(i.from),
          name(i.to),
          i.what,
          i.today,
          i.pattern,
          dispositionLabel[i.disposition] ?? i.disposition,
          i.dispositionNote,
          i.agreed ? "Yes" : "To decide",
          mapName.get(i.map) ?? i.map,
          (i.steps ?? []).join(", "),
          i.decision,
          i.frequency ?? "",
          i.volume ?? "",
          i.owner ?? "",
          i.failure ?? "",
        ]),
      ],
    },
    {
      name: "Data migration",
      about: "Each kind of record to move, archive or leave behind, and how to prove it arrived",
      columns: [
        ["Treatment", "Move, archive, leave behind, or still to decide."],
        ["History", "The suggested range to take. Yours to confirm."],
        ["Volume", "Only a number your notes state. Nothing is estimated."],
        ["Owner", "The business role that answers for quality and cleansing."],
        ["Check", "How to prove the load is right."],
      ],
      widths: [7, 28, 18, 26, 14, 44, 20, 24, 40, 44, 44, 30, 12],
      rows: [
        [
          "ID",
          "Data",
          "Type",
          "Where it is now",
          "Treatment",
          "History",
          "Volume",
          "Owner",
          "Cleansing",
          "Check",
          "Decision needed",
          "Comes from (map)",
          "Steps",
        ],
        ...objects.map((o) => [
          o.id,
          o.name,
          dataKindLabel[o.kind] ?? o.kind,
          o.source,
          treatmentLabel[o.treatment] ?? o.treatment,
          o.history,
          o.volume,
          o.owner,
          o.cleansing,
          o.check,
          o.decision,
          mapName.get(o.map) ?? o.map,
          (o.steps ?? []).join(", "),
        ]),
      ],
    },
    {
      name: "Reports",
      about: "Each report people rely on, and whether to keep, rebuild or retire it",
      columns: [
        ["Action", "Keep, rebuild, retire, new, or still to decide."],
        ["From", "Where the report should come from after go-live."],
        ["Today", "How it is produced now, from your maps."],
      ],
      widths: [7, 30, 22, 16, 36, 34, 12, 26, 22, 44, 30, 12],
      rows: [
        [
          "ID",
          "Report",
          "Who reads it",
          "Frequency",
          "Today",
          "Data it needs",
          "Action",
          "From",
          "Owner",
          "Decision needed",
          "Comes from (map)",
          "Steps",
        ],
        ...reports.map((r) => [
          r.id,
          r.name,
          r.audience,
          r.frequency,
          r.today,
          r.data,
          reportActionLabel[r.action] ?? r.action,
          r.delivery,
          r.owner,
          r.decision,
          mapName.get(r.map) ?? r.map,
          (r.steps ?? []).join(", "),
        ]),
      ],
    },
  ];
  const readme: Readme = {
    title: "Service design pack",
    project: org,
    control: docControl(s),
    summary: `The future-state service design for ${org || "your organisation"}: a service blueprint for each value stream, the systems around the ERP, the integration register, the data migration register and the report list. Blueprint rows describe generic good practice for each stage, except "Today, from the maps", which comes from your current-state maps. Use it to run future-state design workshops and to brief solution architects.${lens.all ? "" : ` This export covers the areas you had selected: ${lens.shown.join(", ")}.`}`,
    stats: [
      ["Blueprints", blueprints.length],
      ["Systems", systems.length],
      ["Integrations", ints.length],
      ["Integration decisions open", open],
      ["Data to move", objects.length],
      ["Reports", reports.length],
    ],
    howTo: [
      "Open a Blueprint sheet. Read across a stage from the customer's touchpoint down to the system that records it.",
      'Compare the generic rows with "Today, from the maps" to see where the biggest change is.',
      'Work through "Decide your future state" with the people named, then settle each design decision. Our recommendation and confidence are a starting point.',
      "Use Systems and Integrations to agree what is retired, retained or integrated. Close each open decision before build starts.",
      "Give each row on Data migration and Reports a named owner, and confirm the history and actions with them before build starts.",
    ],
    notes: [
      "Future-state rows are best practice, not designed from today's process, on purpose: copying today's process into a new system keeps today's problems.",
      "Step references (such as P2P-4) point to steps on your current-state maps, which are the evidence.",
    ],
  };
  return { sheets: sheets.filter((x) => x.rows.length > 1), readme };
}

const two = (n: number) => String(n).padStart(2, "0");
const localDay = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const localTime = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;

/** What the log leaves out, said the same way on the page and in the file. */
export const ACTIVITY_NOT_KEPT = (n: number) =>
  n === 1
    ? "1 earlier entry is not kept"
    : `${n.toLocaleString("en-AU")} earlier entries are not kept`;

/** The activity log as a workbook: every entry kept, oldest first. */
export function activityBook(s: Session): Book | null {
  const log: ActivityEntry[] = s.activity ?? [];
  if (!log.length) return null;
  const dropped = s.activityDropped ?? 0;
  const day = (iso: string) => localDay(new Date(iso));
  return {
    sheets: [
      {
        name: "Activity",
        about: "Everything recorded on this project, oldest first",
        columns: [
          ["Date", "The day it happened, on the clock of the computer that made this file."],
          ["Time", "The time it happened, on the same clock."],
          ["Who", "The account signed in at the time, or Not signed in."],
          ["Area", "The part of the project it belongs to."],
          ["What happened", "One sentence on what was done."],
          ["Detail", "Anything more that was kept, such as a decision note or a full list."],
          ["Recorded (UTC)", "The same moment in UTC, for comparing across time zones."],
        ],
        widths: [12, 10, 30, 16, 70, 50, 26],
        rows: [
          ["Date", "Time", "Who", "Area", "What happened", "Detail", "Recorded (UTC)"],
          ...log.map((e) => [
            day(e.at),
            localTime(new Date(e.at)),
            e.who,
            e.area,
            e.text,
            e.detail ?? "",
            e.at,
          ]),
        ],
      },
    ],
    readme: {
      title: "Activity log",
      project: s.intake.organisation || "",
      control: docControl(s),
      summary:
        "Who did what on this project, and when. Use it to see how the scope, plan and baselines came to be what they are, and who agreed each change.",
      stats: [
        ["Entries", log.length],
        ["Earlier entries not kept", dropped],
        ["First entry here", day(log[0]!.at)],
        ["Last entry here", day(log[log.length - 1]!.at)],
      ],
      howTo: [
        "Read Activity from the top for the project's history in order.",
        "Filter by Area or Who to follow one part of the work or one person.",
        "Read it beside the change register, which holds the full detail of each change request.",
      ],
      notes: [
        "Entries are recorded in the browser by this product and can be edited by anyone with the project file, so this is a working record and not tamper-proof evidence.",
        "Who is the account signed in at the time. Names given as agreeing or deciding something are what that person typed.",
        "Changes to task status, owners and dates on the tracker are not recorded here, and nor are edits typed straight onto maps, scope lines, designs or benefits, or prints to PDF.",
        ...(dropped
          ? [`The log keeps its latest entries only. ${ACTIVITY_NOT_KEPT(dropped)}.`]
          : []),
        "Downloading this file is recorded after it is made, so this copy does not list its own download.",
      ],
    },
  };
}

/** Where the programme stands today: what the status pack and the status report are drawn from. */
export function statusModel(s: Session, asOf = new Date()): StatusReportModel | null {
  const plan = cleanPlan(s.plan.data);
  if (!plan?.tasks.length) return null;
  const tr = s.tracker;
  const from = new Date(s.startedAt ?? asOf);
  const gates = gateDates(s.intake.golive, from, s.constraints?.date, s.constraints?.blackout);
  const due = dueDates(plan, gates, from, s.constraints?.blackout);
  const here = currentGate(plan, tr);
  const dueOf = (id: string) => tr.tasks[id]?.due ?? (due.get(id) ? toIso(due.get(id)!) : "");
  const gateTasks = plan.tasks.filter((t) => t.gate === here);
  const openRisks = plan.risks.filter((r) => isRiskOpen(tr, r.id));
  const openDecisions = gateTasks.filter(
    (t) => t.kind === "decision" && decisionStatusOf(tr, t.id) === "Open",
  );
  const today = toIso(asOf);
  return {
    name: plan.name || s.scope.data?.title || "Your programme",
    organisation: s.intake.organisation?.trim() ?? "",
    vendor: vendorOf(s),
    asOf,
    gates,
    here,
    plan,
    tracker: tr,
    brief: cleanBrief(s.brief),
    dueOf,
    allDone: plan.tasks.filter((t) => statusOf(tr, t.id) === "Done").length,
    gateDone: gateTasks.filter((t) => statusOf(tr, t.id) === "Done").length,
    gateTotal: gateTasks.length,
    openRisks,
    highRisks: openRisks.filter((r) => r.level === "high").length,
    noOwnerRisks: openRisks.filter((r) => !tr.risks[r.id]?.who?.trim()).length,
    openDecisions,
    overdueDecisions: openDecisions.filter((t) => {
      const d = dueOf(t.id);
      return d && d < today;
    }).length,
  };
}

const IMPACT_STATE: Record<ImpactState, string> = {
  open: "To look at",
  raised: "Change raised",
  noted: "Noted",
  dismissed: "Dismissed",
};
const IMPACT_AREA = {
  map: "Maps",
  scope: "Scope",
  design: "Design",
  gotchas: "Gotchas",
  plan: "Plan",
  benefit: "Benefits",
} as const;
const RELEVANT = { yes: "Yes", partly: "Partly", no: "No" } as const;
const capital = (x: string) => `${x.slice(0, 1).toUpperCase()}${x.slice(1)}`;

/** What new material affects, one row an impact, and every piece of material that was assessed. */
export function impactBook(s: Session): Book | null {
  const all: Assessment[] = s.watch?.assessments ?? [];
  if (!all.length) return null;
  const day = (iso: string) => (iso ? localDay(new Date(iso)) : "");
  const mapName = new Map(s.runs.map((r) => [r.id, r.map.name ?? r.name]));
  const rows = all.flatMap((a) => a.impacts.map((i) => ({ a, i })));
  const count = (state: ImpactState) => rows.filter((r) => r.i.state === state).length;
  return {
    sheets: [
      {
        name: "Impacts",
        about: "Everything new material was found to affect, newest assessment first",
        columns: [
          ["Date", "The day the material was assessed."],
          ["Source", "The file or page the impact came from."],
          ["Link", "Where to open it. Empty for a file added by hand."],
          ["Area", "The part of the saved work that is affected."],
          ["Target", "The step, scope line, task or other item, with its map where there is one."],
          [
            "Effect",
            "Confirms, Changes, Contradicts or Adds, compared with the work as it was saved that day.",
          ],
          ["What is affected", "One sentence written by AI. Check it against the quote."],
          ["Quote", "Copied word for word from the source, and checked against it."],
          ["Where", "Where in the source the quote is: a time, paragraph, page or cell."],
          ["Size", "Small, medium or large, as judged by AI."],
          ["Suggestion", "What to do about it, suggested by AI."],
          [
            "State",
            "To look at, Change raised (with its number), Noted, or Dismissed by someone on the project.",
          ],
        ],
        widths: [13, 34, 40, 12, 36, 13, 50, 50, 22, 10, 50, 22],
        rows: [
          [
            "Date",
            "Source",
            "Link",
            "Area",
            "Target",
            "Effect",
            "What is affected",
            "Quote",
            "Where",
            "Size",
            "Suggestion",
            "State",
          ],
          ...rows.map(({ a, i }) => [
            day(a.at),
            a.source.name,
            a.source.url,
            IMPACT_AREA[i.area],
            [i.target.mapId && mapName.get(i.target.mapId), i.target.label]
              .filter((x, n, both) => x && both.indexOf(x) === n)
              .join(": "),
            capital(i.effect),
            i.what,
            i.evidence.quote,
            i.evidence.where,
            capital(i.size),
            i.suggestion,
            i.cr ? `${IMPACT_STATE[i.state]} (${i.cr})` : IMPACT_STATE[i.state],
          ]),
        ],
      },
      {
        name: "Material assessed",
        about: "Every file and page that was assessed, including those that affect nothing",
        columns: [
          ["Changed on", "When the file or page was last changed, where the tool says so."],
          ["Relevant", "Whether it bears on this project, as judged by AI, with why beside it."],
          [
            "Left out",
            "Impacts the AI suggested that were thrown away, because the quote or step couldn't be found.",
          ],
          ["Read in full", "No means it was too long, so its last part was not assessed."],
        ],
        widths: [13, 34, 40, 14, 24, 10, 44, 60, 10, 10, 12],
        rows: [
          [
            "Assessed",
            "Source",
            "Link",
            "Changed on",
            "Assessed by",
            "Relevant",
            "Why",
            "Summary",
            "Impacts",
            "Left out",
            "Read in full",
          ],
          ...all.map((a) => [
            day(a.at),
            a.source.name,
            a.source.url,
            day(a.source.modifiedAt),
            a.by,
            RELEVANT[a.relevance],
            a.why,
            a.summary,
            a.impacts.length,
            a.dropped,
            a.cut ? "No" : "Yes",
          ]),
        ],
      },
    ],
    readme: {
      title: "Impact register",
      project: s.intake.organisation || "",
      control: docControl(s),
      summary:
        "What new meetings, documents and pages affect in this project's maps, scope, design, plan and benefits, and what was done about each. Every impact carries the words it rests on.",
      stats: [
        ["Files and pages assessed", all.length],
        ["Impacts", rows.length],
        ["To look at", count("open")],
        ["Raised as changes", count("raised")],
      ],
      howTo: [
        "Filter Impacts by State to see what still needs a decision.",
        "Read the quote before acting. The sentence beside it was written by AI.",
        "Changes raised from here are in the change register under the same number.",
      ],
    },
  };
}

/**
 * The deliverables list as this project stands: what is needed, why, and who
 * owns it. `keep` narrows it to what the page's filters show.
 */
export function deliverablesBook(
  s: Session,
  inArea?: InArea,
  keep: (d: Deliverable) => boolean = () => true,
): Book | null {
  if (!s.runs.some((r) => r.status === "done")) return null;
  const list = deliverables(s, inArea).filter(keep);
  const counts = tally(list);
  const rows = (state: NeedState): SheetOut => ({
    name: needLabel[state],
    about: {
      needed: "What this project has to produce",
      suggested: "Worth a decision: include it or rule it out",
      no: "Left out, with the reason, so nobody has to ask",
    }[state],
    columns: [
      ["Stage", "The stage of the journey it is produced in."],
      ["Work area", "The part of the programme it belongs to."],
      ["Deliverable", "The thing that has to exist, not the activity."],
      ["Role", "Who usually writes it."],
      ["Owner", "A named owner where you gave one, otherwise the usual role."],
      ["Due by", "The gate it has to be ready for."],
      ["In ezrp", "Where ezrp makes it, and whether this project has it yet."],
      ["Why", "The rule or the words in your own material that put it here."],
    ],
    widths: [12, 30, 62, 28, 26, 20, 30, 70],
    rows: [
      ["Stage", "Work area", "Deliverable", "Role", "Owner", "Due by", "In ezrp", "Why"],
      ...list
        .filter((d) => d.state === state)
        .map((d) => [
          stageById(stageOf(d)).label,
          d.group,
          d.name,
          rolesOf(d.owner).join(", "),
          d.ownerName || d.owner,
          GATE_OF[d.stage],
          d.made
            ? `${MADE[d.made].label}: ${MADE[d.made].ready(s) ? "made" : "not made yet"}`
            : d.draft
              ? "Starter draft to copy"
              : "",
          d.state === d.suggestedState
            ? d.why
            : `You set this. The rules said ${needLabel[d.suggestedState].toLowerCase()}.`,
        ]),
    ],
  });
  return {
    sheets: NEED_STATES.map(rows),
    readme: {
      title: "Deliverables",
      project: s.intake.organisation || "",
      control: docControl(s, "scope"),
      summary:
        "Everything an ERP programme normally produces, sorted by what this project needs. Agree it, name the owners, and put the needed ones on the plan.",
      stats: [
        ["Needed", counts.needed],
        ["Suggested", counts.suggested],
        ["Not needed", counts.no],
      ],
      howTo: [
        "Start with Needed: name an owner for each and agree the gate it is due by.",
        "Settle every line under Suggested as in or out.",
        "Check Not needed once; the reason beside each says what was missing from your material.",
      ],
    },
  };
}

/** Every run, the defects and the sign-offs, once testing has started. */
function testResultSheets(s: Session, list: TestScenario[]): SheetOut[] {
  const runs = list.flatMap((t) => runsOf(s, t.id).map((r) => ({ t, r })));
  const signed = Object.entries(s.testing?.signoff ?? {});
  const defects = paperBook(s, "defects")?.sheets ?? [];
  const name = (id: string) => {
    const r = s.runs.find((x) => x.id === id);
    return r ? (r.map.name ?? r.name) : "From the scope";
  };
  return [
    ...(runs.length
      ? [
          {
            name: "Results",
            about: "Every run, in the order it was recorded for each scenario",
            widths: [9, 40, 16, 12, 12, 22, 10, 50],
            rows: [
              ["ID", "Scenario", "Cycle", "Date", "Result", "Run by", "Defect", "Notes"],
              ...runs.map(({ t, r }) => [
                t.id,
                t.title,
                r.cycle,
                r.at.slice(0, 10),
                resultLabel[r.result],
                r.by,
                r.defect ?? "",
                r.notes,
              ]),
            ],
          },
        ]
      : []),
    ...defects,
    ...(signed.length
      ? [
          {
            name: "Sign-off",
            about: "Who signed off testing for each process, and the results it was given on",
            widths: [36, 24, 12, 12, 12, 16],
            rows: [
              ["Process", "Signed off by", "Date", "Passed", "Of", "Passed now"],
              ...signed.map(([id, o]) => [
                name(id),
                o.by,
                o.at.slice(0, 10),
                o.passed,
                o.of,
                testTally(
                  s,
                  list.filter((t) => (s.runs.some((r) => r.id === t.map) ? t.map : "") === id),
                ).passed,
              ]),
            ],
          },
        ]
      : []),
  ];
}

/** The test scenarios, with a column for the result so testers can run from the file. */
export function testBook(s: Session, areas: Areas = EVERYTHING): Book | null {
  const list = (s.tests.data?.scenarios ?? []).filter(
    (t) => t?.id && t.title && areas.inLens(t.map),
  );
  if (!list.length) return null;
  const mapName = new Map(s.runs.map((r) => [r.id, r.map.name ?? r.name]));
  const reqs = new Map(tracedRequirements(s).map((q) => [q.id, `${q.ref} ${q.statement}`]));
  return {
    sheets: [
      {
        name: "Test scenarios",
        about: "One row per scenario, with space for the result",
        columns: [
          ["ID", "Stays the same when the list is made again."],
          ["Proves", "What passing it shows."],
          ["Type", "The kind of test."],
          ["Priority", "High first: pay, payments, statutory work and what fails today."],
          ["Given", "The starting state."],
          ["Do", "The tester's steps."],
          ["Expect", "What must be seen to pass."],
          ["Test data", "What to set up first."],
          ["Tester", "The role that runs it."],
          [
            "Requirements",
            "The requirements it proves, with their numbers in the requirements register.",
          ],
          ["Process", "The current-state map it comes from."],
          ["Result", "Pass, fail or blocked. Filled in by the tester."],
          ["Notes", "Defect reference or what was seen."],
        ],
        widths: [8, 40, 16, 10, 36, 50, 44, 28, 22, 44, 26, 12, 30],
        rows: [
          [
            "ID",
            "Proves",
            "Type",
            "Priority",
            "Given",
            "Do",
            "Expect",
            "Test data",
            "Tester",
            "Requirements",
            "Process",
            "Result",
            "Notes",
          ],
          ...list.map((t) => [
            t.id,
            t.title,
            testKindLabel[t.kind] ?? t.kind,
            t.priority,
            t.given ?? "",
            (t.actions ?? []).map((a, i) => `${i + 1}. ${a}`).join("\n"),
            t.expected ?? "",
            t.data ?? "",
            t.tester ?? "",
            (t.requirements ?? []).map((id) => reqs.get(registerId(id)) ?? id).join("\n"),
            mapName.get(t.map) ?? "",
            latest(s, t.id) ? resultLabel[latest(s, t.id)!.result] : "",
            [latest(s, t.id)?.defect, latest(s, t.id)?.notes].filter(Boolean).join(": "),
          ]),
        ],
      },
      ...testResultSheets(s, list),
    ],
    readme: {
      title: "Test scenarios",
      project: s.intake.organisation || "",
      control: docControl(s, "scope"),
      summary:
        "Scenarios for business acceptance testing, drawn from the current-state maps and requirements. A first draft for the test lead to check.",
      stats: [
        ["Scenarios", list.length],
        ["High priority", list.filter((t) => t.priority === "high").length],
      ],
      howTo: [
        "Check each scenario with the people who do the work, and add what is missing.",
        "Agree every figure marked [to agree] before testing starts.",
        "Testers record Result and Notes; failures go to the defect log.",
      ],
    },
  };
}

/** What the pack would hold right now, without building any file: for showing what's ready. */
export function packContents(s: Session) {
  const maps = s.runs.filter((r) => r.status === "done").length;
  const plan = cleanPlan(s.plan.data);
  const change = s.change?.requests?.length || s.change?.baselines?.length;
  return [
    { step: "Map", what: "Current-state maps", ready: maps > 0, count: maps },
    { step: "Scope", what: "Scope statement and fit-gap", ready: !!s.scope.data, count: 0 },
    {
      step: "Scope",
      what: "Future state maps",
      ready: Object.values(s.futures ?? {}).some((f) => f.data),
      count: s.runs.filter((r) => s.futures?.[r.id]?.data).length,
    },
    {
      step: "Scope",
      what: "Service design and integrations",
      ready: !!designBook(s),
      count: 0,
    },
    { step: "Scope", what: "Requirements", ready: maps > 0, count: 0 },
    { step: "Scope", what: "Selection pack", ready: !!s.scope.data, count: 0 },
    { step: "Project", what: "Deliverables list", ready: maps > 0, count: 0 },
    { step: "Plan", what: "Plan, risks and task import", ready: !!plan?.tasks.length, count: 0 },
    {
      step: "Deliver",
      what: "Test scenarios",
      ready: !!s.tests?.data?.scenarios?.length,
      count: s.tests?.data?.scenarios?.length ?? 0,
    },
    ...PAPER_KEYS.map((k) => {
      const count = PAPERS[k].tables.reduce(
        (n, t) => n + rowsOf(paperOf(s, k).data, t.key).length,
        0,
      );
      return {
        step: PAPERS[k].eyebrow,
        what: PAPERS[k].title,
        ready: count > 0,
        count,
      };
    }).filter((x) => x.what !== PAPERS.defects.title),
    { step: "Plan", what: "Business case", ready: caseBookReady(s), count: 0 },
    { step: "Deliver", what: "Status pack", ready: !!plan?.tasks.length, count: 0 },
    {
      step: "Benefit",
      what: "Benefits register",
      ready: !!s.benefits.data?.benefits?.length,
      count: 0,
    },
    { step: "Change control", what: "Change register", ready: !!change, count: 0 },
    // Listed only once something has been assessed: most projects never watch a place.
    ...(s.watch?.assessments.length
      ? [
          {
            step: "Project" as const,
            what: "Impact register" as const,
            ready: true,
            count: s.watch.assessments.length,
          },
        ]
      : []),
    {
      step: "Project",
      what: "Activity log",
      ready: !!s.activity?.length,
      count: s.activity?.length ?? 0,
    },
  ] as const;
}

/** One document from paper-spec.ts: a sheet for each table, every row that is in. */
export function paperBook(s: Session, key: PaperKey, areas: Areas = EVERYTHING): Book | null {
  const spec = PAPERS[key];
  const data = paperOf(s, key).data;
  const mapName = new Map(s.runs.map((r) => [r.id, r.map.name ?? r.name]));
  const made = spec.tables.flatMap((t) => {
    const rows = rowsOf(data, t.key).filter((r) => areas.inLens(r.map));
    return rows.length ? [{ t, rows }] : [];
  });
  if (!made.length) return null;
  const wide = (f: PaperField) =>
    f.kind === "text" || f.kind === "list" || f.kind === "refs" ? 40 : f.kind === "line" ? 28 : 16;
  const sheets = made.map(({ t, rows }) => ({
    name: t.name.replace(/[?*:/\\[\]]/g, "").slice(0, 31),
    about: t.about,
    columns: [
      ["ID", "Stays the same when the document is made again."],
      ...t.fields.map((f): [string, string] => [f.label, f.ask ? "" : "Filled in by your team."]),
      ...(t.trace
        ? [["From", "The current-state map and steps it comes from."] as [string, string]]
        : []),
      ...(t.agree
        ? [["Agreed", "Who agreed the row as it reads here, and when."] as [string, string]]
        : []),
    ] as [string, string][],
    widths: [9, ...t.fields.map(wide), ...(t.trace ? [28] : []), ...(t.agree ? [24] : [])],
    rows: [
      [
        "ID",
        ...t.fields.map((f) => f.label),
        ...(t.trace ? ["From"] : []),
        ...(t.agree ? ["Agreed"] : []),
      ],
      ...rows.map((r) => [
        r.id,
        ...t.fields.map((f) => shown(key, data, f, r)),
        ...(t.trace
          ? [
              [
                mapName.get(r.map ?? "") ?? "",
                many(r, "steps").length ? `step ${many(r, "steps").join(", ")}` : "",
              ]
                .filter(Boolean)
                .join(", "),
            ]
          : []),
        ...(t.agree ? [r.agreed ? `${r.agreed.by}, ${r.agreed.at.slice(0, 10)}` : ""] : []),
      ]),
    ],
  }));
  const clash = key === "access" ? clashes(data) : [];
  if (clash.length)
    sheets.push({
      name: "Clashes to settle",
      about: "Roles and named people who would hold two duties that should be apart",
      columns: [
        ["Who", "The role, or the person across their roles."],
        ["Roles", "The roles that bring the two duties together."],
        ["What could go wrong", ""],
        ["How serious", ""],
        ["If they can't be split", "The check that would cover it."],
      ],
      widths: [28, 36, 40, 14, 44],
      rows: [
        ["Who", "Roles", "What could go wrong", "How serious", "If they can't be split"],
        ...clash.map((c) => [
          c.who,
          c.roles.join("\n"),
          val(c.conflict, "risk"),
          val(c.conflict, "level"),
          val(c.conflict, "control"),
        ]),
      ],
    });
  return {
    sheets,
    readme: {
      title: spec.title,
      project: s.intake.organisation || "",
      control: docControl(s, "plan"),
      summary: spec.sub,
      stats: made.map(({ t, rows }): [string, number] => [t.name, rows.length]),
      howTo: [...spec.howTo],
      notes: [...spec.notes],
    },
  };
}

/** The requirements list with who agreed each one and what meets it. */
export function requirementsBook(s: Session, areas: Areas = EVERYTHING): Book | null {
  // The Australian must-haves alone aren't this project's requirements.
  if (!s.scope.data && !s.runs.some((r) => r.status === "done")) return null;
  const list = tracedRequirements(s).filter((r) => areas.inLens(r.map));
  if (!list.length) return null;
  const counts = requirementCounts(list);
  const head: [string, string][] = [
    ["ID", "The same number suppliers and testers see."],
    ["Requirement", "In full."],
    ["Area", "The module or process it belongs to."],
    ["Priority", "Must, should, could, or out."],
    ["State", "Agreed means a person agreed these words. Changed means the words moved since."],
    ["Agreed by", ""],
    ["Owner", "Who answers for it."],
    ["How to tell it is met", "Acceptance criteria. Drafts are marked until someone checks them."],
    ["Came from", "Where it started."],
    ["Process and steps", ""],
    ["Scope lines", "The scope that covers it."],
    ["Design decisions", "Decisions about the same steps, and whether each is made."],
    ["Tests", "The scenarios that prove it."],
    ["Notes", ""],
  ];
  return {
    sheets: [
      {
        name: "Requirements",
        about: "One row per requirement, traced to scope, design and tests",
        columns: head,
        widths: [9, 52, 24, 11, 18, 22, 22, 48, 18, 28, 40, 44, 32, 30],
        rows: [
          head.map(([h]) => h),
          ...list.map((r) => [
            r.ref,
            r.statement,
            r.area,
            r.priority ? priorityLabel[r.priority] : "",
            requirementStateLabel[r.status],
            r.track.agreed ? `${r.track.agreed.by}, ${r.track.agreed.at.slice(0, 10)}` : "",
            r.track.owner ?? "",
            `${r.accept.join("\n")}${r.state === "draft" && r.accept.length ? "\n(draft, not checked)" : ""}`,
            originLabel[r.origin],
            r.from,
            r.scope.map((l) => l.text).join("\n"),
            r.design.map((d) => `${d.question} (${d.made ? "decided" : "open"})`).join("\n"),
            r.tests.map((t) => `${t.id} ${t.title}`).join("\n"),
            r.track.note ?? "",
          ]),
        ],
      },
    ],
    readme: {
      title: "Requirements",
      project: s.intake.organisation || "",
      control: docControl(s, "scope"),
      summary:
        "Everything the new system has to do, gathered from the maps, the scope, Australian must-haves and what the team added.",
      stats: [
        ["Requirements", counts.all],
        ["Agreed", counts.agreed],
        ["With no test yet", counts.untested],
      ],
      howTo: [
        "Agree each requirement with the person who owns the process. The record keeps the words they agreed to.",
        "Anything marked changed has been reworded since, so agree it again.",
        "Before testing starts, every requirement that is in should have a scenario.",
      ],
    },
  };
}

/** The business case, once at least one amount has been entered. */
export function caseBook(s: Session): Book | null {
  const lines = caseLines(s).filter((l) => !l.gone);
  const sums = caseSums(s);
  if (!caseBookReady(s)) return null;
  const money = (n: number | null | undefined) => (n == null ? "" : Math.round(n));
  const costs = lines.filter((l) => l.side === "cost");
  const gains = lines.filter((l) => l.side === "benefit");
  return {
    sheets: [
      {
        name: "Summary",
        about: "Year by year. Year 0 is everything before go-live",
        widths: [34, ...sums.years.map(() => 16)],
        rows: [
          ["Australian dollars", ...sums.years.map((y) => `Year ${y.year}`)],
          ["Costs", ...sums.years.map((y) => money(y.cost))],
          ["Benefits", ...sums.years.map((y) => money(y.benefit))],
          ["Net", ...sums.years.map((y) => money(y.net))],
          ["Net so far", ...sums.years.map((y) => money(y.running))],
        ],
      },
      {
        name: "Costs",
        about: "What it takes to build and run",
        widths: [44, 18, 18, 44],
        rows: [
          ["Cost", "Once", "Each year", "Where the amount comes from"],
          ...costs.map((l) => [l.name, money(l.once), money(l.yearly), l.source ?? ""]),
          ...(sums.contingency
            ? [
                [
                  `Contingency, ${s.bizCase?.contingency}% of one-off costs`,
                  money(sums.contingency),
                  "",
                  "",
                ],
              ]
            : []),
        ],
      },
      {
        name: "Benefits",
        about: "What it gives back",
        widths: [44, 18, 18, 14, 14, 18, 44],
        rows: [
          [
            "Benefit",
            "Once",
            "Each year",
            "From year",
            "Counted %",
            "Comes off a budget",
            "Where the amount comes from",
          ],
          ...gains.map((l) => [
            l.name,
            money(l.once),
            money(l.yearly),
            l.from ?? 1,
            l.sure ?? 100,
            l.cash ? "Yes" : "No",
            l.source ?? "",
          ]),
        ],
      },
    ],
    readme: {
      title: "Business case",
      project: s.intake.organisation || "",
      control: docControl(s, "plan"),
      summary: `${s.bizCase?.recommendation ? `${s.bizCase.recommendation} ` : ""}Costs and benefits over ${yearsOf(s)} years from go-live, from amounts your team entered.`,
      stats: [
        ["Total cost", money(sums.cost)],
        ["Total benefit", money(sums.benefit)],
        ["Net", money(sums.net)],
        ["Lines with no amount yet", sums.missing.length],
      ],
      howTo: [
        "Replace every estimate with a quote, contract or payroll figure, and say where it came from.",
        "Have finance agree the percentage counted for each benefit before it goes to the board.",
      ],
      notes: [
        "ezrp adds up what your team entered. It doesn't estimate any amount.",
        ...(sums.missing.length
          ? [
              `No amount yet for: ${sums.missing.map((l) => l.name || "an unnamed line").join("; ")}. The totals leave them out.`,
            ]
          : []),
      ],
    },
  };
}
