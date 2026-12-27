/**
 * The selection pack's three files: the request for proposal and the
 * demonstration scripts, which go to suppliers, and the evaluation workbook,
 * which stays with the buyer. Branding comes from exportMark() in the writers,
 * so a partner's pack carries the partner's name. Don't name this site here.
 *
 * What goes to suppliers leaves out the source cells, our first-pass fit, the
 * budget and the internal constraints.
 */

import { COST_LINES, PACK_FACTS, REFERENCE_QUESTIONS } from "@/content/selection";
import type { Block, Doc } from "@/lib/docx-write";
import { longDate, type Readme, type SheetOut } from "@/lib/xlsx-write";

import { fitLabel, integrationOpen, valueStreams } from "./phase2";
import { drawable, numberSteps } from "./process-map";
import {
  chosenDemos,
  criteria,
  included,
  originLabel,
  priorityLabel,
  projectWords,
  requirements,
  weightsSet,
  type Requirement,
} from "./selection";
import type { Session } from "./session";
import { flowOrder } from "./swimlane-layout";
import { factOf } from "./unknowns";

/** Facts printed in the invitation table rather than under "About us". */
const IN_INVITATION = new Set(["questions-due", "proposals-due", "contact"]);

const RESPONSES = "Standard, Configured, Built, Another product, or Not offered";

const orgOf = (s: Session) => s.intake.organisation?.trim() ?? "";

const byArea = (list: Requirement[]) => {
  const m = new Map<string, Requirement[]>();
  for (const r of list) m.set(r.area, [...(m.get(r.area) ?? []), r]);
  return [...m];
};

const weightText = (w: number | null) => (w === null ? "To be set" : `${w}%`);

export function rfpDoc(s: Session, asOf = new Date()): Doc {
  const org = orgOf(s);
  const who = org || "[Organisation]";
  const scope = s.scope.data;
  const out = new Set(s.modulesOut ?? []);
  const modules = (scope?.modules ?? []).filter((m) => m?.name && !out.has(m.id));
  const stays = (scope?.outside ?? []).filter((o) => o?.name && o.kind === "stays");
  const company = s.outline?.company;
  const ints = (s.connects.data?.integrations ?? []).filter((i) => i?.id);
  const runs = s.runs.filter((r) => r.status === "done");
  const demos = chosenDemos(s);
  const list = included(requirements(s));
  const words = projectWords(s);
  const facts = PACK_FACTS.filter(
    (f) => f.toSuppliers && !IN_INVITATION.has(f.id) && (!f.when || f.when.test(words)),
  );

  const blocks: Block[] = [
    { kind: "h1", text: "Invitation" },
    {
      kind: "p",
      text: `${who} invites proposals to supply and implement an ERP system for the work described here. This request creates no obligation to accept any proposal.`,
    },
    {
      kind: "table",
      head: ["Item", "Detail"],
      widths: [2.4, 5.6],
      bold: true,
      rows: [
        ["Questions due", factOf(s, "questions-due") || "[date]"],
        ["Proposals due", factOf(s, "proposals-due") || "[date and time]"],
        ["Contact", factOf(s, "contact") || "[name and email]"],
        ["Proposal validity", "[number of days]"],
      ],
    },
    { kind: "h1", text: "About us and why we are doing this" },
    {
      kind: "p",
      text:
        [
          s.intake.industry && `Industry: ${s.intake.industry}.`,
          s.intake.size && `Size: ${s.intake.size} people.`,
          s.constraints?.date &&
            `Go-live is required by ${longDate(new Date(`${s.constraints.date}T00:00:00`))}.`,
        ]
          .filter(Boolean)
          .join(" ") || "[Describe the organisation.]",
    },
    {
      kind: "table",
      head: ["What to know", "Detail"],
      widths: [2.4, 5.6],
      bold: true,
      rows: facts.map((f) => [f.label, factOf(s, f.id) || "To be confirmed"]),
    },
    ...(company?.systems?.length
      ? [{ kind: "p", text: `Systems in use today: ${company.systems.join(", ")}.` } as Block]
      : []),
    ...(company?.replacing?.length
      ? [{ kind: "p", text: `To be replaced: ${company.replacing.join(", ")}.` } as Block]
      : []),
    { kind: "h1", text: "Scope" },
    ...modules.map((m): Block => ({ kind: "bullet", text: m.name })),
    ...(stays.length
      ? ([
          { kind: "h2", text: "Staying as it is" },
          ...stays.map((o): Block => ({ kind: "bullet", text: o.name })),
        ] satisfies Block[])
      : []),
    { kind: "h2", text: "Processes" },
    {
      kind: "table",
      head: ["Value stream", "Process"],
      widths: [2.6, 5.4],
      rows: valueStreams(s.runs).flatMap((v) =>
        runs
          .filter((r) => (r.map.valueStream || "Other") === v)
          .map((r) => [v, r.map.name ?? r.name]),
      ),
    },
    ...(ints.length
      ? ([
          { kind: "h2", text: "Integrations" },
          ...ints.map((i): Block => ({
            kind: "bullet",
            text: integrationOpen(i) ? `${i.what} (approach open: propose one)` : i.what,
          })),
        ] satisfies Block[])
      : []),
    { kind: "h1", text: "How to respond to the requirements" },
    {
      kind: "p",
      text: `For every requirement, answer with one of: ${RESPONSES}. Name the other product or describe the build where one is needed. Anything not answered is treated as not offered. We intend to make the answers part of the contract.`,
    },
    { kind: "h1", text: "Requirements" },
  ];

  for (const [area, mine] of byArea(list)) {
    blocks.push({ kind: "h2", text: area });
    blocks.push({
      kind: "table",
      head: ["Ref", "Requirement", "Priority", "Response"],
      widths: [0.9, 4.6, 1, 1.5],
      rows: mine.map((r) => [
        r.ref,
        r.text,
        r.priority ? priorityLabel[r.priority] : "To be set",
        "",
      ]),
    });
  }

  blocks.push(
    { kind: "h1", text: "Demonstrations" },
    {
      kind: "p",
      text: "Shortlisted suppliers demonstrate our scenarios, using our data, from scripts we provide. A generic showcase will not be scored.",
    },
    ...demos.map((r): Block => ({ kind: "bullet", text: r.map.name ?? r.name })),
    { kind: "h1", text: "How proposals will be evaluated" },
    {
      kind: "table",
      head: ["Criterion", "What we look at", "Weight"],
      widths: [2.2, 4.8, 1],
      rows: criteria(s).map((c) => [c.name, c.what, weightText(c.weight)]),
    },
    { kind: "h1", text: "What your proposal must include" },
    ...[
      "Your response to every requirement above.",
      "The product and edition proposed, and anything from other suppliers.",
      "The implementation partner, and the named individuals with their availability and experience.",
      "An implementation approach and plan, with what you assume we will provide, by role and hours.",
      "Ten-year total cost, broken down by the lines below.",
      "At least three reference sites of similar size and sector, with permission to contact them.",
      "Support arrangements after go-live, and how our data is returned if we leave.",
      "Any change of ownership or control that is planned or under way.",
    ].map((text): Block => ({ kind: "bullet", text })),
    { kind: "h2", text: "Ten-year cost" },
    {
      kind: "table",
      head: ["Cost line", "Tell us", "Ten-year total"],
      widths: [2.2, 4.6, 1.2],
      rows: COST_LINES.map((c) => [c.name, c.ask, ""]),
    },
  );

  return {
    title: `Request for proposal: ${org ? `${org} ERP` : "ERP"}`,
    sub: [org, `Draft as at ${longDate(asOf)}`].filter(Boolean),
    footer: [org, "Request for proposal"].filter(Boolean).join("  ·  "),
    blocks,
  };
}

export function demoDoc(s: Session, asOf = new Date()): Doc {
  const org = orgOf(s);
  const blocks: Block[] = [
    { kind: "h1", text: "For suppliers" },
    {
      kind: "p",
      text: "Show each scenario in the order written, in the product you are proposing, with our data. Say at the time whether what you show is standard, configured, built or another product. Do not replace a step with slides.",
    },
  ];
  chosenDemos(s).forEach((r, i) => {
    const { steps, flows, lanes } = drawable(r.map);
    const order = flowOrder(steps, flows).order;
    const nums = numberSteps(order);
    const lane = new Map(lanes.map((l) => [l.id, l.name]));
    blocks.push({ kind: "h1", text: `Scenario ${i + 1}: ${r.map.name ?? r.name}` });
    if (r.map.whatThisIs) blocks.push({ kind: "p", text: r.map.whatThisIs, keep: true });
    blocks.push({
      kind: "table",
      head: ["No.", "Who", "Show us", "Seen"],
      widths: [0.7, 1.6, 5, 0.8],
      rows: order.map((st) => {
        const show =
          st.kind === "gap"
            ? `${st.title.replace(/[.?]+$/, "")}. We have not settled this: show the options your product gives.`
            : [st.title, st.detail, st.pain && `Problem today, show how you handle it: ${st.pain}`]
                .filter(Boolean)
                .join("\n");
        return [nums.get(st.id) ?? "", lane.get(st.lane) ?? st.lane, show, ""];
      }),
    });
  });
  return {
    title: "Demonstration scripts",
    sub: [org, `Draft as at ${longDate(asOf)}`].filter(Boolean),
    footer: [org, "Demonstration scripts"].filter(Boolean).join("  ·  "),
    blocks,
  };
}

const SUPPLIERS = ["Supplier A", "Supplier B", "Supplier C", "Supplier D"];
const LETTERS = ["C", "D", "E", "F"];
/** The writer puts the column header on row 4, so data starts on row 5. */
const FIRST = 5;

export function selectionBook(
  s: Session,
  asOf = new Date(),
): { sheets: SheetOut[]; readme: Readme } {
  const all = requirements(s);
  const list = included(all);
  const fit = new Map(
    (s.scope.data?.lines ?? []).map((l) => [`scope:${l.id}`, fitLabel[l.fit] ?? l.fit]),
  );
  const crit = criteria(s);
  const last = FIRST + crit.length - 1;
  const total = last + 1;

  const scoring: SheetOut = {
    name: "Scoring matrix",
    about: "Score each supplier 0 to 5 against each criterion. The total is out of 5.",
    widths: [34, 10, 16, 16, 16, 16, 40],
    labelCol: true,
    rows: [
      ["Criterion", "Weight %", ...SUPPLIERS, "Evidence for the scores"],
      ...crit.map((c) => [c.name, c.weight ?? "", "", "", "", "", ""]),
      ["Weighted score", "", "", "", "", "", ""],
    ],
    formulas: Object.fromEntries([
      [`B${total}`, `SUM(B${FIRST}:B${last})`],
      // Blank until every criterion is scored and the weights add to 100.
      ...LETTERS.map((col): [string, string] => [
        `${col}${total}`,
        `IF(AND(COUNT(${col}${FIRST}:${col}${last})=${crit.length},SUM($B$${FIRST}:$B$${last})=100),SUMPRODUCT($B$${FIRST}:$B$${last},${col}${FIRST}:${col}${last})/100,"")`,
      ]),
    ]),
  };

  const demos = chosenDemos(s);
  const costTotal = FIRST + COST_LINES.length;
  const sheets: SheetOut[] = [
    {
      name: "Requirements",
      about: "The register, traced to your maps and files. Keep the trace columns to yourselves.",
      widths: [8, 60, 22, 10, 18, 34, 24, 18, 44, 16, 16, 16, 16],
      rows: [
        [
          "Ref",
          "Requirement",
          "Area",
          "Priority",
          "Where it came from",
          "Process and steps",
          "Cells in your files",
          "First-pass fit",
          "Published obligation",
          ...SUPPLIERS,
        ],
        ...list.map((r) => [
          r.ref,
          r.text,
          r.area,
          priorityLabel[r.priority],
          originLabel[r.origin],
          r.from,
          r.evidence,
          fit.get(r.id) ?? "",
          r.source ? `${r.source.label}: ${r.source.url}` : "",
          "",
          "",
          "",
          "",
        ]),
      ],
    },
    {
      name: "Criteria",
      about: "Agreed and recorded before any supplier sees the requirements.",
      widths: [34, 80, 10],
      labelCol: true,
      rows: [
        ["Criterion", "What it covers", "Weight %"],
        ...crit.map((c) => [c.name, c.what, c.weight ?? ""]),
      ],
    },
    scoring,
    {
      name: "Demo scores",
      about: "Score each scenario 0 to 5 as you watch it.",
      widths: [50, 16, 16, 16, 16, 40],
      labelCol: true,
      rows: [
        ["Scenario", ...SUPPLIERS, "Notes"],
        ...demos.map((r) => [r.map.name ?? r.name, "", "", "", "", ""]),
      ],
    },
    {
      name: "Reference checks",
      about: "Ask organisations of similar size and sector. Find at least two yourself.",
      widths: [70, 28, 28, 28, 28],
      labelCol: true,
      rows: [["Question", ...SUPPLIERS], ...REFERENCE_QUESTIONS.map((q) => [q, "", "", "", ""])],
    },
    {
      name: "Ten-year cost",
      about: "Enter each supplier's ten-year figure for each line, GST treatment the same for all.",
      widths: [36, 70, 16, 16, 16, 16],
      labelCol: true,
      rows: [
        ["Cost line", "What to ask", ...SUPPLIERS],
        ...COST_LINES.map((c) => [c.name, c.ask, "", "", "", ""]),
        ["Ten-year total", "", "", "", "", ""],
      ],
      formulas: Object.fromEntries(
        LETTERS.map((col) => [
          `${col}${costTotal}`,
          `IF(COUNT(${col}${FIRST}:${col}${costTotal - 1})=0,"",SUM(${col}${FIRST}:${col}${costTotal - 1}))`,
        ]),
      ),
    },
  ];

  return {
    sheets,
    readme: {
      title: "Selection evaluation workbook",
      project: orgOf(s),
      summary:
        "For the evaluation panel: the requirements register, the weighted criteria, and blank sheets for scores, reference checks and ten-year cost. Nothing in it rates or recommends a supplier. The panel gives every score.",
      stats: [
        ["Requirements", list.length],
        ["Must haves", list.filter((r) => r.priority === "must").length],
        ["Priority not set", list.filter((r) => !r.priority).length],
        ["Evaluation panel", factOf(s, "panel") || "To be confirmed"],
        ["Criteria weights", weightsSet(s) ? "Set, total 100%" : "Not yet set to 100%"],
      ],
      howTo: [
        "Set the priorities and weights before any supplier sees the requirements, and record who agreed them.",
        "Send suppliers the request for proposal and, to the shortlist, the demonstration scripts. Do not send this workbook.",
        "Score demonstrations on the day, then enter criterion scores with the evidence for each.",
      ],
      notes: [
        "Australian must-haves are a starting list from published guidance, not legal or tax advice. Check which apply to you.",
        "Public and government-owned entities have procurement rules that govern the whole process. Check yours before releasing anything.",
        `Exported ${longDate(asOf)}.`,
      ],
    },
  };
}
