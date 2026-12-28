/**
 * One project, all the way: notes, maps, scope, gotchas, integrations,
 * blueprint, plan, tracking and benefits, using the site's own code. Only the
 * AI's answers are saved ones, from a made-up council.
 */
import { expect, test } from "bun:test";

import { benefitSheets, goLive, startBenefits, statusOfBenefit } from "@/lib/import/benefits";
import {
  buildPlan,
  cleanPlan,
  dueDates,
  gateDates,
  inputText,
  integrationOpen,
  startRegisters,
  planSheets,
  setTask,
  startBlueprint,
  startScope,
  toIso,
  valueStreams,
} from "@/lib/import/phase2";
import { startMaps, startOutline } from "@/lib/import/run";
import { getSession, setSession } from "@/lib/import/session";
import { setOwnKey } from "@/lib/allowance";
import { designBook } from "@/lib/import/books";
import { fakeAi, files, tallowbrook } from "./ai";

test("notes become maps, scope, a plan and benefits that all trace back", async () => {
  const sent = fakeAi();
  setOwnKey("sk-ant-test_key_only_000000000000000");
  setSession({ workbooks: files() });

  // Map
  await startOutline();
  const outlined = getSession();
  expect(outlined.outlineStatus).toBe("done");
  expect(outlined.intake.organisation).toBe("Tallowbrook Council");
  expect(outlined.chosen).toHaveLength(tallowbrook.outline.processes.length);
  await startMaps();
  const { runs } = getSession();
  expect(runs.map((r) => r.status)).toEqual(runs.map(() => "done"));
  expect(runs).toHaveLength(tallowbrook.outline.processes.length);

  // Scope: every line points at a map that exists.
  await startScope();
  const scope = getSession().scope.data!;
  const mapIds = new Set(runs.map((r) => r.id));
  expect(scope.lines.length).toBeGreaterThan(20);
  expect(scope.lines.filter((l) => !mapIds.has(l.map))).toEqual([]);

  // Plan: works out the integrations and gotchas it says it is built from.
  await buildPlan();
  const s = getSession();
  expect(s.connects.status).toBe("done");
  expect(s.gotchas.status).toBe("done");
  expect(s.plan.status).toBe("done");
  const order = sent.map((r) => r.mode);
  expect(order.indexOf("plan")).toBeGreaterThan(order.indexOf("gotchas"));
  expect(order.indexOf("plan")).toBeGreaterThan(order.indexOf("connects"));
  const asked = sent.find((r) => r.mode === "plan")!.text;
  expect(asked).toContain(tallowbrook.gotchas.gotchas[0]!.title);
  expect(asked).not.toContain("GAP: Gap:");

  // Design
  const stream = valueStreams(s.runs)[0]!;
  await startBlueprint(stream);
  expect(getSession().blueprints[stream]?.status).toBe("done");
  expect(s.connects.data!.integrations.some(integrationOpen)).toBe(true);

  // Data and reports: made only when asked for, then kept and carried into the next plan.
  expect(sent.some((r) => r.mode === "registers")).toBe(false);
  await startRegisters();
  expect(getSession().registers.data!.objects[0]!.name).toBe("Suppliers");
  expect(inputText.plan(getSession())).toContain("[D-01] Suppliers");
  expect(inputText.plan(getSession())).toContain("[R-01] Aged payables");
  const book = designBook(getSession())!;
  expect(book.sheets.map((x) => x.name)).toEqual(
    expect.arrayContaining(["Integrations", "Data migration", "Reports"]),
  );
  for (const sheet of book.sheets.filter((x) => x.widths && !x.labelCol))
    expect(sheet.widths).toHaveLength(sheet.rows[0]!.length);

  // Deliver: the go-live the notes state sets the gates, and what is tracked is exported.
  expect(s.constraints?.date).toBe("2027-10-31");
  const plan = cleanPlan(getSession().plan.data)!;
  setTask(plan.tasks[0]!.id, { status: "Done", who: "Sam" });
  const now = getSession();
  const from = new Date(now.startedAt!);
  const gates = gateDates(now.intake.golive, from, now.constraints?.date);
  expect(toIso(gates[3]!)).toBe("2027-10-31");
  const sheet = planSheets(plan, now.tracker, gates, dueDates(plan, gates, from))[0]!;
  expect(sheet.rows).toHaveLength(plan.tasks.length + 1);
  expect(sheet.rows[1]).toContain("Sam");
  expect(sheet.rows[1]).toContain("Done");

  // Benefit
  await startBenefits();
  const b = getSession().benefits.data!;
  expect(b.benefits).toHaveLength(tallowbrook.benefits.benefits.length);
  expect(b.benefits.filter((x) => x.map && !mapIds.has(x.map))).toEqual([]);
  expect(b.benefits.map((x) => statusOfBenefit(x))).toContain("Not started");
  expect(benefitSheets(b, {})[0]!.rows.length).toBeGreaterThan(b.benefits.length);
  expect(toIso(goLive(getSession()))).toBe("2027-10-31");
});

test("each step asks the endpoint only for what it accepts", async () => {
  const sent = fakeAi();
  setSession({ workbooks: files() });
  setSession((s) => ({
    intake: { ...s.intake, more: { "Other context": `${"old line\n".repeat(2000)}newest line` } },
  }));
  await startOutline();
  const { context } = sent[0]!;
  expect(context.more!["Other context"]!.length).toBeLessThanOrEqual(8000);
  expect(context.more!["Other context"]!.endsWith("newest line")).toBe(true);
});
