/** The files people hand over: they open, they fit the page, and they say what the project says. */
import { expect, test } from "bun:test";

import { scopeBook } from "@/lib/import/books";
import { projectDeck, statusDeck } from "@/lib/import/decks";
import { cleanPlan, dueDates, gateDates, setTask, toIso, type Plan } from "@/lib/import/phase2";
import type { PartialMap } from "@/lib/import/process-map";
import { scopeDoc } from "@/lib/import/scope-doc";
import { getSession, setSession } from "@/lib/import/session";
import type { StatusReportModel } from "@/lib/import/status-report";
import { listZip, readEntry } from "@/lib/import/zip";
import { docxBlob } from "@/lib/docx-write";
import { linesOf, pageRows, pptxBlob, SLIDE, tableHeight, type Deck } from "@/lib/pptx-write";
import { copy, tallowbrook } from "./ai";

const AS_OF = new Date("2027-01-14T10:00:00");

function whole() {
  setSession((s) => ({
    startedAt: "2026-12-24T00:00:00Z",
    intake: {
      ...s.intake,
      organisation: "Tallowbrook & Sons <Council>",
      vendor: "Microsoft Dynamics 365",
    },
    constraints: { date: "2027-10-31", budget: "$1.4m" },
    runs: Object.entries(tallowbrook.maps as unknown as Record<string, PartialMap>).map(
      ([id, map]) => ({ id, name: map.name!, covers: "", status: "done" as const, map: copy(map) }),
    ),
    scope: { status: "done", data: copy(tallowbrook.scope) as never },
    gotchas: { status: "done", data: copy(tallowbrook.gotchas) as never },
    connects: { status: "done", data: copy(tallowbrook.connects) as never },
    plan: { status: "done", data: copy(tallowbrook.plan) as never },
    benefits: { status: "done", data: copy(tallowbrook.benefits) as never },
  }));
  return getSession();
}

function status(over: Partial<StatusReportModel> = {}): StatusReportModel {
  const s = getSession();
  const plan = cleanPlan(s.plan.data) as Plan;
  const from = new Date(s.startedAt!);
  const gates = gateDates(s.intake.golive, from, s.constraints?.date);
  const due = dueDates(plan, gates, from);
  return {
    name: plan.name,
    organisation: s.intake.organisation,
    vendor: "",
    asOf: AS_OF,
    gates,
    here: 1,
    plan,
    tracker: s.tracker,
    brief: { milestones: [], dependencies: [], analysis: [], cutover: [] },
    dueOf: (id) => s.tracker.tasks[id]?.due ?? toIso(due.get(id)!),
    allDone: 0,
    gateDone: 0,
    gateTotal: 21,
    openRisks: plan.risks,
    highRisks: 5,
    noOwnerRisks: 8,
    openDecisions: plan.tasks.filter((t) => t.gate === 1 && t.kind === "decision"),
    overdueDecisions: 0,
    ...over,
  };
}

const words = (deck: Deck) => JSON.stringify(deck.slides);

/** Every part is well formed, and everything a part points at is in the file. */
async function opens(blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const entries = listZip(bytes, "file");
  const names = new Set(entries.map((e) => e.name));
  for (const e of entries) {
    if (!/\.(xml|rels)$/.test(e.name)) continue;
    const xml = await readEntry(bytes, e);
    const stack: string[] = [];
    for (const [, close, name, self] of xml.matchAll(
      /<(\/?)([A-Za-z][\w:.-]*)(?:\s+[\w:.-]+="[^"<]*")*\s*(\/?)>/g,
    )) {
      if (close) expect(stack.pop()).toBe(name);
      else if (!self) stack.push(name!);
    }
    expect(stack).toEqual([]);
    expect(xml.replace(/<[^>]*>/g, "")).not.toMatch(/&(?!(amp|lt|gt|quot|#\d+);)/);
    if (!e.name.endsWith(".rels")) continue;
    const base = e.name.replace(/_rels\/[^/]+$/, "");
    for (const [, target] of xml.matchAll(/Target="([^"]+)"/g))
      expect(names).toContain(new URL(target!, `file:///${base}`).pathname.slice(1));
  }
}

/** Nothing runs off the slide or into the footer. */
function fits(deck: Deck) {
  for (const s of deck.slides) {
    expect(linesOf(s.title, SLIDE.w - 1.2, s.cover ? 40 : 26, true)).toBeLessThanOrEqual(
      s.cover ? 3 : 2,
    );
    for (const it of s.items) {
      const h = it.kind === "table" ? tableHeight(it) : it.h;
      const w = it.kind === "table" ? it.cols.reduce((a, c) => a + c, 0) : it.w;
      expect(it.y + h).toBeLessThanOrEqual(6.92);
      expect(it.x + w).toBeLessThanOrEqual(SLIDE.w - 0.55);
    }
  }
}

test("the project pack opens, fits and covers today through to benefits", async () => {
  const deck = projectDeck(whole(), "Ledgerline replacement", AS_OF);
  await opens(pptxBlob(deck));
  fits(deck);
  const all = words(deck);
  for (const m of tallowbrook.scope.modules) expect(all).toContain(m.name);
  for (const b of tallowbrook.benefits.benefits) expect(all).toContain(b.title);
  for (const r of tallowbrook.plan.risks) expect(all).toContain(r.title);
  expect(all).toContain("31 Oct 2027");
});

test("gotchas nobody has checked say so in the scope workbook", () => {
  const sheet = scopeBook(whole())!.sheets.find((x) => x.name === "Gotchas")!;
  const [head, ...rows] = sheet.rows;
  expect(head).toHaveLength(13);
  expect(sheet.widths).toHaveLength(13);
  expect(rows).toHaveLength(tallowbrook.gotchas.gotchas.length);
  for (const [i, g] of tallowbrook.gotchas.gotchas.entries())
    expect(rows[i]!.slice(8)).toEqual(["Not checked", "", "", "", g.search]);
});

test("the project pack is honest about an unfinished project", async () => {
  const s = whole();
  setSession({
    plan: { status: "idle", data: null },
    benefits: { status: "idle", data: null },
    scope: { status: "idle", data: null },
    connects: { status: "idle", data: null },
    gotchas: { status: "idle", data: null },
  });
  const deck = projectDeck({ ...getSession(), runs: s.runs.slice(0, 1) }, "Early days", AS_OF);
  await opens(pptxBlob(deck));
  fits(deck);
  expect(words(deck)).not.toContain("undefined");
  expect(words(deck)).not.toMatch(/\b1 (processes|modules|lines|risks)\b/);
  expect(deck.slides.length).toBeLessThan(6);
});

test("the status pack shows owners, dates and what is late", async () => {
  whole();
  const first = getSession().plan.data!.tasks.find((t) => t.gate === 1 && t.kind !== "decision")!;
  setTask(first.id, { who: "Sam Lee", due: "2027-01-04" });
  const deck = statusDeck(status());
  await opens(pptxBlob(deck));
  fits(deck);
  expect(words(deck)).toContain("Sam Lee");
  expect(words(deck)).toContain("4 Jan 2027");
  expect(deck.slides[1]!.title).toContain("overdue");
});

test("a long register runs over several slides and loses nothing", () => {
  const rows = Array.from({ length: 60 }, (_, i) => [
    `Row ${i}`,
    "Some words that take a line or two ".repeat(4),
  ]);
  const t = { cols: [3, 9], head: ["A", "B"], rows, sz: 12 };
  const pages = pageRows(t);
  expect(pages.length).toBeGreaterThan(2);
  expect(pages.flat()).toEqual(rows);
  for (const page of pages) expect(tableHeight({ ...t, rows: page })).toBeLessThanOrEqual(5.2);
  expect(Math.min(...pages.map((p) => p.length))).toBeGreaterThan(5);
});

test("the scope statement opens and matches the scope", async () => {
  const s = whole();
  const gone = tallowbrook.scope.modules[1]!;
  setSession({ modulesOut: [gone.id] });
  const doc = scopeDoc(getSession(), AS_OF)!;
  await opens(docxBlob(doc));
  const inScope = doc.blocks.filter((b) => b.kind === "h2").map((b) => ("text" in b ? b.text : ""));
  expect(inScope).toContain(tallowbrook.scope.modules[0]!.name);
  expect(inScope).not.toContain(gone.name);
  expect(doc.blocks).toContainEqual({
    kind: "bullet",
    lead: `${gone.name}.`,
    text: "Left out of this programme.",
  });
  const listed = doc.blocks.flatMap((b) =>
    b.kind === "table" && b.head[0] === "The system must" ? b.rows : [],
  );
  expect(listed).toHaveLength(s.scope.data!.lines.filter((l) => l.module !== gone.id).length);
});
