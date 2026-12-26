import { taskRows } from "@/lib/import/task-csv";
import type { Plan, Tracker } from "@/lib/import/phase2";

import type { SendTask } from "./jira-map";

/** The plan's tasks for a connected tracker, from the same rows as the CSV. */
export function tasksToSend(plan: Plan, tr: Tracker, due: Map<string, Date>): SendTask[] {
  const rows = taskRows(plan, tr, due);
  return plan.tasks.map((t, i) => {
    const [title, , about, priority, status, dueOn, who, workstream, gateName, gate, kind, ref] =
      rows[i] as string[];
    return {
      id: t.id,
      ref: ref ?? "",
      title: title ?? t.title,
      about: about ?? "",
      priority: priority ?? "",
      status: status ?? "",
      due: dueOn ?? "",
      who: who ?? "",
      workstream: workstream ?? "",
      gate: t.gate,
      gateName: gateName ?? `Gate ${t.gate}`,
      labels: [gate, kind].filter((l): l is string => !!l),
    };
  });
}
