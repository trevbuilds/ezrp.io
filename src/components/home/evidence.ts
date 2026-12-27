import { sampleMaps } from "@/content/sample-project/maps";
import { sampleWorkbook } from "@/content/sample-project/notes";
import { benefits, plan, scope, stepNos } from "@/content/sample-project/programme";
import type { Step } from "@/lib/import/process-map";

/**
 * The trail behind one step of a sample map: the cell it was read from, and
 * what it turned into. Everything is looked up in the sample project, so the
 * homepage can't claim a link the project doesn't have.
 */

export type Row = { no: number; who: string; said: string; cited: boolean };
export type Outcome = { step: string; ref: string; text: string };

const COL = { Interviews: { who: 0, said: 2 }, "Workshop 2": { who: 2, said: 1 } } as const;
type Sheet = keyof typeof COL;

/** "Interviews!C3" as the sheet, and that row with a neighbour either side. */
export function excerpt(cell: string): { sheet: string; cell: string; rows: Row[] } | null {
  const at = /^(.+)!([A-Z]+)(\d+)$/.exec(cell);
  const sheet = sampleWorkbook.sheets.find((s) => s.name === at?.[1]);
  if (!at || !sheet || !(sheet.name in COL)) return null;
  const cols = COL[sheet.name as Sheet];
  const no = Number(at[3]);
  const last = sheet.rows.length;
  // Three rows, staying inside the sheet and off its heading row.
  const from = Math.max(2, Math.min(no - 1, last - 2));
  const rows = [from, from + 1, from + 2].map((n) => {
    const r = sheet.rows[n - 1] ?? [];
    return { no: n, who: r[cols.who] ?? "", said: r[cols.said] ?? "", cited: n === no };
  });
  return { sheet: sheet.name, cell: `${at[2]}${no}`, rows };
}

export function outcomes(mapId: string, step: Step): Outcome[] {
  const map = sampleMaps.find((m) => m.id === mapId)!;
  const no = stepNos(mapId, [step.id])[0]!;
  const line = scope.lines.find((l) => l.map === mapId && l.steps.includes(no));
  const where = `${map.name}, ${no.startsWith("G") ? no : `step ${no}`}`;
  const task =
    plan.tasks.find((t) => line && t.from === line.id) ?? plan.tasks.find((t) => t.from === where);
  const benefit = benefits.benefits.find((b) => b.map === mapId && b.steps.includes(no));
  return [
    ...(line ? [{ step: "Scope", ref: line.id, text: line.text }] : []),
    ...(task ? [{ step: "Plan", ref: task.id, text: task.title }] : []),
    ...(benefit
      ? [
          {
            step: "Benefit",
            ref: benefit.id,
            text: `${benefit.title}, from ${benefit.baseline} to ${benefit.target}`,
          },
        ]
      : []),
  ];
}
