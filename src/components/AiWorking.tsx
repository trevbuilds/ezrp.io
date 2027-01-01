import { Check, ChevronDown, Play, Square } from "lucide-react";
import { useState } from "react";

import { Activity } from "@/components/Activity";
import { Button } from "@/components/ui/button";
import { stopMaps } from "@/lib/import/run";
import { useSourceRun, type SourceRun } from "@/lib/import/gotcha-sources";
import { useImpactRun, type ImpactRun } from "@/lib/import/impact-run";
import { useCriteriaRun, type CriteriaRun } from "@/lib/import/criteria";
import { useRespondRun, type RespondRun } from "@/lib/import/respond";
import { PAPERS, type PaperKey } from "@/lib/import/paper-spec";
import { useSession, type Session } from "@/lib/import/session";
import { stopAll, type Kept } from "@/lib/import/versions";

/**
 * What a page shows while an AI step runs, like a chat app: the working line
 * with a timer, a Stop button, and "What's happening" that opens into the
 * steps (sent, thinking, writing, with counts and the latest item as they
 * stream in). GeneratingBar, in the site shell, keeps a big Stop pinned to
 * the bottom of every page whenever anything is generating.
 */

/** The one Stop button: big and obvious. It lives only in the pinned bar. */
export function StopButton({
  onClick,
  className = "",
}: {
  onClick: () => void;
  className?: string;
}) {
  return (
    <Button
      onClick={onClick}
      className={`h-10 shrink-0 gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 ${className}`}
      aria-label="Stop generating"
    >
      <Square className="size-3.5 fill-current" aria-hidden /> Stop
    </Button>
  );
}

/** The last full sentence of the AI's thinking, for a one-line glimpse. */
function lastThought(t: string | undefined): string | undefined {
  const parts = (t ?? "").split(/(?<=[.!?])\s+/).filter((x) => x.trim().length > 8);
  return parts.length ? parts[parts.length - 1]!.trim() : undefined;
}

/** What is generating right now, in plain words, and its progress so far. */
function generating(
  s: Session,
  sources: SourceRun,
  impact: ImpactRun,
  respond: RespondRun,
  criteria: CriteriaRun,
): { what: string; phase?: Kept<unknown> } | null {
  const drawing = s.runs.filter((r) => r.status === "drawing" || r.status === "queued").length;
  if (drawing) return { what: `Drawing ${drawing} map${drawing === 1 ? "" : "s"}` };
  const steps: [Kept<unknown> | undefined, string][] = [
    [s.scope, "Working out the scope"],
    [s.gotchas, "Checking for gotchas"],
    [s.connects, "Finding systems and integrations"],
    [s.registers, "Listing data and reports"],
    [s.tests, "Writing test scenarios"],
    [s.plan, "Building your plan"],
    [s.benefits, "Tracing benefits"],
    [s.lessons, "Looking for lessons"],
    ...Object.entries(s.blueprints).map(
      ([k, v]) => [v, `Drafting the ${k} blueprint`] as [Kept<unknown>, string],
    ),
    ...Object.values(s.futures ?? {}).map(
      (v) =>
        [v, `Drawing the future state of ${v.data?.map.name ?? "a process"}`] as [
          Kept<unknown>,
          string,
        ],
    ),
    ...Object.entries(s.papers ?? {}).map(
      ([k, v]) =>
        [v, (PAPERS[k as PaperKey]?.working ?? "Writing").replace("…", "")] as [
          Kept<unknown>,
          string,
        ],
    ),
  ];
  for (const [p, what] of steps) if (p?.status === "working") return { what, phase: p };
  if (sources.working)
    return {
      what: "Checking sources",
      phase: {
        data: null,
        status: "working",
        ...(sources.startedAt ? { startedAt: sources.startedAt } : {}),
      },
    };
  if (impact.working)
    return {
      what: "Assessing new material",
      phase: {
        data: null,
        status: "working",
        ...(impact.startedAt ? { startedAt: impact.startedAt } : {}),
      },
    };
  if (criteria.working)
    return {
      what: criteria.text,
      phase: {
        data: null,
        status: "working",
        ...(criteria.startedAt ? { startedAt: criteria.startedAt } : {}),
      },
    };
  if (respond.working)
    return {
      what: respond.text,
      phase: {
        data: null,
        status: "working",
        ...(respond.startedAt ? { startedAt: respond.startedAt } : {}),
      },
    };
  return null;
}

/**
 * Pinned to the bottom of every page while anything is generating: what it
 * is, how long, how far, and a big Stop that ends all of it.
 */
export function GeneratingBar() {
  const s = useSession();
  const g = generating(s, useSourceRun(), useImpactRun(), useRespondRun(), useCriteriaRun());
  if (!g) return null;
  const so = tally(g.phase?.data);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[4.75rem] z-50 flex justify-center px-3 lg:bottom-5 print:hidden">
      <div className="pointer-events-auto flex w-full max-w-xl items-center justify-between gap-3 rounded-full border border-border bg-white/95 py-2 pl-4 pr-2 shadow-xl backdrop-blur">
        <Activity
          compact
          text={g.what}
          since={g.phase?.startedAt ?? null}
          className="min-w-0 flex-1 overflow-hidden whitespace-nowrap sm:flex-none"
        />
        <span className="hidden min-w-0 flex-1 truncate text-right text-xs text-muted-foreground sm:inline">
          {so
            ? `${g.what} · ${so}`
            : g.phase?.stage === "thinking"
              ? (lastThought(g.phase.thoughts) ?? `${g.what} · thinking`)
              : g.what}
        </span>
        <StopButton
          onClick={() => {
            stopAll();
            stopMaps();
          }}
        />
      </div>
    </div>
  );
}

/** "41 tasks, 6 risks" from whatever lists the data holds so far. */
function tally(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const parts: string[] = [];
  for (const [k, v] of Object.entries(data as Record<string, unknown>))
    if (Array.isArray(v) && v.length)
      parts.push(`${v.length} ${k.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase()}`);
  return parts.join(", ");
}

/** The title of the newest item written so far, for "Latest: …". */
function latest(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  let out = "";
  for (const v of Object.values(data as Record<string, unknown>)) {
    if (!Array.isArray(v) || !v.length) continue;
    const last = v[v.length - 1] as Record<string, unknown> | null;
    const t = last && (last["title"] ?? last["name"] ?? last["question"] ?? last["capability"]);
    if (typeof t === "string" && t.trim()) out = t;
  }
  return out;
}

type Step = {
  label: string;
  state: "done" | "now" | "next";
  detail?: string | undefined;
  /** What the AI says it is thinking through, shown as it streams. */
  thoughts?: string | undefined;
};

/** The tail of the AI's thinking, from a sentence start where possible. */
function thoughtTail(t: string | undefined): string {
  if (!t) return "";
  const tail = t.slice(-700);
  if (tail.length < t.length) {
    const cut = tail.search(/[.!?\n]\s+\S/);
    if (cut >= 0 && cut < 200) return `…${tail.slice(cut + 1).trimStart()}`;
    return `…${tail}`;
  }
  return tail;
}

export function AiWorking({
  text,
  phase,
  reads,
  before = [],
}: {
  /** What it is doing, in plain words. */
  text: string;
  /** The step under way, for its timer, stage and what it has written. */
  phase?: Kept<unknown> | undefined;
  /** Kept for callers; Stop itself now lives only in the pinned GeneratingBar. */
  onStop?: () => void;
  /** What was sent to the AI ("4 maps, 23 scope lines, 7 gotchas"). */
  reads?: string | undefined;
  /** Steps that ran before this one in the same chain, already finished. */
  before?: string[];
}) {
  // Open by default: people want to see what it is working through.
  const [open, setOpen] = useState(true);

  const stage = phase?.stage ?? "sending";
  const so = tally(phase?.data);
  const last = latest(phase?.data);
  const steps: Step[] = [
    ...before.map((b) => ({ label: b, state: "done" as const })),
    {
      label: "Sent what it works from",
      state: stage === "sending" ? "now" : "done",
      detail: reads,
    },
    {
      label: "Thinking it through",
      state: stage === "thinking" ? "now" : stage === "writing" ? "done" : "next",
      detail:
        stage === "thinking" && !phase?.thoughts
          ? "Reading everything before it writes. On big projects this can take a minute or two."
          : undefined,
      thoughts: thoughtTail(phase?.thoughts),
    },
    {
      label: "Writing",
      state: stage === "writing" ? "now" : "next",
      detail:
        stage === "writing"
          ? [so && `${so} so far`, last && `Latest: ${last}`].filter(Boolean).join(" · ")
          : undefined,
    },
    { label: "Saved as a new version (earlier ones stay under Versions)", state: "next" },
  ];

  return (
    <>
      <div className="rounded-xl border border-border bg-white/70 p-3 sm:p-4 print:hidden">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <Activity
            text={so && stage === "writing" ? `${text} ${so} so far.` : text}
            since={phase?.startedAt ?? null}
            className="min-w-[14rem] flex-1"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
            >
              What's happening
              <ChevronDown
                className={`size-3.5 transition ${open ? "rotate-180" : ""}`}
                aria-hidden
              />
            </button>
          </div>
        </div>
        {open && (
          <ol className="mt-3 space-y-2 border-t border-border pt-3 text-[13px]">
            {steps.map((st) => (
              <li key={st.label} className="flex gap-2.5">
                <span className="mt-0.5 grid size-4 shrink-0 place-items-center">
                  {st.state === "done" ? (
                    <Check className="size-3.5 text-[oklch(0.55_0.12_150)]" aria-hidden />
                  ) : st.state === "now" ? (
                    <span className="size-2 animate-pulse rounded-full bg-[var(--logo-accent)]" />
                  ) : (
                    <span className="size-2 rounded-full border border-muted-foreground/50" />
                  )}
                </span>
                <span className="min-w-0">
                  <span
                    className={st.state === "next" ? "text-muted-foreground" : "text-foreground"}
                  >
                    {st.label}
                  </span>
                  {st.detail && (
                    <span className="block break-words text-muted-foreground">{st.detail}</span>
                  )}
                  {st.thoughts && (
                    <span
                      className={`mt-1 flex max-h-40 flex-col-reverse overflow-y-auto whitespace-pre-line break-words rounded-md border-l-2 border-[var(--logo-accent)] bg-muted/40 px-3 py-2 text-[12.5px] leading-relaxed text-muted-foreground ${
                        st.state === "now" ? "" : "opacity-70"
                      }`}
                      aria-live="polite"
                    >
                      <span>{st.thoughts}</span>
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  );
}

/** Shown where a step was stopped before anything was made: a Generate button, nothing automatic. */
export function GenerateCard({
  what,
  why = "Stopped. Nothing was saved.",
  onGenerate,
}: {
  /** "the plan", "the scope". */
  what: string;
  why?: string;
  onGenerate: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-white/70 p-4 text-sm print:hidden">
      <p className="text-muted-foreground">{why}</p>
      <Button size="sm" onClick={onGenerate} className="gap-1.5">
        <Play className="size-3.5 fill-current" aria-hidden /> Generate {what}
      </Button>
    </div>
  );
}
