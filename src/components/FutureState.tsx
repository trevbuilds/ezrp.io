import { Link } from "@tanstack/react-router";
import { ArrowRight, Pencil } from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { AiWorking, GenerateCard } from "@/components/AiWorking";
import { ErrorNote, StepChips, type stepIndex } from "@/components/delivery";
import { BasisBanner, DecideSteps, DecisionTable } from "@/components/design-decisions";
import { MapEditor } from "@/components/MapEditor";
import { MapExports } from "@/components/MapExports";
import { StatePill } from "@/components/StatePill";
import { FutureLegend, MapLegend, Swimlane } from "@/components/Swimlane";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Versions } from "@/components/Versions";
import {
  changeCounts,
  changeLabel,
  fromToday,
  futureExtras,
  futureInputsNow,
  openSteps,
  ordered,
  restoreFuture,
  saveFutureEdit,
  startFuture,
  type FutureMap,
} from "@/lib/import/future-map";
import { futureDecisions } from "@/lib/import/phase2";
import { drawable } from "@/lib/import/process-map";
import { useSession, type MapRun } from "@/lib/import/session";
import { stopGenerating } from "@/lib/import/versions";

type Info = ReturnType<typeof stepIndex>;
type Look = "future" | "both" | "today";

const nameOf = (r: MapRun) => r.map.name ?? r.name;
const streamOf = (r: MapRun) => r.map.valueStream || "Other";

/**
 * The Future state tab: one process at a time, how it could run beside how it
 * runs today, what that changes for the people doing it, and the choices it
 * hangs on.
 */
export function FutureState({
  runs,
  picked,
  onPick,
  decision,
  onDecision,
  info,
}: {
  /** Finished current-state maps in view. */
  runs: MapRun[];
  picked: string | undefined;
  onPick: (id: string) => void;
  decision: string | undefined;
  onDecision: (key: string | undefined, runId: string) => void;
  info: Info;
}) {
  const s = useSession();
  // With nothing picked, open one that is already drawn before one that isn't.
  const run =
    runs.find((r) => r.id === picked) ?? runs.find((r) => s.futures[r.id]?.data) ?? runs[0];
  if (!run)
    return <p className="mt-4 text-sm text-muted-foreground">No maps in these areas yet.</p>;

  const p = s.futures[run.id];
  const drawn = runs.filter((r) => s.futures[r.id]?.data).length;
  const streams = [...new Set(runs.map(streamOf))];
  const decisions = futureDecisions(s, run.id);

  return (
    <>
      <div className="sech" id="fs">
        <h2>{nameOf(run)}</h2>
        <span className="flex flex-wrap items-center gap-2">
          {drawn} of {runs.length} drawn ·
          <select
            value={run.id}
            onChange={(e) => onPick(e.target.value)}
            className="max-w-full rounded-md border border-border bg-white px-2 py-1 text-sm text-foreground"
            aria-label="Process"
          >
            {streams.map((v) => (
              <optgroup key={v} label={v}>
                {runs
                  .filter((r) => streamOf(r) === v)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {nameOf(r)}
                      {s.futures[r.id]?.data ? "" : " (not drawn yet)"}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          {p?.status === "done" && (
            <Versions
              what="this future state map"
              madeAt={p.madeAt}
              history={p.history}
              data={p.data}
              basis={p.basis}
              inputs={p.inputs}
              now={futureInputsNow(run.id)}
              error={p.error}
              cut={p.cut}
              onRegenerate={() => void startFuture(run.id)}
              onRestore={(i) => restoreFuture(run.id, i)}
            />
          )}
        </span>
      </div>

      {p?.status === "error" && (
        <ErrorNote
          text={p.error ?? "Couldn't draw the future state."}
          onRetry={() => void startFuture(run.id)}
        />
      )}
      {p?.status === "working" && (
        <AiWorking
          text={`Drawing how “${nameOf(run)}” could run…`}
          phase={p}
          onStop={() => stopGenerating("future", run.id)}
          reads="Good practice for this process, then your current-state map"
        />
      )}
      {(!p || (p.status === "idle" && !p.data)) && (
        <GenerateCard
          what="the future state"
          why={
            p?.stopped
              ? "Stopped. Nothing was saved."
              : "Not drawn yet. It shows how this process runs when it is done well in a modern ERP, what that changes for your people and what you have to decide."
          }
          onGenerate={() => void startFuture(run.id)}
        />
      )}
      {p?.data && (
        <BasisBanner stream={nameOf(run)} {...(p.data.basis ? { basis: p.data.basis } : {})} />
      )}
      <Drawings key={run.id} run={run} data={p?.data ?? null} working={p?.status === "working"} />
      {p?.data && p.status === "done" && <WhatChanges run={run} data={p.data} info={info} />}
      {decisions.length > 0 && (
        <DecisionTable
          stream={streamOf(run)}
          decisions={decisions}
          info={info}
          focus={decision}
          onFocus={(key) => onDecision(key, run.id)}
        />
      )}
      {(p?.data?.decide.length ?? 0) > 0 && <DecideSteps steps={p!.data!.decide} />}
    </>
  );
}

/** The two maps: either alone, or side by side with each scrolling in its own box. */
function Drawings({
  run,
  data,
  working,
}: {
  run: MapRun;
  data: FutureMap | null;
  working: boolean;
}) {
  const s = useSession();
  const svgRef = useRef<SVGSVGElement>(null);
  const [look, setLook] = useState<Look>("future");
  const [editing, setEditing] = useState(false);
  const [step, setStep] = useState<string | null>(null);
  const [todayStep, setTodayStep] = useState<string | null>(null);
  const now = useMemo(() => drawable(run.map), [run.map]);
  const next = useMemo(() => (data ? drawable(data.map) : null), [data]);
  const { order, nums } = useMemo(() => ordered(data?.map ?? {}), [data]);
  const todayNums = useMemo(() => ordered(run.map).nums, [run.map]);
  const open = useMemo(
    () => (data ? openSteps(s, run, data) : new Set<string>()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, run, s.decisionChoice, s.blueprints],
  );
  const has = !!next?.steps.length;
  const c = data ? changeCounts(data) : null;
  const shown: Look = has ? look : "today";
  const at = step ? order.find((x) => x.id === step) : undefined;

  const pick = (id: string) => {
    setStep(id);
    const first = data?.map.steps?.find((x) => x.id === id)?.today?.[0];
    setTodayStep([...todayNums].find(([, n]) => n === first)?.[0] ?? null);
  };

  const pane = "min-w-0 rounded-xl border border-border bg-white p-3 text-[#1a1a1a]";
  const box = `mt-3 overflow-auto ${
    // Side by side, each map shrinks towards its half so the two can be compared whole.
    shown === "both" ? "max-h-[82vh] [&_svg]:h-auto [&_svg]:w-full [&_svg]:min-w-[40rem]" : ""
  }`;

  return (
    <section className="csm mt-3">
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        {has && (
          <div className="view-toggle" role="group" aria-label="Which map to show">
            {(
              [
                ["future", "Future"],
                ["both", "Side by side"],
                ["today", "Current"],
              ] as const
            ).map(([k, label]) => (
              <button key={k} type="button" aria-pressed={shown === k} onClick={() => setLook(k)}>
                {label}
              </button>
            ))}
          </div>
        )}
        {c && has && (
          <span className="text-sm text-muted-foreground">
            {c.steps} steps: {c.new} new, {c.changed} changed, {c.same} the same as today
          </span>
        )}
        {has && !working && shown !== "today" && data && (
          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <Button size="sm" className="print:hidden" onClick={() => setEditing(true)}>
              <Pencil className="size-3.5" /> Edit map
            </Button>
            <MapExports
              svgRef={svgRef}
              map={data.map}
              order={order}
              nums={nums}
              organisation={s.intake.organisation?.trim() || ""}
              files={[]}
              preparedAt={s.futures[run.id]?.madeAt ?? new Date().toISOString()}
              future={futureExtras(s, run, data)}
            />
          </div>
        )}
      </div>

      <div className={`grid gap-3 ${shown === "both" ? "lg:grid-cols-2" : ""}`}>
        {shown !== "future" && (
          <div className={pane}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <StatePill state="current" />
              {shown === "today" && <MapLegend />}
              <Link
                to="/app/map"
                search={{ map: run.id }}
                className="ml-auto inline-flex items-center gap-1 text-sm underline-offset-2 hover:underline print:hidden"
              >
                Open on Map <ArrowRight className="size-3.5" />
              </Link>
            </div>
            <div className={box}>
              <Swimlane
                lanes={now.lanes}
                steps={now.steps}
                flows={now.flows}
                activeStep={todayStep}
                fill={shown !== "both"}
              />
            </div>
          </div>
        )}
        {shown !== "today" && next && (
          <div className={pane}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <StatePill state="future" />
              <FutureLegend />
            </div>
            <div className={box}>
              <Swimlane
                ref={svgRef}
                future
                lanes={next.lanes}
                steps={next.steps}
                flows={next.flows}
                open={open}
                pendingRows={working ? 2 : 0}
                live={working}
                activeStep={step}
                onStep={(x) => pick(x.id)}
                fill={shown !== "both"}
              />
            </div>
          </div>
        )}
      </div>

      {editing && data && (
        <MapEditor
          future
          map={data.map}
          onClose={() => setEditing(false)}
          onSave={(map) => {
            saveFutureEdit(run.id, map);
            setEditing(false);
          }}
        />
      )}

      <Dialog open={!!at} onOpenChange={(o) => !o && setStep(null)}>
        <DialogContent className="max-w-lg">
          {at && data && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-xl leading-snug">
                  {nums.get(at.id)}. {at.title}
                </DialogTitle>
                <DialogDescription>
                  {changeLabel[at.change ?? "same"]}
                  {at.detail ? ` · ${at.detail}` : ""}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                {(at.today ?? []).length > 0 ? (
                  <div>
                    <b>Today</b>
                    <ul className="mt-1 space-y-1">
                      {ordered(run.map)
                        .order.filter((x) => at.today!.includes(todayNums.get(x.id) ?? ""))
                        .map((x) => (
                          <li key={x.id}>
                            {todayNums.get(x.id)}. {x.title}
                            {x.pain && (
                              <span className="text-[#a3271a] dark:text-[#ff9c8f]">
                                {" "}
                                ({x.pain})
                              </span>
                            )}
                          </li>
                        ))}
                    </ul>
                  </div>
                ) : (
                  <p className="text-muted-foreground">Nobody does this today.</p>
                )}
                {data.decisions
                  .filter((d) => d.step === at.id)
                  .map((d) => (
                    <p key={d.question}>
                      <b>To decide:</b> {d.question} We'd suggest: {d.recommendation}
                    </p>
                  ))}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

/** Today's steps one by one and what becomes of each, for the people who do them. */
function WhatChanges({ run, data, info }: { run: MapRun; data: FutureMap; info: Info }) {
  const { rows, added } = useMemo(() => fromToday(run.map, data), [run.map, data]);
  const stopped = rows.filter((r) => r.stop).length;
  return (
    <>
      <div className="sech">
        <h2>What changes from today</h2>
        <span>
          {rows.length} steps today · {stopped} stop · {changeCounts(data).new} new
        </span>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border bg-white text-[#1a1a1a]">
        <table className="w-full text-left text-[13.5px]">
          <thead className="border-b border-border text-[12px] text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Today</th>
              <th className="px-3 py-2 font-medium">In the future state</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.num} className="border-b border-border/60 align-top last:border-0">
                <td className="w-1/2 px-3 py-2">
                  <StepChips steps={[r.num]} info={info.get(run.id)} mapId={run.id} /> {r.title}
                  {r.pain && (
                    <span className="block text-[12.5px] text-[#a3271a] dark:text-[#ff9c8f]">
                      {r.pain}
                    </span>
                  )}
                </td>
                <td className="px-3 py-2">
                  {r.becomes.map((b) => (
                    <span key={b.num} className="block">
                      {b.num}. {b.title}{" "}
                      <span className="text-[12px] text-muted-foreground">
                        {changeLabel[b.change]}
                      </span>
                    </span>
                  ))}
                  {r.stop && (
                    <span className="block">
                      <b>Stops.</b> {r.stop.why}
                    </span>
                  )}
                  {!r.becomes.length && !r.stop && (
                    <span className="text-muted-foreground">
                      Not placed. Ask the people who do it.
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {added.map((a) => (
              <tr key={a.num} className="border-b border-border/60 align-top last:border-0">
                <td className="px-3 py-2 text-muted-foreground">Not done today</td>
                <td className="px-3 py-2">
                  {a.num}. {a.title} <span className="text-[12px] text-muted-foreground">New</span>
                  {a.detail && (
                    <span className="block text-[12.5px] text-muted-foreground">{a.detail}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
