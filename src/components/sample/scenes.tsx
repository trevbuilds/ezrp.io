import { AlertTriangle, ArrowRight, Check, Diamond, FlaskConical } from "lucide-react";
import { memo, useMemo } from "react";

import { Swimlane } from "@/components/Swimlane";
import { sampleMaps } from "@/content/sample-project/maps";
import { cite, interviews, noteById } from "@/content/sample-project/notes";
import {
  benefits,
  gotchas,
  imaginedReadings,
  plan,
  scope,
  stepNos,
} from "@/content/sample-project/programme";
import { useWidth } from "@/hooks/use-width";
import { fitLabel, GATES, type Fit, type PlanTask } from "@/lib/import/phase2";
import { counts, drawable, type Flow, type Lane, type Step } from "@/lib/import/process-map";
import { flowOrder, layoutMap } from "@/lib/import/swimlane-layout";

import { ease, reveal } from "./film";
import type { Thread } from "./threads";

/** One scene of the sample project. `t` is how far in it is, in ms. */
type SceneProps = { t: number; thread: Thread; narrow: boolean };

export const FIT_TINT: Record<Fit, string> = {
  standard: "bg-[var(--tint-green)] text-[var(--ink-green)]",
  configure: "bg-[var(--tint-blue)] text-accent",
  gap: "bg-[var(--tint-orange)] text-[var(--ink-orange)]",
  validate: "bg-[var(--tint-amber)] text-[var(--ink-amber)]",
};
const FIT_BAR: Record<Fit, string> = {
  standard: "bg-[oklch(0.6_0.13_155)]",
  configure: "bg-[oklch(0.58_0.1_300)]",
  gap: "bg-[var(--logo-accent)]",
  validate: "bg-[oklch(0.8_0.14_85)]",
};

const totals = sampleMaps.reduce(
  (a, m) => {
    const c = counts(m);
    return { steps: a.steps + c.steps, pains: a.pains + c.pains, gaps: a.gaps + c.gaps };
  },
  { steps: 0, pains: 0, gaps: 0 },
);

const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** The line above each scene: what is happening, and the count so far. */
export function Caption({ text, tally }: { text: string; tally: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-4 pb-3 pt-4 md:px-6">
      <p className="text-[15px] font-semibold leading-snug md:text-[17px]">{text}</p>
      <p className="text-[13px] tabular-nums text-muted-foreground">{tally}</p>
    </div>
  );
}

// ---------------------------------------------------------------- notes

type Mark = "pain" | "gap" | "system" | "decision";
const MARK: Record<Mark, { label: string; cls: string }> = {
  pain: { label: "Pain point", cls: "bg-[var(--tint-red)] text-[var(--ink-red)]" },
  gap: { label: "Gap", cls: "bg-[var(--tint-orange)] text-[var(--ink-orange)]" },
  system: { label: "System", cls: "bg-[var(--tint-green)] text-[var(--ink-green)]" },
  decision: { label: "Decision", cls: "bg-[var(--tint-amber)] text-[var(--ink-amber)]" },
};

const FEATURED: { id: string; phrase: string; mark: Mark }[] = [
  { id: "inbox", phrase: "shared inbox", mark: "system" },
  { id: "scan", phrase: "fix about one in five scans by hand", mark: "pain" },
  { id: "limit", phrase: "Anything over $10,000", mark: "decision" },
  { id: "file", phrase: "Anyone in finance can open it", mark: "pain" },
  { id: "bsb", phrase: "doesn't tell me the account belongs to that supplier", mark: "gap" },
  { id: "after", phrase: "raise the order after", mark: "pain" },
  {
    id: "overtime",
    phrase: "work out overtime and call-outs from the agreement myself",
    mark: "pain",
  },
  { id: "super", phrase: "never seen who checks that it arrived", mark: "gap" },
];

function NotesScene({ t, thread, narrow }: SceneProps) {
  const rows = narrow
    ? FEATURED.filter((r) => !["limit", "after", "super"].includes(r.id))
    : FEATURED;
  const read = reveal(t, 900, 560, rows.length);
  const finished = t > 900 + 560 * rows.length;
  const share = read / rows.length;
  return (
    <>
      <Caption
        text={
          finished
            ? "Four processes found in one workbook."
            : "Start with the notes you already have."
        }
        tally={`${many(Math.round((interviews.length + 9) * share), "note")} read · ${many(Math.round(totals.pains * share), "pain point")} · ${many(Math.round(totals.gaps * share), "gap")}`}
      />
      <div className="px-4 md:px-6">
        <div className="overflow-hidden rounded-lg border border-border">
          <div className="hidden grid-cols-[150px_210px_minmax(0,1fr)_110px] gap-4 bg-muted px-4 py-2 text-[12px] text-muted-foreground md:grid">
            <span>Cell</span>
            <span>Who</span>
            <span>What they said</span>
            <span>Read as</span>
          </div>
          {rows.map((r, i) => {
            const n = noteById(r.id)!;
            const on = i < read;
            const at = n.said.indexOf(r.phrase);
            const mine = r.id === thread.note;
            return (
              <div
                key={r.id}
                className={`relative grid gap-x-4 gap-y-0.5 border-t border-border px-3 py-[7px] text-[13px] transition-colors duration-500 first:border-t-0 md:grid-cols-[150px_210px_minmax(0,1fr)_110px] md:items-center md:px-4 md:py-[8.5px] md:text-[14px] ${
                  i === read - 1 && !finished ? "bg-primary/5" : ""
                }`}
              >
                {mine && on && (
                  <span className="absolute inset-y-0 left-0 w-[3px] bg-primary" aria-hidden />
                )}
                <span className="hidden font-mono text-[12px] text-muted-foreground md:block">
                  {cite(r.id)}
                </span>
                <span className="truncate text-[12px] text-muted-foreground md:text-[13px]">
                  {n.who}
                </span>
                <span className="leading-snug md:truncate">
                  {n.said.slice(0, at)}
                  <mark
                    className={`rounded px-0.5 text-inherit transition-colors duration-500 ${
                      on ? MARK[r.mark].cls : "bg-transparent"
                    }`}
                  >
                    {r.phrase}
                  </mark>
                  {n.said.slice(at + r.phrase.length)}
                </span>
                <span
                  className={`hidden w-fit rounded-full px-2.5 py-0.5 text-[12px] font-medium transition-all duration-500 md:block ${
                    MARK[r.mark].cls
                  } ${on ? "opacity-100" : "translate-x-2 opacity-0"}`}
                >
                  {MARK[r.mark].label}
                </span>
              </div>
            );
          })}
        </div>
        <ul className="mt-3 flex flex-wrap gap-2">
          {sampleMaps.map((m, i) => (
            <li
              key={m.id}
              style={{ transitionDelay: `${i * 110}ms` }}
              className={`rounded-full border border-border px-3 py-1 text-[12.5px] font-medium transition-all duration-500 ${
                finished ? "opacity-100" : "translate-y-2 opacity-0"
              }`}
            >
              {m.name}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- map

type Drawn = { lanes: Lane[]; steps: Step[]; flows: Flow[]; width: number; height: number };
const drawn: Record<string, Drawn> = Object.fromEntries(
  sampleMaps.map((m) => {
    const d = drawable(m);
    const { order } = flowOrder(d.steps, d.flows);
    const l = layoutMap(d.lanes, order, d.flows);
    return [
      m.id,
      { lanes: d.lanes, steps: order, flows: d.flows, width: l.width, height: l.height },
    ];
  }),
);

/** Redrawn only when another step lands, so the clock ticking costs nothing. */
const Lanes = memo(function Lanes({
  map,
  upTo,
  active,
  live,
}: {
  map: string;
  upTo: number;
  active: string | null;
  live: boolean;
}) {
  const d = drawn[map]!;
  const { steps, flows } = useMemo(() => {
    const shown = d.steps.slice(0, upTo);
    const ids = new Set(shown.map((s) => s.id));
    return { steps: shown, flows: d.flows.filter((f) => ids.has(f.from) && ids.has(f.to)) };
  }, [d, upTo]);
  return <Swimlane lanes={d.lanes} steps={steps} flows={flows} live={live} activeStep={active} />;
});

const STEP_MS = 480;

function MapScene({ t, thread, narrow }: SceneProps) {
  const [box, w] = useWidth<HTMLDivElement>();
  const d = drawn[thread.map]!;
  const full = useMemo(() => layoutMap(d.lanes, d.steps, d.flows), [d]);
  const n = reveal(t, 300, STEP_MS, d.steps.length);
  const drawnAt = 300 + STEP_MS * d.steps.length;
  const wall = t > drawnAt + 1100;
  const h = narrow ? 440 : 452;

  // Close in, following the pen. On a phone two lanes fill the screen and the
  // view moves sideways too; on a desktop all of them fit.
  const scale = w > 0 ? Math.max(narrow ? 0.62 : 0.5, Math.min(0.92, w / d.width)) : 0.6;
  const last = full.steps[Math.max(0, n - 1)];
  const maxX = Math.max(0, d.width * scale - w);
  const maxY = Math.max(0, d.height * scale - h);
  const x = last ? Math.min(maxX, Math.max(0, last.cx * scale - w / 2)) : 0;
  const y = last ? Math.min(maxY, Math.max(0, last.cy * scale - h * 0.6)) : 0;

  // Then a step back, to all four at once.
  const all = sampleMaps.map((m) => drawn[m.id]!);
  const gap = narrow ? 14 : 34;
  const perRow = narrow ? 2 : 4;
  const wide = narrow
    ? Math.max(all[0]!.width + all[1]!.width, all[2]!.width + all[3]!.width)
    : all.reduce((a, m) => a + m.width, 0);
  const tall = Math.max(...all.map((m) => m.height));
  const wallScale =
    w > 0
      ? Math.min(
          (w - gap * (perRow - 1) - 4) / wide,
          (h - (narrow ? 112 : 40)) / (narrow ? tall + all[2]!.height : tall),
        )
      : 0.1;

  const c = counts({ ...sampleMaps.find((m) => m.id === thread.map)!, steps: d.steps.slice(0, n) });
  return (
    <>
      <Caption
        text={
          wall
            ? "Every process, every pain point, every gap."
            : `Drawing “${sampleMaps.find((m) => m.id === thread.map)!.name}”`
        }
        tally={
          wall
            ? `4 maps · ${totals.steps} steps · ${totals.pains} pain points · ${totals.gaps} gaps`
            : `${many(c.steps, "step")} · ${many(c.pains, "pain point")} · ${many(c.gaps, "gap")}`
        }
      />
      <div className="px-4 md:px-6">
        <div ref={box} className="relative overflow-hidden" style={{ height: h }}>
          {w > 0 && !wall && (
            <div
              className="ezrp-camera absolute left-0 top-0 origin-top-left"
              style={{ transform: `translate(${-x}px, ${-y}px) scale(${scale})` }}
            >
              <Lanes
                map={thread.map}
                upTo={n}
                live
                active={d.steps.slice(0, n).some((s) => s.id === thread.step) ? thread.step : null}
              />
            </div>
          )}
          {w > 0 && wall && (
            <div
              className="flex h-full flex-wrap content-start justify-center"
              style={{ gap: narrow ? "10px 14px" : gap }}
            >
              {all.map((m, i) => (
                <figure
                  key={sampleMaps[i]!.id}
                  className="ezrp-rise"
                  style={{ width: m.width * wallScale, animationDelay: `${i * 130}ms` }}
                >
                  <div style={{ height: m.height * wallScale }}>
                    <div
                      className="origin-top-left"
                      style={{ width: m.width, transform: `scale(${wallScale})` }}
                    >
                      <Lanes map={sampleMaps[i]!.id} upTo={99} live={false} active={null} />
                    </div>
                  </div>
                  <figcaption className="mt-1.5 text-[11.5px] font-medium leading-tight md:text-[12.5px]">
                    {sampleMaps[i]!.name}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- scope

const FIT_ORDER: Fit[] = ["standard", "configure", "validate", "gap"];

function ScopeScene({ t, thread, narrow }: SceneProps) {
  const lines = useMemo(() => {
    if (!narrow) return scope.lines;
    const pick = new Set([thread.line, "S-03", "S-05", "S-06", "S-10", "S-13", "S-16", "S-18"]);
    return scope.lines.filter((l) => pick.has(l.id));
  }, [narrow, thread.line]);
  const n = reveal(t, 250, narrow ? 480 : 215, lines.length);
  const share = n / lines.length;
  const seen = narrow
    ? scope.lines.slice(0, Math.round(scope.lines.length * share))
    : lines.slice(0, n);
  const by = (f: Fit) => seen.filter((l) => l.fit === f).length;
  const warn = t > 5600;
  const g = gotchas.gotchas[thread.id === "file" ? 2 : 0]!;
  return (
    <>
      <Caption
        text="The maps become a scope, with a first call on every line."
        tally={`${many(seen.length, "scope line")} · ${by("standard")} fit as standard · ${many(by("gap"), "gap")}`}
      />
      <div className="relative px-4 md:px-6">
        <div className="mb-3 flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-muted">
          {FIT_ORDER.map((f) => (
            <i
              key={f}
              className={`block transition-[width] duration-300 ${FIT_BAR[f]}`}
              style={{ width: `${(by(f) / scope.lines.length) * 100}%` }}
            />
          ))}
        </div>
        <ul className={narrow ? "grid" : "grid grid-flow-col grid-cols-2 grid-rows-10 gap-x-10"}>
          {lines.map((l, i) => (
            <li
              key={l.id}
              className={`flex items-center gap-3 border-t border-border py-[7px] text-[13px] transition-all duration-500 md:text-[13.5px] ${
                i < n ? "opacity-100" : "translate-y-1.5 opacity-0"
              } ${l.id === thread.line ? "relative font-semibold" : ""}`}
            >
              {l.id === thread.line && (
                <span className="absolute -left-3 inset-y-0 w-[3px] bg-primary" aria-hidden />
              )}
              <span className="hidden w-10 shrink-0 font-mono text-[12px] font-normal text-muted-foreground sm:block">
                {l.id}
              </span>
              <span
                className={`min-w-0 flex-1 leading-snug ${narrow ? "" : "truncate"}`}
                title={l.text}
              >
                {l.text}
              </span>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-medium ${FIT_TINT[l.fit]}`}
              >
                {fitLabel[l.fit]}
              </span>
            </li>
          ))}
        </ul>
        <div
          className={`absolute bottom-1 right-4 w-[min(400px,calc(100%-2rem))] rounded-xl border border-[var(--logo-accent)]/50 bg-card p-4 shadow-[0_18px_44px_-16px_rgba(8,18,44,.45)] transition-all duration-700 md:right-6 ${
            warn ? "opacity-100" : "pointer-events-none translate-y-6 opacity-0"
          }`}
          aria-hidden={!warn}
        >
          <p className="flex items-center gap-2 text-[12.5px] font-medium text-[var(--ink-orange)]">
            <AlertTriangle className="size-4" /> Worth checking early
          </p>
          <p className="mt-1 text-[14px] font-semibold leading-snug">{g.title}</p>
          <p className="mt-1 text-[13px] leading-snug text-muted-foreground">Ask: {g.ask}</p>
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- plan

const GATE_SHORT = ["Mobilise", "Design", "Build and test", "Cut over", "Benefits"];
const WHEN = ["Month 1", "Month 4", "Month 8", "Month 10", "Month 13"];

function KindIcon({ kind }: { kind: PlanTask["kind"] }) {
  if (kind === "decision")
    return (
      <Diamond className="mt-0.5 size-3.5 shrink-0 fill-[oklch(0.85_0.13_88)] text-[oklch(0.7_0.14_80)]" />
    );
  if (kind === "test") return <FlaskConical className="mt-0.5 size-3.5 shrink-0 text-accent" />;
  return (
    <span className="mt-[5px] size-2 shrink-0 rounded-full border border-current opacity-50" />
  );
}

function PlanScene({ t, thread, narrow }: SceneProps) {
  const [box, w] = useWidth<HTMLDivElement>();
  const n = reveal(t, 300, 235, plan.tasks.length);
  const shown = plan.tasks.slice(0, n);
  const gate = shown.at(-1)?.gate ?? 1;
  const kind = (k: PlanTask["kind"]) => shown.filter((x) => x.kind === k).length;
  const colW = narrow ? Math.max(220, w * 0.72) : 0;
  // Once every task is down, a phone goes back to the gate the thread runs through.
  const look = n >= plan.tasks.length ? plan.tasks.find((x) => x.id === thread.task)!.gate : gate;
  const strip = 5 * colW + 48;
  return (
    <>
      <Caption
        text="The scope becomes a plan with five gates and an owner on every task."
        tally={`${many(n, "task")} · ${many(kind("decision"), "decision")} · ${many(kind("test"), "test")}`}
      />
      <div className="px-4 md:px-6">
        <div ref={box} className="overflow-hidden">
          <div
            className={`relative ${narrow ? "ezrp-camera flex gap-3" : "grid grid-cols-5 gap-3"}`}
            style={
              narrow
                ? {
                    width: strip,
                    transform: `translateX(${-Math.min((look - 1) * (colW + 12), Math.max(0, strip - w))}px)`,
                  }
                : undefined
            }
          >
            <div className="absolute left-2 right-2 top-[7px] h-0.5 bg-border" aria-hidden>
              <i
                className="block h-full bg-foreground transition-[width] duration-700"
                style={{ width: `${((gate - 0.5) / 5) * 100}%` }}
              />
            </div>
            {GATES.map((g, gi) => (
              <div key={g} style={narrow ? { width: colW } : undefined} className="min-w-0">
                <i
                  className={`relative block size-4 rounded-full border-2 transition-colors duration-500 ${
                    gi + 1 < gate
                      ? "border-foreground bg-foreground"
                      : gi + 1 === gate
                        ? "border-primary bg-primary"
                        : "border-border bg-card"
                  }`}
                />
                <p className="mt-2 text-[13.5px] font-semibold">{GATE_SHORT[gi]}</p>
                <p className="mb-2 text-[12px] text-muted-foreground">{WHEN[gi]}</p>
                <ul className="flex flex-col gap-1.5">
                  {plan.tasks
                    .map((x, i) => ({ x, i }))
                    .filter(({ x }) => x.gate === gi + 1)
                    .map(({ x, i }) => (
                      <li
                        key={x.id}
                        className={`flex gap-2 rounded-lg border px-2.5 py-1.5 text-[12.5px] leading-[1.3] transition-all duration-500 ${
                          x.id === thread.task
                            ? "border-primary bg-primary/5 font-semibold"
                            : "border-border bg-card"
                        } ${i < n ? "opacity-100" : "-translate-y-2 opacity-0"}`}
                      >
                        <KindIcon kind={x.kind} />
                        <span>{x.title}</span>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- deliver

type Status = "Done" | "On track" | "At risk" | "Waiting" | "Not started";
const STATUS: Record<Status, string> = {
  Done: "bg-[var(--tint-green)] text-[var(--ink-green)]",
  "On track": "bg-[var(--tint-blue)] text-accent",
  "At risk": "bg-[var(--tint-red)] text-[var(--ink-red)]",
  Waiting: "bg-[var(--tint-amber)] text-[var(--ink-amber)]",
  "Not started": "bg-muted text-muted-foreground",
};

/** Month six, imagined: what each of the build tasks does while you watch. */
const MONTH_SIX: { id: string; before: Status; after: Status; at: number; news: string }[] = [
  { id: "T-11", before: "On track", after: "Done", at: 1100, news: "Capture reads ABNs and GST" },
  {
    id: "T-12",
    before: "On track",
    after: "Done",
    at: 2300,
    news: "18 of 400 needed a fix, down from 80",
  },
  {
    id: "T-13",
    before: "On track",
    after: "Done",
    at: 3200,
    news: "First payment file sent without a person",
  },
  {
    id: "T-14",
    before: "Not started",
    after: "On track",
    at: 3900,
    news: "Starts with Tuesday's run",
  },
  { id: "T-16", before: "At risk", after: "On track", at: 4700, news: "Second pay period matched" },
  {
    id: "T-10",
    before: "At risk",
    after: "Done",
    at: 5400,
    news: "Largest 200 suppliers confirmed by phone",
  },
];

function DeliverScene({ t, thread, narrow }: SceneProps) {
  const base = [100, 100, 14, 0, 0];
  const share = MONTH_SIX.filter((m) => t > m.at).length / MONTH_SIX.length;
  const pct = base.map((b, i) => (i === 2 ? Math.round(b + share * 57) : b));
  const change = t > 6100;
  const mine = thread.id === "file" ? "T-13" : thread.task;
  const done = 10 + MONTH_SIX.filter((m) => m.after === "Done" && t > m.at).length;
  const late = MONTH_SIX.filter((m) => m.before === "At risk" && t <= m.at).length;
  return (
    <>
      <Caption
        text="The same plan runs the work, and shows what needs you."
        tally={`${done} of ${plan.tasks.length} done · ${late === 0 ? "nothing" : late} at risk`}
      />
      <div className="grid grid-cols-1 gap-6 px-4 md:px-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <div className="grid grid-cols-5 gap-2 md:gap-3">
            {GATE_SHORT.map((g, i) => (
              <div key={g} className="min-w-0">
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <i
                    className={`block h-full rounded-full transition-[width] duration-700 ${pct[i] === 100 ? "bg-foreground" : "bg-primary"}`}
                    style={{ width: `${pct[i]}%` }}
                  />
                </div>
                <p className="mt-1.5 truncate text-[11.5px] text-muted-foreground md:text-[12.5px]">
                  {g} <span className="hidden tabular-nums md:inline">{pct[i]}%</span>
                </p>
              </div>
            ))}
          </div>
          <ul className="mt-4">
            {(narrow
              ? MONTH_SIX.filter((m) => ["T-12", "T-13", "T-16"].includes(m.id))
              : MONTH_SIX
            ).map((m) => {
              const x = plan.tasks.find((p) => p.id === m.id)!;
              const moved = t > m.at;
              const status = moved ? m.after : m.before;
              return (
                <li
                  key={m.id}
                  className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-t border-border py-[9px] md:grid-cols-[44px_minmax(0,1fr)_auto]"
                >
                  {m.id === mine && (
                    <span className="absolute -left-3 inset-y-0 w-[3px] bg-primary" aria-hidden />
                  )}
                  <span className="hidden font-mono text-[12px] text-muted-foreground md:block">
                    {m.id}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13.5px] font-medium leading-snug md:text-[14px]">
                      {x.title}
                    </span>
                    <span
                      className={`block text-[12.5px] text-muted-foreground transition-opacity duration-500 ${moved ? "opacity-100" : "opacity-0"}`}
                    >
                      {m.news}
                    </span>
                  </span>
                  <span
                    className={`inline-flex w-[92px] items-center justify-center gap-1 rounded-full py-1 text-[12px] font-medium transition-colors duration-500 ${STATUS[status]}`}
                  >
                    {status === "Done" && <Check className="size-3.5" />}
                    {status}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
        <div
          className={`rounded-xl border border-border bg-background p-4 transition-all duration-700 max-lg:absolute max-lg:inset-x-4 max-lg:bottom-3 max-lg:shadow-[0_18px_44px_-16px_rgba(8,18,44,.45)] lg:self-start ${
            change ? "opacity-100" : "pointer-events-none translate-y-6 opacity-0"
          }`}
          aria-hidden={!change}
        >
          <p className="text-[12.5px] font-medium text-[var(--ink-orange)]">A change comes in</p>
          <p className="mt-1 text-[14.5px] font-semibold leading-snug">
            Crews want to attach a photo to their hours.
          </p>
          <p className="mt-3 text-[12.5px] text-muted-foreground">What it touches</p>
          <ul className="mt-1 flex flex-col gap-1 text-[13px]">
            {[
              ["S-16", "Crews record hours against a job"],
              ["T-15", "Pilot offline time entry"],
              ["T-19", "Train crew leaders at the depots"],
            ].map(([id, text]) => (
              <li key={id} className="flex gap-2">
                <span className="w-9 shrink-0 font-mono text-[12px] leading-5 text-muted-foreground">
                  {id}
                </span>
                {text}
              </li>
            ))}
          </ul>
          <p className="mt-3 flex items-center gap-1.5 text-[13px] font-medium">
            <ArrowRight className="size-3.5 text-primary" /> Six more days. Go-live stays put.
          </p>
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- benefit

function Spark({ id, f, mine }: { id: string; f: number; mine: boolean }) {
  const b = benefits.benefits.find((x) => x.id === id)!;
  const r = imaginedReadings[id]!;
  const max = Math.max(...r.map((x) => x.value)) * 1.12;
  const W = 260;
  const H = 150;
  const px = (m: number) => 4 + (m / 6) * (W - 12);
  const py = (v: number) => 6 + (1 - v / max) * (H - 14);
  const pts = r.map((x) => `${px(x.month).toFixed(1)},${py(x.value).toFixed(1)}`).join(" ");
  const upTo = Math.min(6, Math.floor(f * 6.001));
  const now = r[upTo]!.value;
  const hit = b.targetValue != null && now <= b.targetValue;
  const target = py(b.targetValue ?? 0);
  return (
    <div className="relative min-w-0 border-t border-border pt-3">
      {mine && <span className="absolute -top-px left-0 h-[3px] w-14 bg-primary" aria-hidden />}
      <p className="text-[13px] font-medium leading-snug max-md:min-h-9 md:text-[14px]">
        {b.title}
      </p>
      <p className="mt-0.5 flex items-baseline gap-2">
        <span className="font-display text-[30px] font-semibold leading-none tracking-[-0.03em] tabular-nums md:text-[40px]">
          {now}
          {b.unit === "%" ? "%" : ""}
        </span>
        <span className="truncate text-[12.5px] text-muted-foreground">
          {b.unit === "%" ? "" : `${b.unit} `}
          from {b.baselineValue}
          {b.unit === "%" ? "%" : ""}
        </span>
        {hit && (
          <Check
            className="ml-auto size-4 shrink-0 text-[var(--ink-green)]"
            aria-label="Target met"
          />
        )}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full" aria-hidden>
        <line
          x1="4"
          x2={W - 8}
          y1={target}
          y2={target}
          stroke="currentColor"
          strokeDasharray="3 4"
          className="text-muted-foreground/60"
        />
        <polyline
          points={pts}
          fill="none"
          stroke="var(--logo-accent)"
          strokeWidth="2.6"
          strokeLinejoin="round"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={1 - f}
          style={{ transition: "stroke-dashoffset 90ms linear" }}
        />
        <circle cx={px(upTo)} cy={py(now)} r="4.5" fill="var(--logo-accent)" />
      </svg>
    </div>
  );
}

function BenefitScene({ t, thread, narrow }: SceneProps) {
  const f = Math.max(0, Math.min(1, (t - 500) / 4600));
  const ids = ["B-01", "B-04", "B-03", "B-02"];
  if (!ids.includes(thread.benefit)) ids.splice(3, 1, thread.benefit);
  const end = ease(t, 5600, 6600);
  const saved = Math.round(26000 * 0.13 * f);
  return (
    <>
      <Caption
        text="After go-live, the numbers the notes complained about start to move."
        tally={`Month ${Math.min(6, Math.floor(f * 6.001))} after go-live`}
      />
      <div className="px-4 md:px-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 md:gap-x-10 lg:grid-cols-4">
          {ids.map((id) => (
            <Spark key={id} id={id} f={f} mine={id === thread.benefit} />
          ))}
        </div>
        {!narrow && (
          <p
            className="mt-9 max-w-[760px] font-display text-[27px] font-semibold leading-[1.2] tracking-[-0.022em]"
            style={{ opacity: end, transform: `translateY(${(1 - end) * 10}px)` }}
          >
            <span className="tabular-nums text-primary">{saved.toLocaleString("en-AU")}</span> fewer
            invoices fixed by hand each year, from one sentence in an interview.
          </p>
        )}
      </div>
    </>
  );
}

export const SCENE_VIEWS = {
  notes: NotesScene,
  map: MapScene,
  scope: ScopeScene,
  plan: PlanScene,
  deliver: DeliverScene,
  benefit: BenefitScene,
} as const;

export const mapStep = (map: string, id: string) => stepNos(map, [id])[0]!;
