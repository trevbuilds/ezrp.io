import { SAMPLE_NAME } from "./name";
import { EXAMPLE_WEIGHTS } from "@/content/selection";
import { emptyBrief } from "@/lib/import/brief";
import type { Outline } from "@/lib/import/process-map";
import { emptySession, type Session } from "@/lib/import/session";

import { futurePaySupplier } from "./future";
import { sampleMaps } from "./maps";
import { cite, noteById, sampleWorkbook } from "./notes";
import {
  benefits,
  blueprint,
  connects,
  constraints,
  gotchas,
  plan,
  registers,
  scope,
  STREAMS,
  tracker,
} from "./programme";
import { requirementDetails } from "./requirements";

/**
 * The sample project as a working session. The homepage demo and the workspace
 * read the same data, so what someone watches is what they get when they open
 * it: a finished project on every step, with nothing left for the AI to run.
 */

export { SAMPLE_NAME };

const outline: Outline = {
  title: "Northbank finance and payroll renewal",
  processes: sampleMaps.map((m) => ({
    id: m.id,
    name: m.name,
    valueStream: m.valueStream,
    covers: m.whatThisIs,
    evidence: "Interviews and Workshop 2",
    enough: true,
  })),
  links: [
    { from: "buy-on-order", to: "pay-supplier", label: "Matched invoices" },
    { from: "pay-supplier", to: "close-month", label: "Payments and late invoices" },
    { from: "pay-crew", to: "close-month", label: "Pay costs" },
  ],
};

export function sampleSession(now = new Date()): Partial<Session> {
  const madeAt = now.toISOString();
  const made = <T>(data: T) => ({ data, status: "done" as const, madeAt });
  // Not drawn, and marked as stopped so opening the page never starts the AI.
  const notDrawn = { data: null, status: "idle" as const, stopped: true };
  return {
    ...emptySession(),
    workbooks: [sampleWorkbook],
    intake: {
      role: "Business analyst",
      organisation: "Northbank Water",
      industry: "Utilities & Water",
      size: "200–2,000",
      vendor: "",
      golive: "6 to 12 months",
      more: {},
    },
    outline,
    outlineStatus: "done",
    chosen: sampleMaps.map((m) => m.id),
    fitOk: true,
    startedAt: madeAt,
    runs: sampleMaps.map((map) => ({
      id: map.id,
      name: map.name,
      covers: map.whatThisIs,
      status: "done" as const,
      map,
      madeAt,
    })),
    scope: made(scope),
    gotchas: made(gotchas),
    constraints,
    plan: made(plan),
    tracker,
    connects: made(connects),
    registers: made(registers),
    blueprints: {
      [STREAMS.P2P]: made(blueprint),
      [STREAMS.R2R]: notDrawn,
      [STREAMS.H2R]: notDrawn,
    },
    futures: { "pay-supplier": made(futurePaySupplier) },
    benefits: made(benefits),
    benefitTrack: {},
    brief: emptyBrief(),
    selection: { weights: { ...EXAMPLE_WEIGHTS }, details: { ...requirementDetails } },
    // Found in the notes and waiting for a yes, as it would be on a real project.
    answers: {
      "fact:volumes": {
        status: "found",
        answer: "About 26,000 supplier invoices a year.",
        file: sampleWorkbook.fileName,
        ref: cite("volume"),
        quote: noteById("volume")!.said,
        at: madeAt,
      },
    },
    scenarios: [],
    shareLessons: false,
    project: {
      name: SAMPLE_NAME,
      description:
        "A made-up project to look around in. The people, the numbers and the notes are all fictional.",
      sponsor: "Chief financial officer",
      phase: "Design",
    },
  };
}
