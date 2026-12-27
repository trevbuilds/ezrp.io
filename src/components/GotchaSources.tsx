import { ExternalLink, Search } from "lucide-react";

import { Activity } from "@/components/Activity";
import { ErrorNote } from "@/components/delivery";
import { Button } from "@/components/ui/button";
import {
  checkGotchaSources,
  sourceCheckOf,
  uncheckedGotchas,
  useSourceRun,
  type SourceCheck,
} from "@/lib/import/gotcha-sources";
import type { Gotcha } from "@/lib/import/phase2";
import { useSession } from "@/lib/import/session";

/**
 * What the Gotchas page says about where each gotcha comes from. A page is
 * called a source only when the search on our server returned it; everything
 * else says plainly that it hasn't been checked, or that nothing was found.
 */

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });

/** What the check is doing, while it runs. Stop is in the bar pinned to the page. */
export function SourceCheckLine() {
  const run = useSourceRun();
  if (!run.working) return null;
  return (
    <div className="rounded-xl border border-border bg-white/70 p-3 sm:p-4 print:hidden">
      <Activity
        text={`Checking sources… ${
          run.done
            ? `${run.done} of ${run.total} done.`
            : `${have(run.total, "gotcha", "gotchas")} to look up.`
        }`}
        since={run.startedAt ?? null}
      />
    </div>
  );
}

const have = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "7 of 9 gotchas have a published source. 2 have none." and the button to check the rest. */
export function SourceSummary({ gotchas }: { gotchas: Gotcha[] }) {
  const s = useSession();
  const run = useSourceRun();
  if (!gotchas.length) return null;
  const checks = gotchas.map((g) => sourceCheckOf(s, g));
  const n = (status: SourceCheck["status"]) => checks.filter((c) => c?.status === status).length;
  const open = checks.filter((c) => !c).length;
  const total = gotchas.length;
  const text =
    open === total
      ? "No gotcha here has been checked against a published source yet."
      : [
          `${n("found")} of ${have(total, "gotcha", "gotchas")} ${n("found") === 1 ? "has" : "have"} a published source.`,
          n("partly") && `${have(n("partly"), "has", "have")} a related source only.`,
          n("none") && `${have(n("none"), "has", "have")} none.`,
          open && `${have(open, "is", "are")} not checked.`,
        ]
          .filter(Boolean)
          .join(" ");
  // The button covers the whole project, whatever the Areas filter is showing.
  const left = uncheckedGotchas(s).length;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
        <p className="min-w-0">{text}</p>
        {left > 0 && !run.working && (
          <Button size="sm" variant="outline" onClick={() => void checkGotchaSources()}>
            <Search /> Check sources
          </Button>
        )}
      </div>
      <SourceCheckLine />
      {run.error && <ErrorNote text={run.error} onRetry={() => void checkGotchaSources()} />}
    </>
  );
}

const LINK = "flex min-w-0 items-start gap-1 text-xs text-[#3f5d8c] underline";
const SMALL = "text-[11px] text-muted-foreground";

/** The web search the AI suggested, as a way to look further. Never a citation. */
function SuggestedSearch({ g, checked }: { g: Gotcha; checked: boolean }) {
  const label = g.source || g.search;
  if (!label) return null;
  return (
    <a
      href={`https://www.google.com/search?q=${encodeURIComponent(g.search || g.source)}`}
      target="_blank"
      rel="noreferrer"
      className={LINK}
    >
      <ExternalLink className="mt-0.5 size-3 shrink-0" aria-hidden />
      <span className="min-w-0 [overflow-wrap:anywhere]">
        Search for: {label}
        <span className={`block no-underline ${SMALL}`}>
          {checked
            ? "Suggested by AI as a place to look further."
            : "Suggested by AI as a place to look. It has not been checked, so confirm it exists."}
        </span>
      </span>
    </a>
  );
}

/** Where one gotcha stands: a source found, a related page, none, or not checked. */
export function GotchaSource({ g }: { g: Gotcha }) {
  const check = sourceCheckOf(useSession(), g);
  if (!check) return <SuggestedSearch g={g} checked={false} />;
  if (check.status === "none")
    return (
      <div className="min-w-0 space-y-2">
        <p className="text-xs">
          No published source found among recognised publishers. Treat this as unverified advice and
          ask your implementer.
        </p>
        <p className={SMALL}>Checked {day(check.checkedAt)}.</p>
        <SuggestedSearch g={g} checked />
      </div>
    );
  const found = check.status === "found";
  return (
    <div className="min-w-0 space-y-1.5">
      {!found && (
        <div>
          <p className="text-xs font-semibold">Related source</p>
          <p className={SMALL}>Covers the topic, not this exact point.</p>
        </div>
      )}
      {check.sources.map((x) => (
        <a key={x.url} href={x.url} target="_blank" rel="noreferrer" className={LINK}>
          <ExternalLink className="mt-0.5 size-3 shrink-0" aria-hidden />
          <span className="min-w-0 [overflow-wrap:anywhere]">
            {found ? `Source: ${x.title}` : x.title}
            <span className={`block no-underline ${SMALL}`}>{x.publisher}</span>
          </span>
        </a>
      ))}
      {check.note && (
        <p className="text-xs [overflow-wrap:anywhere]">What it says, in short: {check.note}</p>
      )}
      <p className={SMALL}>Found {day(check.checkedAt)}. Read it to confirm.</p>
    </div>
  );
}
