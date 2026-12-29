/**
 * What a run on the live site showed that saved, finished answers can't: pages
 * draw an answer while it is still being written, the AI ties one thing to
 * several maps, and dates have to keep out of a blackout.
 */
import { expect, test } from "bun:test";

import { setOwnKey } from "@/lib/allowance";
import { parsePartialJson } from "@/lib/import/partial-json";
import {
  blackoutMonths,
  cleanPlan,
  dueDates,
  gateDates,
  inputsNow,
  pinToMap,
  projectOf,
  roleOf,
  type Gotcha,
  type Plan,
} from "@/lib/import/phase2";
import { startMaps, startOutline } from "@/lib/import/run";
import { scopeDoc } from "@/lib/import/scope-doc";
import { getSession, setSession, type MapRun } from "@/lib/import/session";
import { copy, fakeAi, files, tallowbrook } from "./ai";

const runs = Object.entries(tallowbrook.maps).map(([id, map]) => ({
  id,
  name: map.name,
  covers: "",
  status: "done",
  map: copy(map),
})) as unknown as MapRun[];

/** An answer cut off at many points, as a page sees it arrive. */
function* cuts<T>(answer: unknown, step: number): Generator<T> {
  const text = JSON.stringify(answer);
  for (let i = 1; i < text.length; i += i < 1500 ? 7 : step) {
    const part = parsePartialJson<T>(text.slice(0, i));
    if (part) yield part;
  }
}

test("a plan can be shown at any point while it is written", () => {
  for (const part of cuts<Partial<Plan>>(tallowbrook.plan, 97)) {
    const plan = cleanPlan(part)!;
    for (const t of plan.tasks) {
      expect(projectOf(t, runs)).toBeTruthy();
      expect(roleOf(t)).toBeTruthy();
      expect([t.owner, t.kind, t.from].every((x) => typeof x === "string")).toBe(true);
    }
    for (const r of plan.risks)
      expect([r.level, r.owner, r.from, r.mitigation].every((x) => typeof x === "string")).toBe(
        true,
      );
  }
});

test("later steps can be checked for changes while an earlier one is made again", () => {
  setSession({ runs });
  const done = { status: "done" as const, data: null };
  for (const key of ["scope", "gotchas"] as const)
    for (const part of cuts(tallowbrook[key], 1501)) {
      setSession({ [key]: { ...done, status: "working", data: part } });
      expect(inputsNow("plan")).toBeTruthy();
      expect(inputsNow("registers")).toBeTruthy();
      expect(inputsNow("tests")).toBeTruthy();
      expect(inputsNow("blueprint", "Procure to pay")).toBeTruthy();
    }
});

test("no gate or task lands in a month the business has ruled out", () => {
  expect([...blackoutMonths("no changes in July because of audit")]).toEqual([6]);
  expect(
    [...blackoutMonths("End of financial year in June and July, audit in August")].sort(),
  ).toEqual([5, 6, 7]);
  expect([...blackoutMonths("mid-December to January")].sort((a, b) => a - b)).toEqual([0, 11]);
  expect([...blackoutMonths("July 2027")]).toEqual([6]);
  // Nothing to go on, or only part of a month: leave the dates alone.
  for (const words of ["", "end of financial year", "staff may be away", "1 to 14 July", "July 3"])
    expect(blackoutMonths(words).size).toBe(0);

  const from = new Date("2026-12-26T12:00:00");
  const [, , before] = gateDates("6 to 12 months", from, "2027-10-01");
  expect(before!.getMonth()).toBe(6);
  const gates = gateDates("6 to 12 months", from, "2027-10-01", "no changes in July");
  expect(gates[2]!.toDateString()).toBe("Wed Jun 30 2027");
  expect(gates[3]!.toDateString()).toBe("Fri Oct 01 2027");
  const due = dueDates(cleanPlan(tallowbrook.plan as Plan)!, gates, from, "no changes in July");
  expect([...due.values()].filter((d) => d.getMonth() === 6)).toEqual([]);
  expect([...due.values()].filter((d) => d.getDay() % 6 === 0)).toEqual([]);

  // A go-live nobody has fixed waits until the blackout is over.
  const loose = gateDates("6 to 12 months", new Date("2026-10-26T12:00:00"), undefined, "July");
  expect(loose[3]!.getMonth()).not.toBe(6);
});

test("something tied to several maps is pinned to one that can be opened", () => {
  const [a, b] = runs.map((r) => r.id) as [string, string];
  const pin = pinToMap(runs);
  const g = (map: string, steps: string[]) => pin({ map, steps } as Gotcha);
  expect(g(`${a}; ${b}`, [`${a} G2`, `${b} Step 1`])).toMatchObject({ map: a, steps: ["G2"] });
  expect(g("", [`${b} Step 4`])).toMatchObject({ map: b, steps: ["Step 4"] });
  expect(g(a, ["3", "G1"])).toMatchObject({ map: a, steps: ["3", "G1"] });
  expect(g("not a map", ["3"])).toMatchObject({ map: "not a map", steps: ["3"] });
});

test("the scope statement lists what the maps still ask", () => {
  setSession({
    runs,
    scope: { status: "done", data: copy(tallowbrook.scope) as never },
    gotchas: { status: "idle", data: null },
    connects: { status: "idle", data: null },
  });
  const text = JSON.stringify(scopeDoc(getSession()));
  expect(text).toContain("Questions the maps leave open");
  expect(text).not.toContain("Nothing is recorded as open.");
});

test("each map is told which processes have a map of their own", async () => {
  const sent = fakeAi();
  setOwnKey("sk-ant-test_key_only_000000000000000");
  setSession({ runs: [], workbooks: files() });
  await startOutline();
  await startMaps();
  const drawn = sent.filter((r) => r.mode === "map") as ((typeof sent)[number] & {
    others?: string[];
  })[];
  const names = tallowbrook.outline.processes.map((p) => p.name).sort();
  for (const r of drawn) expect([...r.others!, r.process!.name].sort()).toEqual(names);
});
