/**
 * The scope statement as a Word document a sponsor can sign: what is in, what
 * is out, what is still open and what it rests on. It says what the Scope
 * page says, from the same data.
 */

import { docControl } from "./doc-control";
import type { Block, Doc } from "@/lib/docx-write";
import { longDate } from "@/lib/xlsx-write";
import { CONSTRAINT_FIELDS, fitLabel, FITS, integrationOpen, valueStreams } from "./phase2";
import { openQuestionsOn } from "./process-map";
import { byCategory } from "./question-groups";
import type { Session } from "./session";

const n = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;

/** "steps 2, 3, 4 and G1" */
function where(steps: string[]): string {
  const gaps = steps.filter((x) => x.startsWith("G"));
  const nums = steps.filter((x) => !x.startsWith("G"));
  return [
    nums.length ? `step${nums.length === 1 ? "" : "s"} ${nums.join(", ")}` : "",
    gaps.length ? `gap${gaps.length === 1 ? "" : "s"} ${gaps.join(", ")}` : "",
  ]
    .filter(Boolean)
    .join(", ");
}

/** `control: false` leaves the document-control table out, for places that show it their own way. */
export function scopeDoc(
  s: Session,
  asOf = new Date(),
  { control = true }: { control?: boolean } = {},
): Doc | null {
  const scope = s.scope.data;
  if (!scope) return null;
  const org = s.intake.organisation?.trim() ?? "";
  const vendor =
    s.intake.vendor && !/not chosen|another/i.test(s.intake.vendor) ? s.intake.vendor : "";
  const out = new Set(s.modulesOut ?? []);
  const maps = new Map(
    s.runs.filter((r) => r.status === "done").map((r) => [r.id, r.map.name ?? r.name]),
  );
  const modules = scope.modules.filter((m) => m?.id && m.name && !out.has(m.id));
  const lines = scope.lines.filter((l) => l?.id && l.text && !out.has(l.module));
  const stays = scope.outside.filter((o) => o?.name && o.kind === "stays");
  const undecided = scope.outside.filter((o) => o?.name && o.kind === "undecided");
  const left = scope.modules.filter((m) => m?.name && out.has(m.id));
  const gotchas = (s.gotchas.data?.gotchas ?? []).filter(
    (g) => g?.id && g.kind === "decide" && !s.leftOut.includes(g.id),
  );
  const ints = (s.connects.data?.integrations ?? []).filter((i) => i?.id && integrationOpen(i));
  const asks = openQuestionsOn(s.runs.filter((r) => r.status === "done"));
  const by = (f: string) => lines.filter((l) => l.fit === f).length;
  const streams = valueStreams(s.runs);

  const blocks: Block[] = [
    ...(control
      ? ([
          { kind: "h1", text: "Document control" },
          {
            kind: "table",
            head: ["Item", "Detail"],
            widths: [1.8, 6.2],
            bold: true,
            rows: docControl(s, "scope", asOf),
          },
        ] satisfies Block[])
      : []),
    { kind: "h1", text: "Summary" },
    {
      kind: "p",
      text: `This statement covers ${n(modules.length, "module")} and ${n(lines.length, "scope line")}, worked out from ${n(maps.size, "process map")}${streams.length ? ` in ${streams.join(", ")}` : ""}. ${vendor ? `The target system is ${vendor}.` : "No target system has been chosen, so fit is judged against modern ERPs in general."}`,
    },
    {
      kind: "table",
      head: ["First-pass fit", "Lines", "What it means"],
      widths: [2.2, 0.8, 5],
      bold: true,
      rows: FITS.map((f) => [
        fitLabel[f],
        `${by(f)}`,
        {
          standard: "Modern ERPs do this out of the box.",
          configure: "Needs rules or set-up, agreed in design.",
          gap: "Usually needs an extension, another product or a change to the process.",
          validate: "The maps leave it open, so it can't be judged yet.",
        }[f],
      ]),
    },
    { kind: "h1", text: "In scope" },
  ];
  for (const m of modules) {
    const mine = lines.filter((l) => l.module === m.id);
    blocks.push({ kind: "h2", text: m.name });
    if (m.why) blocks.push({ kind: "p", text: m.why, keep: mine.length > 0 });
    if (mine.length)
      blocks.push({
        kind: "table",
        head: ["The system must", "Fit", "To do", "Comes from"],
        widths: [3.6, 1.3, 2.9, 1.9],
        rows: mine.map((l) => [
          l.text,
          fitLabel[l.fit] ?? l.fit,
          (l.actions ?? "").trim() || l.todo || "",
          [maps.get(l.map) ?? l.map, where(l.steps ?? [])].filter(Boolean).join(", "),
        ]),
      });
  }

  blocks.push({ kind: "h1", text: "Out of scope" });
  if (!left.length && !stays.length)
    blocks.push({ kind: "p", text: "Nothing has been named as out of scope yet." });
  for (const m of left)
    blocks.push({ kind: "bullet", lead: `${m.name}.`, text: "Left out of this programme." });
  for (const o of stays) blocks.push({ kind: "bullet", lead: `${o.name}.`, text: o.note });

  blocks.push({ kind: "h1", text: "To settle before sign-off" });
  if (!undecided.length && !gotchas.length && !ints.length && !asks.length)
    blocks.push({ kind: "p", text: "Nothing is recorded as open." });
  for (const o of undecided)
    blocks.push({ kind: "bullet", lead: `In or out: ${o.name}.`, text: o.note });
  if (gotchas.length) {
    blocks.push({ kind: "h2", text: "Design decisions" });
    for (const g of gotchas) blocks.push({ kind: "bullet", lead: `${g.title}.`, text: g.ask });
  }
  if (ints.length) {
    blocks.push({ kind: "h2", text: "Integrations" });
    for (const i of ints)
      blocks.push({
        kind: "bullet",
        lead: `${i.what.replace(/\.$/, "")}.`,
        text: i.decision?.trim() || "How this will work is still to be decided.",
      });
  }

  if (asks.length) {
    blocks.push({ kind: "h2", text: "Questions the maps leave open" });
    for (const g of byCategory(asks, (q) => q.text)) {
      blocks.push({ kind: "p", lead: `${g.category} (${g.items.length})`, text: "", keep: true });
      for (const q of g.items) blocks.push({ kind: "bullet", text: `${q.text} (${q.mapName})` });
    }
  }

  blocks.push({ kind: "h1", text: "Assumptions and constraints" });
  blocks.push({
    kind: "bullet",
    text: "Fit is a first pass from general ERP knowledge, to be confirmed with the vendor or implementation partner.",
  });
  if (s.constraints?.date)
    blocks.push({
      kind: "bullet",
      lead: "Go-live date:",
      text: longDate(new Date(`${s.constraints.date}T00:00:00`)),
    });
  for (const f of CONSTRAINT_FIELDS) {
    const v = s.constraints?.[f.key]?.trim();
    if (v)
      blocks.push({
        kind: "bullet",
        ...(f.key === "other" ? {} : { lead: `${f.label}:` }),
        text: v,
      });
  }

  blocks.push(
    { kind: "h1", text: "Sign-off" },
    {
      kind: "p",
      text: "By signing, each person agrees this is the scope the plan is built on. Later changes go through change control.",
    },
    {
      kind: "table",
      head: ["Role", "Name", "Signature", "Date"],
      widths: [2.4, 2.6, 3, 1.6],
      rows: ["Executive sponsor", "Business owner", "Programme manager"].map((r) => [
        `${r}\n`,
        r === "Executive sponsor" ? (s.project?.sponsor ?? "") : "",
        "",
        "",
      ]),
    },
  );

  const name = scope.title || s.project?.name || "ERP programme";
  return {
    title: `Scope statement: ${name}`,
    sub: [org, `Draft as at ${longDate(asOf)}`].filter(Boolean),
    footer: [org, "Scope statement"].filter(Boolean).join("  ·  "),
    blocks,
  };
}
