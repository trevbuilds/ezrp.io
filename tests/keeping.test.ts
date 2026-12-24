/** Work a person has put in stays, and stays attached to the right thing. */
import { expect, test } from "bun:test";

import { addBenefit, editBenefit, setBenefitTrack, startBenefits } from "@/lib/import/benefits";
import {
  closeGap,
  mergeMapEdits,
  undoMapEdit,
  updateMapName,
  updateStep,
} from "@/lib/import/map-edits";
import {
  ADDED_IN_CHAT,
  setTask,
  startGotchas,
  startPlan,
  startScope,
  type Plan,
  type PlanTask,
} from "@/lib/import/phase2";
import type { PartialMap, Step } from "@/lib/import/process-map";
import { mapInputsNow, redrawMaps, startMaps, startOutline } from "@/lib/import/run";
import { getSession, resetSession, setSession, type MapRun } from "@/lib/import/session";
import { copy, fakeAi, files, tallowbrook } from "./ai";

const run = (id: string): MapRun => ({
  id,
  name: id,
  covers: "",
  status: "done",
  map: copy((tallowbrook.maps as unknown as Record<string, PartialMap>)[id]!),
});
const task = (id: string, title: string, more: Partial<PlanTask> = {}): PlanTask => ({
  id,
  title,
  workstream: "Process and design",
  gate: 1,
  owner: "Business analyst",
  kind: "task",
  from: "",
  ...more,
});
const plan = (tasks: PlanTask[], more: Partial<Plan> = {}): Plan => ({
  name: "P",
  tasks,
  risks: [],
  thread: { source: "", steps: [] },
  ...more,
});
const until = async (ok: () => boolean) => {
  for (let i = 0; i < 200 && !ok(); i++) await Bun.sleep(5);
  expect(ok()).toBe(true);
};

test("an answer for one project never lands in the next one opened", async () => {
  let release = () => {};
  const hold = new Promise<void>((r) => (release = r));
  fakeAi({}, { hold });
  setSession({ runs: [run("receiving")] });
  const scope = startScope();
  const plans = startPlan();
  await until(() => getSession().scope.stage === "thinking");

  resetSession();
  setSession({ runs: [run("bank-rec")], intake: { ...getSession().intake, organisation: "Next" } });
  release();
  await Promise.all([scope, plans]);
  await Bun.sleep(20);
  const s = getSession();
  expect(s.scope).toEqual({ data: null, status: "idle" });
  expect(s.plan).toEqual({ data: null, status: "idle" });
  expect(s.runs.map((r) => r.id)).toEqual(["bank-rec"]);
});

test("files being read or drawn stop when the project is let go", async () => {
  let release = () => {};
  const hold = new Promise<void>((r) => (release = r));
  fakeAi({}, { hold });
  setSession({ workbooks: files() });
  void startOutline();
  resetSession();
  release();
  await Bun.sleep(30);
  expect(getSession().intake.organisation).toBe("");
  expect(getSession().outline).toBeNull();
  expect(getSession().outlineStatus).toBe("idle");
});

test("making the plan again keeps each status with its own task", async () => {
  setSession({
    runs: [run("receiving")],
    plan: {
      status: "done",
      data: plan([
        task("T-01", "Agree approval limits with the finance manager"),
        task("T-02", "Clean the supplier list"),
        task("T-61", "Book the training room", { from: ADDED_IN_CHAT }),
      ]),
    },
  });
  setTask("T-01", { status: "Done", who: "Sam" });
  setTask("T-02", { status: "At risk" });
  fakeAi({
    plan: plan(
      [
        task("T-01", "Set up the project board"),
        task("T-02", "Agree the approval limits with finance manager"),
        task("T-03", "Clean the supplier list"),
      ],
      { thread: { source: "", steps: [{ label: "Test", ref: "T-01", text: "Follows T-01." }] } },
    ),
  });
  await startPlan();
  const { data } = getSession().plan;
  const { tasks } = getSession().tracker;
  const by = (title: RegExp) => data!.tasks.find((t) => title.test(t.title))!;
  expect(tasks[by(/approval limits/).id]?.who).toBe("Sam");
  expect(tasks[by(/supplier list/).id]?.status).toBe("At risk");
  expect(tasks[by(/project board/).id]).toBeUndefined();
  // Added by hand, so it comes along.
  expect(by(/training room/).id).toBe("T-61");
  expect(new Set(data!.tasks.map((t) => t.id)).size).toBe(4);
  // References inside the plan follow the new number.
  const board = by(/project board/).id;
  expect(data!.thread.steps[0]).toEqual({ label: "Test", ref: board, text: `Follows ${board}.` });
});

test("a gotcha left out stays out, and a new one doesn't take its place", async () => {
  const g = (id: string, title: string) => ({ ...tallowbrook.gotchas.gotchas[0]!, id, title });
  setSession({
    runs: [run("receiving")],
    gotchas: {
      status: "done",
      data: {
        vendor: "",
        gotchas: [g("g1", "Tax codes differ by state"), g("g2", "Approvals need positions")],
      },
    } as never,
    leftOut: ["g1"],
  });
  fakeAi({
    gotchas: {
      vendor: "",
      gotchas: [g("g1", "Bank files need testing early"), g("g2", "Tax codes differ by state")],
    },
  });
  await startGotchas();
  const { gotchas, leftOut } = getSession();
  const out = gotchas.data!.gotchas.filter((x) => leftOut.includes(x.id)).map((x) => x.title);
  expect(out).toEqual(["Tax codes differ by state"]);
});

test("benefits keep their readings, and ones written by hand are kept", async () => {
  fakeAi();
  setSession({ runs: [run("receiving")] });
  await startBenefits();
  const first = getSession().benefits.data!.benefits;
  setBenefitTrack(first[1]!.id, { who: "Priya", readings: [{ month: 1, value: 3 }] });
  const mine = addBenefit();
  editBenefit(mine, { title: "Fewer calls from suppliers about payment dates" });
  // The same register back to front, numbered afresh.
  const flipped = copy(tallowbrook.benefits);
  flipped.benefits.reverse().forEach((b, i) => (b.id = `B-${String(i + 1).padStart(2, "0")}`));
  fakeAi({ benefits: flipped });
  await startBenefits();
  const s = getSession();
  const owned = s.benefits.data!.benefits.find((b) => s.benefitTrack[b.id]?.who === "Priya")!;
  expect(owned.title).toBe(first[1]!.title);
  expect(s.benefits.data!.benefits.some((b) => b.id === mine && b.own)).toBe(true);
});

test("a redraw puts edits on the step they were made on, and keeps added gaps", () => {
  const step = (id: string, title: string, sources: string[], more: Partial<Step> = {}): Step => ({
    id,
    lane: "l1",
    kind: "task",
    title,
    detail: "",
    doneBy: "",
    tag: "",
    pain: "",
    severity: "",
    sources,
    ...more,
  });
  const lanes = [{ id: "l1", name: "AP team", sub: "", kind: "role" as const }];
  const before: PartialMap = {
    lanes,
    steps: [
      step("s1", "Key the invoice", ["A!1"]),
      step("s2", "Match to the PO by eye", ["A!2"], { edited: true, wasTitle: "Match to PO" }),
      step("user-gap-1", "Who covers leave?", [], { kind: "gap", edited: true }),
    ],
    openQuestions: [
      { text: "Who approves above $50k?", answer: "A director", status: "answered", edited: true },
    ],
  };
  const after: PartialMap = {
    lanes: [{ ...lanes[0]!, id: "x9" }],
    steps: [
      step("s1", "Key the invoice", ["A!1"]),
      step("s2", "Scan the invoice", ["B!7"]),
      step("s3", "Match to PO", ["A!2"]),
    ],
    openQuestions: [],
  };
  const map = mergeMapEdits(before, after);
  expect(map.steps!.map((s) => s.title)).toEqual([
    "Key the invoice",
    "Scan the invoice",
    "Match to the PO by eye",
    "Who covers leave?",
  ]);
  expect(map.steps![3]!.lane).toBe("x9");
  expect(map.openQuestions).toHaveLength(1);
});

test("undo steps back one edit at a time", () => {
  setSession({ runs: [run("receiving")] });
  const id = getSession().runs[0]!.map.steps![1]!.id;
  const title = () => getSession().runs[0]!.map.steps![1]!.title;
  const start = title();
  updateStep("receiving", id, { title: "First edit", detail: "" });
  updateStep("receiving", id, { title: "Second edit", detail: "" });
  undoMapEdit("receiving");
  expect(title()).toBe("First edit");
  undoMapEdit("receiving");
  expect(title()).toBe(start);
});

test("renaming a map or closing a gap doesn't say it needs drawing again", async () => {
  fakeAi();
  setSession({ workbooks: files() });
  await startOutline();
  await startMaps(); // signed out: one map
  const drawn = () => getSession().runs[0]!;
  expect(getSession().runs).toHaveLength(1);
  expect(mapInputsNow(drawn())).toBe(drawn().inputs!);
  updateMapName(drawn().id, "Paying invoices");
  closeGap(drawn().id, drawn().map.steps!.find((s) => s.kind === "gap")!.id);
  expect(drawn().name).toBe("Paying invoices");
  expect(mapInputsNow(drawn())).toBe(drawn().inputs!);
  await redrawMaps([drawn().id]);
  expect(mapInputsNow(drawn())).toBe(drawn().inputs!);
});

test("a process with its tick taken off stays off when files are read again", async () => {
  fakeAi();
  const { resetOutline } = await import("@/lib/import/run");
  setSession({ workbooks: files() });
  await startOutline();
  const off = tallowbrook.outline.processes[2]!;
  setSession((s) => ({ chosen: s.chosen.filter((id) => id !== off.id), unticked: [off.name] }));
  const again = copy(tallowbrook.outline);
  again.processes[2]!.id = "same-process-new-id";
  fakeAi({ outline: again });
  resetOutline();
  await startOutline();
  expect(getSession().chosen).not.toContain("same-process-new-id");
  expect(getSession().chosen).toHaveLength(again.processes.length - 1);
});
