import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { docControl } from "@/lib/import/doc-control";
import { ArrowRight, Download, Presentation, Printer } from "lucide-react";
import { useEffect, useMemo, type ReactNode } from "react";

import {
  GateStepper,
  NeedsMaps,
  NextBanner,
  PageHead,
  Panel,
  WorkstreamMatrix,
} from "@/components/delivery";
import { ChangeBar } from "@/components/ChangeControl";
import {
  BriefLinesPanel,
  DecisionsPanel,
  PlanSectionShell,
  RisksPanel,
  SectionAnchor,
  briefCounts,
  type SectionId,
} from "@/components/PlanSections";
import { ProgrammeTasks } from "@/components/ProgrammeTasks";
import { SiteShell } from "@/components/SiteShell";
import { StatusReportDeck } from "@/components/StatusReportDeck";
import type { StatusReportModel } from "@/lib/import/status-report";
import { Button } from "@/components/ui/button";
import { useProgrammeScenario } from "@/hooks/use-programme-scenario";
import {
  cleanPlan,
  currentGate,
  decisionStatusOf,
  dueDates,
  fmtMonth,
  fmtShort,
  GATES,
  gateDates,
  planReadme,
  isRiskOpen,
  planSheets,
  statusOf,
  toIso,
} from "@/lib/import/phase2";
import { optPlanSection, optSearchStr, withSearch } from "@/lib/import/programme-url";
import { focusSearchTarget } from "@/lib/import/search-focus";
import {
  cleanBrief,
  fmtAud,
  resourceTotals,
  suggestAnalysisFromMaps,
  suggestCutoverFromPlan,
  suggestDependenciesFromPlan,
  suggestMilestonesFromGates,
} from "@/lib/import/scenarios";
import { useSession } from "@/lib/import/session";
import { TasksCsvButton } from "@/components/ProjectPackButton";
import { SendToJiraButton } from "@/components/SendToJira";
import { downloadXlsx, exportStem } from "@/lib/xlsx-write";

type DeliverSearch = {
  scenario?: string | undefined;
  section?: SectionId | undefined;
  task?: string | undefined;
  decision?: string | undefined;
  risk?: string | undefined;
};

export const Route = createFileRoute("/app/deliver")({
  validateSearch: (search: Record<string, unknown>): DeliverSearch => {
    const scenario = optSearchStr(search, "scenario");
    const section = optPlanSection(search);
    const task = optSearchStr(search, "task");
    const decision = optSearchStr(search, "decision");
    const risk = optSearchStr(search, "risk");
    return {
      ...(scenario ? { scenario } : {}),
      ...(section ? { section } : {}),
      ...(task ? { task } : {}),
      ...(decision ? { decision } : {}),
      ...(risk ? { risk } : {}),
    };
  },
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
  const navigate = useNavigate({ from: Route.fullPath });
  const search = Route.useSearch();
  useProgrammeScenario(search.scenario);
  const done = s.runs.filter((r) => r.status === "done");
  const plan = cleanPlan(s.plan.data);

  const patchSearch = (patch: Record<string, string | undefined | null>) => {
    void navigate({
      search: (prev) =>
        withSearch(
          {
            scenario: prev.scenario,
            section: prev.section,
            task: prev.task,
            decision: prev.decision,
            risk: prev.risk,
          },
          patch,
        ),
      resetScroll: false,
    });
  };

  useEffect(() => {
    if (!search.decision) return;
    focusSearchTarget(`decision:${search.decision}`);
  }, [search.decision, plan]);

  useEffect(() => {
    if (!search.risk) return;
    focusSearchTarget(`risk:${search.risk}`);
  }, [search.risk, plan]);

  useEffect(() => {
    if (!search.section) return;
    const t = window.setTimeout(() => {
      document.getElementById(search.section!)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 80);
    return () => window.clearTimeout(t);
  }, [search.section, plan]);
  const from = new Date(s.startedAt ?? Date.now());
  const gates = useMemo(
    () =>
      gateDates(
        s.intake.golive,
        new Date(s.startedAt ?? Date.now()),
        s.constraints?.date,
        s.constraints?.blackout,
      ),
    [s.intake.golive, s.startedAt, s.constraints?.date, s.constraints?.blackout],
  );
  const due = useMemo(
    () => (plan ? dueDates(plan, gates, from, s.constraints?.blackout) : new Map<string, Date>()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plan, gates, s.constraints?.blackout],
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
            <Link to="/app/plan">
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
  const openRisks = plan.risks.filter((r) => isRiskOpen(tr, r.id));
  const high = openRisks.filter((r) => r.level === "high").length;
  const noOwner = openRisks.filter((r) => !tr.risks[r.id]?.who?.trim()).length;
  const allDecisions = plan.tasks.filter((t) => t.kind === "decision");
  const decisions = gateTasks.filter(
    (t) => t.kind === "decision" && decisionStatusOf(tr, t.id) === "Open",
  );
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
                    `${exportStem(s.intake.organisation || name, "tracker")}.xlsx`,
                    planSheets(plan, tr, gates, due),
                    {
                      ...planReadme(plan, tr, gates, s.intake.organisation || name, "tracker"),
                      control: docControl(s, "plan"),
                    },
                  )
                }
              >
                <Download /> Export plan (Excel)
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  const [{ statusDeck }, { downloadPptx }] = await Promise.all([
                    import("@/lib/import/decks"),
                    import("@/lib/pptx-write"),
                  ]);
                  downloadPptx(
                    `${exportStem(s.intake.organisation || name, "status")}.pptx`,
                    statusDeck({ ...report, asOf: new Date() }),
                  );
                }}
              >
                <Presentation /> Status pack (PowerPoint)
              </Button>
              <SendToJiraButton />
              <TasksCsvButton />
              <Button size="sm" variant="outline" onClick={() => window.print()}>
                <Printer /> Status report (PDF)
              </Button>
            </>
          }
        />
        <ChangeBar area="deliver" />

        <GateStepper plan={plan} tracker={tr} dates={gates} here={here} />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi label="Tasks done" value={`${allDone} of ${plan.tasks.length}`}>
            <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[#e4e9e6]">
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
            {noOwner ? `${noOwner} without a named person yet` : "Every risk has a named person"}
          </Kpi>
          <Kpi label="Decisions waiting" value={`${decisions.length}`}>
            {overdue ? `${overdue} past their due date` : "None overdue"}
          </Kpi>
        </div>

        <PlanSectionShell
          {...(search.section ? { section: search.section } : {})}
          onSection={(id) => patchSearch({ section: id })}
        >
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

          <SectionAnchor
            id="analysis"
            title="Analysis & elicitation"
            aside={
              counts.analysis
                ? `${counts.analysisOpen} open · ${counts.analysis}`
                : "Workshops, RACI, personas, requirements"
            }
          >
            <BriefLinesPanel
              briefKey="analysis"
              lines={brief.analysis}
              track
              onSuggest={suggestAnalysisFromMaps}
              suggestLabel="Suggest from maps"
              empty="Add BA initiation, planning and elicitation lines, or suggest from map layers."
            />
          </SectionAnchor>

          <SectionAnchor id="decisions" title="Decisions" aside={`${allDecisions.length}`}>
            <DecisionsPanel
              decisions={allDecisions}
              tracker={tr}
              track
              focus={search.decision}
              onFocus={(id) =>
                patchSearch({
                  decision: id ?? null,
                  section: "decisions",
                  task: null,
                })
              }
            />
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
              tasks={plan.tasks}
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
                : "Go-live on a work day and stakeholder comms"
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
            <ProgrammeTasks
              plan={plan}
              tracker={tr}
              dueOf={dueOf}
              focus={search.task}
              linkPath="/app/deliver"
              onFocusChange={(id) =>
                patchSearch({
                  task: id ?? null,
                  section: "tasks",
                  decision: null,
                })
              }
            />
          </SectionAnchor>
        </PlanSectionShell>

        {plan.thread.steps.length > 0 && (
          <Panel title="Follow one thread, from a pain point to go-live">
            <p className="-mt-1 mb-4 text-sm text-muted-foreground">
              Every pain point on a map can be traced forward.
              {plan.thread.source ? ` This one started at ${plan.thread.source}.` : ""}
            </p>
            <div className="grid gap-3 md:grid-cols-5">
              {plan.thread.steps.map((x, i) => (
                <div key={i} className="relative rounded-lg border border-[#e4e9e6] p-4">
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-primary">
                    {x.label}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-[#6b6b6b]">{x.ref}</p>
                  <p className="mt-2 text-sm">{x.text}</p>
                  {i < plan.thread.steps.length - 1 && (
                    <ArrowRight className="absolute -right-3 top-1/2 hidden size-4 -translate-y-1/2 bg-white text-[#c0c5c2] md:block" />
                  )}
                </div>
              ))}
            </div>
          </Panel>
        )}

        <NextBanner
          title="Next: prove the benefits"
          sub="Each benefit traces back to a pain point on your maps, with a measure, a baseline, a target and an owner, tracked from go-live."
          to="/app/benefit"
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
