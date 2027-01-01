/** Future state maps: made beside a current map, kept, and never mistaken for one. */
import { beforeEach, expect, test } from "bun:test";

import { sampleSession } from "@/content/sample-project";
import {
  fromToday,
  futureExtras,
  futureInputsNow,
  openSteps,
  ordered,
  saveFutureEdit,
  startFuture,
  toFuture,
  type FutureRaw,
} from "@/lib/import/future-map";
import { decisionKey, designDecisions, futureDecisions, inputText } from "@/lib/import/phase2";
import { drawable } from "@/lib/import/process-map";
import { createScenario } from "@/lib/import/scenarios";
import { getSession, setSession } from "@/lib/import/session";
import { mapBase, stepsCsv, type MapExport } from "@/lib/map-export";
import { fakeAi } from "./ai";

const ID = "pay-supplier";
const raw: FutureRaw = {
  basis: "Typical good practice.",
  whatThisIs: "Runs by itself.",
  lanes: [
    { id: "sup", name: "Supplier", sub: "", kind: "external" },
    { id: "erp", name: "ERP", sub: "", kind: "system" },
  ],
  steps: [
    {
      id: "a",
      lane: "sup",
      kind: "start",
      title: "Send it",
      detail: "",
      doneBy: "",
      tag: "",
      change: "same",
      next: [{ to: "b", label: "" }],
      today: ["Step 1"],
    },
    {
      id: "b",
      lane: "erp",
      kind: "task",
      title: "Pay it",
      detail: "",
      doneBy: "system",
      tag: "ERP",
      change: "changed",
      next: [{ to: "c", label: "" }],
      today: ["2", "3"],
    },
    {
      id: "c",
      lane: "sup",
      kind: "end",
      title: "Paid",
      detail: "",
      doneBy: "",
      tag: "",
      change: "new",
      next: [],
      today: [],
    },
  ],
  stops: [{ steps: ["Step 4"], what: "Checking by hand", why: "It checks itself." }],
  decisions: [
    {
      step: "b",
      question: "who confirms a supplier's bank account",
      recommendation: "Phone them",
      why: "Nobody does",
      confidence: "high",
    },
    { step: "c", question: "Do we pay weekly?", recommendation: "Yes", why: "", confidence: "low" },
  ],
  decide: [{ step: "Walk it", who: "AP", output: "A draft" }],
};

beforeEach(() => setSession({ ...sampleSession(), futures: {}, decisionChoice: {} }));

test("a future map is drawn from good practice and kept beside the current one", async () => {
  const before = structuredClone(getSession().runs);
  const sent = fakeAi({ future: raw });
  expect(await startFuture(ID)).toBe(true);
  expect(sent[0]!.mode).toBe("future");
  expect(sent[0]!.process!.name).toBe("Pay a supplier without an order");
  // The blueprint's own questions go too, so the same choice isn't asked twice.
  expect(sent[0]!.text).toContain("Who confirms a supplier's bank account?");

  const s = getSession();
  const p = s.futures[ID]!;
  expect(p.status).toBe("done");
  expect(p.inputs).toBe(futureInputsNow(ID)!);
  expect(drawable(p.data!.map).flows).toHaveLength(2);
  expect(p.data!.map.steps![0]!.today).toEqual(["1"]);
  expect(s.runs).toEqual(before);
  expect(s.activity!.at(-1)!.text).toContain("future state map for Pay a supplier");
});

test("half a step is not drawn", () => {
  const half = { ...raw, steps: [raw.steps![0]!, { id: "b", lane: "erp" }] } as FutureRaw;
  const f = toFuture(half, { id: ID, name: "x", stream: "y" });
  expect(f.map.steps).toHaveLength(1);
});

test("every current step says what becomes of it", async () => {
  fakeAi({ future: raw });
  await startFuture(ID);
  const s = getSession();
  const { rows, added } = fromToday(s.runs.find((r) => r.id === ID)!.map, s.futures[ID]!.data!);
  expect(rows.find((r) => r.num === "2")!.becomes[0]!.title).toBe("Pay it");
  expect(rows.find((r) => r.num === "4")!.stop!.why).toBe("It checks itself.");
  expect(added.map((a) => a.title)).toEqual(["Paid"]);
});

test("a choice shared with the blueprint is asked once and feeds the plan", async () => {
  fakeAi({ future: raw });
  const count = designDecisions(getSession()).length;
  await startFuture(ID);
  const run = getSession().runs.find((r) => r.id === ID)!;
  expect(designDecisions(getSession())).toHaveLength(count + 1);
  expect(inputText.plan(getSession())).toContain("Do we pay weekly? (recommended: Yes)");

  const [shared, own] = futureDecisions(getSession(), ID);
  expect(shared!.stage).toBe("Pay");
  expect([...openSteps(getSession(), run, getSession().futures[ID]!.data!)]).toEqual(["b", "c"]);

  // Agreeing changes nothing on the drawing; choosing differently does.
  const now = futureInputsNow(ID);
  const choose = (d: typeof shared, c: object) =>
    setSession((cur) => ({
      decisionChoice: { ...cur.decisionChoice, [decisionKey("Procure to pay", d!)]: c as never },
    }));
  choose(shared, { status: "accepted" });
  expect(futureInputsNow(ID)).toBe(now);
  expect([...openSteps(getSession(), run, getSession().futures[ID]!.data!)]).toEqual(["c"]);
  choose(own, { status: "alternative", note: "Every day" });
  expect(futureInputsNow(ID)).not.toBe(now);
});

test("a hand edit keeps the drawing before it, and each scenario has its own", async () => {
  fakeAi({ future: raw });
  await startFuture(ID);
  const map = getSession().futures[ID]!.data!.map;
  saveFutureEdit(ID, {
    ...map,
    steps: map.steps!.map((x) => (x.id === "b" ? { ...x, title: "Pay daily" } : x)),
  });
  expect(getSession().futures[ID]!.history).toHaveLength(1);
  createScenario("Other");
  saveFutureEdit(ID, { ...map, name: "Other" });
  const base = getSession().scenarios!.find((x) => x.name !== "Other")!;
  expect(base.futures![ID]!.data!.map.steps![1]!.title).toBe("Pay daily");
});

test("downloads say which state they are", () => {
  const s = sampleSession();
  const run = s.runs.find((r) => r.id === ID)!;
  const data = s.futures[ID]!.data!;
  const base = {
    svg: null as never,
    organisation: "Northbank",
    files: [],
    preparedAt: "2026-12-31",
  };
  const next: MapExport = {
    ...base,
    map: data.map,
    ...ordered(data.map),
    future: futureExtras(s, run, data),
  };
  expect(mapBase(next)).toContain("future-state-map");
  expect(mapBase({ ...base, map: run.map, ...ordered(run.map) })).toContain("current-state-map");
  expect(stepsCsv(next).split("\n")[0]).toContain("Change from today");
  // The sample places every step people do today.
  expect(fromToday(run.map, data).rows.filter((r) => !r.becomes.length && !r.stop)).toEqual([]);
  expect(drawable(data.map).steps).toHaveLength(15);
});
