/** The selection pack: traced, quiet about suppliers, and filled in only with answers a file really gives. */
import { afterEach, beforeEach, expect, test } from "bun:test";

import { setOwnKey } from "@/lib/allowance";
import { docxFiles } from "@/lib/docx-write";
import type { PartialMap } from "@/lib/import/process-map";
import { demoDoc, rfxDoc, selectionBook, supplierBook } from "@/lib/import/selection-docs";
import {
  criteria,
  exampleWeights,
  markChecked,
  requirements,
  setDetail,
  setPriority,
  setRfx,
  setWeight,
  takeExampleWeights,
  weightsSet,
  weightTotal,
} from "@/lib/import/selection";
import { sampleSession } from "@/content/sample-project";
import { getSession, resetSession, setSession } from "@/lib/import/session";
import {
  confirmAnswer,
  factOf,
  harvest,
  harvestExisting,
  hint,
  known,
  rejectAnswer,
  stillOpen,
  unknowns,
  waiting,
} from "@/lib/import/unknowns";
import { draftCriteria, draftOnOpen, flagFigures, incomplete } from "@/lib/import/criteria";
import { setPartner } from "@/lib/partner";
import { xlsxFiles } from "@/lib/xlsx-write";
import { copy, fakeAi, tallowbrook, type Sent } from "./ai";

const realFetch = globalThis.fetch;

beforeEach(() => {
  resetSession();
  setSession((s) => ({
    intake: { ...s.intake, organisation: "Tallowbrook Council" },
    constraints: { budget: "$1.4m secret" },
    runs: Object.entries(tallowbrook.maps as unknown as Record<string, PartialMap>).map(
      ([id, map]) => ({ id, name: map.name!, covers: "", status: "done" as const, map: copy(map) }),
    ),
    scope: { status: "done", data: copy(tallowbrook.scope) as never },
  }));
});
afterEach(() => {
  setPartner(null);
  setOwnKey(null);
  globalThis.fetch = realFetch;
});

test("every scope requirement traces to steps and to cells in the files", () => {
  const scope = requirements(getSession()).filter((r) => r.origin === "scope");
  expect(scope.length).toBe(tallowbrook.scope.lines.length);
  for (const r of scope) expect(r.from).not.toBe("");
  expect(scope.find((r) => r.id === "scope:purchasing-2")!.evidence).toContain("!");
});

test("refs hold when something is left out, and must-haves follow the maps", () => {
  const before = requirements(getSession());
  setPriority(before[0]!.id, "out");
  const after = requirements(getSession());
  expect(after.map((r) => r.ref)).toEqual(before.map((r) => r.ref));
  const au = (id: string) => after.find((r) => r.id === `au:${id}`)!;
  expect(au("aba").priority).toBe("must");
  expect(au("stp").priority).toBe("out");
  expect(JSON.stringify(rfxDoc(getSession()))).not.toContain(before[0]!.text);
});

test("suppliers don't see the budget, the source cells or our first-pass fit", () => {
  const rfp = JSON.stringify(rfxDoc(getSession()));
  expect(rfp).not.toContain("secret");
  expect(rfp).not.toContain("Interviews!");
  expect(rfp).not.toContain("Needs configuring");
});

test("the workbook only totals the panel's own scores, once weights add to 100", () => {
  ["fit", "demos", "partner", "references", "cost"].forEach((id) => setWeight(id, 18));
  expect(weightsSet(getSession())).toBe(false);
  setWeight("support", 10);
  expect(weightsSet(getSession())).toBe(true);
  const { sheets, readme } = selectionBook(getSession());
  const sheet = xlsxFiles(sheets, readme).find(
    ([p, x]) => p.includes("worksheets/sheet") && String(x).includes("SUMPRODUCT"),
  )![1] as string;
  expect(sheet).toContain('<c r="C11"');
  expect(sheet).toContain("SUMPRODUCT($B$5:$B$10,C5:C10)/100");
});

test("each kind of request asks for what it is for, and leaves the budget out", () => {
  const seen = (["rfi", "rfp", "rft", "rfq"] as const).map((k) => {
    setRfx(k);
    const { sheets } = supplierBook(getSession());
    return {
      doc: JSON.stringify(rfxDoc(getSession())),
      sheets: sheets.map((x) => x.name),
      cells: JSON.stringify(sheets),
    };
  });
  const [rfi, rfp, rft, rfq] = seen as [
    (typeof seen)[0],
    (typeof seen)[0],
    (typeof seen)[0],
    (typeof seen)[0],
  ];
  expect(rfi.doc).toContain("Request for information: Tallowbrook");
  expect(rfi.doc).not.toContain("will be evaluated");
  expect(rfi.sheets).toEqual(["Questions", "Requirements"]);
  expect(rfp.doc).toContain("How proposals will be evaluated");
  expect(rft.doc).toContain("Conditions of tendering");
  expect(rft.doc).not.toContain("proposals");
  expect(rfq.doc).not.toContain("Demonstrations");
  expect(rfq.sheets).toEqual(["Requirements", "Ten-year cost"]);
  for (const x of seen) {
    expect(x.doc + x.cells).not.toContain("secret");
    expect(x.doc + x.cells).not.toContain("Interviews!");
  }
});

test("a partner's pack never names this site", () => {
  setPartner({ firm: "Harbour & Co" });
  const { sheets, readme } = selectionBook(getSession());
  const reply = supplierBook(getSession());
  const text = [
    ...xlsxFiles(reply.sheets, reply.readme),
    ...docxFiles(rfxDoc(getSession())),
    ...docxFiles(demoDoc(getSession())),
    ...xlsxFiles(sheets, readme),
  ]
    .map(([, x]) => (typeof x === "string" ? x : ""))
    .join("");
  expect(text).toContain("Harbour");
  expect(text).not.toMatch(/ezrp|easy resource planning/i);
});

const sheet = (line: string, file = "Bank call.txt") => ({
  file,
  sheet: { name: "Bank call", rows: [["Hello"], [line]] },
});

/** The number the request gave an unknown. */
const idOf = (req: Sent, ask: string) =>
  /^U\d+/.exec(
    (req as Sent & { drawn: string }).drawn.split("\n").find((l) => l.includes(ask)) ?? "",
  )![0];

test("a new file answers an unknown only when it says so, and only once confirmed", async () => {
  setOwnKey("sk-ant-0123456789abcdefghijklmnop");
  const line = "We bank with Westpac and upload the file by hand.";
  const sent = fakeAi({
    unknowns: (req: Sent) => ({
      answers: [
        {
          id: idOf(req, "Which bank"),
          answer: "Westpac.",
          step: "",
          quote: line,
          ref: "Bank call!2",
        },
        {
          id: idOf(req, "legal entities"),
          answer: "Three.",
          step: "",
          quote: "three entities",
          ref: "x",
        },
      ],
    }),
  });
  expect(await harvest([sheet(line)])).toBe(1);
  expect(waiting(getSession()).map((u) => u.id)).toEqual(["fact:bank"]);
  expect(factOf(getSession(), "bank")).toBe("");
  confirmAnswer("fact:bank", "Westpac.");
  expect(JSON.stringify(rfxDoc(getSession()))).toContain("Westpac.");
  // The same file again costs nothing.
  expect(await harvest([sheet(line)])).toBe(0);
  expect(sent.length).toBe(1);
});

test("a rejected answer stays unknown and isn't offered again", async () => {
  setOwnKey("sk-ant-0123456789abcdefghijklmnop");
  const line = "We bank with Westpac.";
  fakeAi({
    unknowns: (req: Sent) => ({
      answers: [
        { id: idOf(req, "Which bank"), answer: "Westpac", step: "", quote: line, ref: "r" },
      ],
    }),
  });
  await harvest([sheet(line)]);
  rejectAnswer("fact:bank");
  expect(stillOpen(getSession()).some((u) => u.id === "fact:bank")).toBe(true);
  await harvest([sheet(line, "Second.txt")]);
  expect(waiting(getSession())).toEqual([]);
});

test("a confirmed answer to a map's question or gap goes onto the map with its source", async () => {
  setOwnKey("sk-ant-0123456789abcdefghijklmnop");
  const s = getSession();
  const gap = unknowns(s).find((u) => u.kind === "gap")!;
  const q = unknowns(s).find((u) => u.kind === "question")!;
  const line = "The records team does it every Friday.";
  fakeAi({
    unknowns: (req: Sent) => {
      const at = (u: { ask: string }) => idOf(req, u.ask.slice(0, 100));
      const hit = { answer: "Records, on Fridays.", quote: line, ref: "Bank call!2" };
      return {
        answers: [
          { id: at(gap), step: "Records team does it weekly", ...hit },
          { id: at(q), step: "", ...hit },
        ],
      };
    },
  });
  expect(await harvest([sheet(line)])).toBe(2);
  confirmAnswer(gap.id, "Records, on Fridays.");
  confirmAnswer(q.id, "Records, on Fridays.");
  const map = (id: string) => getSession().runs.find((r) => r.id === id)!.map;
  const step = map(gap.runId!).steps!.find((x) => x.id === gap.stepId)!;
  expect(step).toMatchObject({ kind: "task", title: "Records team does it weekly" });
  expect(step.sources).toContain("Bank call!2");
  expect(JSON.stringify(map(q.runId!).openQuestions)).toContain("Records, on Fridays.");
  expect(unknowns(getSession()).some((u) => u.id === gap.id || u.id === q.id)).toBe(false);
});

test("example weights fill only what is empty, add to 100, and count only once taken", () => {
  expect(weightTotal(getSession())).toBe(0);
  expect(JSON.stringify(rfxDoc(getSession()))).toContain("To be set");
  for (const set of [0, 1, 33, 47, 99]) {
    setSession({ selection: {} });
    setWeight("cost", set);
    const add = Object.values(exampleWeights(getSession()));
    expect(add.length).toBe(5);
    expect(Math.min(...add)).toBeGreaterThanOrEqual(0);
    takeExampleWeights();
    expect(weightsSet(getSession())).toBe(true);
    expect(criteria(getSession()).find((c) => c.id === "cost")!.weight).toBe(set);
  }
  setSession({ selection: {} });
  setWeight("fit", 100);
  expect(exampleWeights(getSession())).toEqual({});
});

test("what the project already holds fills the box, and is used only once saved", () => {
  const of = (id: string) =>
    known(
      getSession(),
      unknowns(getSession()).find((u) => u.id === id)!,
    );
  expect(of("fact:why")).toBeNull();
  setSession((s) => ({
    constraints: { ...s.constraints, legacy: "Support ends in May" },
    project: { sponsor: "CFO" },
  }));
  expect(of("fact:why")!.answer).toBe("Support ends in May");
  setSession((s) => ({
    intake: {
      ...s.intake,
      more: { "Why now": "Audit findings", "Systems being replaced": "Apollo" },
    },
  }));
  expect(of("fact:why")!.answer).toBe("Audit findings");
  expect(of("fact:history")!.answer).toContain("Apollo");
  expect(of("fact:panel")!.answer).toContain("CFO");
  // Never the budget, and nothing reaches suppliers by itself.
  const all = unknowns(getSession()).map((u) => known(getSession(), u)?.answer);
  expect(JSON.stringify(all)).not.toContain("secret");
  expect(JSON.stringify(rfxDoc(getSession()))).not.toContain("Audit findings");
  confirmAnswer("fact:why", of("fact:why")!.answer);
  expect(JSON.stringify(rfxDoc(getSession()))).toContain("Audit findings");
  for (const u of unknowns(getSession())) expect(hint(u)).not.toBe("");
});

test("files already in the project are checked once, and the sample never is", async () => {
  setOwnKey("sk-ant-0123456789abcdefghijklmnop");
  const sent = fakeAi({ unknowns: { answers: [] } });
  setSession(sampleSession());
  expect(waiting(getSession()).map((u) => u.id)).toEqual(["fact:volumes"]);
  harvestExisting();
  await harvest([]);
  expect(sent.length).toBe(0);
  setSession({ project: { name: "Real" } });
  harvestExisting();
  await harvest([]);
  expect(sent.length).toBe(1);
  harvestExisting();
  await harvest([]);
  expect(sent.length).toBe(1);
});

test("the sample's register is complete: wording, criteria and priority on every line", () => {
  setSession(sampleSession());
  const list = requirements(getSession());
  for (const r of list.filter((x) => x.priority !== "out")) {
    expect(r.accept.length).toBeGreaterThanOrEqual(2);
    expect(r.state).toBe("ready");
    expect(r.priority).not.toBe("");
  }
  // Its figures are the ones its own notes give.
  const notes = JSON.stringify(getSession().workbooks) + " day one, last three statements";
  for (const r of list.filter((x) => x.origin === "scope"))
    for (const x of [r.statement, ...r.accept])
      expect(flagFigures(x, `${notes} ${r.work.join(" ")}`)).toBe(x);
  const { sheets } = supplierBook(getSession());
  expect(sheets[0]!.rows[0]).toContain("Acceptance criteria");
  expect(JSON.stringify(sheets)).not.toContain("To be set");
  expect(JSON.stringify(sheets)).not.toContain("To be agreed");
  expect(JSON.stringify(rfxDoc(getSession()))).toContain("Accepted when:");
});

test("criteria are drafted from the steps, marked as drafts, and invent no figures", async () => {
  setOwnKey("sk-ant-0123456789abcdefghijklmnop");
  const sent = fakeAi({
    criteria: (req: Sent) => ({
      items: [...req.text.matchAll(/^(Q\d+) /gm)].map(([, id]) => ({
        id,
        statement: `The system must do ${id === "Q1" ? "this" : "that"}.`,
        accept: ["It is done within 97 hours.", "A record is kept."],
        priority: "should",
        why: "Removes a problem",
      })),
    }),
  });
  const before = incomplete(requirements(getSession()));
  expect(before.length).toBeGreaterThan(40);
  // More than one credit's worth waits for a person.
  draftOnOpen();
  expect(sent.length).toBe(0);
  const mine = before[0]!;
  setDetail(mine, { statement: "Mine.", accept: ["Mine too."] });
  await draftCriteria();
  expect(sent.length).toBe(Math.ceil((before.length - 1) / 40));
  expect(JSON.stringify(sent)).not.toContain("secret");
  expect(sent[0]!.text).toContain("Problem today");
  const after = requirements(getSession());
  expect(incomplete(after)).toEqual([]);
  expect(after.find((r) => r.id === mine.id)).toMatchObject({ statement: "Mine.", state: "ready" });
  const one = after.find((r) => r.id === before[1]!.id)!;
  expect(one).toMatchObject({ state: "draft", priority: "should" });
  expect(one.accept[0]).toBe("It is done within [97, to agree] hours.");
  setPriority(one.id, "could");
  markChecked([one]);
  expect(requirements(getSession()).find((r) => r.id === one.id)).toMatchObject({
    state: "ready",
    priority: "could",
    accept: one.accept,
  });
  expect(flagFigures("Over $10,000 in four or 4 days [5 to 6]", "over 10000, four days")).toBe(
    "Over $10,000 in four or 4 days [5 to 6]",
  );
});
