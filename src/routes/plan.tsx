import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronDown, Download, Plus, Trash2 } from "lucide-react";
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
import {
  BriefLinesPanel,
  DecisionsPanel,
  RisksPanel,
  SectionAnchor,
  SectionNav,
} from "@/components/PlanSections";
import { ScenarioBar } from "@/components/ScenarioBar";
import { Commentable } from "@/components/StepChat";
import { SiteShell } from "@/components/SiteShell";
import { Button } from "@/components/ui/button";
import {
  buildPlan,
  cleanPlan,
  dueDates,
  fmtMonth,
  fmtShort,
  CONSTRAINT_FIELDS,
  gateDates,
  GATES,
  inputsNow,
  planSheets,
  restorePhase,
  setTask,
  stampPhase,
  toIso,
  type PlanTask,
} from "@/lib/import/phase2";
import {
  addResourceLine,
  cleanBrief,
  clearResourceRate,
  compareScenarios,
  fmtAud,
  removeResourceLine,
  resourceTotals,
  setResourceLine,
  suggestCutoverFromPlan,
  suggestDependenciesFromPlan,
  suggestMilestonesFromGates,
  suggestResourcesFromPlan,
  type ScenarioTotals,
} from "@/lib/import/scenarios";
import { getSession, setSession, useSession } from "@/lib/import/session";
import { focusSearchTarget } from "@/lib/import/search-focus";
import { downloadXlsx } from "@/lib/xlsx-write";
import { GOLIVE } from "@/lib/import/intake-options";
import { Versions } from "@/components/Versions";
import { AiWorking, GenerateCard } from "@/components/AiWorking";
import { stopAll } from "@/lib/import/versions";

type PlanSearch = { task?: string | undefined; risk?: string | undefined };

export const Route = createFileRoute("/plan")({
  validateSearch: (search: Record<string, unknown>): PlanSearch => {
    const task =
      typeof search["task"] === "string" && search["task"] ? search["task"] : undefined;
    const risk =
      typeof search["risk"] === "string" && search["risk"] ? search["risk"] : undefined;
    return { ...(task ? { task } : {}), ...(risk ? { risk } : {}) };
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

const KIND: Record<PlanTask["kind"], string> = {
  decision: "bg-[#fff1c2] text-[#7a5a00]",
  test: "bg-[#e6eefc] text-[#3f5d8c]",
  task: "",
};

function PlanPage() {
  const s = useSession();
  const focus = Route.useSearch();
  const done = s.runs.filter((r) => r.status === "done");
  const working =
    s.plan.status === "working" || s.scope.status === "working" || s.connects.status === "working";
  const plan = cleanPlan(s.plan.data);
  const [open, setOpen] = useState<number[]>([1, 2]);
  const [compare, setCompare] = useState<ScenarioTotals[] | null>(null);
  const resources = s.resources ?? [];
  const totals = useMemo(() => resourceTotals(resources), [resources]);
  const brief = useMemo(() => cleanBrief(s.brief), [s.brief]);
  const decisions = useMemo(
    () => (plan?.tasks ?? []).filter((t) => t.kind === "decision"),
    [plan],
  );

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Programme search: open the gate that holds the task, then flash it.
  useEffect(() => {
    if (!plan || !focus.task) return;
    const t = plan.tasks.find((x) => x.id === focus.task);
    if (!t) return;
    setOpen((cur) => (cur.includes(t.gate) ? cur : [...cur, t.gate]));
    focusSearchTarget(`task:${t.id}`);
  }, [plan, focus.task]);

  useEffect(() => {
    if (!focus.risk) return;
    focusSearchTarget(`risk:${focus.risk}`);
  }, [focus.risk, plan]);

  const gates = useMemo(
    () => gateDates(s.intake.golive, new Date(s.startedAt ?? Date.now()), s.constraints?.date),
    [s.intake.golive, s.startedAt, s.constraints?.date],
  );
  const due = useMemo(
    () =>
      plan ? dueDates(plan, gates, new Date(s.startedAt ?? Date.now())) : new Map<string, Date>(),
    [plan, gates, s.startedAt],
  );
  const vendor =
    s.intake.vendor && !/not chosen|another/i.test(s.intake.vendor) ? s.intake.vendor : "";
  const gotchaCount = (s.gotchas.data?.gotchas ?? []).filter(
    (g) => !s.leftOut.includes(g.id),
  ).length;
  const name = plan?.name || s.scope.data?.title || "Your programme";
  const scenarioName =
    (s.scenarios ?? []).find((x) => x.id === s.activeScenarioId)?.name ?? "Base case";

  if (!done.length)
    return (
      <SiteShell>
        <div className="px-5 py-12">
          <NeedsMaps />
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Or start from the library:{" "}
            <Link to="/build" className="underline">
              build a plan from library picks
            </Link>
          </p>
        </div>
      </SiteShell>
    );

  return (
    <SiteShell wide>
      <div className="ezrp-stream w-full max-w-none space-y-4 px-4 py-4 md:px-6">
        <ScenarioBar
          showCompare
          onCompare={() => setCompare(compareScenarios())}
        />

        {compare && compare.length > 1 && (
          <ScenarioCompare
            rows={compare}
            {...(s.activeScenarioId ? { activeId: s.activeScenarioId } : {})}
            onClose={() => setCompare(null)}
          />
        )}

        <PageHead
          eyebrow="Plan"
          title={`${name}: the plan`}
          sub={
            <>
              Scenario <span className="text-foreground">{scenarioName}</span> · built from{" "}
              {done.length} maps, {s.scope.data?.lines?.length ?? 0} scope lines and {gotchaCount}{" "}
              gotchas.{vendor ? ` ${vendor} ·` : ""} Target go-live{" "}
              <select
                value={s.intake.golive || "Not set yet"}
                onChange={(e) =>
                  setSession((cur) => ({ intake: { ...cur.intake, golive: e.target.value } }))
                }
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
                    `${name.replace(/\W+/g, "-")}-plan.xlsx`,
                    planSheets(plan, s.tracker, gates, due),
                  )
                }
              >
                <Download /> Export plan (Excel)
              </Button>
            </>
          }
        />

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
            <SectionNav />

            <div className="space-y-8">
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
                id="decisions"
                title="Decisions"
                aside={`${decisions.length}`}
              >
                <DecisionsPanel decisions={decisions} tracker={s.tracker} />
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
                    : "Go-live weekend and stakeholder comms"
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

              <SectionAnchor id="tasks" title="Tasks by gate" aside={`${plan.tasks.length}`}>
                <div className="space-y-3">
                  {GATES.map((g, i) => {
                    const n = i + 1;
                    const tasks = plan.tasks.filter((t) => t.gate === n);
                    if (!tasks.length) return null;
                    const isOpen = open.includes(n);
                    return (
                      <section
                        key={g}
                        className="rounded-xl border border-border bg-white text-[#1a1a1a]"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpen((cur) =>
                              cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n],
                            )
                          }
                          className="flex w-full flex-wrap items-baseline gap-x-3 px-4 py-3 text-left"
                        >
                          <ChevronDown
                            className={`size-4 self-center text-muted-foreground transition ${isOpen ? "rotate-180" : ""}`}
                          />
                          <span className="font-display text-xl">
                            {n}. {g}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            {n === 5
                              ? `by ${fmtMonth(gates[i]!)}`
                              : `due ${fmtShort(gates[i]!)} ${gates[i]!.getFullYear()}`}{" "}
                            · {tasks.length} tasks ·{" "}
                            {tasks.filter((t) => t.kind === "decision").length} decisions
                          </span>
                        </button>
                        {isOpen && (
                          <div className="overflow-x-auto border-t border-[#eef0f4]">
                            <table className="w-full min-w-[900px] text-sm">
                              <thead className="text-left font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#6b6b6b]">
                                <tr>
                                  <th className="px-5 py-2 font-normal">Task</th>
                                  <th className="px-2 py-2 font-normal">Workstream</th>
                                  <th className="px-2 py-2 font-normal">Owner</th>
                                  <th className="px-2 py-2 font-normal">Who</th>
                                  <th className="px-2 py-2 font-normal">Due</th>
                                  <th className="px-5 py-2 font-normal">Comes from</th>
                                </tr>
                              </thead>
                              <tbody>
                                {tasks.map((t) => (
                                  <tr
                                    key={t.id}
                                    data-search-id={`task:${t.id}`}
                                    className="border-t border-[#eef0f4] align-top"
                                  >
                                    <td className="px-5 py-2.5">
                                      <Commentable kind="task" id={t.id} label={t.title} className="pr-8">
                                        {t.title}
                                        {t.kind !== "task" && (
                                          <span
                                            className={`ml-2 rounded-full px-1.5 py-0.5 text-[11px] ${KIND[t.kind]}`}
                                          >
                                            {t.kind === "decision" ? "Decision" : "Test"}
                                          </span>
                                        )}
                                      </Commentable>
                                    </td>
                                    <td className="px-2 py-2.5 text-[#4a4a4a]">{t.workstream}</td>
                                    <td className="px-2 py-2.5 text-[#4a4a4a]">{t.owner}</td>
                                    <td className="px-2 py-2">
                                      <input
                                        value={s.tracker.tasks[t.id]?.who ?? ""}
                                        onChange={(e) => setTask(t.id, { who: e.target.value })}
                                        placeholder="Name"
                                        className="w-32 rounded border border-transparent bg-transparent px-1.5 py-0.5 hover:border-border focus:border-border"
                                      />
                                    </td>
                                    <td className="px-2 py-2">
                                      <input
                                        type="date"
                                        value={
                                          s.tracker.tasks[t.id]?.due ??
                                          (due.get(t.id) ? toIso(due.get(t.id)!) : "")
                                        }
                                        onChange={(e) => setTask(t.id, { due: e.target.value })}
                                        className="rounded border border-transparent bg-transparent px-1 py-0.5 text-sm hover:border-border focus:border-border"
                                      />
                                    </td>
                                    <td className="px-5 py-2.5 font-mono text-xs text-[#6b6b6b]">
                                      {t.from}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </section>
                    );
                  })}
                </div>
              </SectionAnchor>
            </div>

            {!working && (
              <NextBanner
                title="Next: run it"
                sub="Deliver tracks where you are, what's at risk and what's waiting on a decision, gate by gate."
                to="/deliver"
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
          <Button type="button" size="sm" variant="ghost" onClick={() => suggestResourcesFromPlan()}>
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
                  <tr key={r.id} className="border-t border-[#eef0f4] align-top">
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
              <tr className="border-t border-[#eef0f4] font-medium">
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
      <div className="border-t border-[#eef0f4] px-5 py-4">{body}</div>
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
  return (
    <Panel
      title="Compare scenarios"
      aside={
        <button type="button" onClick={onClose} className="text-sm text-muted-foreground underline">
          Hide
        </button>
      }
    >
      <div className="overflow-x-auto">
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
                <tr
                  key={r.id}
                  className={`border-t border-[#eef0f4] ${on ? "bg-[#f7f8fa]" : ""}`}
                >
                  <td className="py-2.5 pr-3">
                    <span className="font-medium">{r.name}</span>
                    {on && (
                      <span className="ml-2 text-xs text-muted-foreground">open</span>
                    )}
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
    </Panel>
  );
}

/** The limits the plan has to respect. Editing them marks the plan as changed, ready to regenerate. */
function ConstraintsPanel({ shaped }: { shaped: { constraint: string; effect: string }[] }) {
  const s = useSession();
  const c = s.constraints ?? {};
  const set = (k: keyof NonNullable<typeof s.constraints>, v: string) =>
    setSession((cur) => ({ constraints: { ...cur.constraints, [k]: v } }));
  const filled = Object.values(c).filter((v) => v?.trim()).length;
  return (
    <details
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
      <div className="grid gap-3 border-t border-[#eef0f4] px-4 py-3 md:grid-cols-2 xl:grid-cols-3">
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
          </label>
        ))}
      </div>
      {shaped.length > 0 && (
        <div className="border-t border-[#eef0f4] px-4 py-3 text-sm">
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
