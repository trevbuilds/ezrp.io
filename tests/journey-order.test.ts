import { expect, test } from "bun:test";

import { CATALOGUE } from "@/content/deliverable-catalogue";
import { sampleSession } from "@/content/sample-project";
import { deliverablesBook } from "@/lib/import/books";
import {
  byOf,
  deliverables,
  MADE,
  passes,
  ROLE_GROUPS,
  rolesOf,
  stageOf,
} from "@/lib/import/deliverables";
import { emptySession, type Session } from "@/lib/import/session";
import { portfolioStage } from "@/lib/portfolio-stage";
import { JOURNEY, nextAfter, placeAt, STAGE_IDS, type PageId } from "@/lib/journey";

const sample = () => ({ ...emptySession(), ...sampleSession() }) as Session;
const pages = JOURNEY.flatMap((s) => s.groups.flatMap((g) => g.pages.map((p) => ({ s, p }))));

test("every page has one place, and every stage its own deliverables", () => {
  const ids = pages.map((x) => x.p.id).filter((id) => id !== "deliverables");
  expect(new Set(ids).size).toBe(ids.length);
  expect(pages.filter((x) => x.p.id === "deliverables").map((x) => x.s.id)).toEqual([...STAGE_IDS]);
  for (const { s, p } of pages) {
    const at = placeAt(p.to, p.search);
    expect([at?.stage.id, at?.page?.id]).toEqual([s.id, p.id]);
  }
});

test("a page comes after the pages it is made from", () => {
  const order = pages.map((x) => x.p.id);
  const after = (later: PageId, ...earlier: PageId[]) => {
    for (const e of earlier)
      expect([later, e, order.indexOf(e) < order.indexOf(later)]).toEqual([later, e, true]);
  };
  after("statement", "maps");
  after("gotchas", "fit");
  after("fs", "ctx", "ig", "bp");
  after("select", "requirements");
  after("case", "plan", "register");
  after("benefits", "register", "cutover");
  after("config", "dm", "rp");
  after("cutover", "tests");
});

test("old addresses still open the right page", () => {
  expect(placeAt("/app/design", {}, "ctx")?.page?.id).toBe("ctx");
  expect(placeAt("/app/design", {}, "#dm")?.stage.id).toBe("deliver");
  expect(placeAt("/app/design")?.page?.id).toBe("bp");
  expect(placeAt("/app/scope", { view: "fit" })?.page?.id).toBe("fit");
  expect(placeAt("/app/tests/")?.stage.id).toBe("deliver");
  expect(placeAt("/app/benefit")?.page?.id).toBe("benefits");
  expect(placeAt("/app/benefit", { view: "plan", b: "B-01" })?.stage.id).toBe("plan");
  expect(placeAt("/app/deliverables")).toBeNull();
  expect(placeAt("/guides")).toBeNull();
});

test("Next walks every working page once and passes over the logs", () => {
  const seen: PageId[] = [];
  for (let id: PageId | undefined = "maps"; id; id = nextAfter(id)?.page.id) seen.push(id);
  expect(seen).toEqual(pages.filter((x) => !x.p.log).map((x) => x.p.id));
});

test("a deliverable ezrp makes is listed in the stage that makes it", () => {
  for (const d of CATALOGUE.filter((x) => x.made)) {
    const { to, search } = MADE[d.made!];
    expect([d.name, stageOf(d)]).toEqual([d.name, placeAt(to, search)!.stage.id]);
  }
});

test("every owner rolls up to a role on purpose, and every role has work", () => {
  const all = new Set<string>();
  for (const d of CATALOGUE) for (const r of rolesOf(d.owner)) all.add(r);
  expect([...all].sort()).toEqual(ROLE_GROUPS.map(([r]) => r as string).sort());
  expect(rolesOf("Payroll and risk")).toEqual(["People and payroll", "Risk and compliance"]);
  expect(rolesOf("Health and safety manager")).toEqual(["Risk and compliance"]);
  expect(rolesOf("Customer service manager")).toEqual(["Sales and service"]);
  expect(rolesOf("Business data owners")).toEqual(["Process and business owners"]);
  expect(rolesOf("Returns process owner")).toEqual(["Process and business owners"]);
  expect(rolesOf("Programme sponsor")).toEqual(["Sponsor"]);
});

test("filters narrow together, and the stages add up to the whole list", () => {
  const s = sample();
  const list = deliverables(s);
  const n = (f: Parameters<typeof passes>[2]) => list.filter((d) => passes(s, d, f)).length;
  expect(n({ show: "all" })).toBe(list.length);
  expect(STAGE_IDS.reduce((t, stage) => t + n({ stage }), 0)).toBe(n({}));
  for (const stage of STAGE_IDS) expect(n({ stage, show: "all" })).toBeGreaterThan(0);
  const both = list.filter((d) => passes(s, d, { stage: "deliver", role: "Finance", by: "yours" }));
  expect(both.length).toBeGreaterThan(0);
  for (const d of both) {
    expect(stageOf(d)).toBe("deliver");
    expect(rolesOf(d.owner)).toContain("Finance");
    expect(byOf(s, d)).toBe("yours");
  }
  expect(n({ q: "payroll tax", show: "all" })).toBeGreaterThan(0);
});

test("Excel follows the filters", () => {
  const s = sample();
  const book = deliverablesBook(s, undefined, (d) => stageOf(d) === "map")!;
  const rows = book.sheets.flatMap((x) => x.rows.slice(1));
  expect(rows.length).toBeGreaterThan(0);
  expect(new Set(rows.map((r) => r[0]))).toEqual(new Set(["Map"]));
});

test("drafting benefits keeps a project in Plan, and a reading moves it to Benefit", () => {
  const benefits = {
    status: "done",
    data: { objectives: [], benefits: [] },
  } as Session["benefits"];
  expect(portfolioStage({ benefits, benefitTrack: { "B-01": { who: "Priya" } } })).toBe("Plan");
  const benefitTrack = { "B-01": { readings: [{ month: 1, value: 3 }] } };
  expect(portfolioStage({ benefits, benefitTrack })).toBe("Benefit");
});
