import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronDown, Download } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import {
  ErrorNote,
  GateStepper,
  levelCls,
  NeedsMaps,
  NextBanner,
  PageHead,
  Panel,
  WorkstreamMatrix,
} from "@/components/delivery";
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
  planReadme,
  planSheets,
  restorePhase,
  setTask,
  stampPhase,
  toIso,
  type PlanTask,
} from "@/lib/import/phase2";
import { getSession, setSession, useSession } from "@/lib/import/session";
import { downloadXlsx, exportStem } from "@/lib/xlsx-write";
import { GOLIVE } from "@/lib/import/intake-options";
import { Versions } from "@/components/Versions";
import { AiWorking, GenerateCard } from "@/components/AiWorking";
import { stopAll } from "@/lib/import/versions";

export const Route = createFileRoute("/plan")({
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
  const done = s.runs.filter((r) => r.status === "done");
  const working =
    s.plan.status === "working" || s.scope.status === "working" || s.connects.status === "working";
  const plan = cleanPlan(s.plan.data);
  const [open, setOpen] = useState<number[]>([1, 2]);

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
    <SiteShell>
      <div className="ezrp-stream mx-auto max-w-[1400px] space-y-6 px-5 py-8 md:px-8">
        <PageHead
          eyebrow="Plan"
          title={`${name}: the plan`}
          sub={
            <>
              Built from {done.length} maps, {s.scope.data?.lines?.length ?? 0} scope lines and{" "}
              {gotchaCount} gotchas.{vendor ? ` ${vendor} ·` : ""} Target go-live{" "}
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
                    `${exportStem(s.intake.organisation || name, "plan")}.xlsx`,
                    planSheets(plan, s.tracker, gates, due),
                    planReadme(plan, s.tracker, gates, s.intake.organisation || name, "plan"),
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

            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
              <div className="space-y-6">
                <Panel title="Workstreams by gate" aside="tasks done of total">
                  <WorkstreamMatrix plan={plan} tracker={s.tracker} />
                </Panel>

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
                        className="flex w-full flex-wrap items-baseline gap-x-3 px-5 py-4 text-left"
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
                                <tr key={t.id} className="border-t border-[#eef0f4] align-top">
                                  <td className="px-5 py-2.5">
                                    {t.title}
                                    {t.kind !== "task" && (
                                      <span
                                        className={`ml-2 rounded-full px-1.5 py-0.5 text-[11px] ${KIND[t.kind]}`}
                                      >
                                        {t.kind === "decision" ? "Decision" : "Test"}
                                      </span>
                                    )}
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

              <aside className="space-y-4 xl:sticky xl:top-24">
                <Panel title="Risks" aside={`${plan.risks.length}`}>
                  <ul className="space-y-3 text-sm">
                    {plan.risks.map((r) => (
                      <li key={r.id} className="border-b border-[#eef0f4] pb-3 last:border-0">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs capitalize ${levelCls[r.level] ?? ""}`}
                        >
                          {r.level}
                        </span>
                        <p className="mt-1 font-medium">
                          {r.id} {r.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {r.owner} · from {r.from}
                        </p>
                        {r.mitigation && (
                          <p className="mt-1 text-xs text-[#4a4a4a]">{r.mitigation}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                </Panel>
              </aside>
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
      <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-3 gap-y-1 px-5 py-4">
        <ChevronDown className="size-4 self-center transition group-open:rotate-180" />
        <span className="font-display text-xl font-bold">Constraints</span>
        <span className="text-sm text-muted-foreground">
          {filled
            ? `${filled} set · the plan's dates, sequence and risks respect them`
            : "Fixed dates, blackout periods, people, budget. Add what applies, then regenerate."}
        </span>
      </summary>
      <div className="grid gap-4 border-t border-[#eef0f4] px-5 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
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
        <div className="border-t border-[#eef0f4] px-5 py-4 text-sm">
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
