import { Activity } from "@/components/Activity";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  fmtMonth,
  fmtShort,
  GATES,
  statusOf,
  stepNumbers,
  WORKSTREAMS,
  type Plan,
  type Tracker,
} from "@/lib/import/phase2";
import type { MapRun } from "@/lib/import/session";
import { InfoTip } from "@/components/InfoTip";

/** Shared pieces for Scope, Gotchas, Plan and Deliver. */

export function PageHead({
  eyebrow,
  title,
  sub,
  actions,
}: {
  eyebrow?: string | undefined;
  title: ReactNode;
  sub?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0 flex-1 basis-[min(100%,36rem)]">
        {eyebrow && <p className="label-xs">{eyebrow}</p>}
        <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-[-0.028em] md:text-[2.15rem] md:leading-tight">
          {title}
          {sub && (
            <InfoTip label="About this page" className="ml-2 -translate-y-1">
              {sub}
            </InfoTip>
          )}
        </h1>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 print:hidden">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  aside,
  children,
  className = "",
}: {
  title?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-xl border border-border/80 bg-white p-4 text-[#1a1a1a] ${className}`}
    >
      {title && (
        <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-base font-semibold tracking-[-0.02em]">{title}</h2>
          {aside && <span className="text-sm text-muted-foreground">{aside}</span>}
        </div>
      )}
      {children}
    </section>
  );
}

export function NextBanner({
  title,
  sub,
  to,
  label,
  search,
}: {
  title: string;
  sub: string;
  to:
    | "/app/scope"
    | "/app/gotchas"
    | "/app/design"
    | "/app/select"
    | "/app/plan"
    | "/app/deliver"
    | "/app/benefit";
  label: string;
  /** Only for /scope: open the fit and gap view rather than the scope statement. */
  search?: { view: "fit" };
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[oklch(0.19_0.03_165)] px-5 py-3.5 text-[#f2f6f3] print:hidden">
      <div>
        <p className="font-display text-lg">{title}</p>
        <p className="text-sm text-[#f2f6f3]/75">{sub}</p>
      </div>
      <Button asChild>
        <Link to={to} {...(search ? { search } : {})}>
          {label} <ArrowRight />
        </Link>
      </Button>
    </div>
  );
}

export function Working({ text }: { text: string }) {
  return <Activity text={text} />;
}

export function NeedsMaps() {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-border/80 bg-surface/60 p-10 text-center">
      <p className="font-display text-2xl font-semibold tracking-[-0.02em]">Start with your maps</p>
      <p className="mt-2 text-sm text-muted-foreground">
        Scope, gotchas and the plan are all built from your current-state maps, so every line traces
        back to how the work happens today.
      </p>
      <Button asChild className="mt-4">
        <Link to="/app/map">
          Map your current state <ArrowRight />
        </Link>
      </Button>
    </div>
  );
}

export function ErrorNote({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm">
      <p className="text-destructive">{text}</p>
      <Button size="sm" variant="outline" className="mt-2" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------- steps on maps

type StepInfo = { kind: string; pain: string; title: string };

/** Per map: step number ("4", "G1") to what the step is. */
export function stepIndex(runs: MapRun[]): Map<string, Map<string, StepInfo>> {
  const out = new Map<string, Map<string, StepInfo>>();
  for (const r of runs) {
    if (r.status !== "done") continue;
    const nums = stepNumbers(r.map);
    const m = new Map<string, StepInfo>();
    for (const s of r.map.steps ?? []) {
      const n = nums.get(s.id);
      if (n) m.set(n, { kind: s.kind, pain: s.pain, title: s.title });
    }
    out.set(r.id, m);
  }
  return out;
}

const chipBase = "rounded border px-1.5 py-0.5 font-mono text-[11px]";
const chipLink =
  "cursor-pointer underline-offset-2 transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** "Steps 4, 5" chips: red where the step has a pain point, dashed for a gap.
 *  When `mapId` is set, each tag opens that step or gap on the map. */
export function StepChips({
  steps,
  info,
  mapId,
}: {
  steps: string[];
  info?: Map<string, StepInfo> | undefined;
  /** Map run id — makes each Step/G tag navigate to that evidence. */
  mapId?: string | undefined;
}) {
  // The AI sometimes writes "Step 5" where the map numbers it "5".
  const clean = steps.map((s) => s.replace(/^steps?\s*/i, "").trim()).filter(Boolean);
  const gaps = clean.filter((s) => s.startsWith("G"));
  const plain = clean.filter((s) => !s.startsWith("G"));
  const pain = plain.some((s) => info?.get(s)?.pain);

  const openStep = (num: string) =>
    mapId ? ({ to: "/app/map" as const, search: { map: mapId, step: num } } as const) : null;

  return (
    <span className="inline-flex flex-wrap gap-1">
      {mapId
        ? plain.map((s) => {
            const link = openStep(s)!;
            const hasPain = !!info?.get(s)?.pain;
            return (
              <Link
                key={s}
                to={link.to}
                search={link.search}
                title={`${s}. ${info?.get(s)?.title ?? "Open on map"}`}
                className={`${chipBase} ${chipLink} ${
                  hasPain ? "border-[#ff6464] bg-[#ffc6c6]/60" : "border-[#1a1a1a]/30"
                }`}
                onClick={(e) => e.stopPropagation()}
              >
                Step {s}
              </Link>
            );
          })
        : plain.length > 0 && (
            <span
              title={plain.map((s) => `${s}. ${info?.get(s)?.title ?? ""}`).join("\n")}
              className={`${chipBase} ${
                pain ? "border-[#ff6464] bg-[#ffc6c6]/60" : "border-[#1a1a1a]/30"
              }`}
            >
              {plain.length === 1 ? "Step" : "Steps"} {plain.join(", ")}
            </span>
          )}
      {gaps.map((g) => {
        const link = openStep(g);
        const cls = `${chipBase} border-dashed border-[#5f7168] bg-[#ffffff]`;
        return link ? (
          <Link
            key={g}
            to={link.to}
            search={link.search}
            title={info?.get(g)?.title ?? "Open gap on map"}
            className={`${cls} ${chipLink}`}
            onClick={(e) => e.stopPropagation()}
          >
            {g}
          </Link>
        ) : (
          <span key={g} title={info?.get(g)?.title} className={cls}>
            {g}
          </span>
        );
      })}
    </span>
  );
}

// ---------------------------------------------------------------- gates

export function GateStepper({
  plan,
  tracker,
  dates,
  here,
}: {
  plan: Plan;
  tracker: Tracker;
  dates: Date[];
  here?: number | undefined;
}) {
  return (
    <div className="grid gap-4 rounded-xl border border-border bg-white p-5 text-[#1a1a1a] md:grid-cols-5">
      {GATES.map((g, i) => {
        const n = i + 1;
        const tasks = plan.tasks.filter((t) => t.gate === n);
        const done = tasks.filter((t) => statusOf(tracker, t.id) === "Done").length;
        const complete = tasks.length > 0 && done === tasks.length;
        const on = here === n;
        return (
          <div key={g} className="relative">
            {on && (
              <p className="absolute -top-3 left-9 font-mono text-[10px] tracking-[0.14em] text-primary">
                YOU ARE HERE
              </p>
            )}
            <div className="flex items-center gap-2">
              <span
                className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                  complete
                    ? "bg-[oklch(0.19_0.03_165)] text-white"
                    : on
                      ? "bg-primary text-primary-foreground"
                      : "border border-[#1a1a1a]/30 text-[#6b6b6b]"
                }`}
              >
                {complete ? <Check className="size-3.5" /> : n}
              </span>
              <span
                className={`h-0.5 flex-1 ${complete ? "bg-[oklch(0.19_0.03_165)]" : on ? "bg-primary" : "bg-[#e4e9e6]"}`}
              />
            </div>
            <p className="mt-2 font-display text-lg leading-tight">{g}</p>
            <p className="text-xs text-[#6b6b6b]">
              {complete
                ? "Done"
                : n === 5
                  ? `By ${fmtMonth(dates[i]!)}`
                  : `Due ${fmtShort(dates[i]!)} ${dates[i]!.getFullYear()}`}
            </p>
            <p className="mt-1 font-mono text-xs">
              {done} of {tasks.length} tasks
            </p>
          </div>
        );
      })}
    </div>
  );
}

export function WorkstreamMatrix({
  plan,
  tracker,
  here,
}: {
  plan: Plan;
  tracker: Tracker;
  here?: number | undefined;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="text-left font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#6b6b6b]">
            <th className="py-2 pr-3 font-normal">Workstream</th>
            {GATES.map((g, i) => (
              <th
                key={g}
                className={`px-2 py-2 font-normal ${here === i + 1 ? "bg-primary/10 text-primary" : ""}`}
              >
                {g}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {WORKSTREAMS.map((w) => (
            <tr key={w} className="border-t border-[#eef1ef]">
              <td className="py-2 pr-3">{w}</td>
              {GATES.map((g, i) => {
                const tasks = plan.tasks.filter((t) => t.workstream === w && t.gate === i + 1);
                const done = tasks.filter((t) => statusOf(tracker, t.id) === "Done").length;
                const pct = tasks.length ? done / tasks.length : 0;
                return (
                  <td key={g} className={`px-2 py-2 ${here === i + 1 ? "bg-primary/10" : ""}`}>
                    {tasks.length ? (
                      <span className="flex items-center gap-2">
                        <span className="h-1.5 w-14 overflow-hidden rounded-full bg-[#e4e9e6]">
                          <span
                            className={`block h-full ${pct === 1 ? "bg-[oklch(0.19_0.03_165)]" : "bg-primary"}`}
                            style={{ width: `${pct * 100}%` }}
                          />
                        </span>
                        <span className="font-mono text-xs text-[#6b6b6b]">
                          {done}/{tasks.length}
                        </span>
                      </span>
                    ) : (
                      <span className="text-xs text-[#c0c5c2]">–</span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const levelCls: Record<string, string> = {
  high: "bg-[#ffe1e1] text-[#b42323]",
  medium: "bg-[#fff1c2] text-[#7a5a00]",
  low: "bg-[#e7f6ec] text-[#1f7a45]",
};

export const statusCls: Record<string, string> = {
  "Not started": "bg-[#f1f1f1] text-[#5a6860]",
  "On track": "bg-[#e7f6ec] text-[#1f7a45]",
  Waiting: "bg-[#fff1c2] text-[#7a5a00]",
  "At risk": "bg-[#ffe1e1] text-[#b42323]",
  Done: "bg-[oklch(0.19_0.03_165)] text-white",
};

export const priorityCls: Record<string, string> = {
  Highest: "text-[#b42323]",
  High: "text-[#c03865]",
  Medium: "text-[#5a6860]",
  Low: "text-[#645185]",
  Lowest: "text-[#8a908d]",
};
