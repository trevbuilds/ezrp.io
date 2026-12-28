import { expect, test } from "bun:test";

import { sampleSession } from "@/content/sample-project";
import { CATALOGUE } from "@/content/deliverable-catalogue";
import { deliverablesBook, packContents } from "@/lib/import/books";
import { choose, deliverables, findSignals } from "@/lib/import/deliverables";
import { emptySession, type Session } from "@/lib/import/session";

const sample = () => ({ ...emptySession(), ...sampleSession() }) as Session;

test("every catalogue entry has its own id", () => {
  expect(new Set(CATALOGUE.map((e) => e.id)).size).toBe(CATALOGUE.length);
});

test("the project's own words switch deliverables on, and say which", () => {
  const list = deliverables(sample());
  const parallel = list.find((d) => d.name === "Parallel run plan and acceptance criteria")!;
  expect(parallel.state).toBe("needed");
  expect(parallel.why).toContain("Payroll:");
  expect(list.find((d) => d.name === "Test scenarios traced to requirements")!.state).toBe(
    "needed",
  );
  expect(list.some((d) => d.group === "Your sector: Utilities & Water")).toBe(true);
});

test("what nothing mentions is left out, with the reason", () => {
  const s = emptySession();
  expect(findSignals(s).manufacturing).toBeUndefined();
  const d = deliverables(sample()).find(
    (x) => x.name === "Bill of materials verification and revision control",
  )!;
  expect(d.state).toBe("no");
  expect(d.why).toContain("mentions manufacturing");
});

test("a person's call wins, and clearing it hands the entry back", () => {
  const s = sample();
  const id = deliverables(s).find((d) => d.state === "no")!.id;
  s.deliverables = choose(s.deliverables, id, { state: "needed", owner: "Sam" });
  const d = deliverables(s).find((x) => x.id === id)!;
  expect([d.state, d.suggestedState, d.ownerName]).toEqual(["needed", "no", "Sam"]);
  expect(choose(s.deliverables, id, { state: undefined, owner: "" })).toEqual({});
});

test("the list exports and is in the project pack", () => {
  const s = sample();
  expect(deliverablesBook(s)!.sheets.map((x) => x.name)).toEqual([
    "Needed",
    "Suggested",
    "Not needed",
  ]);
  expect(packContents(s).find((x) => x.what === "Deliverables list")?.ready).toBe(true);
});

test("the areas filter narrows what the project's words switch on", () => {
  const s = sample();
  expect(findSignals(s, (map) => map !== "pay-crew").field).toBeUndefined();
});

test("a passing mention is only suggested", () => {
  const d = deliverables(sample()).find(
    (x) => x.name === "Cost capture design: labour, plant, materials, overhead",
  )!;
  expect(d.state).toBe("suggested");
  expect(d.why).toContain("in passing");
});
