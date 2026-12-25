import { cite } from "@/content/sample-project/notes";
import { stepNos } from "@/content/sample-project/programme";

import type { SceneKey } from "./film";

/**
 * Three problems from the notes, each followed all the way to a result. The
 * ids point at the same maps, scope lines, tasks and benefits the scenes draw,
 * so the thread and the picture above it always agree.
 */
export type Thread = {
  id: string;
  name: string;
  note: string;
  map: string;
  step: string;
  line: string;
  task: string;
  benefit: string;
  says: Record<SceneKey, { text: string; ref: string }>;
};

const step = (map: string, id: string) => `Step ${stepNos(map, [id])[0]}`;

export const THREADS: Thread[] = [
  {
    id: "scans",
    name: "Scans fixed by hand",
    note: "scan",
    map: "pay-supplier",
    step: "fix",
    line: "S-01",
    task: "T-12",
    benefit: "B-01",
    says: {
      notes: { text: "“I fix about one in five scans by hand.”", ref: cite("scan") },
      map: { text: "Marked as a pain point on the map", ref: step("pay-supplier", "fix") },
      scope: { text: "Captured once and never retyped", ref: "S-01" },
      plan: { text: "Test on 400 real invoices", ref: "T-12" },
      deliver: { text: "Test passed: 18 of 400 needed a fix", ref: "T-12" },
      benefit: { text: "One in five becomes one in fourteen", ref: "B-01" },
    },
  },
  {
    id: "overtime",
    name: "Overtime by hand",
    note: "overtime",
    map: "pay-crew",
    step: "rules",
    line: "S-18",
    task: "T-16",
    benefit: "B-04",
    says: {
      notes: {
        text: "“I work out overtime and call-outs from the agreement myself.”",
        ref: cite("overtime"),
      },
      map: { text: "Marked as a pain point on the map", ref: step("pay-crew", "rules") },
      scope: { text: "The agreement's rules work out the pay", ref: "S-18" },
      plan: { text: "Run two pay periods side by side", ref: "T-16" },
      deliver: { text: "Second pay period matched", ref: "T-16" },
      benefit: { text: "14 corrections a fortnight becomes 4", ref: "B-04" },
    },
  },
  {
    id: "file",
    name: "An open payment file",
    note: "file",
    map: "pay-supplier",
    step: "upload",
    line: "S-05",
    task: "T-14",
    benefit: "B-05",
    says: {
      notes: { text: "“Anyone in finance can open it.”", ref: cite("file") },
      map: { text: "Marked as a pain point on the map", ref: step("pay-supplier", "upload") },
      scope: { text: "Nobody handles a payment file", ref: "S-05" },
      plan: { text: "Test a payment to the bank and back", ref: "T-14" },
      deliver: { text: "First direct payment confirmed", ref: "T-14" },
      benefit: { text: "No files left on the shared drive", ref: "B-05" },
    },
  },
];
