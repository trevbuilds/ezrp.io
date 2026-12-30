/**
 * What a status report says about a programme, worked out in one place so the
 * PDF and the PowerPoint pack can never disagree.
 */

import type { PlanBrief } from "./brief";
import {
  statusOf,
  toIso,
  type Plan,
  type PlanTask,
  type Tracker,
} from "./phase2";

export type Rag = "green" | "amber" | "red";

export type StatusReportModel = {
  name: string;
  organisation: string;
  vendor: string;
  asOf: Date;
  gates: Date[];
  here: number;
  plan: Plan;
  tracker: Tracker;
  brief: PlanBrief;
  dueOf: (id: string) => string;
  /** Task progress */
  allDone: number;
  gateDone: number;
  gateTotal: number;
  openRisks: Plan["risks"];
  highRisks: number;
  noOwnerRisks: number;
  openDecisions: PlanTask[];
  overdueDecisions: number;
};

/** Late work in the current gate: past its date and not done. */
export const overdueTasks = (m: StatusReportModel) =>
  m.plan.tasks.filter((t) => {
    const due = m.dueOf(t.id);
    return (
      t.gate === m.here &&
      t.kind !== "decision" &&
      !!due &&
      due < toIso(m.asOf) &&
      statusOf(m.tracker, t.id) !== "Done"
    );
  });

/** High risks nobody is named against, once mobilising is over and there has been time to. */
const unownedHigh = (m: StatusReportModel) =>
  m.here > 1
    ? m.openRisks.filter((r) => r.level === "high" && !m.tracker.risks[r.id]?.who?.trim()).length
    : 0;

/**
 * Overall programme RAG from open risks, decisions and current-gate task health.
 * Red means something is off course now. A high risk that is owned, or a plan
 * made this morning, is amber: every ERP plan opens with high risks on it.
 */
export function programmeRag(m: StatusReportModel): Rag {
  const gateTasks = m.plan.tasks.filter((t) => t.gate === m.here);
  const atRisk = gateTasks.filter((t) => statusOf(m.tracker, t.id) === "At risk").length;
  const waiting = gateTasks.filter((t) => statusOf(m.tracker, t.id) === "Waiting").length;

  if (unownedHigh(m) > 0 || m.overdueDecisions > 0 || overdueTasks(m).length > 2 || atRisk > 0)
    return "red";
  if (m.highRisks > 0 || overdueTasks(m).length > 0) return "amber";
  if (m.noOwnerRisks > 0 || m.openDecisions.length > 0 || waiting > 0 || m.openRisks.length > 2)
    return "amber";
  return "green";
}

export function workstreamRag(
  plan: Plan,
  tracker: Tracker,
  workstream: string,
  gate: number,
): Rag | null {
  const tasks = plan.tasks.filter((t) => t.workstream === workstream && t.gate === gate);
  if (!tasks.length) return null;
  if (tasks.every((t) => statusOf(tracker, t.id) === "Done")) return "green";
  if (tasks.some((t) => statusOf(tracker, t.id) === "At risk")) return "red";
  if (tasks.some((t) => statusOf(tracker, t.id) === "Waiting")) return "amber";
  if (tasks.every((t) => statusOf(tracker, t.id) === "Not started")) return "amber";
  return "green";
}

export function ragReason(m: StatusReportModel, rag: Rag): string {
  if (rag === "red") {
    const bits: string[] = [];
    const alone = unownedHigh(m);
    if (alone) bits.push(`${alone} high risk${alone === 1 ? "" : "s"} with no owner`);
    const late = overdueTasks(m).length;
    if (late) bits.push(`${late} task${late === 1 ? "" : "s"} overdue`);
    if (m.overdueDecisions)
      bits.push(`${m.overdueDecisions} decision${m.overdueDecisions === 1 ? "" : "s"} overdue`);
    const atRisk = m.plan.tasks.filter(
      (t) => t.gate === m.here && statusOf(m.tracker, t.id) === "At risk",
    ).length;
    if (atRisk) bits.push(`${atRisk} task${atRisk === 1 ? "" : "s"} at risk this gate`);
    return bits.join("; ") || "Material issues need attention this period.";
  }
  if (rag === "amber") {
    const bits: string[] = [];
    const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
    const late = overdueTasks(m).length;
    if (late) bits.push(n(late, "task overdue", "tasks overdue"));
    if (m.highRisks) bits.push(n(m.highRisks, "high risk open", "high risks open"));
    if (m.openDecisions.length)
      bits.push(n(m.openDecisions.length, "decision waiting", "decisions waiting"));
    if (m.noOwnerRisks)
      bits.push(n(m.noOwnerRisks, "risk without a named person", "risks without a named person"));
    return bits.join("; ") || "Some items to watch this period.";
  }
  return "On track against the current gate plan.";
}
