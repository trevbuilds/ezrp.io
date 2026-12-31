import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { docControl } from "@/lib/import/doc-control";
import { ChevronDown, Columns2, Download, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import {
  ErrorNote,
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
  type SectionId,
} from "@/components/PlanSections";
import { ProgrammeTasks } from "@/components/ProgrammeTasks";
import { ProjectPackButton, TasksCsvButton } from "@/components/ProjectPackButton";
import { SendToJiraButton } from "@/components/SendToJira";
import { SiteShell } from "@/components/SiteShell";
import { Button } from "@/components/ui/button";
import { useEditLog } from "@/hooks/use-edit-log";
import { logActivity } from "@/lib/import/activity";
import { useProgrammeScenario } from "@/hooks/use-programme-scenario";
import {
  buildPlan,
  cleanPlan,
  dueDates,
  fmtMonth,
  CONSTRAINT_FIELDS,
  gateDates,
  inputsNow,
  planReadme,
  planSheets,
  restorePhase,
  stampPhase,
  syncOutsideDecisions,
  toIso,
} from "@/lib/import/phase2";
import { optPlanSection, optSearchStr, withSearch } from "@/lib/import/programme-url";
import {
  addResourceLine,
  cleanBrief,
  clearResourceRate,
  compareScenarios,
  fmtAud,
  removeResourceLine,
  resourceTotals,
  setResourceLine,
  suggestAnalysisFromMaps,
  suggestCutoverFromPlan,
  suggestDependenciesFromPlan,
  suggestMilestonesFromGates,
  suggestResourcesFromPlan,
  type ScenarioTotals,
} from "@/lib/import/scenarios";
import { getSession, setSession, useSession } from "@/lib/import/session";
import { focusSearchTarget } from "@/lib/import/search-focus";
import { downloadXlsx, exportStem } from "@/lib/xlsx-write";
import { GOLIVE } from "@/lib/import/intake-options";
import { Versions } from "@/components/Versions";
import { AiWorking, GenerateCard } from "@/components/AiWorking";
import { SourceCheckLine } from "@/components/GotchaSources";
import { Known } from "@/components/Known";
import { stopAll } from "@/lib/import/versions";

type PlanSearch = {
  scenario?: string | undefined;
  section?: SectionId | undefined;
  task?: string | undefined;
  risk?: string | undefined;
  decision?: string | undefined;
};

export const Route = createFileRoute("/app/plan")({
  validateSearch: (search: Record<string, unknown>): PlanSearch => {
    const scenario = optSearchStr(search, "scenario");
    const section = optPlanSection(search);
    const task = optSearchStr(search, "task");
    const risk = optSearchStr(search, "risk");
    const decision = optSearchStr(search, "decision");
    return {
      ...(scenario ? { scenario } : {}),
      ...(section ? { section } : {}),
      ...(task ? { task } : {}),
      ...(risk ? { risk } : {}),
      ...(decision ? { decision } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "Your plan — EZRP" },
      {
        name: "description",
        content:
          "Your scope, gotchas and gaps turned into tasks, decisions and risks across five gates, from mobilise to benefits owned.",
      },
      { property: "og:title", content: "Your plan — EZRP" },
      {
        property: "og:description",
        content:
          "Your scope, gotchas and gaps turned into tasks, decisions and risks across five gates, from mobilise to benefits owned.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlanPage,
});

function PlanPage() {
  const s = useSession();
  const navigate = useNavigate({ from: Route.fullPath });
  const search = Route.useSearch();
  useProgrammeScenario(search.scenario);
  const done = s.runs.filter((r) => r.status === "done");
  const working =
    s.plan.status === "working" || s.scope.status === "working" || s.connects.status === "working";
  const plan = cleanPlan(s.plan.data);
  const [compare, setCompare] = useState<ScenarioTotals[] | null>(null);
  const resources = s.resources ?? [];
  const totals = useMemo(() => resourceTotals(resources), [resources]);
  const brief = useMemo(() => cleanBrief(s.brief), [s.brief]);
  const decisions = useMemo(() => (plan?.tasks ?? []).filter((t) => t.kind === "decision"), [plan]);

  const patchSearch = (patch: Record<string, string | undefined | null>) => {
    void navigate({
      search: (prev) =>
        withSearch(
          {
            scenario: prev.scenario,
            section: prev.section,
            task: prev.task,
            risk: prev.risk,
            decision: prev.decision,
          },
          patch,
        ),
      resetScroll: false,
    });
  };

  useEffect(() => {
    // Read the live session: on a fresh page load the first render is the empty
    // server copy, which would make this think there are no maps.
    const cur = getSession();
    if (
      cur.plan.status === "idle" &&
      !cur.plan.stopped &&
      cur.runs.some((r) => r.status === "done")
    )
      void buildPlan();
    else if (cur.plan.data && (cur.scope.data?.outside ?? []).some((o) => o?.name))
      syncOutsideDecisions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Programme search: flash a risk row when opened via ⌘K.
  useEffect(() => {
    if (!search.risk) return;
    focusSearchTarget(`risk:${search.risk}`);
  }, [search.risk, plan]);

  useEffect(() => {
    if (!search.decision) return;
    focusSearchTarget(`decision:${search.decision}`);
  }, [search.decision, plan]);

  // Deep-link section into view once.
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
    () =>
      plan
        ? dueDates(plan, gates, new Date(s.startedAt ?? Date.now()), s.constraints?.blackout)
        : new Map<string, Date>(),
    [plan, gates, s.startedAt, s.constraints?.blackout],
  );
  const vendor =
    s.intake.vendor && !/not chosen|another/i.test(s.intake.vendor) ? s.intake.vendor : "";
  const gotchaCount = (s.gotchas.data?.gotchas ?? []).filter(
    (g) => !s.leftOut.includes(g.id),
  ).length;
  const name = plan?.name || s.scope.data?.title || "Your programme";
  const scenarioCount = s.scenarios?.length ?? 0;

  if (!done.length)
    return (
      <SiteShell>
        <div className="px-5 py-12">
          <NeedsMaps />
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Or start from the library:{" "}
            <Link to="/app/build" className="underline">
              build a plan from library picks
            </Link>
          </p>
        </div>
      </SiteShell>
    );

  return (
    <SiteShell wide>
      <div className="ezrp-stream w-full max-w-none space-y-4 px-4 py-4 md:px-6">
        <PageHead
          eyebrow="Plan"
          title={`${name}: the plan`}
          sub={
            <>
              Built from {done.length} maps, {s.scope.data?.lines?.length ?? 0} scope lines and{" "}
              {gotchaCount} gotchas.{vendor ? ` ${vendor} ·` : ""} Target go-live{" "}
              <select
                value={s.intake.golive || "Not set yet"}
                onChange={(e) => {
                  setSession((cur) => ({ intake: { ...cur.intake, golive: e.target.value } }));
                  logActivity(
                    "details-changed",
                    "Project",
                    "Changed the project details: target go-live",
                  );
                }}
                className="rounded border border-border bg-background px-1 py-0.5 text-sm text-foreground"
                aria-label="Target go-live"
              >
                {GOLIVE.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>{" "}
              ({fmtMonth(gates[3]!)}).
            </>
          }
          actions={
            <>
              <Button asChild size="sm" variant="outline">
                <Link to="/app/tests">Test scenarios</Link>
              </Button>
              {scenarioCount > 1 && (
                <Button
                  size="sm"
                  variant={compare ? "secondary" : "outline"}
                  aria-expanded={!!compare}
                  onClick={() => setCompare((cur) => (cur ? null : compareScenarios()))}
                >
                  <Columns2 /> {compare ? "Hide compare" : "Compare"}
                </Button>
              )}
              <Versions
                what="the plan"
                madeAt={s.plan.madeAt}
                history={s.plan.history}
                data={s.plan.data}
                basis={s.plan.basis}
                inputs={s.plan.inputs}
                now={working ? null : inputsNow("plan")}
                error={s.plan.status === "done" ? s.plan.error : undefined}
                cut={s.plan.cut}
                working={working}
                onRegenerate={() => void buildPlan()}
                onRestore={(i) => restorePhase("plan", i)}
                onStamp={(n) => stampPhase("plan", n)}
              />
              <Button
                size="sm"
                variant="outline"
                disabled={!plan?.tasks.length || working}
                onClick={() =>
                  plan &&
                  downloadXlsx(
                    `${exportStem(s.intake.organisation || name, "plan")}.xlsx`,
                    planSheets(plan, s.tracker, gates, due),
                    {
                      ...planReadme(plan, s.tracker, gates, s.intake.organisation || name, "plan"),
                      control: docControl(s, "plan"),
                    },
                  )
                }
              >
                <Download /> Export plan (Excel)
              </Button>
              {!!plan?.tasks.length && !working && <SendToJiraButton />}
              {!!plan?.tasks.length && !working && <TasksCsvButton />}
              {!!plan?.tasks.length && !working && <ProjectPackButton />}
            </>
          }
        />
        <ChangeBar area="plan" />

        {compare && compare.length > 1 && (
          <ScenarioCompare
            rows={compare}
            {...(s.activeScenarioId ? { activeId: s.activeScenarioId } : {})}
            onClose={() => setCompare(null)}
          />
        )}

        {s.plan.status === "error" && (
          <ErrorNote
            text={s.plan.error ?? "Couldn't build the plan."}
            onRetry={() => void buildPlan()}
          />
        )}
        <ConstraintsPanel shaped={plan?.shaped ?? []} />

        {s.scope.status === "working" && (
          <AiWorking
            text="Working out the scope first…"
            phase={s.scope}
            onStop={stopAll}
            reads={`${done.length} maps`}
          />
        )}
        {s.connects.status === "working" && s.scope.status !== "working" && (
          <AiWorking
            text="Finding the integrations and system decisions first…"
            phase={s.connects}
            onStop={stopAll}
            reads={`${done.length} maps and ${s.scope.data?.lines?.length ?? 0} scope lines`}
            before={["Scope worked out"]}
          />
        )}
        {!working && <SourceCheckLine />}
        {s.plan.status === "working" && (
          <AiWorking
            text="Building your plan…"
            phase={s.plan}
            onStop={stopAll}
            reads={`${done.length} maps, ${s.scope.data?.lines?.length ?? 0} scope lines, ${gotchaCount} gotchas and ${s.connects.data?.integrations?.length ?? 0} integrations`}
            before={["Scope worked out", "Integrations found"]}
          />
        )}
        {s.plan.status === "idle" && s.plan.stopped && !working && (
          <GenerateCard what="the plan" onGenerate={() => void buildPlan()} />
        )}

        {plan && plan.tasks.length > 0 && (
          <>
            <GateStepper plan={plan} tracker={s.tracker} dates={gates} />

            <PlanSectionShell
              {...(search.section ? { section: search.section } : {})}
              onSection={(id) => patchSearch({ section: id })}
            >
              <SectionAnchor
                id="milestones"
                title="Milestones"
                aside={
                  brief.milestones.length
                    ? `${brief.milestones.length}`
                    : "Gate outcomes for this scenario"
                }
              >
                <BriefLinesPanel
                  briefKey="milestones"
                  lines={brief.milestones}
                  onSuggest={suggestMilestonesFromGates}
                  suggestLabel="Suggest from gates"
                  empty="Add milestones, or suggest from the five gates."
                />
              </SectionAnchor>

              <SectionAnchor id="workstreams" title="Workstreams" aside="tasks done of total">
                <Panel>
                  <WorkstreamMatrix plan={plan} tracker={s.tracker} />
                </Panel>
              </SectionAnchor>

              <SectionAnchor
                id="analysis"
                title="Analysis & elicitation"
                aside={
                  brief.analysis.length
                    ? `${brief.analysis.length}`
                    : "Workshops, RACI, personas, requirements"
                }
              >
                <BriefLinesPanel
                  briefKey="analysis"
                  lines={brief.analysis}
                  onSuggest={suggestAnalysisFromMaps}
                  suggestLabel="Suggest from maps"
                  empty="Add BA initiation, planning and elicitation lines, or suggest from map stakeholders, workshops and requirements."
                />
              </SectionAnchor>

              <SectionAnchor id="decisions" title="Decisions" aside={`${decisions.length}`}>
                <DecisionsPanel
                  decisions={decisions}
                  tracker={s.tracker}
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
                  brief.dependencies.length
                    ? `${brief.dependencies.length}`
                    : "What must land first"
                }
              >
                <BriefLinesPanel
                  briefKey="dependencies"
                  lines={brief.dependencies}
                  tasks={plan.tasks}
                  onSuggest={() => suggestDependenciesFromPlan(plan)}
                  suggestLabel="Suggest from plan"
                  empty="Add dependencies, or pull likely blockers from Data and Integrations."
                />
              </SectionAnchor>

              <SectionAnchor id="risks" title="Risks" aside={`${plan.risks.length}`}>
                <RisksPanel plan={plan} tracker={s.tracker} />
              </SectionAnchor>

              <SectionAnchor
                id="resources"
                title="Resources & cost"
                aside={
                  resources.length
                    ? `${totals.roles} roles · ${totals.days} days · ${fmtAud(totals.cost)}`
                    : "Effort and rates for this scenario"
                }
              >
                <ResourcesPanel totals={totals} canSuggest={!!plan.tasks.length} bare />
              </SectionAnchor>

              <SectionAnchor
                id="cutover"
                title="Cutover & comms"
                aside={
                  brief.cutover.length
                    ? `${brief.cutover.length}`
                    : "Go-live on a work day and stakeholder comms"
                }
              >
                <BriefLinesPanel
                  briefKey="cutover"
                  lines={brief.cutover}
                  onSuggest={() => suggestCutoverFromPlan(plan)}
                  suggestLabel="Suggest from plan"
                  empty="Add cutover and communications lines, or suggest from Cutover workstream tasks."
                />
              </SectionAnchor>

              <SectionAnchor id="tasks" title="Tasks" aside={`${plan.tasks.length}`}>
                <ProgrammeTasks
                  plan={plan}
                  tracker={s.tracker}
                  dueOf={(id) =>
                    s.tracker.tasks[id]?.due ?? (due.get(id) ? toIso(due.get(id)!) : "")
                  }
                  focus={search.task}
                  linkPath="/app/plan"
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

            {!working && (
              <NextBanner
                title="Next: run it"
                sub="Deliver tracks where you are, what's at risk and what's waiting on a decision, gate by gate."
                to="/app/deliver"
                label="Start delivering"
              />
            )}
          </>
        )}
      </div>
    </SiteShell>
  );
}

function ResourcesPanel({
  totals,
  canSuggest,
  bare,
}: {
  totals: { days: number; cost: number; roles: number };
  canSuggest: boolean;
  /** When true, skip the outer details chrome (section header already shown). */
  bare?: boolean;
}) {
  const s = useSession();
  const rows = s.resources ?? [];
  const body = (
    <>
      <div className="mb-3 flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => addResourceLine()}>
          <Plus className="size-3.5" /> Add line
        </Button>
        {canSuggest && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => suggestResourcesFromPlan()}
          >
            Suggest from plan roles
          </Button>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Add roles with person-days and an optional daily rate (AUD). Totals stay with this
          scenario when you switch futures.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#6b6b6b]">
              <tr>
                <th className="py-2 pr-2 font-normal">Role</th>
                <th className="px-2 py-2 font-normal">Days</th>
                <th className="px-2 py-2 font-normal">Rate (AUD/day)</th>
                <th className="px-2 py-2 font-normal">Cost</th>
                <th className="px-2 py-2 font-normal">Note</th>
                <th className="py-2 pl-2 font-normal" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const days = Number(r.days) || 0;
                const rate = Number(r.rate) || 0;
                return (
                  <tr key={r.id} className="border-t border-[#eef1ef] align-top">
                    <td className="py-2 pr-2">
                      <input
                        value={r.role}
                        onChange={(e) => setResourceLine(r.id, { role: e.target.value })}
                        placeholder="e.g. Functional consultant"
                        className="w-full min-w-[10rem] rounded border border-transparent px-1.5 py-0.5 hover:border-border focus:border-border"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        step={0.5}
                        placeholder="0"
                        aria-label={`Days for ${r.role || "this role"}`}
                        value={r.days || ""}
                        onChange={(e) =>
                          setResourceLine(r.id, { days: Number(e.target.value) || 0 })
                        }
                        className="w-20 rounded border border-transparent px-1.5 py-0.5 hover:border-border focus:border-border"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        step={50}
                        value={r.rate ?? ""}
                        onChange={(e) => {
                          const v = e.target.value;
                          if (v === "") clearResourceRate(r.id);
                          else setResourceLine(r.id, { rate: Number(v) || 0 });
                        }}
                        placeholder="—"
                        className="w-24 rounded border border-transparent px-1.5 py-0.5 hover:border-border focus:border-border"
                      />
                    </td>
                    <td className="px-2 py-2 tabular-nums text-[#4a4a4a]">
                      {rate ? fmtAud(days * rate) : "—"}
                    </td>
                    <td className="px-2 py-2">
                      <input
                        value={r.note ?? ""}
                        onChange={(e) => setResourceLine(r.id, { note: e.target.value })}
                        placeholder="Optional"
                        className="w-full min-w-[8rem] rounded border border-transparent px-1.5 py-0.5 hover:border-border focus:border-border"
                      />
                    </td>
                    <td className="py-2 pl-2">
                      <button
                        type="button"
                        onClick={() => removeResourceLine(r.id)}
                        className="rounded p-1 text-muted-foreground hover:bg-[#f4f5f7]"
                        aria-label="Remove resource line"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-[#eef1ef] font-medium">
                <td className="py-2.5 pr-2">Total</td>
                <td className="px-2 py-2.5 tabular-nums">{totals.days}</td>
                <td className="px-2 py-2.5" />
                <td className="px-2 py-2.5 tabular-nums">{fmtAud(totals.cost)}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </>
  );

  if (bare) {
    return <Panel>{body}</Panel>;
  }

  return (
    <details className="group rounded-xl border border-border bg-white text-[#1a1a1a]">
      <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-3 gap-y-1 px-5 py-4">
        <ChevronDown className="size-4 self-center transition group-open:rotate-180" />
        <span className="font-display text-xl font-bold">Resources and cost</span>
        <span className="text-sm text-muted-foreground">
          {rows.length
            ? `${totals.roles} roles · ${totals.days} days · ${fmtAud(totals.cost)}`
            : "Effort and rates for this scenario — compare totals across futures"}
        </span>
      </summary>
      <div className="border-t border-[#eef1ef] px-5 py-4">{body}</div>
    </details>
  );
}

function ScenarioCompare({
  rows,
  activeId,
  onClose,
}: {
  rows: ScenarioTotals[];
  activeId?: string;
  onClose: () => void;
}) {
  // Controlled open details: Hide collapses the panel (unmounts via onClose).
  // Native <details open> keeps the chrome; the Hide control always wins.
  return (
    <details
      open
      className="group rounded-xl border border-border/80 bg-white text-[#1a1a1a]"
      onToggle={(e) => {
        if (!(e.currentTarget as HTMLDetailsElement).open) onClose();
      }}
    >
      <summary className="flex list-none flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <ChevronDown className="size-4 shrink-0 transition group-open:rotate-180" aria-hidden />
        <span className="text-base font-semibold tracking-[-0.02em]">Compare scenarios</span>
        <button
          type="button"
          className="ml-auto text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onClose();
          }}
        >
          Hide
        </button>
      </summary>
      <div className="overflow-x-auto border-t border-[#eef1ef] px-4 pb-4 pt-1">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="text-left font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#6b6b6b]">
            <tr>
              <th className="py-2 pr-3 font-normal">Scenario</th>
              <th className="px-2 py-2 font-normal">Tasks</th>
              <th className="px-2 py-2 font-normal">Decisions</th>
              <th className="px-2 py-2 font-normal">Risks</th>
              <th className="px-2 py-2 font-normal">Scope</th>
              <th className="px-2 py-2 font-normal">Integrations</th>
              <th className="px-2 py-2 font-normal">Effort (days)</th>
              <th className="px-2 py-2 font-normal">Cost</th>
              <th className="px-2 py-2 font-normal">Fixed date</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const on = r.id === activeId;
              return (
                <tr key={r.id} className={`border-t border-[#eef1ef] ${on ? "bg-[#f7f8fa]" : ""}`}>
                  <td className="py-2.5 pr-3">
                    <span className="font-medium">{r.name}</span>
                    {on && <span className="ml-2 text-xs text-muted-foreground">open</span>}
                    {r.note && (
                      <span className="mt-0.5 block text-xs text-muted-foreground">{r.note}</span>
                    )}
                  </td>
                  <td className="px-2 py-2.5 tabular-nums">{r.tasks}</td>
                  <td className="px-2 py-2.5 tabular-nums">{r.decisions}</td>
                  <td className="px-2 py-2.5 tabular-nums">{r.risks}</td>
                  <td className="px-2 py-2.5 tabular-nums">{r.scopeLines}</td>
                  <td className="px-2 py-2.5 tabular-nums">{r.integrations}</td>
                  <td className="px-2 py-2.5 tabular-nums">{r.effortDays}</td>
                  <td className="px-2 py-2.5 tabular-nums">{fmtAud(r.cost)}</td>
                  <td className="px-2 py-2.5 text-[#4a4a4a]">{r.fixedDate ?? "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** The limits the plan has to respect. Editing them marks the plan as changed, ready to regenerate. */
function ConstraintsPanel({ shaped }: { shaped: { constraint: string; effect: string }[] }) {
  const s = useSession();
  const c = s.constraints ?? {};
  const edits = useEditLog();
  const set = (k: keyof NonNullable<typeof s.constraints>, v: string) => {
    const label = CONSTRAINT_FIELDS.find((f) => f.key === k)?.label ?? "Fixed go-live date";
    edits.note(`${label} (plan constraint)`, c[k], v);
    setSession((cur) => ({ constraints: { ...cur.constraints, [k]: v } }));
  };
  const filled = Object.values(c).filter((v) => v?.trim()).length;
  return (
    <details
      onBlur={edits.commit}
      className="group rounded-xl border border-border bg-white text-[#1a1a1a]"
      open={filled === 0 || undefined}
    >
      <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-3">
        <ChevronDown className="size-4 self-center transition group-open:rotate-180" />
        <span className="font-display text-lg font-bold">Constraints</span>
        <span className="text-sm text-muted-foreground">
          {filled
            ? `${filled} set · the plan's dates, sequence and risks respect them`
            : "Fixed dates, blackout periods, people, budget. Add what applies, then regenerate."}
        </span>
      </summary>
      <div className="grid gap-3 border-t border-[#eef1ef] px-4 py-3 md:grid-cols-2 xl:grid-cols-3">
        <label className="block text-sm">
          <span className="font-medium">Fixed go-live date</span>
          <span className="block text-xs text-muted-foreground">
            Overrides the go-live answer above when set
          </span>
          <input
            type="date"
            value={c.date ?? ""}
            onChange={(e) => set("date", e.target.value)}
            className="mt-1 w-full rounded-md border border-border px-2 py-1.5"
          />
        </label>
        {CONSTRAINT_FIELDS.map((f) => (
          <label key={f.key} className="block text-sm">
            <span className="font-medium">{f.label}</span>
            <textarea
              value={c[f.key] ?? ""}
              onChange={(e) => set(f.key, e.target.value)}
              placeholder={f.hint}
              rows={2}
              className="mt-1 w-full rounded-md border border-border px-2 py-1.5"
            />
            {f.key === "legacy" && (
              <Known field="legacy" value={c.legacy} onUse={(a) => set("legacy", a)} />
            )}
          </label>
        ))}
      </div>
      {shaped.length > 0 && (
        <div className="border-t border-[#eef1ef] px-4 py-3 text-sm">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
            How they shaped this plan
          </p>
          <ul className="mt-2 space-y-1.5">
            {shaped.map((x, i) => (
              <li key={i}>
                <b>{x.constraint}:</b> {x.effect}
              </li>
            ))}
          </ul>
        </div>
      )}
    </details>
  );
}
