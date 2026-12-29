/** The activity log: what is recorded, what isn't, and that it stays with its project. */
import { expect, test } from "bun:test";

import { MAX_ACTIVITY, editLog, logActivity, withActivity } from "@/lib/import/activity";
import { activityBook, packContents } from "@/lib/import/books";
import { implementChange, moveChange, raiseChange, setBaseline } from "@/lib/import/change";
import {
  buildPlan,
  restorePhase,
  setTask,
  startBlueprint,
  startPlan,
  startScope,
} from "@/lib/import/phase2";
import { putMapBack, redrawMaps, removeMaps, startMaps, startOutline } from "@/lib/import/run";
import { createScenario, renameScenario, switchScenario } from "@/lib/import/scenarios";
import {
  getSession,
  resetSession,
  setSession,
  settle,
  type MapRun,
  type Session,
} from "@/lib/import/session";
import { applyEdits } from "@/lib/import/step-chat";
import { stopGenerating } from "@/lib/import/versions";
import type { PartialMap } from "@/lib/import/process-map";
import { snapshot, startNewProject } from "@/lib/saved-projects";
import { packEntries } from "@/lib/project-pack";
import { downloadXlsx } from "@/lib/xlsx-write";
import { copy, fakeAi, files, tallowbrook } from "./ai";

const log = () => getSession().activity ?? [];
const texts = () => log().map((e) => e.text);
const run = (id: string): MapRun => ({
  id,
  name: id,
  covers: "",
  status: "done",
  map: copy((tallowbrook.maps as unknown as Record<string, PartialMap>)[id]!),
});
const until = async (ok: () => boolean) => {
  for (let i = 0; i < 200 && !ok(); i++) await Bun.sleep(5);
  expect(ok()).toBe(true);
};

test("maps are logged once when a run finishes, then when redrawn, taken out and put back", async () => {
  fakeAi();
  setSession({ workbooks: files() });
  await startOutline();
  expect(log()).toEqual([]);
  await startMaps(); // signed out: one map
  const { id, name } = getSession().runs[0]!;
  await redrawMaps([id]);
  removeMaps([id]);
  putMapBack(id);
  expect(texts()).toEqual([
    `Drew 1 map: ${name}`,
    `Redrew 1 map: ${name}`,
    `Took 1 map out of the project: ${name}`,
    `Put the map ${name} back into the project`,
  ]);
  expect(log().every((e) => e.who === "Not signed in" && e.area === "Map")).toBe(true);
});

test("a redraw that fails is not logged as done", async () => {
  fakeAi();
  setSession({ workbooks: files() });
  await startOutline();
  await startMaps();
  globalThis.fetch = (async () => {
    throw new Error("offline");
  }) as unknown as typeof fetch;
  await redrawMaps([getSession().runs[0]!.id]);
  expect(getSession().runs[0]!.status).toBe("done"); // the last drawing went back
  expect(log().map((e) => e.kind)).toEqual(["maps-drawn"]);
});

test("generated, regenerated and restored are told apart", async () => {
  fakeAi();
  setSession({ runs: [run("receiving")] });
  await startScope();
  await startScope();
  restorePhase("scope", 0);
  restorePhase("scope", 99); // nothing there
  await startBlueprint("Procure to pay");
  expect(log().map((e) => [e.kind, e.text])).toEqual([
    ["generated", "Generated the scope"],
    ["regenerated", "Regenerated the scope"],
    ["version-restored", "Restored an earlier version of the scope"],
    ["generated", "Generated the service blueprint for Procure to pay"],
  ]);
});

test("stopping is logged, a failure and an abandoned project are not", async () => {
  const hold = new Promise<void>(() => {});
  fakeAi({}, { hold });
  setSession({ runs: [run("receiving")] });
  const scope = startScope();
  await until(() => getSession().scope.stage === "thinking");
  stopGenerating("scope");
  await scope;
  expect(texts()).toEqual(["Stopped generating the scope"]);

  globalThis.fetch = (async () => {
    throw new Error("offline");
  }) as unknown as typeof fetch;
  await startScope();
  expect(getSession().scope.status).toBe("error");
  expect(log()).toHaveLength(1);

  fakeAi({}, { hold });
  const again = startScope();
  await until(() => getSession().scope.stage === "thinking");
  resetSession(); // moves on mid-way
  await again;
  expect(log()).toEqual([]);
});

test("change control records who agreed and each move, and tracker edits stay out", async () => {
  fakeAi();
  setSession({ runs: [run("receiving")] });
  await buildPlan();
  setSession({ activity: [] });
  expect(setBaseline("scope", "Steering committee", "First cut")).toBeNull();
  const id = raiseChange({
    title: "Add leases",
    areas: ["scope"],
    reason: "Business need",
    priority: "Medium",
    description: "",
    raisedBy: "Priya",
    items: [],
    impact: { cost: "", effort: "", benefits: "", risk: "", ifNot: "" },
    submit: true,
  });
  moveChange(id, "Approved", "Change board", "Within budget");
  implementChange(id, "Sam");
  moveChange("CR-999", "Rejected", "Nobody", "");
  setTask(getSession().plan.data!.tasks[0]!.id, { status: "Done", who: "Sam" });
  expect(log().map((e) => [e.text, e.detail])).toEqual([
    ["Baselined the scope as version 1, agreed by Steering committee", "First cut"],
    ["Raised change request CR-001 (Add leases), submitted for assessment by Priya", undefined],
    ["Moved change request CR-001 (Add leases) to Approved, by Change board", "Within budget"],
    ["Baselined the scope as version 2, agreed by Sam", "CR-001: Add leases"],
    ["Implemented change request CR-001 (Add leases), recorded by Sam", "New baseline SB2"],
  ]);
  moveChange(id, "Rejected", "Board", "");
  expect(log().at(-1)!.kind).toBe("change-rejected");
});

test("an edit from the chat is one entry", async () => {
  fakeAi();
  setSession({ runs: [run("receiving")] });
  await startPlan();
  const before = log().length;
  const [a, b] = getSession().plan.data!.tasks;
  applyEdits("plan", [
    { op: "remove", kind: "task", id: a!.id, fields: [] },
    { op: "change", kind: "task", id: b!.id, fields: [{ name: "title", value: "New title" }] },
  ] as never);
  expect(log()).toHaveLength(before + 1);
  expect(log().at(-1)).toMatchObject({ kind: "chat-edit", area: "Plan" });
  expect(log().at(-1)!.text).toStartWith("Made 2 changes from the chat on Plan: ");
  // The task that went is still named.
  expect(log().at(-1)!.detail).toContain(a!.title);
});

test("typing in a field is one entry, and putting it back is none", () => {
  const edits = editLog();
  edits.note("sponsor", "", "C");
  edits.note("sponsor", "C", "CFO");
  edits.note("phase", "Design", "Build");
  edits.note("phase", "Build", "Design");
  edits.commit();
  edits.commit();
  expect(texts()).toEqual(["Changed the project details: sponsor"]);
  edits.note("sponsor", "CFO", "CEO");
  resetSession();
  edits.commit(); // belongs to the project that was let go
  expect(log()).toEqual([]);
});

test("the oldest entries go at the cap, and are counted", () => {
  for (let i = 0; i < 3; i++) logActivity("downloaded", "Export", `Old ${i}`);
  const filler = Array.from({ length: MAX_ACTIVITY - 1 }, (_, i) => ({
    ...log()[0]!,
    id: `f${i}`,
    text: `Filler ${i}`,
  }));
  setSession((s) => ({ activity: [...s.activity!.slice(0, 1), ...filler] }));
  logActivity("downloaded", "Export", "Newest");
  logActivity("downloaded", "Export", "Newer still");
  expect(log()).toHaveLength(MAX_ACTIVITY);
  expect(getSession().activityDropped).toBe(2);
  expect(log()[0]!.text).toBe("Filler 1");
  expect(log().at(-1)!.text).toBe("Newer still");
  expect(activityBook(getSession())!.readme.notes!.join(" ")).toContain(
    "2 earlier entries are not kept.",
  );
});

test("scenarios share one log", async () => {
  setSession({ runs: [run("receiving")] });
  const base = getSession().activeScenarioId!;
  logActivity("generated", "Scope", "In the base case");
  createScenario("Big bang");
  const other = getSession().activeScenarioId!;
  expect(other).not.toBe(base);
  logActivity("generated", "Scope", "In the other one");
  switchScenario(base);
  // The address bar bouncing back and forth settles into one entry.
  switchScenario(other);
  switchScenario(base);
  await Bun.sleep(450);
  renameScenario(base, "Phased");
  renameScenario(base, "Phased");
  expect(texts()).toEqual([
    "In the base case",
    "Created the scenario Big bang and opened it",
    "In the other one",
    "Switched to the scenario Base case",
    "Renamed the scenario Base case to Phased",
  ]);
  expect(getSession().scenarios!.every((x) => !("activity" in x))).toBe(true);
});

test("the log is saved and restored with the project, and a new project starts empty", () => {
  setSession({ runs: [run("receiving")], activityDropped: 4 });
  logActivity("archived", "Project", "Archived the project");
  const kept = log();
  const saved = JSON.parse(JSON.stringify(snapshot(getSession()))) as Partial<Session>;

  startNewProject();
  expect(log()).toEqual([]);
  expect(getSession().activityDropped).toBeUndefined();

  setSession({ ...saved, workbooks: [], excluded: [] });
  setSession((s) => settle(s));
  expect(log()).toEqual(kept);
  expect(getSession().activityDropped).toBe(4);
});

test("a project that isn't open gets its entry without touching the open one", () => {
  const data = withActivity({}, "archived", "Project", "Archived the project");
  expect(data.activity.map((e) => e.text)).toEqual(["Archived the project"]);
  expect(log()).toEqual([]);
});

test("the workbook has every entry, oldest first, and a download is logged after it is built", () => {
  expect(activityBook(getSession())).toBeNull();
  setSession({ runs: [run("receiving")] });
  logActivity("baselined", "Change control", "First", "A note");
  logActivity("downloaded", "Export", "Second");
  expect(packContents(getSession()).at(-1)).toMatchObject({ what: "Activity log", count: 2 });

  const book = activityBook(getSession())!;
  const [sheet] = book.sheets;
  expect(book.sheets).toHaveLength(1);
  expect(sheet!.rows).toHaveLength(3);
  expect(sheet!.rows.every((r) => r.length === sheet!.widths!.length)).toBe(true);
  expect(sheet!.columns!.map(([c]) => c)).toEqual(sheet!.rows[0] as string[]);
  expect(sheet!.rows[1]!.slice(2, 6)).toEqual([
    "Not signed in",
    "Change control",
    "First",
    "A note",
  ]);
  expect(sheet!.rows[1]![0]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(book.readme.control!.length).toBeGreaterThan(0);
  expect(book.readme.notes!.join(" ")).toContain("not tamper-proof evidence");

  const had = globalThis.document;
  globalThis.document = { createElement: () => ({ click() {} }) } as unknown as Document;
  try {
    downloadXlsx("log.xlsx", book.sheets, book.readme);
    expect(texts()).toEqual(["First", "Second", "Downloaded log.xlsx"]);
    resetSession();
    downloadXlsx("other.xlsx", book.sheets, book.readme); // no project open
    expect(log()).toEqual([]);
  } finally {
    globalThis.document = had;
  }
});

test("the project pack carries the log, once there is work to hand over", async () => {
  logActivity("generated", "Scope", "Generated the scope");
  expect(await packEntries(getSession())).toEqual([]);
  fakeAi();
  await startScope();
  const paths = (await packEntries(getSession())).map((e) => e.path);
  expect(paths.filter((p) => /^[^/]*activity-log[^/]*\.xlsx$/.test(p))).toHaveLength(1);
});
