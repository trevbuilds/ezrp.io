import { useEffect, useState } from "react";

/**
 * What the site shows while the AI works: the logo's three steps climbing in
 * turn, a playful word that changes every few seconds with a shimmer across
 * it, how long it has been going, and underneath, plainly, what it is doing.
 * Motion stops for people who ask for reduced motion (styles.css).
 */

/** Playful words for "working", from the world of ERP projects. */
export const ACTIVITY_WORDS = [
  "Swimlaning",
  "Reconciling",
  "Untangling",
  "Cross-referencing",
  "Three-way matching",
  "Chasing approvals",
  "Herding spreadsheets",
  "Sticky-noting",
  "Whiteboarding",
  "Decoding acronyms",
  "Tallying",
  "Journalling",
  "Balancing the books",
  "Following the paper trail",
  "Counting hand-offs",
  "Mulling",
  "Percolating",
  "Noodling",
  "Accruing",
  "Flowcharting",
  "Wrangling",
  "Joining the dots",
  "Reading between the rows",
  "Squinting at cell B12",
];

const shuffle = <T,>(list: T[]) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
};

/** "7s", "1m 04s", "1h 02m". */
export function elapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

/** The logo's three steps, climbing one after another. */
export function StepsMark({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={`ezrp-steps shrink-0 ${className}`}>
      <rect
        className="ezrp-step ezrp-step-1"
        x="4"
        y="40"
        width="20"
        height="20"
        rx="4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="4.5"
      />
      <rect
        className="ezrp-step ezrp-step-2"
        x="22"
        y="22"
        width="20"
        height="20"
        rx="4.5"
        fill="currentColor"
      />
      <rect
        className="ezrp-step ezrp-step-3"
        x="40"
        y="4"
        width="20"
        height="20"
        rx="4.5"
        style={{ fill: "var(--logo-accent)" }}
      />
    </svg>
  );
}

export function Activity({
  text,
  words = ACTIVITY_WORDS,
  since,
  compact = false,
  className = "",
}: {
  /** What is actually happening, in plain words. */
  text?: string | undefined;
  words?: string[];
  /** When the work started (ISO or ms); defaults to when this appeared. */
  since?: string | number | null;
  /** One line, for tight spots like the chat. */
  compact?: boolean;
  className?: string;
}) {
  const [order] = useState(() => shuffle(words));
  const [start] = useState(() => (since ? new Date(since).getTime() : Date.now()));
  const [now, setNow] = useState(() => Date.now());
  const [i, setI] = useState(0);
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const turn = setInterval(() => setI((n) => n + 1), 3200);
    return () => {
      clearInterval(tick);
      clearInterval(turn);
    };
  }, []);
  const word = order[i % order.length] ?? "Working";
  return (
    <span
      role="status"
      aria-live="polite"
      className={`flex min-w-0 items-start gap-2.5 text-sm ${className}`}
    >
      <StepsMark
        className={compact ? "mt-0.5 size-3.5 text-foreground" : "mt-0.5 size-4 text-foreground"}
      />
      <span className="min-w-0">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span key={word} className="ezrp-word ezrp-shimmer font-medium">
            {word}…
          </span>
          <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
            {elapsed(now - start)}
          </span>
        </span>
        {text && !compact && (
          <span className="mt-0.5 block text-[13px] text-muted-foreground">{text}</span>
        )}
      </span>
    </span>
  );
}
