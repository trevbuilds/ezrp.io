/**
 * Print/PDF status report as a PPM executive slide pack:
 * title → RAG → milestones → risks → decisions → next period.
 * Screen chrome stays on Deliver; this deck is print-only.
 */

import type { ReactNode } from "react";

import { LogoMark } from "@/components/Logo";
import type { PlanBrief } from "@/lib/import/brief";
import {
  fmtMonth,
  fmtShort,
  GATES,
  statusOf,
  WORKSTREAMS,
  type Plan,
  type PlanTask,
  type Tracker,
  toIso,
} from "@/lib/import/phase2";

export type Rag = "green" | "amber" | "red";

const RAG_LABEL: Record<Rag, string> = {
  green: "Green",
  amber: "Amber",
  red: "Red",
};

const RAG_CLS: Record<Rag, string> = {
  green: "bg-[#e7f6ec] text-[#1f7a45] border-[#b7e0c4]",
  amber: "bg-[#fff1c2] text-[#7a5a00] border-[#e8d48a]",
  red: "bg-[#ffe1e1] text-[#b42323] border-[#f0b4b4]",
};

const RAG_DOT: Record<Rag, string> = {
  green: "bg-[#1f7a45]",
  amber: "bg-[#c98a00]",
  red: "bg-[#b42323]",
};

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

/** Overall programme RAG from open risks, decisions and current-gate task health. */
export function programmeRag(m: StatusReportModel): Rag {
  const gateTasks = m.plan.tasks.filter((t) => t.gate === m.here);
  const atRisk = gateTasks.filter((t) => statusOf(m.tracker, t.id) === "At risk").length;
  const waiting = gateTasks.filter((t) => statusOf(m.tracker, t.id) === "Waiting").length;

  if (m.highRisks > 0 || m.overdueDecisions > 0 || atRisk > 0) return "red";
  if (m.noOwnerRisks > 0 || m.openDecisions.length > 0 || waiting > 0 || m.openRisks.length > 2)
    return "amber";
  return "green";
}

function workstreamRag(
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

function periodLabel(d: Date) {
  return d.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function StatusReportDeck({ model }: { model: StatusReportModel }) {
  const rag = programmeRag(model);
  const gateName = GATES[model.here - 1] ?? `Gate ${model.here}`;
  const goLive = model.gates[3];
  const openMilestones = model.brief.milestones.filter((x) => !x.done);
  const nextTasks = model.plan.tasks
    .filter((t) => t.gate === model.here && statusOf(model.tracker, t.id) !== "Done")
    .slice(0, 8);
  const openDeps = model.brief.dependencies.filter((x) => !x.done).slice(0, 6);

  return (
    <div className="status-report-deck hidden print:block" aria-hidden="true">
      <Slide
        kicker="Status report"
        title={model.name}
        footer={`${model.organisation || "Programme"} · ${periodLabel(model.asOf)}`}
        page={1}
        total={6}
      >
        <div className="mt-auto grid gap-8">
          <div>
            <p className="font-display text-[2.6rem] font-semibold leading-[1.05] tracking-[-0.03em] text-[#1a1a1a]">
              {model.name}
            </p>
            <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-[#4a4a4a]">
              Executive status pack
              {model.vendor ? ` · ${model.vendor}` : ""}
              {goLive ? ` · Target go-live ${fmtMonth(goLive)}` : ""}
              {` · Current gate: ${gateName}`}
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-6">
            <RagBadge rag={rag} large />
            <div className="grid grid-cols-3 gap-6 text-sm">
              <Stat label="Tasks done" value={`${model.allDone}/${model.plan.tasks.length}`} />
              <Stat
                label="This gate"
                value={`${model.gateDone}/${model.gateTotal}`}
              />
              <Stat
                label="Open risks"
                value={`${model.openRisks.length}${model.highRisks ? ` · ${model.highRisks} high` : ""}`}
              />
            </div>
          </div>
        </div>
      </Slide>

      <Slide
        kicker="RAG"
        title="Overall status"
        footer={`${gateName} · ${periodLabel(model.asOf)}`}
        page={2}
        total={6}
      >
        <div className="flex flex-wrap items-start gap-8">
          <div className="min-w-[12rem]">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6b6b6b]">
              Programme
            </p>
            <div className="mt-2">
              <RagBadge rag={rag} large />
            </div>
            <p className="mt-3 max-w-xs text-[13px] leading-snug text-[#4a4a4a]">
              {ragReason(model, rag)}
            </p>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6b6b6b]">
              Workstreams · {gateName}
            </p>
            <ul className="mt-3 divide-y divide-[#e8eaef]">
              {WORKSTREAMS.map((w) => {
                const wr = workstreamRag(model.plan, model.tracker, w, model.here);
                const tasks = model.plan.tasks.filter(
                  (t) => t.workstream === w && t.gate === model.here,
                );
                const done = tasks.filter((t) => statusOf(model.tracker, t.id) === "Done").length;
                return (
                  <li key={w} className="flex items-center gap-3 py-2 text-[13px]">
                    <span className="min-w-0 flex-1 text-[#1a1a1a]">{w}</span>
                    <span className="font-mono text-[11px] text-[#6b6b6b]">
                      {tasks.length ? `${done}/${tasks.length}` : "—"}
                    </span>
                    {wr ? (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${RAG_CLS[wr]}`}
                      >
                        <span className={`size-1.5 rounded-full ${RAG_DOT[wr]}`} />
                        {RAG_LABEL[wr]}
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#c0c4cc]">n/a</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </Slide>

      <Slide
        kicker="Milestones"
        title="Milestones & gates"
        footer={`Go-live ${goLive ? fmtMonth(goLive) : "TBC"}`}
        page={3}
        total={6}
      >
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6b6b6b]">
              Five gates
            </p>
            <ol className="mt-3 space-y-2">
              {GATES.map((g, i) => {
                const n = i + 1;
                const d = model.gates[i];
                const on = n === model.here;
                const tasks = model.plan.tasks.filter((t) => t.gate === n);
                const done = tasks.filter((t) => statusOf(model.tracker, t.id) === "Done").length;
                const complete = tasks.length > 0 && done === tasks.length;
                return (
                  <li
                    key={g}
                    className={`flex items-baseline gap-3 rounded-lg border px-3 py-2 text-[13px] ${
                      on ? "border-primary/40 bg-primary/5" : "border-[#e8eaef]"
                    }`}
                  >
                    <span
                      className={`font-mono text-[11px] ${
                        complete ? "text-[#1f7a45]" : on ? "text-primary" : "text-[#6b6b6b]"
                      }`}
                    >
                      {complete ? "Done" : on ? "Now" : `G${n}`}
                    </span>
                    <span className="min-w-0 flex-1 font-medium text-[#1a1a1a]">{g}</span>
                    <span className="shrink-0 text-[12px] text-[#6b6b6b]">
                      {d
                        ? n === 5
                          ? `By ${fmtMonth(d)}`
                          : `${fmtShort(d)} ${d.getFullYear()}`
                        : "—"}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6b6b6b]">
              Milestone lines
            </p>
            {model.brief.milestones.length === 0 ? (
              <p className="mt-3 text-[13px] text-[#6b6b6b]">
                No milestone lines yet — gate dates above are the programme spine.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {model.brief.milestones.slice(0, 10).map((m) => (
                  <li
                    key={m.id}
                    className={`border-b border-[#eef0f4] pb-2 text-[13px] last:border-0 ${
                      m.done ? "opacity-50" : ""
                    }`}
                  >
                    <p className={`font-medium text-[#1a1a1a] ${m.done ? "line-through" : ""}`}>
                      {m.text}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6b6b6b]">
                      {[m.owner, m.due, m.done ? "Done" : "Open"].filter(Boolean).join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Slide>

      <Slide
        kicker="Risks"
        title="Open risks"
        footer={`${model.openRisks.length} open${model.highRisks ? ` · ${model.highRisks} high` : ""}`}
        page={4}
        total={6}
      >
        {model.openRisks.length === 0 ? (
          <p className="text-[14px] text-[#6b6b6b]">No open risks on this plan.</p>
        ) : (
          <table className="w-full border-collapse text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-[#1a1a1a]/20 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6b6b6b]">
                <th className="py-2 pr-3 font-normal">Level</th>
                <th className="py-2 pr-3 font-normal">Risk</th>
                <th className="py-2 pr-3 font-normal">Owner</th>
                <th className="py-2 font-normal">Mitigation</th>
              </tr>
            </thead>
            <tbody>
              {model.openRisks.slice(0, 9).map((r) => {
                const who = model.tracker.risks[r.id]?.who?.trim() || r.owner || "—";
                return (
                  <tr key={r.id} className="border-b border-[#eef0f4] align-top">
                    <td className="py-2.5 pr-3">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[11px] capitalize ${
                          r.level === "high"
                            ? "bg-[#ffe1e1] text-[#b42323]"
                            : r.level === "medium"
                              ? "bg-[#fff1c2] text-[#7a5a00]"
                              : "bg-[#e7f6ec] text-[#1f7a45]"
                        }`}
                      >
                        {r.level}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-[#1a1a1a]">
                      {r.id} {r.title}
                    </td>
                    <td className="py-2.5 pr-3 text-[#4a4a4a]">{who}</td>
                    <td className="py-2.5 text-[#4a4a4a]">{r.mitigation || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Slide>

      <Slide
        kicker="Decisions"
        title="Decisions needed"
        footer={
          model.overdueDecisions
            ? `${model.overdueDecisions} past due`
            : `${model.openDecisions.length} open`
        }
        page={5}
        total={6}
      >
        {model.openDecisions.length === 0 ? (
          <p className="text-[14px] text-[#6b6b6b]">No open decisions waiting in this gate.</p>
        ) : (
          <ul className="space-y-0">
            {model.openDecisions.slice(0, 10).map((t) => {
              const due = model.dueOf(t.id);
              const overdue = due && due < toIso(new Date());
              const who = model.tracker.tasks[t.id]?.who?.trim() || t.owner || "—";
              const st = statusOf(model.tracker, t.id);
              return (
                <li
                  key={t.id}
                  className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-[#eef0f4] py-2.5 text-[13px]"
                >
                  <span className="min-w-0 flex-1 font-medium text-[#1a1a1a]">{t.title}</span>
                  <span className="text-[#6b6b6b]">{who}</span>
                  <span className={overdue ? "font-medium text-[#b42323]" : "text-[#6b6b6b]"}>
                    {due ? (overdue ? `Overdue ${due}` : due) : "No due date"}
                  </span>
                  <span className="text-[11px] text-[#6b6b6b]">{st}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Slide>

      <Slide
        kicker="Next period"
        title={`Focus · ${gateName}`}
        footer="Priorities until the next gate"
        page={6}
        total={6}
        last
      >
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6b6b6b]">
              Work this period
            </p>
            {nextTasks.length === 0 ? (
              <p className="mt-3 text-[13px] text-[#6b6b6b]">
                All tasks in this gate are done — move to the next gate.
              </p>
            ) : (
              <ol className="mt-3 list-decimal space-y-2 pl-4 text-[13px] text-[#1a1a1a]">
                {nextTasks.map((t) => (
                  <li key={t.id}>
                    <span className="font-medium">{t.title}</span>
                    <span className="text-[#6b6b6b]">
                      {" "}
                      · {t.workstream}
                      {t.owner ? ` · ${t.owner}` : ""}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
          <div className="space-y-5">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6b6b6b]">
                Open milestones
              </p>
              {openMilestones.length === 0 ? (
                <p className="mt-2 text-[13px] text-[#6b6b6b]">None outstanding.</p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-[13px]">
                  {openMilestones.slice(0, 5).map((m) => (
                    <li key={m.id} className="text-[#1a1a1a]">
                      {m.text}
                      {m.due ? <span className="text-[#6b6b6b]"> · {m.due}</span> : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6b6b6b]">
                Dependencies to clear
              </p>
              {openDeps.length === 0 ? (
                <p className="mt-2 text-[13px] text-[#6b6b6b]">None logged.</p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-[13px]">
                  {openDeps.map((d) => (
                    <li key={d.id} className="text-[#1a1a1a]">
                      {d.text}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </Slide>
    </div>
  );
}

function ragReason(m: StatusReportModel, rag: Rag): string {
  if (rag === "red") {
    const bits: string[] = [];
    if (m.highRisks) bits.push(`${m.highRisks} high risk${m.highRisks === 1 ? "" : "s"} open`);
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
    if (m.openDecisions.length) bits.push(`${m.openDecisions.length} decisions waiting`);
    if (m.noOwnerRisks) bits.push(`${m.noOwnerRisks} risks without an owner`);
    if (m.openRisks.length) bits.push(`${m.openRisks.length} open risks`);
    return bits.join("; ") || "Watch items — keep pressure on owners.";
  }
  return "On track against the current gate plan.";
}

function Slide({
  kicker,
  title,
  footer,
  page,
  total,
  children,
}: {
  kicker: string;
  title: string;
  footer: string;
  page: number;
  total: number;
  last?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="status-deck-slide flex flex-col border border-[#e3e8f0] bg-white text-[#1a1a1a]">
      <header className="flex items-start justify-between gap-4 border-b border-[#1a1a1a]/12 pb-3">
        <div className="flex items-center gap-2.5">
          <LogoMark className="h-5 w-5 shrink-0 text-[#1a1a1a]" />
          <div>
            <p className="text-[13px] font-semibold tracking-[-0.01em]">Easy Resource Planning</p>
            <p className="font-mono text-[9.5px] font-medium uppercase tracking-[0.14em] text-black/45">
              ezrp · status pack
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6b6b6b]">{kicker}</p>
          <p className="mt-0.5 text-[15px] font-semibold tracking-[-0.02em]">{title}</p>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col pt-5">{children}</div>
      <footer className="mt-auto flex items-center justify-between border-t border-[#1a1a1a]/10 pt-2.5 text-[11px] text-[#6b6b6b]">
        <span>{footer}</span>
        <span className="font-mono tabular-nums">
          {page} / {total}
        </span>
      </footer>
    </section>
  );
}

function RagBadge({ rag, large }: { rag: Rag; large?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border font-medium ${RAG_CLS[rag]} ${
        large ? "px-3.5 py-1.5 text-[15px]" : "px-2.5 py-0.5 text-[12px]"
      }`}
    >
      <span className={`rounded-full ${RAG_DOT[rag]} ${large ? "size-2.5" : "size-2"}`} />
      {RAG_LABEL[rag]}
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6b6b6b]">{label}</p>
      <p className="mt-0.5 font-display text-xl tracking-[-0.02em] text-[#1a1a1a]">{value}</p>
    </div>
  );
}
