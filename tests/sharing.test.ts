/** Two people on one project: nobody's work is lost, and looking is not changing. */
import { afterEach, expect, test } from "bun:test";

import { approvables, standing, steady } from "@/lib/import/approvals";
import { merge3 } from "@/lib/import/merge";
import type { PartialMap } from "@/lib/import/process-map";
import { createScenario, switchScenario } from "@/lib/import/scenarios";
import {
  getSession,
  isReadOnly,
  setReadOnly,
  setSession,
  type MapRun,
  type Session,
} from "@/lib/import/session";
import { generate } from "@/lib/import/versions";
import { mergeProjects, snapshot } from "@/lib/saved-projects";
import type { Approval } from "@/lib/sharing";
import { copy, tallowbrook } from "./ai";

afterEach(() => setReadOnly(false));

const firstMap = Object.entries(tallowbrook.maps as unknown as Record<string, PartialMap>)[0]!;
const start = () =>
  setSession({
    runs: [
      { id: firstMap[0], name: firstMap[0], covers: "", status: "done", map: copy(firstMap[1]) },
    ] as MapRun[],
  });
/** The project as the database gives it back: keys in another order, nothing undefined. */
const stored = (s: Partial<Session> = snapshot(getSession())) =>
  JSON.parse(
    JSON.stringify(s, (_k, v: unknown) =>
      v && typeof v === "object" && !Array.isArray(v)
        ? Object.fromEntries(Object.entries(v).reverse())
        : v,
    ),
  ) as Partial<Session>;

test("changes to different things are both kept", () => {
  const base = {
    a: 1,
    b: { x: 1, y: 1 },
    rows: [
      { id: "1", t: "one" },
      { id: "2", t: "two" },
    ],
  };
  const mine = {
    a: 2,
    b: { x: 1, y: 2 },
    rows: [
      { id: "1", t: "ONE" },
      { id: "2", t: "two" },
      { id: "m", t: "m" },
    ],
  };
  const theirs = {
    a: 1,
    b: { x: 9, y: 1 },
    rows: [
      { id: "t", t: "t" },
      { id: "1", t: "one" },
    ],
  };
  const { data, clashes } = merge3(base, mine, theirs);
  expect(data).toEqual({
    a: 2,
    b: { x: 9, y: 2 },
    // 2 was taken out by them and not touched by me, so it is gone.
    rows: [
      { id: "t", t: "t" },
      { id: "1", t: "ONE" },
      { id: "m", t: "m" },
    ],
  });
  expect(clashes).toEqual([]);
});

test("a row one person changed survives the other taking it out", () => {
  const { data } = merge3([{ id: "1", t: "a" }], [{ id: "1", t: "b" }], []);
  expect(data).toEqual([{ id: "1", t: "b" }]);
});

test("the same thing changed twice keeps mine and says so", () => {
  const { data, clashes } = merge3({ n: { t: "a" } }, { n: { t: "mine" } }, { n: { t: "theirs" } });
  expect(data).toEqual({ n: { t: "mine" } });
  expect(clashes).toEqual(["n.t"]);
});

test("two drafts made at once are never stitched together", () => {
  const p = (madeAt: string, t: string) => ({ p: { madeAt, data: { rows: [{ id: "1", t }] } } });
  expect(merge3(p("1", "a"), p("2", "mine"), p("3", "theirs")).data).toEqual(p("3", "theirs"));
  expect(merge3(p("1", "a"), p("1", "edit"), p("2", "new draft")).data).toEqual(
    p("2", "new draft"),
  );
});

test("ticks taken off and put on by two people both hold", () => {
  expect(merge3(["a", "b"], ["b", "c"], ["a", "b", "d"]).data.sort()).toEqual(["b", "c", "d"]);
});

test("a whole project: two people, two scenarios, and each keeps their own view", () => {
  start();
  setSession({ resources: [{ id: "r1", role: "Project manager", days: 1 }] });
  const first = getSession().activeScenarioId!;
  const base = stored();
  // They change the first scenario and the project's name.
  setSession({
    resources: [{ id: "r1", role: "Project manager", days: 5 }],
    project: { name: "Theirs" },
    lens: ["Finance"],
  });
  const theirs = stored();
  // I make a second scenario and work in that.
  setSession({ ...base, lens: undefined } as unknown as Partial<Session>);
  createScenario("Mine");
  setSession({ resources: [{ id: "r1", role: "Project manager", days: 9 }] });
  const mine = snapshot(getSession());
  const { data, clashes } = mergeProjects(base, mine, theirs);
  expect(clashes).toEqual([]);
  expect(data.project?.name).toBe("Theirs");
  expect(data.lens).toBeUndefined();
  expect(data.scenarios!.map((x) => [x.name, x.resources[0]!.days])).toEqual([
    ["Base case", 5],
    ["Mine", 9],
  ]);
  expect(data.activeScenarioId).toBe(mine.activeScenarioId!);
  expect(data.activeScenarioId).not.toBe(first);
  expect(data.resources![0]!.days).toBe(9);
});

test("putting a project together with itself changes nothing", () => {
  start();
  const mine = JSON.parse(JSON.stringify(snapshot(getSession()))) as Partial<Session>;
  expect(mergeProjects(stored(), mine, stored()).data).toMatchObject(mine);
});

test("a project shared to read can be looked at and not changed", async () => {
  start();
  createScenario("Second");
  const [a] = getSession().scenarios!;
  const before = JSON.stringify(getSession().runs);
  setReadOnly(true);
  setSession({ runs: [] });
  createScenario("Third");
  expect(JSON.stringify(getSession().runs)).toBe(before);
  expect(getSession().scenarios).toHaveLength(2);
  switchScenario(a!.id);
  expect(getSession().activeScenarioId).toBe(a!.id);
  setSession({ lens: ["Finance"] });
  expect(getSession().lens).toEqual(["Finance"]);
  let asked = false;
  expect(
    await generate({
      mode: "scope",
      text: "x",
      get: () => ((asked = true), undefined),
      set: () => {},
    }),
  ).toBe(false);
  expect(asked).toBe(false);
  expect(isReadOnly()).toBe(true);
});

test("an approval holds until the content changes, whatever order its keys are in", () => {
  start();
  const [x] = approvables(getSession());
  const word = (more: Partial<Approval> = {}): Approval => ({
    id: "1",
    item: x!.item,
    title: x!.title,
    fingerprint: x!.print,
    decision: "approved",
    note: null,
    name: "A",
    email: "a@example.com",
    at: "2027-01-01T00:00:00Z",
    ...more,
  });
  expect(standing(x!, [])).toBe("none");
  expect(standing(x!, [word()])).toBe("approved");
  setSession(stored());
  expect(approvables(getSession())[0]!.print).toBe(x!.print);
  // Somebody else declining it as it stands outweighs the approval.
  expect(
    standing(x!, [word(), word({ id: "2", email: "b@example.com", decision: "declined" })]),
  ).toBe("declined");
  // The same person's later word replaces their earlier one.
  expect(
    standing(x!, [word({ decision: "declined" }), word({ id: "2", at: "2027-01-02T00:00:00Z" })]),
  ).toBe("approved");
  setSession((s) => ({ runs: s.runs.map((r) => ({ ...r, map: { ...r.map, name: "Renamed" } })) }));
  expect(standing(approvables(getSession())[0]!, [word()])).toBe("changed");
  expect(steady({ b: 1, a: undefined, agreed: 1 })).toBe('{"b":1}');
});
