import { beforeEach, expect, test } from "bun:test";

import { sampleSession } from "@/content/sample-project";
import { caseBook, packContents, paperBook, requirementsBook, testBook } from "@/lib/import/books";
import { caseLines, caseSums, setCase, setCaseLine } from "@/lib/import/business-case";
import {
  DRAFTED_PAPERS,
  PAPER_KEYS,
  PAPERS,
  paperJsonSchema,
  paperTask,
} from "@/lib/import/paper-spec";
import {
  addRow,
  agreeRows,
  bringInFromMaps,
  clashes,
  fromMaps,
  goCall,
  paperOf,
  rowsOf,
  setRow,
  startPaper,
  takeOut,
  val,
} from "@/lib/import/papers";
import {
  decisionKey,
  designDecisions,
  digestSettled,
  inputText,
  orderClashes,
  type Plan,
} from "@/lib/import/phase2";
import { agreeRequirements, tracedRequirements } from "@/lib/import/requirements";
import { createScenario, switchScenario } from "@/lib/import/scenarios";
import { addOwn, setDetail, setPriority } from "@/lib/import/selection";
import { emptySession, getSession, resetSession, setSession, settle } from "@/lib/import/session";
import { applyEdits, stepContext } from "@/lib/import/step-chat";
import { cleanEdits } from "@/lib/import/step-chat-spec";
import {
  defectsFor,
  latest,
  recordRun,
  signOff,
  signOffStale,
  testTally,
} from "@/lib/import/testing";
import { fakeAi } from "./ai";

beforeEach(() => {
  resetSession();
  setSession({ ...sampleSession(), futures: {}, decisionChoice: {}, selection: {} });
});

const access = () => ({
  duties: [
    { id: "DU-01", name: "Create a supplier", area: "Payables", today: "AP", map: "", steps: [] },
    { id: "DU-02", name: "Release a payment", area: "Payables", today: "AP", map: "", steps: [] },
  ],
  roles: [
    { id: "RO-01", name: "AP officer", who: "AP", duties: ["DU-01", "DU-02"], sees: "", why: "" },
    { id: "RO-02", name: "Treasurer", who: "Treasury", duties: ["DU-02"], sees: "", why: "" },
    { id: "RO-03", name: "Supplier admin", who: "AP", duties: ["DU-01"], sees: "", why: "" },
  ],
  conflicts: [
    {
      id: "CF-01",
      risk: "Pays a false supplier",
      pair: ["DU-01", "DU-02"],
      level: "high",
      control: "",
    },
  ],
  limits: [],
});

test("nothing settled leaves what each step is made from as it was", () => {
  setSession({ selection: {}, decisionChoice: {}, futures: {} });
  expect(digestSettled(getSession())).toBe("");
});

test("a made decision and a changed requirement reach scope, data and tests", () => {
  const { stream, d } = designDecisions(getSession())[0]!;
  setSession({ decisionChoice: { [decisionKey(stream, d)]: "Use the standard way" } as never });
  addOwn("Suppliers can see their own payments");
  for (const k of ["scope", "connects", "registers", "tests"] as const) {
    const text = inputText[k](getSession());
    expect(text).toContain(d.question);
    expect(text).toContain("Suppliers can see their own payments");
  }
});

test("a requirement agreed in one wording shows as changed in another", () => {
  const r = tracedRequirements(getSession())[0]!;
  agreeRequirements([r], "Priya");
  const now = () => tracedRequirements(getSession()).find((x) => x.id === r.id)!;
  expect(now().status).toBe("agreed");
  setDetail(r, { statement: "Something else" });
  expect(now().status).toBe("changed");
  setPriority(r.id, "out");
  expect(now().status).toBe("out");
  expect(requirementsBook(getSession())!.sheets[0]!.rows.length).toBeGreaterThan(2);
});

test("every drafted document has a request and a schema covering only what the AI writes", () => {
  expect(DRAFTED_PAPERS).toEqual(["access", "config", "people", "cutover"]);
  for (const k of DRAFTED_PAPERS) {
    const schema = JSON.stringify(paperJsonSchema(k));
    for (const t of PAPERS[k].tables)
      for (const f of t.fields)
        if (!f.ask)
          expect(
            schema.includes(`"${f.key}":{`) &&
              !t.fields.some((x) => x.ask && x.key === f.key) &&
              PAPERS[k].tables.every((u) => !u.fields.some((x) => x.ask && x.key === f.key)),
          ).toBe(false);
    expect(paperTask(k).length).toBeGreaterThan(500);
  }
  const named = PAPER_KEYS.flatMap((k) => PAPERS[k].tables);
  for (const t of named) expect(t.fields.some((f) => f.key === t.title)).toBe(true);
});

test("making a document again keeps what people agreed, added, took out and filled in", async () => {
  const sent = fakeAi({ paper: access() });
  expect(await startPaper("access")).toBe(true);
  expect(sent[0]!.stream).toBe("access");
  agreeRows("access", "duties", ["DU-01"], "Priya");
  const own = addRow("access", "duties", { name: "Count stock" });
  setRow("access", "roles", "RO-02", { people: ["Sam"] });
  takeOut("access", "roles", "RO-03");
  const again = access();
  again.duties[0]!.name = "Create a supplier";
  again.duties[0]!.today = "Someone else";
  again.roles[1]!.sees = "Everything in its area";
  fakeAi({ paper: again });
  await startPaper("access");
  const d = paperOf(getSession(), "access").data;
  expect(val(rowsOf(d, "duties")[0]!, "today")).toBe("AP");
  expect(rowsOf(d, "duties").map((r) => r.id)).toContain(own);
  const treasurer = rowsOf(d, "roles").find((r) => r.id === "RO-02")!;
  expect(treasurer["people"]).toEqual(["Sam"]);
  expect(val(treasurer, "sees")).toBe("Everything in its area");
  expect(rowsOf(d, "roles").map((r) => r.id)).not.toContain("RO-03");
  expect(paperOf(getSession(), "access").history?.length).toBe(1);
});

test("clashes are found in one role and in one person across roles", async () => {
  fakeAi({ paper: access() });
  await startPaper("access");
  const now = () => clashes(paperOf(getSession(), "access").data);
  expect(now().map((c) => c.who)).toEqual(["AP officer"]);
  setRow("access", "roles", "RO-02", { people: ["Sam"] });
  setRow("access", "roles", "RO-03", { people: ["sam "] });
  expect(now().map((c) => [c.kind, c.who])).toEqual([
    ["role", "AP officer"],
    ["person", "Sam"],
  ]);
  expect(paperBook(getSession(), "access")!.sheets.at(-1)!.name).toBe("Clashes to settle");
});

test("rewording an agreed row reopens it, a note doesn't", async () => {
  fakeAi({ paper: access() });
  await startPaper("access");
  agreeRows("access", "duties", ["DU-01", "DU-02"], "Priya");
  setRow("access", "duties", "DU-01", { notes: "Check" });
  setRow("access", "duties", "DU-02", { name: "Release payments" });
  const [a, b] = rowsOf(paperOf(getSession(), "access").data, "duties");
  expect(a!.agreed?.by).toBe("Priya");
  expect(b!.agreed).toBeUndefined();
});

test("a failed test opens one defect and passing again closes it", () => {
  const t = { id: "T-01", title: "Pay an invoice" };
  recordRun(t, { result: "fail", by: "Sam", notes: "No bank file" });
  recordRun(t, { result: "fail", by: "Sam", notes: "Still none" });
  expect(defectsFor(getSession(), "T-01").length).toBe(1);
  recordRun(t, { result: "pass", by: "Sam", notes: "" });
  expect(defectsFor(getSession(), "T-01").length).toBe(0);
  expect(latest(getSession(), "T-01")!.defect).toBe("DF-01");
  const list = [{ ...t, map: "", kind: "end-to-end", priority: "high" }] as never;
  setSession({ tests: { status: "done", data: { scenarios: list } } });
  const tally = testTally(getSession(), list);
  signOff("", "From the scope", "Priya", tally);
  expect(signOffStale(getSession().testing!.signoff![""]!, tally)).toBe(false);
  recordRun(t, { result: "fail", by: "Sam", notes: "" });
  expect(signOffStale(getSession().testing!.signoff![""]!, testTally(getSession(), list))).toBe(
    true,
  );
  expect(testBook(getSession())!.sheets.map((x) => x.name)).toEqual([
    "Test scenarios",
    "Results",
    "Defects",
    "Sign-off",
  ]);
});

test("a go or no-go says what would stop it", () => {
  addRow("cutover", "criteria", { what: "Pay run agreed", weight: "stop", state: "not-met" });
  addRow("cutover", "criteria", { what: "Guides printed", weight: "waive", state: "not-met" });
  addRow("cutover", "criteria", { what: "Access given", weight: "stop" });
  const c = goCall(paperOf(getSession(), "cutover").data);
  expect(c.stoppers.map((r) => val(r, "what"))).toEqual(["Pay run agreed"]);
  expect(c.open.length).toBe(1);
});

test("questions and assumptions come in from the maps once", () => {
  const n = fromMaps(getSession()).length;
  expect(n).toBeGreaterThan(0);
  expect(bringInFromMaps()).toBe(n);
  expect(bringInFromMaps()).toBe(0);
});

test("the business case adds up only what people entered", () => {
  expect(caseBook(getSession())).toBeNull();
  const line = (id: string) => caseLines(getSession()).find((l) => l.id === id)!;
  setCase({ years: 3, contingency: 10, discount: 0 });
  setCaseLine(line("partner"), { once: 100_000 });
  setCaseLine(line("licence"), { yearly: 10_000 });
  setCaseLine(line("stops"), { yearly: 120_000, sure: 50 });
  const c = caseSums(getSession());
  expect(c.cost).toBe(140_000);
  expect(c.benefit).toBe(180_000);
  expect(c.net).toBe(40_000);
  expect(c.npv).toBe(40_000);
  expect(c.payback).toBeCloseTo(2.2);
  expect(c.missing.length).toBe(caseLines(getSession()).length - 3);
  expect(caseBook(getSession())!.readme.notes!.join(" ")).toContain("No amount yet for");
});

test("tasks due before what they wait for are flagged, and so are loops", () => {
  const plan = {
    name: "",
    risks: [],
    tasks: [
      { id: "T1", after: ["T2"] },
      { id: "T2" },
      { id: "T3", after: ["T4"] },
      { id: "T4", after: ["T3"] },
    ],
  } as unknown as Plan;
  const due: Record<string, string> = { T1: "2027-01-01", T2: "2027-02-01", T3: "", T4: "" };
  const found = orderClashes(plan, { tasks: {}, risks: {} }, (id) => due[id]!);
  expect(found.map((c) => [c.task.id, c.why])).toEqual([
    ["T1", "dates"],
    ["T3", "loop"],
    ["T4", "loop"],
  ]);
});

test("the chat can change a row, and only with values the field takes", async () => {
  fakeAi({ paper: access() });
  await startPaper("access");
  const { text, ids } = stepContext("access", getSession());
  expect(text).toContain("RO-01");
  const edits = cleanEdits(
    "access",
    [
      {
        op: "set",
        kind: "access_conflicts",
        id: "CF-01",
        fields: [{ name: "level", value: "low" }],
      },
      {
        op: "set",
        kind: "access_conflicts",
        id: "CF-01",
        fields: [{ name: "level", value: "huge" }],
      },
      {
        op: "set",
        kind: "access_roles",
        id: "RO-01",
        fields: [{ name: "duties", value: "DU-01, DU-99" }],
      },
      { op: "set", kind: "access_roles", id: "RO-77", fields: [{ name: "name", value: "x" }] },
    ],
    new Set(ids),
  );
  expect(edits.length).toBe(2);
  applyEdits("access", edits);
  const d = paperOf(getSession(), "access").data;
  expect(val(rowsOf(d, "conflicts")[0]!, "level")).toBe("low");
  expect(rowsOf(d, "roles")[0]!["duties"]).toEqual(["DU-01"]);
  expect(paperOf(getSession(), "access").history?.length).toBe(1);
});

test("documents, results and amounts belong to their scenario and survive a reload", () => {
  addRow("issues", "issues", { what: "Bank format" });
  setCase({ years: 7 });
  const first = getSession().activeScenarioId!;
  createScenario("Blank", "blank" as never);
  setCase({ years: 3 });
  switchScenario(first);
  expect(getSession().bizCase!.years).toBe(7);
  const back = settle({ ...emptySession(), ...JSON.parse(JSON.stringify(getSession())) });
  expect(rowsOf(paperOf(back, "issues").data, "issues").length).toBe(1);
  expect(packContents(getSession()).find((x) => x.what === PAPERS.issues.title)?.ready).toBe(true);
});
