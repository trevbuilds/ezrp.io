/**
 * The plan's tasks as a CSV a work tracker imports. The columns are the ones
 * Jira's CSV importer offers to map, and Asana, Trello, Monday, ClickUp and
 * Azure DevOps boards all let you map columns on import too.
 */
import {
  decisionStatusOf,
  GATES,
  priorityOf,
  roleOf,
  statusOf,
  taskKey,
  toIso,
  type Plan,
  type Tracker,
} from "@/lib/import/phase2";

export const TASK_CSV_HEAD = [
  "Summary",
  "Issue Type",
  "Description",
  "Priority",
  "Status",
  "Due Date",
  "Assignee",
  "Component",
  "Epic Name",
  "Labels",
  "Labels",
  "External ID",
] as const;

const cell = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
/** A label can't hold spaces in Jira. */
const label = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** One row per task. Dates are yyyy-MM-dd, which is the format to pick when the importer asks. */
export function taskRows(plan: Plan, tr: Tracker, due: Map<string, Date>): string[][] {
  return plan.tasks.map((t) => {
    const track = tr.tasks[t.id];
    const decision = t.kind === "decision" ? decisionStatusOf(tr, t.id) : "";
    const about = [
      `Gate ${t.gate}: ${GATES[t.gate - 1] ?? ""}`,
      `Owner (role): ${t.owner || roleOf(t)}`,
      t.project && `Project: ${t.project}`,
      t.from && `Comes from: ${t.from}`,
      decision && `Decision: ${decision}${track?.choice ? `. ${track.choice}` : ""}`,
    ].filter(Boolean);
    return [
      t.title,
      "Task",
      about.join("\n"),
      priorityOf(tr, t.id),
      statusOf(tr, t.id),
      track?.due ?? (due.get(t.id) ? toIso(due.get(t.id)!) : ""),
      track?.who ?? "",
      t.workstream,
      `Gate ${t.gate}: ${GATES[t.gate - 1] ?? ""}`,
      `gate-${t.gate}`,
      t.kind === "task" ? label(t.project ?? "") : t.kind,
      taskKey(plan, t.id),
    ];
  });
}

/** With a byte-order mark, so Excel opens accented names correctly. */
export const tasksCsv = (plan: Plan, tr: Tracker, due: Map<string, Date>) =>
  `\ufeff${[[...TASK_CSV_HEAD], ...taskRows(plan, tr, due)].map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
