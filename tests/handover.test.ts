/**
 * What a project hands over: maps that open in other drawing tools, tasks a
 * work tracker imports, the gotchas, and the README at the top of the pack.
 */
import { expect, test } from "bun:test";

import { designBook, gotchasBook, packContents, scopeBook, statusModel } from "@/lib/import/books";
import { readBpmn, readDrawio } from "@/lib/import/diagram";
import {
  buildPlan,
  cleanPlan,
  dueDates,
  gateDates,
  startScope,
  statusOf,
} from "@/lib/import/phase2";
import { drawable, type PartialMap } from "@/lib/import/process-map";
import { startMaps, startOutline } from "@/lib/import/run";
import { getSession, setSession } from "@/lib/import/session";
import { TASK_CSV_HEAD, taskRows, tasksCsv } from "@/lib/import/task-csv";
import { setOwnKey } from "@/lib/allowance";
import { mapBpmn, mapDrawio } from "@/lib/map-diagram";
import { packReadme, type PackEntry } from "@/lib/project-pack";
import { fakeAi, files, tallowbrook } from "./ai";

const maps = Object.values(tallowbrook.maps) as unknown as PartialMap[];
const count = (rows: string[][], kind: string) => rows.filter((r) => r[0]!.startsWith(kind)).length;

test("every map survives a trip through draw.io: lanes, steps and arrows", async () => {
  for (const map of maps) {
    const { lanes, steps, flows } = drawable(map);
    const [sheet] = await readDrawio(mapDrawio(map));
    // The pool that holds the lanes reads back as one more lane.
    expect(count(sheet!.rows, "Lane:")).toBe(lanes.length + 1);
    expect(count(sheet!.rows, "Step:")).toBe(steps.length);
    expect(count(sheet!.rows, "Arrow:")).toBe(flows.length);
  }
});

test("every map survives a trip through BPMN, with each step in its lane", () => {
  for (const map of maps) {
    const { lanes, steps, flows } = drawable(map);
    const xml = mapBpmn(map);
    const [sheet] = readBpmn(xml);
    expect(count(sheet!.rows, "Lane:")).toBe(lanes.length);
    expect(count(sheet!.rows, "Step:")).toBe(steps.length);
    expect(count(sheet!.rows, "Arrow:")).toBe(flows.length);
    expect(
      sheet!.rows.filter((r) => r[0]!.startsWith("Step:") && !r[0]!.includes("lane:")),
    ).toEqual([]);
    // One shape or edge drawn for every lane, step and arrow, plus the pool.
    expect(xml.match(/<bpmndi:BPMN(Shape|Edge) /g)).toHaveLength(
      1 + lanes.length + steps.length + flows.length,
    );
  }
});

test("text from the notes can't break the diagram files", async () => {
  const map: PartialMap = {
    name: 'R&D "spend" <draft>',
    lanes: [{ id: "a b/c", name: "AP & <Finance>", sub: "", kind: "role" }],
    steps: [
      {
        id: "1",
        lane: "a b/c",
        kind: "task",
        title: 'Check <b>"PO"</b> & amount',
        detail: "x < y",
        doneBy: "person",
        tag: "",
        pain: "",
        severity: "",
        sources: [],
        next: [{ to: "2", label: "if > $50" }],
      },
      {
        id: "2",
        lane: "a b/c",
        kind: "end",
        title: "Done",
        detail: "",
        doneBy: "",
        tag: "",
        pain: "",
        severity: "",
        sources: [],
      },
    ],
  };
  const [d] = await readDrawio(mapDrawio(map));
  // What was typed comes back as typed, not read as markup.
  expect(d!.rows.join("\n")).toContain('Lane: R&D "spend" <draft>');
  expect(d!.rows.join("\n")).toContain('Step: 1. Check <b>"PO"</b> & amount x < y');
  const xml = mapBpmn(map);
  expect(xml).toContain('name="1. Check &lt;b&gt;&quot;PO&quot;&lt;/b&gt; &amp; amount"');
  expect(xml).toMatch(/<lane id="Lane_a_b_c"/);
  expect(readBpmn(xml)[0]!.rows.join("\n")).toContain("if > $50");
});

test("a finished project hands over its gotchas, tasks and status", async () => {
  fakeAi();
  setOwnKey("sk-ant-test_key_only_000000000000000");
  setSession({ workbooks: files() });
  await startOutline();
  await startMaps();
  expect(
    packContents(getSession())
      .filter((c) => c.ready)
      .map((c) => c.what),
  ).toEqual(["Current-state maps", "Requirements", "Deliverables list", "Activity log"]);
  await startScope();
  await buildPlan();
  const s = getSession();

  // Gotchas: one row each, in the scope workbook too, and a left-out one says so.
  const all = s.gotchas.data!.gotchas;
  setSession({ leftOut: [all[0]!.id] });
  const book = gotchasBook(getSession())!;
  expect(book.sheets[0]!.rows).toHaveLength(all.length + 1);
  expect(book.sheets[0]!.rows[1]![7]).toBe("Left out");
  // Making the gotchas checked their sources too, and each row says how that went.
  expect(book.sheets[0]!.rows[0]!.slice(7)).toEqual([
    "In the plan as",
    "Source status",
    "Source",
    "What it says",
    "Checked on",
    "Suggested search",
  ]);
  expect(book.sheets[0]!.rows.slice(1, 4).map((r) => r.slice(8, 12))).toEqual([
    ["Found", "https://learn.microsoft.com/made-up/0", "What the made-up page says.", "2026-12-27"],
    [
      "Related",
      "https://learn.microsoft.com/made-up/1",
      "What the made-up page says.",
      "2026-12-27",
    ],
    ["None found", "", "", "2026-12-27"],
  ]);
  expect(book.readme.stats).toContainEqual(["Left out", 1]);
  expect(scopeBook(getSession())!.sheets.map((x) => x.name)).toEqual([
    "Scope lines",
    "Modules",
    "Outside the programme",
    "Gotchas",
    "Actions and comments log",
  ]);
  expect(designBook(getSession())!.sheets.map((x) => x.name)).toContain("Integrations");

  // Tasks: every task once, with a date a tracker can read and the plan's own key.
  const plan = cleanPlan(s.plan.data)!;
  const from = new Date(s.startedAt!);
  const due = dueDates(plan, gateDates(s.intake.golive, from, s.constraints?.date), from);
  const rows = taskRows(plan, s.tracker, due);
  expect(rows).toHaveLength(plan.tasks.length);
  expect(rows.every((r) => r.length === TASK_CSV_HEAD.length)).toBe(true);
  expect(rows.every((r) => /^\d{4}-\d{2}-\d{2}$/.test(r[5]!))).toBe(true);
  expect(new Set(rows.map((r) => r[11])).size).toBe(plan.tasks.length);
  const csv = tasksCsv(plan, s.tracker, due);
  expect(csv.startsWith("\ufeffSummary,Issue Type,")).toBe(true);
  // A title with a comma stays one cell.
  const withComma = plan.tasks.find((t) => t.title.includes(","))!;
  expect(csv).toContain(`"${withComma.title}",Task,`);

  // Status: counts what the tracker holds.
  const status = statusModel(getSession())!;
  expect(status.allDone).toBe(
    plan.tasks.filter((t) => statusOf(s.tracker, t.id) === "Done").length,
  );
  expect(status.gateTotal).toBe(plan.tasks.filter((t) => t.gate === status.here).length);
  expect(status.plan.tasks).toHaveLength(plan.tasks.length);
  expect(
    packContents(getSession())
      .filter((c) => !c.ready)
      .map((c) => c.what),
  ).toEqual([
    "Future state maps",
    "Test scenarios",
    "Roles and access",
    "Configuration",
    "Training and change",
    "Cutover and support",
    "Issues and assumptions",
    "Business case",
    "Benefits register",
    "Change register",
  ]);
});

test("the pack's README lists maps once each and says what is still to make", () => {
  const entry = (path: string, step: PackEntry["step"]): PackEntry => ({
    path,
    step,
    about: "About | this",
    forWho: "Someone",
    data: "",
  });
  const readme = packReadme(getSession(), [
    entry("1 Map/Procure to pay/a.png", "Map"),
    entry("1 Map/Procure to pay/a.svg", "Map"),
    entry("1 Map/Record to report/b.png", "Map"),
    entry("2 Scope/scope.xlsx", "Scope"),
  ]);
  expect(readme).toContain("2 current-state maps");
  expect(readme).toContain("- `1 Map/Procure to pay/`: 1 maps");
  expect(readme).not.toContain("a.svg");
  expect(readme).toContain("| `2 Scope/scope.xlsx` | About \\| this | Someone |");
  expect(readme).toContain("- Benefits register: not made yet (Benefit).");
});

test("exports say whether they are a draft or the agreed baseline", async () => {
  const { docControl } = await import("../src/lib/import/doc-control");
  const { readmeMarkdown } = await import("../src/lib/xlsx-write");
  const s = getSession();
  const draft = docControl(s, "scope");
  expect(draft[0]![1]).toStartWith("Draft.");
  expect(draft.map((r) => r[0])).toEqual(["Status", "Version", "Issued", "Sponsor", "Made from"]);
  const md = readmeMarkdown(
    { title: "T", project: "P", summary: "S", howTo: [], control: draft },
    [],
  );
  expect(md).toContain("## Document control");
  expect(md.indexOf("## Document control")).toBeLessThan(md.indexOf("## What this is"));
});
