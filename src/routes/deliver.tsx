import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Download, Printer } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import {
  GateStepper,
  NeedsMaps,
  NextBanner,
  PageHead,
  Panel,
  statusCls,
  WorkstreamMatrix,
} from "@/components/delivery";
import {
  BriefLinesPanel,
  DecisionsPanel,
  RisksPanel,
  SectionAnchor,
  SectionNav,
  briefCounts,
} from "@/components/PlanSections";
import { ScenarioBar } from "@/components/ScenarioBar";
import { Commentable } from "@/components/StepChat";
import { SiteShell } from "@/components/SiteShell";
import { StatusReportDeck, type StatusReportModel } from "@/components/StatusReportDeck";
import { Button } from "@/components/ui/button";
import {
  cleanPlan,
  currentGate,
  dueDates,
  fmtMonth,
  fmtShort,
  GATES,
  gateDates,
  planSheets,
  projectOf,
  roleOf,
  ROLES,
  type Plan,
  setTask,
  statusOf,
  TASK_STATUSES,
  toIso,
  type TaskStatus,
} from "@/lib/import/phase2";
import {
  cleanBrief,
  fmtAud,
  resourceTotals,
  suggestCutoverFromPlan,
  suggestDependenciesFromPlan,
  suggestMilestonesFromGates,
} from "@/lib/import/scenarios";
import { useSession } from "@/lib/import/session";
import { downloadXlsx } from "@/lib/xlsx-write";

export const Route = createFileRoute("/deliver")({
  head: () => ({
    meta: [
      { title: "Deliver — EZRP" },
      {
        name: "description",
        content:
          "Track your ERP programme gate by gate: tasks, risks and decisions, each traced back to your current-state maps.",
      },
      { property: "og:title", content: "Deliver — EZRP" },
      {
        property: "og:description",
        content:
          "Track your ERP programme gate by gate: tasks, risks and decisions, each traced back to your current-state maps.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DeliverPage,
});

const DAY = 24 * 3600 * 1000;

function DeliverPage() {
  const s = useSession();
  const done = s.runs.filter((r) => r.status === "done");
  const plan = cleanPlan(s.plan.data);
  const from = new Date(s.startedAt ?? Date.now());
  const gates = useMemo(
    () => gateDates(s.intake.golive, new Date(s.startedAt ?? Date.now()), s.constraints?.date),
    [s.intake.golive, s.startedAt, s.constraints?.date],
  );
  const due = useMemo(
    () => (plan ? dueDates(plan, gates, from) : new Map<string, Date>()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plan, gates],
  );

  if (!done.length)
    return (
      <SiteShell>
        <div className="px-5 py-12">
          <NeedsMaps />
        </div>
      </SiteShell>
    );

  if (!plan || !plan.tasks.length)
    return (
      <SiteShell>
        <div className="mx-auto max-w-xl px-5 py-12 text-center">
          <p className="font-display text-2xl">Build the plan first</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Deliver tracks the plan built from your maps, scope and gotchas.
          </p>
          <Button asChild className="mt-4">
            <Link to="/plan">
              Build the plan <ArrowRight />
            </Link>
          </Button>
        </div>
      </SiteShell>
    );

  const tr = s.tracker;
  const here = currentGate(plan, tr);
  const name = plan.name || s.scope.data?.title || "Your programme";
  const vendor =
    s.intake.vendor && !/not chosen|another/i.test(s.intake.vendor) ? s.intake.vendor : "";
  const allDone = plan.tasks.filter((t) => statusOf(tr, t.id) === "Done").length;
  const gateTasks = plan.tasks.filter((t) => t.gate === here);
  const gateDone = gateTasks.filter((t) => statusOf(tr, t.id) === "Done").length;
  const dueOf = (id: string) => tr.tasks[id]?.due ?? (due.get(id) ? toIso(due.get(id)!) : "");
  const gateDate = gates[here - 1]!;
  const days = Math.max(0, Math.ceil((gateDate.getTime() - Date.now()) / DAY));
  const openRisks = plan.risks.filter((r) => !tr.risks[r.id]?.closed);
  const high = openRisks.filter((r) => r.level === "high").length;
  const noOwner = openRisks.filter((r) => !tr.risks[r.id]?.who?.trim()).length;
  const allDecisions = plan.tasks.filter((t) => t.kind === "decision");
  const decisions = gateTasks.filter((t) => t.kind === "decision" && statusOf(tr, t.id) !== "Done");
  const overdue = decisions.filter((t) => {
    const d = dueOf(t.id);
    return d && d < toIso(new Date());
  }).length;
  const brief = cleanBrief(s.brief);
  const counts = briefCounts(brief);
  const res = resourceTotals(s.resources);

  const report: StatusReportModel = {
    name,
    organisation: s.intake.organisation?.trim() ?? "",
    vendor,
    asOf: new Date(),
    gates,
    here,
    plan,
    tracker: tr,
    brief,
    dueOf,
    allDone,
    gateDone,
    gateTotal: gateTasks.length,
    openRisks,
    highRisks: high,
    noOwnerRisks: noOwner,
    openDecisions: decisions,
    overdueDecisions: overdue,
  };

  return (
    <SiteShell wide>
      {/* Interactive Deliver tracker — hidden when printing the status pack. */}
      <div className="ezrp-stream w-full max-w-none space-y-4 px-4 py-4 md:px-6 print:hidden">
        <ScenarioBar />
        <PageHead
          eyebrow="Deliver"
          title={`${name}: plan and tracker`}
          sub={
            <>
              Built from {done.length} maps, {s.scope.data?.lines?.length ?? 0} scope lines and{" "}
              {(s.gotchas.data?.gotchas ?? []).filter((g) => !s.leftOut.includes(g.id)).length}{" "}
              gotchas.{vendor ? ` ${vendor} ·` : ""} Target go-live {fmtMonth(gates[3]!)}.
            </>
          }
          actions={
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  downloadXlsx(
                    `${name.replace(/\W+/g, "-")}-tracker.xlsx`,
                    planSheets(plan, tr, gates, due),
                  )
                }
              >
                <Download /> Export plan (Excel)
              </Button>
              <Button size="sm" variant="outline" onClick={() => window.print()}>
                <Printer /> Status report (PDF)
              </Button>
            </>
          }
        />

        <GateStepper plan={plan} tracker={tr} dates={gates} here={here} />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi label="Tasks done" value={`${allDone} of ${plan.tasks.length}`}>
            <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[#e3e8f0]">
              <span
                className="block h-full bg-primary"
                style={{ width: `${(allDone / plan.tasks.length) * 100}%` }}
              />
            </span>
            <span className="mt-1.5 block">
              {gateDone} of {gateTasks.length} in this gate
            </span>
          </Kpi>
          <Kpi label="Next gate in" value={`${days} days`}>
            {GATES[here - 1]} · {fmtShort(gateDate)} {gateDate.getFullYear()}
          </Kpi>
          <Kpi label="Open risks" value={`${openRisks.length}${high ? ` · ${high} high` : ""}`}>
            {noOwner ? `${noOwner} with no owner yet` : "Every risk has an owner"}
          </Kpi>
          <Kpi label="Decisions waiting" value={`${decisions.length}`}>
            {overdue ? `${overdue} past their due date` : "None overdue"}
          </Kpi>
        </div>

        <SectionNav />

        <div className="space-y-8">
          <SectionAnchor
            id="milestones"
            title="Milestones"
            aside={
              counts.milestones
                ? `${counts.milestonesOpen} open · ${counts.milestones}`
                : "Gate outcomes for this scenario"
            }
          >
            <BriefLinesPanel
              briefKey="milestones"
              lines={brief.milestones}
              track
              onSuggest={suggestMilestonesFromGates}
              suggestLabel="Suggest from gates"
              empty="Add milestones, or suggest from the five gates."
            />
          </SectionAnchor>

          <SectionAnchor id="workstreams" title="Workstreams" aside="tasks done of total">
            <Panel>
              <WorkstreamMatrix plan={plan} tracker={tr} here={here} />
            </Panel>
          </SectionAnchor>

          <SectionAnchor id="decisions" title="Decisions" aside={`${allDecisions.length}`}>
            <DecisionsPanel decisions={allDecisions} tracker={tr} track />
          </SectionAnchor>

          <SectionAnchor
            id="dependencies"
            title="Dependencies"
            aside={
              counts.dependencies
                ? `${counts.dependenciesOpen} open · ${counts.dependencies}`
                : "What must land first"
            }
          >
            <BriefLinesPanel
              briefKey="dependencies"
              lines={brief.dependencies}
              track
              onSuggest={() => suggestDependenciesFromPlan(plan)}
              suggestLabel="Suggest from plan"
              empty="Add dependencies, or pull likely blockers from Data and Integrations."
            />
          </SectionAnchor>

          <SectionAnchor id="risks" title="Risks" aside={`${openRisks.length} open`}>
            <RisksPanel plan={plan} tracker={tr} track />
          </SectionAnchor>

          <SectionAnchor
            id="resources"
            title="Resources & cost"
            aside={
              res.roles
                ? `${res.roles} roles · ${res.days} days · ${fmtAud(res.cost)}`
                : "Edit on Plan for this scenario"
            }
          >
            <Panel>
              {res.roles === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No resource lines on this scenario yet. Add them on Plan — they stay with this
                  future when you switch scenarios.
                </p>
              ) : (
                <p className="text-sm text-[#4a4a4a]">
                  {res.roles} roles · {res.days} person-days · {fmtAud(res.cost)} estimated. Totals
                  differ per scenario.
                </p>
              )}
            </Panel>
          </SectionAnchor>

          <SectionAnchor
            id="cutover"
            title="Cutover & comms"
            aside={
              counts.cutover
                ? `${counts.cutoverOpen} open · ${counts.cutover}`
                : "Go-live weekend and stakeholder comms"
            }
          >
            <BriefLinesPanel
              briefKey="cutover"
              lines={brief.cutover}
              track
              onSuggest={() => suggestCutoverFromPlan(plan)}
              suggestLabel="Suggest from plan"
              empty="Add cutover and communications lines, or suggest from Cutover workstream tasks."
            />
          </SectionAnchor>

          <SectionAnchor id="tasks" title="Tasks" aside={`${plan.tasks.length}`}>
            <SlicedTasks plan={plan} here={here} dueOf={dueOf} />
          </SectionAnchor>
        </div>

        {plan.thread.steps.length > 0 && (
          <Panel title="Follow one thread, from a pain point to go-live">
            <p className="-mt-1 mb-4 text-sm text-muted-foreground">
              Every pain point on a map can be traced forward.
              {plan.thread.source ? ` This one started at ${plan.thread.source}.` : ""}
            </p>
            <div className="grid gap-3 md:grid-cols-5">
              {plan.thread.steps.map((x, i) => (
                <div key={i} className="relative rounded-lg border border-[#e3e8f0] p-4">
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-primary">
                    {x.label}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-[#6b6b6b]">{x.ref}</p>
                  <p className="mt-2 text-sm">{x.text}</p>
                  {i < plan.thread.steps.length - 1 && (
                    <ArrowRight className="absolute -right-3 top-1/2 hidden size-4 -translate-y-1/2 bg-white text-[#c0c4cc] md:block" />
                  )}
                </div>
              ))}
            </div>
          </Panel>
        )}

        <NextBanner
          title="Next: prove the benefits"
          sub="Each benefit traces back to a pain point on your maps, with a measure, a baseline, a target and an owner, tracked from go-live."
          to="/benefit"
          label="Track the benefits"
        />
      </div>

      <StatusReportDeck model={report} />
    </SiteShell>
  );
}

function Kpi({ label, value, children }: { label: string; value: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-white p-4 text-[#1a1a1a]">
      <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#6b6b6b]">{label}</p>
      <p className="mt-1 font-display text-2xl">{value}</p>
      <div className="mt-1 text-xs text-[#6b6b6b]">{children}</div>
    </div>
  );
}

type Slice = "programme" | "project" | "role" | "person";
const SLICES: { id: Slice; label: string }[] = [
  { id: "programme", label: "Programme" },
  { id: "project", label: "Project" },
  { id: "role", label: "Role" },
  { id: "person", label: "Person" },
];

/**
 * The tracker's task list, sliced: the whole programme, one project (value
 * stream), one role (BA, tester, developer…) or one named person, for this
 * gate or every gate.
 */
function SlicedTasks({
  plan,
  here,
  dueOf,
}: {
  plan: Plan;
  here: number;
  dueOf: (id: string) => string;
}) {
  const s = useSession();
  const tr = s.tracker;
  const [slice, setSlice] = useState<Slice>("programme");
  const [group, setGroup] = useState<string | null>(null);
  const [allGates, setAllGates] = useState(false);
  const today = toIso(new Date());

  const keyOf = (t: Plan["tasks"][number]): string =>
    slice === "project"
      ? projectOf(t, s.runs)
      : slice === "role"
        ? roleOf(t)
        : slice === "person"
          ? tr.tasks[t.id]?.who?.trim() || "No one named yet"
          : "Programme";

  const inGate = plan.tasks.filter((t) => allGates || t.gate === here);
  const groups = new Map<string, Plan["tasks"]>();
  for (const t of inGate) {
    const k = keyOf(t);
    groups.set(k, [...(groups.get(k) ?? []), t]);
  }
  const order =
    slice === "role"
      ? [...groups.keys()].sort(
          (a, b) =>
            (ROLES as readonly string[]).indexOf(a) - (ROLES as readonly string[]).indexOf(b),
        )
      : [...groups.keys()].sort(
          (a, b) =>
            Number(a === "Programme" || a === "No one named yet") -
              Number(b === "Programme" || b === "No one named yet") ||
            groups.get(b)!.length - groups.get(a)!.length,
        );
  const picked = group && groups.has(group) ? group : null;
  const shown = (picked ? groups.get(picked)! : inGate)
    .slice()
    .sort((a, b) => a.gate - b.gate || dueOf(a.id).localeCompare(dueOf(b.id)));

  const stats = (ts: Plan["tasks"]) => {
    const done = ts.filter((t) => statusOf(tr, t.id) === "Done").length;
    const risk = ts.filter((t) => statusOf(tr, t.id) === "At risk").length;
    const late = ts.filter((t) => {
      const d = dueOf(t.id);
      return statusOf(tr, t.id) !== "Done" && d && d < today;
    }).length;
    return { done, risk, late };
  };

  const pill = (on: boolean) =>
    `rounded-full px-3 py-1 text-[13px] font-medium transition ${
      on ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
    }`;

  return (
    <Panel
      title={picked ? picked : allGates ? "Every gate" : `This gate: ${GATES[here - 1]}`}
      aside={`${shown.length} tasks`}
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div
          className="flex rounded-full border border-border p-0.5"
          role="group"
          aria-label="View by"
        >
          {SLICES.map((x) => (
            <button
              key={x.id}
              type="button"
              className={pill(slice === x.id)}
              aria-pressed={slice === x.id}
              onClick={() => {
                setSlice(x.id);
                setGroup(null);
              }}
            >
              {x.label}
            </button>
          ))}
        </div>
        <div
          className="flex rounded-full border border-border p-0.5"
          role="group"
          aria-label="Gates"
        >
          <button type="button" className={pill(!allGates)} onClick={() => setAllGates(false)}>
            This gate
          </button>
          <button type="button" className={pill(allGates)} onClick={() => setAllGates(true)}>
            All gates
          </button>
        </div>
      </div>

      {slice !== "programme" && (
        <div className="mb-4 grid gap-2 [grid-template-columns:repeat(auto-fill,minmax(min(100%,12rem),1fr))]">
          {order.map((k) => {
            const ts = groups.get(k)!;
            const st = stats(ts);
            const on = picked === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setGroup(on ? null : k)}
                aria-pressed={on}
                className={`min-w-0 rounded-lg border px-3 py-2 text-left text-sm transition ${
                  on ? "border-primary bg-[#fff6ef]" : "border-[#e6e1d8] hover:border-primary"
                }`}
              >
                <span className="block truncate font-semibold">{k}</span>
                <span className="mt-1 block h-1 overflow-hidden rounded-full bg-[#e3e8f0]">
                  <span
                    className="block h-full bg-primary"
                    style={{ width: `${(st.done / ts.length) * 100}%` }}
                  />
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {st.done} of {ts.length} done
                  {st.late ? ` · ${st.late} late` : ""}
                  {st.risk ? ` · ${st.risk} at risk` : ""}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="-mx-5 overflow-x-auto">
        <table className="w-full min-w-[980px] text-sm">
          <thead className="text-left font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#6b6b6b]">
            <tr>
              <th className="px-5 py-2 font-normal">Task</th>
              {allGates && <th className="px-2 py-2 font-normal">Gate</th>}
              <th className="px-2 py-2 font-normal">Project</th>
              <th className="px-2 py-2 font-normal">Role</th>
              <th className="px-2 py-2 font-normal">Who</th>
              <th className="px-2 py-2 font-normal">Due</th>
              <th className="px-2 py-2 font-normal">Status</th>
              <th className="px-5 py-2 font-normal">Comes from</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((t) => {
              const st = statusOf(tr, t.id);
              return (
                <tr
                  key={t.id}
                  data-search-id={`task:${t.id}`}
                  className="border-t border-[#eef0f4] align-top"
                >
                  <td className="px-5 py-2.5">
                    <Commentable kind="task" id={t.id} label={t.title} className="pr-8">
                      {t.title}
                      {t.kind === "decision" && (
                        <span className="ml-2 rounded-full bg-[#fff1c2] px-1.5 py-0.5 text-[11px] text-[#7a5a00]">
                          Decision
                        </span>
                      )}
                      <span className="block text-xs text-muted-foreground">{t.workstream}</span>
                    </Commentable>
                  </td>
                  {allGates && <td className="px-2 py-2.5 text-[#4a4a4a]">{t.gate}</td>}
                  <td className="px-2 py-2.5 text-[#4a4a4a]">{projectOf(t, s.runs)}</td>
                  <td className="px-2 py-2.5 text-[#4a4a4a]">{roleOf(t)}</td>
                  <td className="px-2 py-2">
                    <input
                      value={tr.tasks[t.id]?.who ?? ""}
                      onChange={(e) => setTask(t.id, { who: e.target.value })}
                      placeholder={t.owner || "Name"}
                      className="w-36 rounded border border-transparent bg-transparent px-1.5 py-0.5 hover:border-border focus:border-border"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="date"
                      value={dueOf(t.id)}
                      onChange={(e) => setTask(t.id, { due: e.target.value })}
                      className="rounded border border-transparent bg-transparent px-1 py-0.5 text-sm hover:border-border focus:border-border"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <select
                      value={st}
                      onChange={(e) => setTask(t.id, { status: e.target.value as TaskStatus })}
                      className={`rounded-full border-0 px-2 py-0.5 text-xs ${statusCls[st] ?? ""}`}
                      aria-label={`Status of ${t.title}`}
                    >
                      {TASK_STATUSES.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-5 py-2.5 font-mono text-xs text-[#6b6b6b]">{t.from}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
