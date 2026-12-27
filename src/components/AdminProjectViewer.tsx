import { useEffect, useMemo, useState, type ReactNode } from "react";

import { Swimlane } from "@/components/Swimlane";
import { isGapLike, isOpenGap } from "@/lib/import/map-edits";
import {
  asAssumptions,
  asPains,
  asQuestions,
  counts,
  drawable,
  type PartialMap,
} from "@/lib/import/process-map";
import type { Gotcha, Scope } from "@/lib/import/phase2";
import type { MapRun, Session } from "@/lib/import/session";
import { flowOrder } from "@/lib/import/swimlane-layout";
import { projectTitle } from "@/lib/saved-projects";

/**
 * Read-only, human-readable view of a saved project for site admins.
 * Outline and maps open inline by default so drawn work is visible without
 * clicking Expand on every row; swimlanes stay full-bleed in the wide shell.
 */

type Props = {
  data: Partial<Session>;
  name?: string | null;
  /** When set, scroll to that map run (all maps still open inline). */
  focusMapId?: string | null;
};

export function AdminProjectViewer({ data, name, focusMapId }: Props) {
  const title = name?.trim() || projectTitle(data);
  const intake = data.intake;
  const outline = data.outline;
  const runs = data.runs ?? [];
  const more = intake?.more ?? {};
  const moreEntries = Object.entries(more).filter(([, v]) => typeof v === "string" && v.trim());
  const doneMaps = runs.filter((r) => r.status === "done").length;
  const [mapsOpen, setMapsOpen] = useState(true);

  return (
    <div className="space-y-6">
      <header>
        <h2 className="font-display text-xl font-medium">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Read-only view of what this person drew and answered. Nothing here can change their
          project.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          {[intake?.organisation, intake?.industry, intake?.vendor, intake?.role, data.project?.phase]
            .filter(Boolean)
            .join(" · ") || "No intake details"}
        </p>
        {data.project?.description ? (
          <p className="mt-2 text-sm text-muted-foreground">{data.project.description}</p>
        ) : null}
      </header>

      <Expander title="Intake & notes" defaultOpen summary={intakeSummary(intake, moreEntries.length)}>
        <dl className="grid gap-2 sm:grid-cols-2">
          {(
            [
              ["Organisation", intake?.organisation],
              ["Role", intake?.role],
              ["Industry", intake?.industry],
              ["Size", intake?.size],
              ["Vendor", intake?.vendor],
              ["Go-live", intake?.golive],
            ] as const
          ).map(([label, value]) =>
            value ? (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-sm">{value}</dd>
              </div>
            ) : null,
          )}
        </dl>
        {moreEntries.length > 0 ? (
          <div className="mt-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Extra answers
            </p>
            {moreEntries.map(([q, a]) => (
              <div key={q} className="rounded-lg border border-border bg-[oklch(0.98_0.003_165)] p-3">
                <p className="text-xs font-medium text-muted-foreground">{q}</p>
                <p className="mt-1 whitespace-pre-wrap text-sm">{a}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">No extra notes answered.</p>
        )}
      </Expander>

      <Expander
        title="Outline"
        defaultOpen={Boolean(outline)}
        summary={
          outline
            ? `${outline.processes.length} process${outline.processes.length === 1 ? "" : "es"} · ${data.outlineStatus ?? "done"}`
            : (data.outlineStatus ?? "none")
        }
      >
        {!outline ? (
          <p className="text-sm text-muted-foreground">No outline saved yet.</p>
        ) : (
          <div className="space-y-3">
            <p className="text-sm font-semibold">{outline.title}</p>
            {outline.fit ? (
              <p className="text-sm text-muted-foreground">
                ERP fit: {outline.fit.erp} — {outline.fit.about}
                {outline.fit.why ? ` (${outline.fit.why})` : ""}
              </p>
            ) : null}
            <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {outline.processes.map((p) => (
                <li key={p.id} className="rounded-lg border border-border px-3 py-2">
                  <p className="text-sm font-semibold">
                    {p.name}
                    {data.chosen?.includes(p.id) ? (
                      <span className="ml-2 text-xs font-medium text-primary">chosen</span>
                    ) : null}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {p.valueStream}
                    {p.enough ? "" : " · thin evidence"}
                  </p>
                  {p.covers ? <p className="mt-1 text-sm">{p.covers}</p> : null}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Expander>

      {/* Maps open inline by default — swimlanes visible without per-row Expand. */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-medium">Maps</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {runs.length === 0
                ? "No maps drawn yet."
                : `${doneMaps}/${runs.length} done · all maps open inline`}
            </p>
          </div>
          {runs.length > 1 ? (
            <button
              type="button"
              onClick={() => setMapsOpen((v) => !v)}
              className="text-xs font-medium text-primary"
            >
              {mapsOpen ? "Collapse all maps" : "Expand all maps"}
            </button>
          ) : null}
        </div>
        {runs.length > 0 ? (
          <div className="space-y-5">
            {runs.map((run) => (
              <MapPanel
                key={run.id}
                run={run}
                focus={focusMapId === run.id}
                forceOpen={mapsOpen}
              />
            ))}
          </div>
        ) : null}
      </section>

      <Expander
        title="Scope"
        summary={phaseSummary(data.scope?.status, data.scope?.data?.lines?.length, "line")}
      >
        <ScopeBlock scope={data.scope?.data ?? null} />
      </Expander>

      <Expander
        title="Gotchas"
        summary={phaseSummary(
          data.gotchas?.status,
          data.gotchas?.data?.gotchas?.length,
          "gotcha",
        )}
      >
        <GotchasBlock
          gotchas={data.gotchas?.data?.gotchas ?? []}
          leftOut={data.leftOut ?? []}
          {...(data.gotchas?.data?.vendor ? { vendor: data.gotchas.data.vendor } : {})}
        />
      </Expander>

      {(data.scenarios?.length ?? 0) > 0 ? (
        <Expander
          title="Scenarios"
          summary={`${data.scenarios!.length} future${data.scenarios!.length === 1 ? "" : "s"}`}
        >
          <ul className="space-y-2 text-sm">
            {data.scenarios!.map((sc) => {
              const days = (sc.resources ?? []).reduce((a, r) => a + (Number(r.days) || 0), 0);
              const cost = (sc.resources ?? []).reduce(
                (a, r) => a + (Number(r.days) || 0) * (Number(r.rate) || 0),
                0,
              );
              const on = sc.id === data.activeScenarioId;
              return (
                <li key={sc.id}>
                  <span className="font-medium">{sc.name}</span>
                  {on ? <span className="text-muted-foreground"> · active</span> : null}
                  <span className="text-muted-foreground">
                    {" "}
                    · {sc.plan?.data?.tasks?.length ?? 0} tasks · {days} days
                    {cost ? ` · $${Math.round(cost).toLocaleString("en-AU")}` : ""}
                  </span>
                </li>
              );
            })}
          </ul>
        </Expander>
      ) : null}

      <Expander title="Plan" summary={phaseSummary(data.plan?.status, data.plan?.data?.tasks?.length, "task")}>
        {!data.plan?.data ? (
          <p className="text-sm text-muted-foreground">No plan yet.</p>
        ) : (
          <div className="space-y-3">
            <p className="text-sm font-semibold">{data.plan.data.name}</p>
            <ul className="space-y-1.5">
              {data.plan.data.tasks.slice(0, 40).map((t) => (
                <li key={t.id} className="text-sm">
                  <span className="font-medium">{t.title}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    · {t.workstream} · gate {t.gate}
                    {t.owner ? ` · ${t.owner}` : ""}
                  </span>
                </li>
              ))}
            </ul>
            {data.plan.data.tasks.length > 40 ? (
              <p className="text-xs text-muted-foreground">
                Showing first 40 of {data.plan.data.tasks.length} tasks.
              </p>
            ) : null}
            {data.plan.data.risks.length > 0 ? (
              <div className="mt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Risks
                </p>
                <ul className="mt-1 space-y-1">
                  {data.plan.data.risks.map((r) => (
                    <li key={r.id} className="text-sm">
                      <span className="font-medium">{r.title}</span>
                      <span className="text-muted-foreground"> · {r.level}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        )}
      </Expander>

      <Expander title="Raw JSON" summary="Fallback only">
        <pre className="max-h-[24rem] overflow-auto rounded-lg bg-[oklch(0.97_0.006_165)] p-3 text-[11px] leading-relaxed">
          {JSON.stringify(data, null, 2)}
        </pre>
      </Expander>
    </div>
  );
}

function MapPanel({
  run,
  focus,
  forceOpen,
}: {
  run: MapRun;
  focus?: boolean;
  /** Parent “expand/collapse all” — maps start open so drawn work is visible. */
  forceOpen: boolean;
}) {
  const [open, setOpen] = useState(true);
  const map = run.map ?? {};
  const drawn = useMemo(() => (run.status === "done" ? drawable(map) : null), [run.status, map]);
  const c = counts(map);
  const questions = asQuestions(map.openQuestions);
  const pains = asPains(map.whereItGoesWrong);
  const assumptions = asAssumptions(map.assumptions);
  const gaps = (map.steps ?? []).filter((s) => s && isGapLike(s));
  const openGaps = gaps.filter((s) => isOpenGap(s));
  const filled = gaps.filter((s) => s.filledFromGap);
  const closed = gaps.filter((s) => s.kind === "gap" && s.closed);

  useEffect(() => {
    setOpen(forceOpen);
  }, [forceOpen]);

  useEffect(() => {
    if (!focus) return;
    setOpen(true);
    const el = document.getElementById(`map-${run.id}`);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [focus, run.id]);

  return (
    <div id={`map-${run.id}`} className="border-t border-border pt-3">
      <div className="flex w-full items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold">
            {run.name || map.name || "Untitled map"}
            <span className="ml-2 text-xs font-medium text-muted-foreground">{run.status}</span>
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {map.valueStream || run.covers || "—"}
            {run.status === "done"
              ? ` · ${c.steps} steps · ${openGaps.length} open gap${openGaps.length === 1 ? "" : "s"} · ${questions.length} question${questions.length === 1 ? "" : "s"}`
              : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="shrink-0 text-xs font-medium text-primary"
        >
          {open ? "Collapse" : "Expand"}
        </button>
      </div>
      {open && (
        <div className="mt-3 space-y-4">
          {run.error ? <p className="text-sm text-destructive">{run.error}</p> : null}
          {map.whatThisIs ? <p className="text-sm">{map.whatThisIs}</p> : null}
          {drawn && drawn.steps.length > 0 ? (
            <FullBleedMap>
              <Swimlane lanes={drawn.lanes} steps={drawn.steps} flows={drawn.flows} fill />
            </FullBleedMap>
          ) : run.status === "done" ? (
            <p className="text-sm text-muted-foreground">Map has no drawable steps.</p>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <AnswerList
              title="Gaps"
              empty="No gaps on this map."
              items={[
                ...openGaps.map((g) => ({
                  key: g.id,
                  label: g.title,
                  meta: "open",
                  body: g.detail,
                })),
                ...filled.map((g) => ({
                  key: `${g.id}-filled`,
                  label: g.title,
                  meta: "filled from gap",
                  body: g.detail,
                })),
                ...closed.map((g) => ({
                  key: `${g.id}-closed`,
                  label: g.title,
                  meta: "validated — not needed",
                  body: g.detail,
                })),
              ]}
            />

            <AnswerList
              title="Open questions"
              empty="No open questions."
              items={questions.map((q, i) => {
                const body = [q.answer, q.notes].filter(Boolean).join("\n");
                return {
                  key: `q-${i}`,
                  label: q.text,
                  meta: q.status ?? "open",
                  ...(body ? { body } : {}),
                };
              })}
            />

            <AnswerList
              title="Pains"
              empty="No pains recorded."
              items={pains.map((p, i) => {
                const body = [p.text, p.strategies, p.notes].filter(Boolean).join("\n");
                return {
                  key: `p-${i}`,
                  label: p.title,
                  meta: p.closed ? "closed" : "open",
                  ...(body ? { body } : {}),
                };
              })}
            />

            <AnswerList
              title="Assumptions"
              empty="No assumptions recorded."
              items={assumptions.map((a, i) => {
                const body = [a.strategies, a.notes].filter(Boolean).join("\n");
                return {
                  key: `a-${i}`,
                  label: a.text,
                  meta: a.status ?? "assumed",
                  ...(body ? { body } : {}),
                };
              })}
            />
          </div>

          {map.howItWorksToday && map.howItWorksToday.length > 0 ? (
            <Narrative
              map={map}
              order={drawn ? flowOrder(drawn.steps, drawn.flows).order : []}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}

/**
 * Break out of AdminShell padding so the swimlane can measure nearly the full
 * viewport and fill lanes without squeezing/clipping inside nested cards.
 */
function FullBleedMap({ children }: { children: ReactNode }) {
  return (
    <div className="relative left-1/2 right-1/2 w-screen max-w-[100vw] -translate-x-1/2">
      <div className="mx-auto w-full max-w-[2200px] min-w-0 overflow-x-auto border-y border-border bg-white px-3 py-3 md:px-5">
        {children}
      </div>
    </div>
  );
}

function Narrative({
  map,
  order,
}: {
  map: PartialMap;
  order: ReturnType<typeof flowOrder>["order"];
}) {
  const byId = new Map(order.map((s) => [s.id, s]));
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        How it works today
      </p>
      <ol className="mt-2 list-decimal space-y-1 pl-5">
        {map.howItWorksToday!.map((row, i) => (
          <li key={`${row.stepId}-${i}`} className="text-sm">
            <span className="font-medium">{byId.get(row.stepId)?.title ?? row.stepId}: </span>
            {row.text}
          </li>
        ))}
      </ol>
    </div>
  );
}

function ScopeBlock({ scope }: { scope: Scope | null }) {
  if (!scope) return <p className="text-sm text-muted-foreground">No scope yet.</p>;
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold">{scope.title}</p>
      <ul className="space-y-2">
        {scope.lines.map((line) => (
          <li key={line.id} className="rounded-lg border border-border px-3 py-2 text-sm">
            <p className="font-medium">
              {line.module}: {line.text}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {line.fit} · {line.map}
              {line.todo ? ` · ${line.todo}` : ""}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function GotchasBlock({
  gotchas,
  leftOut,
  vendor,
}: {
  gotchas: Gotcha[];
  leftOut: string[];
  vendor?: string;
}) {
  if (!gotchas.length) return <p className="text-sm text-muted-foreground">No gotchas yet.</p>;
  const left = new Set(leftOut);
  return (
    <div className="space-y-2">
      {vendor ? <p className="text-xs text-muted-foreground">Vendor: {vendor}</p> : null}
      {gotchas.map((g) => (
        <div key={g.id} className="rounded-lg border border-border px-3 py-2">
          <p className="text-sm font-semibold">
            {g.title}
            {left.has(g.id) ? (
              <span className="ml-2 text-xs font-medium text-muted-foreground">left out of plan</span>
            ) : null}
          </p>
          <p className="text-xs text-muted-foreground">
            {g.kind} · plan as {g.planAs}
          </p>
          {g.body ? <p className="mt-1 whitespace-pre-wrap text-sm">{g.body}</p> : null}
          {g.ask ? <p className="mt-1 text-sm text-muted-foreground">Ask: {g.ask}</p> : null}
        </div>
      ))}
    </div>
  );
}

function AnswerList({
  title,
  empty,
  items,
}: {
  title: string;
  empty: string;
  items: { key: string; label: string; meta?: string; body?: string }[];
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
      {items.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-1.5 space-y-1.5">
          {items.map((item) => (
            <li key={item.key} className="rounded-md border border-border px-2.5 py-1.5">
              <p className="text-[13px] font-medium leading-snug">
                {item.label}
                {item.meta ? (
                  <span className="ml-1.5 text-[11px] font-normal text-muted-foreground">
                    {item.meta}
                  </span>
                ) : null}
              </p>
              {item.body ? (
                <p className="mt-0.5 whitespace-pre-wrap text-[12.5px] leading-snug text-muted-foreground">
                  {item.body}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Expander({
  title,
  summary,
  defaultOpen = false,
  children,
}: {
  title: string;
  summary?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="rounded-xl border border-border bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <div className="min-w-0">
          <h3 className="font-display text-base font-medium">{title}</h3>
          {summary ? <p className="mt-0.5 text-xs text-muted-foreground">{summary}</p> : null}
        </div>
        <span className="shrink-0 text-xs font-medium text-primary">{open ? "Hide" : "Show"}</span>
      </button>
      {open ? <div className="border-t border-border px-4 py-4">{children}</div> : null}
    </section>
  );
}

function intakeSummary(
  intake: Session["intake"] | undefined,
  moreCount: number,
): string {
  const bits = [intake?.organisation, intake?.vendor].filter(Boolean);
  if (moreCount) bits.push(`${moreCount} extra answer${moreCount === 1 ? "" : "s"}`);
  return bits.join(" · ") || "Empty";
}

function phaseSummary(
  status: string | undefined,
  count: number | undefined,
  unit: string,
): string {
  if (!status || status === "idle") return "idle";
  if (count != null) {
    return `${status} · ${count} ${unit}${count === 1 ? "" : "s"}`;
  }
  return status;
}
