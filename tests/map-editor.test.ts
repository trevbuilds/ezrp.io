/** The map editor: the text round-trips, and editing never drops what the text can't say. */
import { expect, test } from "bun:test";

import {
  addStep,
  drawnOrder,
  finishDraft,
  moveStep,
  removeStep,
  toDraft,
} from "@/lib/import/map-structure";
import { mergeStepEdits } from "@/lib/import/map-edits";
import { fromMermaid, toMermaid } from "@/lib/import/mermaid";
import { newStep } from "@/lib/import/map-structure";
import type { PartialMap, Step } from "@/lib/import/process-map";

const step = (id: string, lane: string, title: string, to: string[] = [], more = {}): Step => ({
  ...newStep(id, lane, title),
  added: false,
  edited: false,
  next: to.map((t) => ({ to: t, label: "" })),
  ...more,
});

const base: PartialMap = {
  lanes: [
    { id: "ap", name: "Accounts payable", sub: "2 people", kind: "team" },
    { id: "erp", name: "Finance system", sub: "", kind: "system" },
  ],
  steps: [
    step("s1", "ap", 'Invoice "arrives"', ["s2"], { kind: "start" }),
    step("s2", "ap", "Key it in", ["s3"], { pain: "Double keying", sources: ["Notes!A2"] }),
    step("s3", "erp", "Matches the PO?", ["s4", "end"], { kind: "decision" }),
    step("s4", "erp", "Post", [], { kind: "end" }),
    step("end", "ap", "Who approves?", [], { kind: "gap" }),
  ],
  howItWorksToday: [{ stepId: "s2", text: "Typed by hand" }],
};

const shape = (m: PartialMap) =>
  toDraft(m).steps.map((s) => [s.id, s.lane, s.kind, s.title, s.next, s.pain, s.sources]);

test("text goes out and comes back the same", () => {
  const read = fromMermaid(toMermaid(base), base);
  expect(read.errors).toEqual([]);
  const byId = (m: PartialMap) => shape(m).sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  expect(byId(read.map)).toEqual(byId(base));
  expect(read.map.lanes).toEqual(base.lanes!);
});

test("rewording a line keeps the step's pain point and sources", () => {
  const read = fromMermaid(toMermaid(base).replace("Key it in", "Enter the invoice"), base);
  const s = read.map.steps.find((x) => x.id === "s2")!;
  expect([s.title, s.pain, s.sources]).toEqual([
    "Enter the invoice",
    "Double keying",
    ["Notes!A2"],
  ]);
  const done = finishDraft(base, read.map);
  expect(done.changed).toEqual(["s2"]);
  expect(done.map.steps!.find((x) => x.id === "s2")!.wasTitle).toBe("Key it in");
});

test("plain Mermaid from elsewhere reads", () => {
  const read = fromMermaid(
    "graph LR\n  A[Raise order] --> B{Over limit?}\n  B -- Yes --> C(Wait for CFO) & D([Done])\n  B -.->|No| D;",
    {},
  );
  expect(read.errors).toEqual([]);
  expect(read.map.lanes.map((l) => l.name)).toEqual(["Process"]);
  expect(read.map.steps.map((s) => s.kind)).toEqual(["task", "decision", "wait", "end"]);
  expect(read.map.steps[1]!.next!.map((n) => n.label)).toEqual(["Yes", "Yes"]);
});

test("an unreadable line is reported, not guessed at", () => {
  const read = fromMermaid("flowchart TD\n  a[One] ~~ b[Two]", {});
  expect(read.errors.map((e) => e.line)).toEqual([2]);
});

test("adding, deleting and moving keep the chain joined", () => {
  const d = toDraft(base);
  const added = addStep(d, "ap", "s1");
  expect(
    drawnOrder(added.draft)
      .map((s) => s.id)
      .slice(0, 3),
  ).toEqual(["s1", added.id, "s2"]);

  const without = removeStep(d, "s2");
  expect(without.steps.find((s) => s.id === "s1")!.next!.map((n) => n.to)).toEqual(["s3"]);
  expect(finishDraft(base, without).map.howItWorksToday).toEqual([]);

  const moved = moveStep(d, "s2", "erp", null);
  expect(
    drawnOrder(moved.draft)
      .map((s) => s.id)
      .slice(0, 3),
  ).toEqual(["s2", "s1", "s3"]);
  expect(moved.draft.steps.find((s) => s.id === "s2")!.lane).toBe("erp");

  // Around a branch only the lane changes.
  const branch = moveStep(d, "s3", "ap", null);
  expect(branch.note).toBeTruthy();
  expect(drawnOrder(branch.draft).map((s) => s.id)).toEqual(drawnOrder(d).map((s) => s.id));
});

test("a redraw carries an added step over", () => {
  const added = addStep(toDraft(base), "ap", "s1");
  const saved = finishDraft(base, added.draft).map;
  const redrawn = mergeStepEdits(saved, base);
  expect(redrawn.steps!.some((s) => s.title === "New step")).toBe(true);
});
