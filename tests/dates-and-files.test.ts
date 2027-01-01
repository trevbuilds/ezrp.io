import { expect, test } from "bun:test";

import { goLive, monthsSince } from "@/lib/import/benefits";
import {
  baselineOf,
  diffScope,
  revertToBaseline,
  scopeSnapshot,
  setBaseline,
} from "@/lib/import/change";
import { benefitsText } from "@/lib/import/benefits";
import {
  digestMaps,
  dueDates,
  gateDates,
  mapsForAi,
  setTask,
  toIso,
  type Plan,
} from "@/lib/import/phase2";
import type { PartialMap } from "@/lib/import/process-map";
import { getSession, setSession, type MapRun } from "@/lib/import/session";
import { statedDate } from "@/lib/import/stated-date";
import { programmeRag, type StatusReportModel } from "@/lib/import/status-report";
import { readXlsx } from "@/lib/import/workbook";
import { layerSheets } from "@/lib/map-export";
import { stepNumbers } from "@/lib/import/phase2";
import { zipStored } from "@/lib/zip-write";
import { copy, tallowbrook } from "./ai";

const maps = tallowbrook.maps as unknown as Record<string, PartialMap>;
const runs = (): MapRun[] =>
  Object.entries(maps).map(([id, map]) => ({
    id,
    name: map.name!,
    covers: "",
    status: "done",
    map: copy(map),
  }));
const plan = () => copy(tallowbrook.plan) as unknown as Plan;

test("dates are the day it is here, not in London", () => {
  expect(process.env.TZ).toBe("Australia/Melbourne");
  const gates = gateDates("", new Date("2027-01-10T09:00:00"), "2027-10-31");
  expect(toIso(gates[3]!)).toBe("2027-10-31");
});

test("nothing is due on a weekend", () => {
  const from = new Date("2027-01-10T09:00:00");
  const due = dueDates(plan(), gateDates("6 to 12 months", from), from);
  expect([...due.values()].filter((d) => d.getDay() === 0 || d.getDay() === 6)).toEqual([]);
});

test.each([
  ["Go-live wanted before the end of October 2027", "2027-10-31"],
  ["live by 1 July 2027", "2027-07-01"],
  ["cutover on the 3rd of May, 2028", "2028-05-03"],
  ["Go-live Feb 14, 2028", "2028-02-14"],
  ["go live 30/06/2027", "2027-06-30"],
  ["end of Feb 2028", "2028-02-29"],
  ["some time in 2027", null],
  ["October 2027 or later", null],
  ["31 February 2027", null],
])("reads a go-live date from %p", (text, day) => expect(statedDate(text)).toBe(day));

test("a project with no fixed date does reach go-live", () => {
  setSession((s) => ({
    startedAt: "2026-01-05T00:00:00Z",
    intake: { ...s.intake, golive: "Within 6 months" },
  }));
  const live = goLive(getSession());
  expect(live.getFullYear()).toBe(2026);
  expect(monthsSince(live, new Date("2026-10-05"))).toBeGreaterThan(0);
});

test("a styled empty row doesn't shift the references after it", async () => {
  const cell = (r: string, v: string) => `<c r="${r}" t="inlineStr"><is><t>${v}</t></is></c>`;
  const enc = new TextEncoder();
  const book = zipStored(
    Object.entries({
      "xl/workbook.xml": `<workbook><sheets><sheet name="Notes" sheetId="1" r:id="rId1"/></sheets></workbook>`,
      "xl/_rels/workbook.xml.rels": `<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>`,
      "xl/worksheets/sheet1.xml": `<worksheet><sheetData><row r="1">${cell("A1", "Head")}</row><row r="2" ht="8" customHeight="1"/><row r="3">${cell("A3", "Third")}</row></sheetData></worksheet>`,
    }).map(([n, c]) => [n, enc.encode(c)]),
  );
  const [sheet] = await readXlsx(book);
  expect(sheet!.rows[0]).toEqual(["Head"]);
  expect(sheet!.rows[1]).toEqual([]);
  expect(sheet!.rows[2]).toEqual(["Third"]);
});

test("a big programme still fits in one request, with every step in it", () => {
  const many = Array.from({ length: 5 }, (_, i) =>
    runs().map((r) => ({ ...r, id: `${r.id}-${i}` })),
  ).flat();
  expect(digestMaps(many).length).toBeGreaterThan(300_000);
  const text = mapsForAi(many);
  expect(text.length).toBeLessThanOrEqual(260_000);
  const steps = (t: string) => t.match(/^ {2}(Step \d+|G\d+) /gm)!.length;
  expect(steps(text)).toBe(steps(digestMaps(many)));
});

test("requirements name the step people see, not its hidden id", () => {
  const text = mapsForAi(runs());
  expect(text).toMatch(/\(from Step \d+\)/);
  expect(text).not.toMatch(/\(from s\d+\)/);
});

test("a module left out leaves scope, benefits and the baseline together", () => {
  setSession({
    runs: runs(),
    scope: { status: "done", data: copy(tallowbrook.scope) as never },
  });
  expect(setBaseline("scope", "Sam", "First")).toBeNull();
  const gone = tallowbrook.scope.modules[0]!;
  setSession({ modulesOut: [gone.id] });
  const line = tallowbrook.scope.lines.find((l) => l.module === gone.id)!;
  expect(benefitsText(getSession())).not.toContain(`[${line.id}]`);
  const base = baselineOf(getSession(), "scope")!.scope!;
  expect(diffScope(base, scopeSnapshot(getSession())!)).toContainEqual({
    area: "scope",
    kind: "changed",
    what: "Module",
    text: gone.name,
    from: "in scope",
    to: "left out",
  });
  revertToBaseline("scope");
  expect(getSession().modulesOut).toEqual([]);
});

test("putting the plan baseline back leaves dates free to move with go-live", () => {
  setSession({
    runs: runs(),
    startedAt: "2026-12-01T00:00:00Z",
    plan: { status: "done", data: plan() },
  });
  const [a, b] = plan().tasks;
  setTask(a!.id, { due: "2027-02-01" });
  expect(setBaseline("plan", "Sam", "First")).toBeNull();
  setTask(a!.id, { due: "2027-03-01" });
  setTask(b!.id, { due: "2027-03-01" });
  revertToBaseline("plan");
  const { tasks } = getSession().tracker;
  expect(tasks[a!.id]?.due).toBe("2027-02-01");
  expect(tasks[b!.id]?.due).toBeUndefined();
  expect(tasks[plan().tasks[5]!.id]?.due).toBeUndefined();
});

test("a plan made today isn't red just for having high risks on it", () => {
  const p = plan();
  const model = (over: Partial<StatusReportModel>): StatusReportModel => ({
    name: "",
    organisation: "",
    vendor: "",
    asOf: new Date("2027-01-10T09:00:00"),
    gates: [],
    here: 1,
    plan: p,
    tracker: { tasks: {}, risks: {} },
    brief: {} as never,
    dueOf: () => "2027-02-01",
    allDone: 0,
    gateDone: 0,
    gateTotal: 0,
    openRisks: p.risks,
    highRisks: 3,
    noOwnerRisks: 3,
    openDecisions: [],
    overdueDecisions: 0,
    ...over,
  });
  expect(programmeRag(model({}))).toBe("amber");
  expect(programmeRag(model({ here: 2 }))).toBe("red");
  expect(programmeRag(model({ overdueDecisions: 1 }))).toBe("red");
  expect(programmeRag(model({ dueOf: () => "2027-01-01" }))).toBe("red");
});

test("a map's workbook carries the answers and requirements, not only the steps", () => {
  const map = copy(maps["receiving"]!);
  map.openQuestions = [{ text: "Who signs?", answer: "The supervisor", status: "answered" }];
  const sheets = layerSheets({ map, nums: stepNumbers(map) });
  const names = sheets.map((s) => s.name);
  expect(names).toContain("Pain points");
  expect(names).toContain("Requirements");
  expect(sheets.find((s) => s.name === "Questions")!.rows[1]).toEqual([
    "Who signs?",
    "The supervisor",
    "",
    "Answered",
    "People and handovers",
  ]);
  expect(names).not.toContain("Assumptions");
});
