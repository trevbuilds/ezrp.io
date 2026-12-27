import { Link } from "@tanstack/react-router";
import { ExternalLink, RotateCcw, Sparkles, X } from "lucide-react";

import { Activity } from "@/components/Activity";
import { Button } from "@/components/ui/button";
import {
  areaName,
  assessFiles,
  assessItems,
  dismissImpact,
  fileKey,
  isOutdated,
  noteImpact,
  offerFiles,
  raiseImpact,
  restoreImpact,
  sourceName,
  useOffered,
  type Assessment,
  type KeptImpact,
} from "@/lib/import/impact";
import { useImpactRun } from "@/lib/import/impact-run";
import { IMPACT_AREAS, type Effect } from "@/lib/import/impact-spec";
import { stepNumbers } from "@/lib/import/phase2";
import { useSession } from "@/lib/import/session";
import { itemKey, watchOf } from "@/lib/import/watch";

export const day = (iso: string) =>
  iso
    ? new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" })
    : "";

/** What is being assessed, while it runs. Stop is in the bar pinned to the page. */
export function ImpactLine() {
  const run = useImpactRun();
  if (!run.working) return null;
  return (
    <div className="rounded-xl border border-border bg-white/70 p-3 sm:p-4 print:hidden">
      <Activity text={run.text || "Getting ready."} since={run.startedAt ?? null} />
    </div>
  );
}

/** After files are added to a mapped project: an offer to say what they change. */
export function ImpactOffer() {
  const s = useSession();
  const files = useOffered();
  const run = useImpactRun();
  if (!files?.length) return null;
  const keys = files.map((f) => fileKey(f.fileName));
  const busy = keys.some((k) => run.keys.includes(k));
  const problem = keys.map((k) => run.problems[k]).find(Boolean);
  const done = files.filter((f) =>
    watchOf(s).assessments.some(
      (a) => a.source.provider === "file" && a.source.name === f.fileName,
    ),
  );
  const names = files.length === 1 ? files[0]!.fileName : `${files.length} files`;
  return (
    <div className="mb-4 space-y-3 rounded-xl border border-border bg-white p-4 text-sm text-[#1a1a1a] print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 flex-1 basis-60 break-words">
          {done.length === files.length && !busy ? (
            <>
              Compared {names} with your saved work.{" "}
              <Link to="/app/incoming" className="font-medium underline">
                See what it changes
              </Link>
            </>
          ) : (
            <>
              You added {names}. AI can compare {files.length === 1 ? "it" : "them"} with your maps,
              scope and plan and list what is affected. It uses one AI credit a file, and nothing
              changes until you say so.
            </>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {!busy && done.length < files.length && (
            <Button
              size="sm"
              onClick={() => void assessFiles(files.filter((f) => !done.includes(f)))}
            >
              <Sparkles /> See what this changes
            </Button>
          )}
          {!busy && (
            <Button size="sm" variant="ghost" onClick={() => offerFiles([])}>
              <X /> Close
            </Button>
          )}
        </div>
      </div>
      {busy && <ImpactLine />}
      {problem && !busy && (
        <p role="alert" className="break-words text-destructive">
          {problem}
        </p>
      )}
    </div>
  );
}

const RELEVANCE = {
  yes: ["Relevant", "bg-[#f0e9ff] text-[#645185]"],
  partly: ["Partly relevant", "bg-[#fff1c2] text-[#7a5a00]"],
  no: ["Not relevant", "bg-[#eef1ef] text-[#4a4a4a]"],
} as const;
const EFFECT: Record<Effect, [string, string]> = {
  contradicts: ["Contradicts", "bg-[#ffe5ea] text-[#c03865]"],
  changes: ["Changes", "bg-[#fff1c2] text-[#7a5a00]"],
  adds: ["Adds", "bg-[#f0e9ff] text-[#645185]"],
  confirms: ["Confirms", "bg-[#e7f6ec] text-[#1f7a45]"],
};
const pill = "inline-block rounded-full px-2 py-0.5 text-xs font-medium";

export function AssessmentCard({ a }: { a: Assessment }) {
  const s = useSession();
  const run = useImpactRun();
  const [label, cls] = RELEVANCE[a.relevance];
  const key = a.source.placeId
    ? itemKey({ placeId: a.source.placeId, id: a.source.itemId ?? "" })
    : null;
  // Only the newest assessment of an item offers another go. Earlier ones are the record.
  const newest = key
    ? watchOf(s).items.some((i) => itemKey(i) === key && i.assessmentId === a.id && !i.gone)
    : false;
  const outdated = isOutdated(s, a);
  const open = a.impacts.filter((i) => i.state === "open").length;
  return (
    <article className="rounded-xl border border-border bg-white p-4 text-sm text-[#1a1a1a]">
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-60">
          <h3 className="break-words font-semibold">
            {a.source.url ? (
              <a
                href={a.source.url}
                target="_blank"
                rel="noreferrer"
                className="underline-offset-2 hover:underline"
              >
                {a.source.name} <ExternalLink className="inline size-3.5" aria-hidden />
              </a>
            ) : (
              a.source.name
            )}
          </h3>
          <p className="mt-0.5 break-words text-xs text-muted-foreground">
            {[
              sourceName(s, a),
              a.source.modifiedAt && `Changed ${day(a.source.modifiedAt)}`,
              a.source.author && `by ${a.source.author}`,
              `Assessed ${day(a.at)} by ${a.by}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <span className={`${pill} ${cls}`}>{label}</span>
      </header>
      {outdated && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md bg-[#fff7e6] px-3 py-2">
          <span>Changed since it was assessed.</span>
          {newest && key && (
            <Button
              size="sm"
              variant="outline"
              disabled={run.keys.includes(key)}
              onClick={() => void assessItems([key])}
            >
              Assess again
            </Button>
          )}
        </div>
      )}
      {a.why && <p className="mt-3 text-muted-foreground">{a.why}</p>}
      {a.summary && <p className="mt-2 whitespace-pre-line break-words">{a.summary}</p>}
      <Limits a={a} />
      {a.impacts.length === 0 ? (
        <p className="mt-3">
          {a.dropped
            ? "No impact was kept."
            : "Nothing in your saved work is affected, as far as this shows."}
        </p>
      ) : (
        <>
          <p className="mt-3 text-xs text-muted-foreground">
            {a.impacts.length} impact{a.impacts.length === 1 ? "" : "s"}, {open} to look at. Written
            by AI from the quotes shown, so check each one before you act.
          </p>
          {IMPACT_AREAS.map((area) => {
            const mine = a.impacts.filter((i) => i.area === area);
            if (!mine.length) return null;
            return (
              <section key={area} className="mt-3">
                <h4 className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                  {areaName[area]}
                </h4>
                <ul className="divide-y divide-[#eef1ef]">
                  {mine.map((i) => (
                    <ImpactRow key={i.id} a={a} i={i} />
                  ))}
                </ul>
              </section>
            );
          })}
        </>
      )}
    </article>
  );
}

/** What the assessment couldn't cover, said plainly. */
function Limits({ a }: { a: Assessment }) {
  const lines = [
    a.cut && "This was too long to read in full, so its last part wasn't assessed.",
    a.savedCut &&
      "Your project is too large to send whole, so some of the detail in it wasn't compared.",
    a.dropped > 0 &&
      `${a.dropped} suggested impact${a.dropped === 1 ? " was" : "s were"} left out because the quote or the step couldn't be found.`,
  ].filter((x): x is string => !!x);
  if (!lines.length) return null;
  return (
    <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
      {lines.map((l) => (
        <li key={l}>{l}</li>
      ))}
    </ul>
  );
}

function ImpactRow({ a, i }: { a: Assessment; i: KeptImpact }) {
  const [effect, cls] = EFFECT[i.effect];
  const dismissed = i.state === "dismissed";
  return (
    <li className={`py-3 ${dismissed ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`${pill} ${cls}`}>{effect}</span>
        <span className="text-xs capitalize text-muted-foreground">{i.size}</span>
        <span className="min-w-0 break-words font-medium">{i.target.label}</span>
      </div>
      <p className="mt-1 break-words">{i.what}</p>
      <blockquote className="mt-1.5 break-words border-l-2 border-[var(--logo-accent)] pl-3 text-muted-foreground">
        &ldquo;{i.evidence.quote}&rdquo;
        {i.evidence.where && <span className="block text-xs">{i.evidence.where}</span>}
      </blockquote>
      {i.suggestion && (
        <p className="mt-1.5 break-words">
          <span className="font-medium">Suggestion:</span> {i.suggestion}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2 print:hidden">
        {i.state === "raised" ? (
          <Link to="/app/changes" className="font-medium underline">
            Raised as {i.cr}, a draft change request
          </Link>
        ) : dismissed ? (
          <>
            <span className="text-muted-foreground">Dismissed</span>
            <Button size="sm" variant="ghost" onClick={() => restoreImpact(a.id, i.id)}>
              <RotateCcw /> Bring back
            </Button>
          </>
        ) : (
          <>
            <Button size="sm" variant="outline" onClick={() => raiseImpact(a.id, i.id)}>
              Raise a change
            </Button>
            {i.state === "noted" ? (
              <span className="text-muted-foreground">Noted</span>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  title="Adds a dated note to that step. Later AI steps read it, and work already made shows as out of date."
                  onClick={() => noteImpact(a.id, i.id)}
                >
                  Note it
                </Button>
                <Button size="sm" variant="ghost" onClick={() => dismissImpact(a.id, i.id)}>
                  Dismiss
                </Button>
              </>
            )}
          </>
        )}
        <OpenPage i={i} />
      </div>
    </li>
  );
}

const PAGE = {
  map: "/app/map",
  scope: "/app/scope",
  design: "/app/design",
  gotchas: "/app/gotchas",
  plan: "/app/plan",
  benefit: "/app/benefit",
} as const;

/** The page the impact lands on: the very step when it names one. */
function OpenPage({ i }: { i: KeptImpact }) {
  const s = useSession();
  const cls = "underline underline-offset-2";
  const run = s.runs.find((r) => r.id === i.target.mapId && r.status === "done");
  if (run && (i.area === "map" || i.target.stepId)) {
    const step = i.target.stepId ? stepNumbers(run.map).get(i.target.stepId) : undefined;
    return (
      <Link to="/app/map" search={{ map: run.id, ...(step ? { step } : {}) }} className={cls}>
        {step ? `Open ${step.startsWith("G") ? "gap" : "step"} ${step}` : "Open the map"}
      </Link>
    );
  }
  return (
    <Link to={PAGE[i.area]} className={cls}>
      Open {areaName[i.area].toLowerCase()}
    </Link>
  );
}
