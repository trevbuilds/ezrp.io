import { Check, ChevronDown, Play, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Activity } from "@/components/Activity";
import { Button } from "@/components/ui/button";
import type { Kept } from "@/lib/import/versions";

/**
 * What a page shows while an AI step runs, like a chat app: the working line
 * with a timer, a Stop button, and "What's happening" that opens into the
 * steps (sent, thinking, writing, with counts and the latest item as they
 * stream in). When the line scrolls off screen a compact copy stays pinned to
 * the bottom of the window, so Stop is always in reach.
 */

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

type Step = { label: string; state: "done" | "now" | "next"; detail?: string | undefined };

export function AiWorking({
  text,
  phase,
  onStop,
  reads,
  before = [],
}: {
  /** What it is doing, in plain words. */
  text: string;
  /** The step under way, for its timer, stage and what it has written. */
  phase?: Kept<unknown> | undefined;
  onStop: () => void;
  /** What was sent to the AI ("4 maps, 23 scope lines, 7 gotchas"). */
  reads?: string | undefined;
  /** Steps that ran before this one in the same chain, already finished. */
  before?: string[];
}) {
  const [open, setOpen] = useState(false);
  const [offscreen, setOffscreen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setOffscreen(!e!.isIntersecting), {
      threshold: 0,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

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
        stage === "thinking"
          ? "Reading everything before it writes. On big projects this can take a minute or two."
          : undefined,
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

  const stop = (
    <Button size="sm" variant="outline" onClick={onStop} className="shrink-0 gap-1.5">
      <Square className="size-3 fill-current" aria-hidden /> Stop
    </Button>
  );

  return (
    <>
      <div
        ref={box}
        className="rounded-xl border border-border bg-white/70 p-3 sm:p-4 print:hidden"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <Activity
            text={so && stage === "writing" ? `${text} ${so} so far.` : text}
            since={phase?.startedAt ?? null}
            className="min-w-0 flex-1"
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
            {stop}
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
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
      {offscreen && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[4.75rem] z-40 flex justify-center px-3 lg:bottom-4 print:hidden">
          <div className="pointer-events-auto flex w-full max-w-xl items-center justify-between gap-3 rounded-full border border-border bg-white/95 py-2 pl-4 pr-2 shadow-lg backdrop-blur">
            <Activity
              compact
              text={text}
              since={phase?.startedAt ?? null}
              className="min-w-0 flex-1"
            />
            <span className="hidden truncate text-xs text-muted-foreground sm:inline">
              {so ? `${so} so far` : stage === "thinking" ? "Thinking it through" : ""}
            </span>
            {stop}
          </div>
        </div>
      )}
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
