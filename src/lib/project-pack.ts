/**
 * The whole project as one download: every step's files in folders, with a
 * README that says what each one is and who it is for. Built in the browser
 * from the open project, so nothing is sent anywhere to make it.
 */
import { docControl } from "@/lib/import/doc-control";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { Swimlane } from "@/components/Swimlane";
import { benefitReadme, benefitSheets } from "@/lib/import/benefits";
import {
  activityBook,
  caseBook,
  deliverablesBook,
  designBook,
  impactBook,
  packContents,
  paperBook,
  requirementsBook,
  scopeBook,
  statusModel,
  testBook,
} from "@/lib/import/books";
import { registerSheets } from "@/lib/import/change";
import { projectDeck, statusDeck } from "@/lib/import/decks";
import { cleanPlan, dueDates, gateDates, planReadme, planSheets } from "@/lib/import/phase2";
import { futureExtras, futureMaps, openSteps, ordered } from "@/lib/import/future-map";
import { drawable, numberSteps } from "@/lib/import/process-map";
import { scopeDoc } from "@/lib/import/scope-doc";
import { PAPER_KEYS, PAPERS } from "@/lib/import/paper-spec";
import { rfxOf } from "@/lib/import/selection";
import { demoDoc, rfxDoc, selectionBook, supplierBook } from "@/lib/import/selection-docs";
import type { Session } from "@/lib/import/session";
import { flowOrder } from "@/lib/import/swimlane-layout";
import { tasksCsv } from "@/lib/import/task-csv";
import { docxBlob } from "@/lib/docx-write";
import { mapFiles, type MapExport } from "@/lib/map-export";
import { pptxBlob } from "@/lib/pptx-write";
import { projectTitle } from "@/lib/saved-projects";
import { exportStem, longDate, xlsxBlob } from "@/lib/xlsx-write";
import { downloadBlob, zipBlob } from "@/lib/zip-write";
import { exportMark, joined } from "@/lib/partner";

export type PackEntry = {
  /** Folder and file name inside the zip. */
  path: string;
  /** The step it belongs to, as the journey names it. */
  step: "Map" | "Scope" | "Plan" | "Deliver" | "Benefit" | "Project";
  about: string;
  /** Who usually picks this file up. */
  forWho: string;
  data: string | Uint8Array;
};

/** Where future state maps sit in the zip, beside the rest of Scope. */
const FUTURE_DIR = "Future state maps";
const folder = (stream: string) => stream.replace(/[\\/:*?"<>|]+/g, " ").trim();

const bytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer());

/** The swimlane as the site draws it, made off screen for a map that isn't open. */
function drawMap(
  map: MapExport["map"],
  future?: { open: ReadonlySet<string> },
): SVGSVGElement | null {
  const { lanes, steps, flows } = drawable(map);
  if (!steps.length) return null;
  const markup = renderToStaticMarkup(
    createElement(Swimlane, {
      lanes,
      steps,
      flows,
      ...(future ? { future: true, open: future.open } : {}),
    }),
  );
  return new DOMParser().parseFromString(markup, "text/html").querySelector("svg");
}

/** Every file the project can hand over today. Steps not made yet are left out, not faked. */
export async function packEntries(s: Session, asOf = new Date()): Promise<PackEntry[]> {
  const org = s.intake.organisation?.trim() || "";
  const name = s.plan.data?.name || s.scope.data?.title || projectTitle(s);
  const stem = (what: string) => exportStem(org || name, what);
  const out: PackEntry[] = [];

  // 1 Map
  const sources = s.workbooks.map((w) => w.fileName);
  for (const run of s.runs.filter((r) => r.status === "done")) {
    const svg = drawMap(run.map);
    if (!svg) continue;
    const { steps, flows } = drawable(run.map);
    const order = flowOrder(steps, flows).order;
    const m: MapExport = {
      svg,
      map: { ...run.map, name: run.map.name ?? run.name },
      order,
      nums: numberSteps(order),
      organisation: org,
      files: sources,
      preparedAt: run.madeAt ?? s.startedAt ?? asOf.toISOString(),
    };
    const stream = folder(run.map.valueStream || "Other");
    for (const f of await mapFiles(m, true))
      out.push({
        path: `1 Map/${stream}/${f.name}`,
        step: "Map",
        about: f.about,
        forWho: "Process owners and the people in each lane",
        data: f.data,
      });
  }

  // 2 Scope
  const statement = scopeDoc(s, asOf);
  if (statement)
    out.push({
      path: `2 Scope/${stem("scope-statement")}.docx`,
      step: "Scope",
      about:
        "The scope statement in Word: what is in and out, module by module, with open decisions and assumptions.",
      forWho: "Sponsor and steering committee, for sign-off",
      data: await bytes(docxBlob(statement)),
    });
  const scope = scopeBook(s);
  if (scope)
    out.push({
      path: `2 Scope/${stem("scope")}.xlsx`,
      step: "Scope",
      about:
        "The fit-gap register: every scope line, the map step it came from, a first-pass fit, and the gotchas to raise with the vendor.",
      forWho: "Vendor demos and the partner's fit-gap workshops",
      data: await bytes(xlsxBlob(scope.sheets, scope.readme)),
    });
  const design = designBook(s);
  if (design)
    out.push({
      path: `2 Scope/${stem("service-design")}.xlsx`,
      step: "Scope",
      about:
        "Future-state service blueprints, the systems around the ERP and the integration register.",
      forWho: "Solution architect and future-state design workshops",
      data: await bytes(xlsxBlob(design.sheets, design.readme)),
    });

  for (const { run, stream, data, madeAt } of futureMaps(s)) {
    const svg = drawMap(data.map, { open: openSteps(s, run, data) });
    if (!svg) continue;
    const m: MapExport = {
      svg,
      map: data.map,
      ...ordered(data.map),
      organisation: org,
      files: [],
      preparedAt: madeAt ?? asOf.toISOString(),
      future: futureExtras(s, run, data),
    };
    for (const f of await mapFiles(m, true))
      out.push({
        path: `2 Scope/${FUTURE_DIR}/${folder(stream)}/${f.name}`,
        step: "Scope",
        about: f.about,
        forWho: "Process owners and future-state design workshops",
        data: f.data,
      });
  }

  const list = deliverablesBook(s);
  if (list)
    out.push({
      path: `${stem("deliverables")}.xlsx`,
      step: "Project",
      about: "What this programme has to produce, with why, who owns it and when it is due.",
      forWho: "The sponsor and programme manager, before the plan is baselined",
      data: await bytes(xlsxBlob(list.sheets, list.readme)),
    });

  const tests = testBook(s);
  if (tests)
    out.push({
      path: `4 Deliver/${stem("test-scenarios")}.xlsx`,
      step: "Deliver",
      about: "Business acceptance scenarios from the maps and requirements, with a result column.",
      forWho: "The test lead and business testers",
      data: await bytes(xlsxBlob(tests.sheets, tests.readme)),
    });

  const reqs = requirementsBook(s);
  if (reqs)
    out.push({
      path: `2 Scope/${stem("requirements")}.xlsx`,
      step: "Scope",
      about: "Every requirement, who agreed it, and the scope, design and tests that meet it.",
      forWho: "Process owners, the implementer and the test lead",
      data: await bytes(xlsxBlob(reqs.sheets, reqs.readme)),
    });
  for (const k of PAPER_KEYS) {
    // Defects go out with the test results, in the test workbook.
    const book = k === "defects" ? null : paperBook(s, k);
    if (!book) continue;
    const step = PAPERS[k].eyebrow;
    out.push({
      path: `${step === "Deliver" ? "4 Deliver" : "3 Plan"}/${stem(PAPERS[k].file)}.xlsx`,
      step,
      about: PAPERS[k].sub,
      forWho: PAPERS[k].readers,
      data: await bytes(xlsxBlob(book.sheets, book.readme)),
    });
  }
  const money = caseBook(s);
  if (money)
    out.push({
      path: `3 Plan/${stem("business-case")}.xlsx`,
      step: "Plan",
      about: "What the programme costs and gives back, year by year, from amounts you entered.",
      forWho: "The sponsor, finance and the board",
      data: await bytes(xlsxBlob(money.sheets, money.readme)),
    });

  if (s.scope.data) {
    const book = selectionBook(s, asOf);
    const reply = supplierBook(s, asOf);
    out.push(
      {
        path: `2 Scope/Selection pack/${stem(rfxOf(s).file)}.docx`,
        step: "Scope",
        about: `The ${rfxOf(s).name.toLowerCase()}, built from your scope and requirements. Fill in what is still marked to be confirmed.`,
        forWho: "Suppliers, once the panel has approved it",
        data: await bytes(docxBlob(rfxDoc(s, asOf))),
      },
      {
        path: `2 Scope/Selection pack/${stem("supplier-response")}.xlsx`,
        step: "Scope",
        about:
          "The sheet suppliers fill in, so every answer comes back against the same reference.",
        forWho: "Suppliers, with the request",
        data: await bytes(xlsxBlob(reply.sheets, reply.readme)),
      },
      {
        path: `2 Scope/Selection pack/${stem("demo-scripts")}.docx`,
        step: "Scope",
        about:
          "Demonstration scripts built from your maps. They quote your pain points, so read them before sending.",
        forWho: "Shortlisted suppliers",
        data: await bytes(docxBlob(demoDoc(s, asOf))),
      },
      {
        path: `2 Scope/Selection pack/${stem("selection-evaluation")}.xlsx`,
        step: "Scope",
        about:
          "The traced requirements register, weighted criteria and blank scoring, reference and ten-year cost sheets. Not for suppliers.",
        forWho: "The evaluation panel",
        data: await bytes(xlsxBlob(book.sheets, book.readme)),
      },
    );
  }

  // 3 Plan and 4 Deliver
  const plan = cleanPlan(s.plan.data);
  if (plan?.tasks.length) {
    const from = new Date(s.startedAt ?? asOf);
    const gates = gateDates(s.intake.golive, from, s.constraints?.date, s.constraints?.blackout);
    const due = dueDates(plan, gates, from, s.constraints?.blackout);
    out.push(
      {
        path: `3 Plan/${stem("plan")}.xlsx`,
        step: "Plan",
        about:
          "The plan and tracker: every task by gate and workstream with owner, due date and status, plus the risk register.",
        forWho: "Programme and project managers",
        data: await bytes(
          xlsxBlob(planSheets(plan, s.tracker, gates, due), {
            ...planReadme(plan, s.tracker, gates, org || name, "plan"),
            control: docControl(s, "plan"),
          }),
        ),
      },
      {
        path: `3 Plan/${stem("tasks-for-import")}.csv`,
        step: "Plan",
        about:
          "The same tasks as a CSV to import into Jira or another work tracker. Map the columns when the importer asks, and choose yyyy-MM-dd for dates.",
        forWho: "Whoever runs the team's work tracker",
        data: tasksCsv(plan, s.tracker, due),
      },
    );
    const status = statusModel(s, asOf);
    if (status)
      out.push({
        path: `4 Deliver/${stem("status")}.pptx`,
        step: "Deliver",
        about:
          "The status pack in PowerPoint as at today: where each gate stands, what is late, open risks and decisions waiting.",
        forWho: "Steering committee and the weekly status meeting",
        data: await bytes(pptxBlob(statusDeck(status))),
      });
  }

  // The register is agreed in Plan; its readings are added after go-live.
  const benefits = (s.benefits.data?.benefits ?? []).filter((b) => b?.id && b.title);
  if (s.benefits.data && benefits.length) {
    const data = { ...s.benefits.data, benefits };
    out.push({
      path: `3 Plan/${stem("benefits")}.xlsx`,
      step: "Plan",
      about:
        "The benefits register: baseline, target, owner and readings for each benefit, traced back to the pain it fixes.",
      forWho: "Benefit owners and the sponsor",
      data: await bytes(
        xlsxBlob(benefitSheets(data, s.benefitTrack), {
          ...benefitReadme(data, s.benefitTrack, org),
          control: docControl(s),
        }),
      ),
    });
  }

  // Across the project
  if (s.change?.requests?.length || s.change?.baselines?.length)
    out.push({
      path: `${stem("change-register")}.xlsx`,
      step: "Project",
      about: "The baselines agreed and every change request raised against them.",
      forWho: "Change control board",
      data: await bytes(xlsxBlob(registerSheets(s))),
    });
  const impacts = impactBook(s);
  if (impacts)
    out.push({
      path: `${stem("impact-register")}.xlsx`,
      step: "Project",
      about:
        "What new meetings and documents affect in the saved work, each with the words it rests on and what was decided.",
      forWho: "Project manager and the change control board",
      data: await bytes(xlsxBlob(impacts.sheets, impacts.readme)),
    });
  const activity = activityBook(s);
  if (out.length && activity)
    out.push({
      path: `${stem("activity-log")}.xlsx`,
      step: "Project",
      about: "Who did what on this project, and when, as recorded in the browser.",
      forWho: "Programme office",
      data: await bytes(xlsxBlob(activity.sheets, activity.readme)),
    });
  if (out.length)
    out.push({
      path: `${stem("project-pack")}.pptx`,
      step: "Project",
      about:
        "The whole project on slides: how it works today, scope, systems, plan, risks and benefits.",
      forWho: "Anyone who needs the story in one sitting",
      data: await bytes(pptxBlob(projectDeck(s, name, asOf))),
    });
  return out;
}

/** The README at the top of the zip. */
export function packReadme(s: Session, entries: PackEntry[], asOf = new Date()): string {
  const org = s.intake.organisation?.trim() || "";
  const title = s.plan.data?.name || s.scope.data?.title || projectTitle(s);
  const steps = ["Map", "Scope", "Plan", "Deliver", "Benefit", "Project"] as const;
  const missing = packContents(s).filter((c) => !c.ready);
  const lines = [
    `# ${title}: project pack`,
    "",
    joined([org && `**${org}**`, exportMark().madeByMd, longDate(asOf)]),
    "",
    "## Document control",
    "",
    ...[
      ["Scope", docControl(s, "scope", asOf)[0]![1]] as const,
      ["Plan", docControl(s, "plan", asOf)[0]![1]] as const,
      ...docControl(s, undefined, asOf).slice(1),
    ].map(([k, v]) => `- **${k}:** ${v}`),
    "",
    "## What this is",
    "",
    "Everything this project has produced so far, one folder per step. Each Excel file opens on its own README sheet, and each map folder holds the same map as a picture, an editable diagram and tables.",
    "",
    "These are working drafts built from your own notes. Check them with the people who do the work before anyone signs them off.",
    "",
  ];
  // Maps come five files at a time, so they are listed once each rather than file by file.
  const maps = entries.filter((e) => e.step === "Map" && e.path.endsWith(".png"));
  if (maps.length) {
    const folders = [...new Set(maps.map((e) => e.path.split("/").slice(0, 2).join("/")))];
    lines.push(
      "## Map",
      "",
      `${maps.length} current-state map${maps.length === 1 ? "" : "s"}, in a folder per value stream. For process owners and the people in each lane.`,
      "",
      ...folders.map(
        (f) => `- \`${f}/\`: ${maps.filter((e) => e.path.startsWith(`${f}/`)).length} maps`,
      ),
      "",
      "Each map comes as five files with the same name:",
      "",
      "| Ending | What it is |",
      "| --- | --- |",
      "| `.png` | The map as a picture, ready for slides, documents and email. |",
      "| `.svg` | The map as a vector drawing: sharp at any size. |",
      "| `.drawio` | An editable diagram for draw.io (diagrams.net): move and relabel lanes, steps and arrows. |",
      "| `.bpmn` | BPMN 2.0 for process modelling tools. Lanes run across the page. |",
      "| `-steps.xlsx` | Every step, pain point, question, stakeholder and requirement as tables. |",
      "",
    );
  }
  const isFuture = (e: PackEntry) => e.path.startsWith(`2 Scope/${FUTURE_DIR}/`);
  const futures = entries.filter((e) => isFuture(e) && e.path.endsWith(".png"));
  if (futures.length) {
    const folders = [...new Set(futures.map((e) => e.path.split("/").slice(0, 3).join("/")))];
    lines.push(
      "## Future state maps",
      "",
      `${futures.length} future state map${futures.length === 1 ? "" : "s"}, each a good-practice starting point to lay beside the current-state map of the same process. The same five files as above, with the changes from today and the decisions to make in the \`-steps.xlsx\` file.`,
      "",
      ...folders.map((f) => {
        const n = futures.filter((e) => e.path.startsWith(`${f}/`)).length;
        return `- \`${f}/\`: ${n} map${n === 1 ? "" : "s"}`;
      }),
      "",
      "Current-state files start with `current-state-map` after your organisation's name and have green lane headers. Future state files say `future-state-map` and have blue ones.",
      "",
    );
  }
  for (const step of steps) {
    const rows = entries.filter((e) => e.step === step && step !== "Map" && !isFuture(e));
    if (!rows.length) continue;
    lines.push(
      `## ${step === "Project" ? "Across the project" : step}`,
      "",
      "| File | What it is | Who it's for |",
      "| --- | --- | --- |",
      ...rows.map((e) => `| \`${e.path}\` | ${e.about.replace(/\|/g, "\\|")} | ${e.forWho} |`),
      "",
    );
  }
  if (missing.length)
    lines.push(
      "## Not in this pack yet",
      "",
      ...missing.map((m) => `- ${m.what}: not made yet (${m.step}).`),
      "",
      "Make them in the project, then download the pack again.",
      "",
    );
  lines.push(
    "## Before you rely on it",
    "",
    "- Maps show how the work happens today, from your notes. Where the notes were silent the map shows a gap, not a guess.",
    "- Fit, gotchas and future-state rows are general good practice, not a vendor's answer. Confirm them in demos and workshops.",
    "- Dates are worked back from your go-live. Change them in the project and download again, so every file stays in step.",
    "",
  );
  return lines.join("\n");
}

/** The zip and what to call it, or null when there is nothing to put in it. */
export async function projectPackBlob(
  s: Session,
): Promise<{ fileName: string; blob: Blob; files: number } | null> {
  const entries = await packEntries(s);
  if (!entries.length) return null;
  const org = s.intake.organisation?.trim() || "";
  const base = exportStem(org || projectTitle(s), "project");
  return {
    fileName: `${base}.zip`,
    blob: zipBlob([
      [`${base}/README.md`, packReadme(s, entries)],
      ...entries.map((e): [string, string | Uint8Array] => [`${base}/${e.path}`, e.data]),
    ]),
    files: entries.length,
  };
}

/** Builds the zip and downloads it. Returns how many files went in. */
export async function downloadProjectPack(s: Session): Promise<number> {
  const pack = await projectPackBlob(s);
  if (!pack) return 0;
  downloadBlob(pack.fileName, pack.blob);
  return pack.files;
}
