import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, ExternalLink, RefreshCw, RotateCcw, Sparkles } from "lucide-react";
import { useState } from "react";

import { NeedsMaps, PageHead, Panel } from "@/components/delivery";
import { AssessmentCard, day, ImpactLine, ImpactOffer } from "@/components/Impacts";
import { StageTabs } from "@/components/StageTabs";
import { SiteShell } from "@/components/SiteShell";
import { Button } from "@/components/ui/button";
import { FoundAnswers } from "@/components/Unknowns";
import { useAuth } from "@/lib/auth";
import { impactBook } from "@/lib/import/books";
import { assessItems, canAssess } from "@/lib/import/impact";
import { useImpactRun } from "@/lib/import/impact-run";
import { getSession, useSession } from "@/lib/import/session";
import {
  activePlaces,
  checkPlaces,
  isWaiting,
  itemKey,
  placeKind,
  skipItem,
  unskipItem,
  useChecking,
  watchOf,
  whyUnreadable,
  type WatchedItem,
  type WatchedPlace,
} from "@/lib/import/watch";
import { projectTitle } from "@/lib/saved-projects";
import { downloadXlsx, exportStem } from "@/lib/xlsx-write";

export const Route = createFileRoute("/app/incoming")({
  head: () => ({
    meta: [
      { title: "New material: Easy Resource Planning" },
      {
        name: "description",
        content:
          "New transcripts, documents and pages found in the places your project watches, and what each one changes in your maps, scope and plan.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: IncomingPage,
});

const PAGE = 20;

function IncomingPage() {
  const s = useSession();
  const signedIn = useAuth().status === "signed-in";
  const checking = useChecking();
  const [show, setShow] = useState(PAGE);
  if (!canAssess(s))
    return (
      <SiteShell>
        <div className="px-5 py-12">
          <NeedsMaps />
        </div>
      </SiteShell>
    );
  const places = activePlaces(s);
  const { assessments } = watchOf(s);
  const exportRegister = () => {
    const now = getSession();
    const book = impactBook(now);
    if (!book) return;
    const name = now.intake.organisation?.trim() || projectTitle(now);
    downloadXlsx(`${exportStem(name, "impact-register")}.xlsx`, book.sheets, book.readme);
  };
  return (
    <SiteShell>
      <div className="mx-auto max-w-[1200px] space-y-6 px-5 py-8 md:px-8">
        <PageHead
          eyebrow="Map"
          title="New material"
          sub="What has landed in the places this project watches, and what each piece changes in your saved work. Assessing one uses an AI credit, and one more when it is also checked for answers to your open questions. Your maps, scope and plan never change from here."
          actions={
            <>
              {assessments.length > 0 && (
                <Button size="sm" variant="outline" onClick={exportRegister}>
                  <Download /> Export impact register (Excel)
                </Button>
              )}
              {places.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={checking.size > 0 || !signedIn}
                  onClick={() => void checkPlaces(places.map((p) => p.id))}
                >
                  <RefreshCw className={checking.size ? "animate-spin" : ""} />{" "}
                  {checking.size ? "Checking…" : "Check now"}
                </Button>
              )}
            </>
          }
        />
        <StageTabs on="incoming" />

        <ImpactLine />
        <ImpactOffer />
        <FoundAnswers />

        {places.length === 0 ? (
          <Panel title="No places are watched yet">
            <p className="text-sm">
              Point this project at the folder or space where meeting transcripts and new documents
              are saved. When something lands there, you can see what it changes in your maps, scope
              and plan.
            </p>
            <Button asChild size="sm" className="mt-3">
              <Link to="/app/project" hash="watched">
                Choose a place to watch
              </Link>
            </Button>
          </Panel>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Checked when you open the project or press Check now. Nothing is checked while the
              project is closed.{" "}
              <Link to="/app/project" hash="watched" className="underline">
                Change what is watched
              </Link>
            </p>
            {places.map((p) => (
              <PlaceItems key={p.id} place={p} checking={checking.has(p.id)} />
            ))}
          </>
        )}

        <section>
          <div className="mb-3 flex flex-wrap items-baseline gap-x-3">
            <h2 className="font-display text-2xl font-bold">Assessments</h2>
            <span className="text-sm text-muted-foreground">
              {assessments.length ? `${assessments.length}, newest first` : "None yet"}
            </span>
          </div>
          {assessments.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border bg-white p-5 text-sm text-muted-foreground">
              An assessment lists what a new file or page affects in your saved work, with the exact
              words it rests on. Press Assess on an item above, or add a file on the{" "}
              <Link to="/app/map" className="underline">
                Map
              </Link>{" "}
              page and choose See what this changes.
            </p>
          ) : (
            <div className="space-y-4">
              {assessments.slice(0, show).map((a) => (
                <AssessmentCard key={a.id} a={a} />
              ))}
              {assessments.length > show && (
                <Button size="sm" variant="outline" onClick={() => setShow((n) => n + PAGE)}>
                  Show more
                </Button>
              )}
            </div>
          )}
        </section>
      </div>
    </SiteShell>
  );
}

function PlaceItems({ place, checking }: { place: WatchedPlace; checking: boolean }) {
  const s = useSession();
  const run = useImpactRun();
  const items = watchOf(s)
    .items.filter((i) => i.placeId === place.id && !i.gone)
    .sort((a, b) => b.modified.localeCompare(a.modified));
  const waiting = items.filter(isWaiting);
  const unreadable = items.filter((i) => i.state === "unreadable");
  const skipped = items.filter((i) => i.state === "skipped");
  const there = items.filter((i) => i.state === "there");
  const ready = waiting.filter((i) => !run.keys.includes(itemKey(i)));
  return (
    <Panel
      title={<span className="break-words">{place.label}</span>}
      aside={`${placeKind(place)}, last checked ${new Date(place.lastCheckedAt).toLocaleString("en-AU", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}`}
    >
      {place.lastError && !checking && (
        <p role="alert" className="mb-2 break-words text-sm text-destructive">
          The last try didn&rsquo;t work. {place.lastError}
        </p>
      )}
      {ready.length > 1 && (
        <Button
          size="sm"
          className="mb-2"
          onClick={() => void assessItems(ready.map(itemKey))}
          title="One at a time. Each one uses an AI credit."
        >
          <Sparkles /> Assess all new ({ready.length})
        </Button>
      )}
      {waiting.length || unreadable.length ? (
        <ul className="divide-y divide-[#eef1ef]">
          {[...waiting, ...unreadable].map((i) => (
            <Item key={i.id} place={place} i={i} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          {checking ? "Checking…" : "Nothing new since the last look."}
        </p>
      )}
      <Fold title="Skipped" items={skipped} place={place} />
      <Fold title="Already there when you started watching" items={there} place={place} />
    </Panel>
  );
}

function Fold({
  title,
  items,
  place,
}: {
  title: string;
  items: WatchedItem[];
  place: WatchedPlace;
}) {
  const [show, setShow] = useState(PAGE);
  const [open, setOpen] = useState(false);
  if (!items.length) return null;
  return (
    <details className="mt-3 text-sm" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer text-muted-foreground">
        {title} ({items.length})
      </summary>
      {open && (
        <>
          <ul className="divide-y divide-[#eef1ef]">
            {items.slice(0, show).map((i) => (
              <Item key={i.id} place={place} i={i} />
            ))}
          </ul>
          {items.length > show && (
            <Button size="sm" variant="outline" onClick={() => setShow((n) => n + PAGE)}>
              Show more
            </Button>
          )}
        </>
      )}
    </details>
  );
}

function Item({ place, i }: { place: WatchedPlace; i: WatchedItem }) {
  const run = useImpactRun();
  const key = itemKey(i);
  const working = run.keys.includes(key);
  const problem = run.problems[key];
  // A file that can't be read at all, as opposed to one whose reading failed once.
  const never = whyUnreadable(place.provider, i);
  const state =
    i.state === "changed"
      ? i.assessmentId
        ? "Changed since it was assessed"
        : "Changed"
      : i.state === "new"
        ? "New"
        : null;
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-2.5 text-sm">
      <div className="min-w-0 flex-1 basis-60">
        <p className="break-words">
          {i.url ? (
            <a
              href={i.url}
              target="_blank"
              rel="noreferrer"
              className="font-medium underline-offset-2 hover:underline"
            >
              {i.name} <ExternalLink className="inline size-3 text-muted-foreground" aria-hidden />
            </a>
          ) : (
            <span className="font-medium">{i.name}</span>
          )}
        </p>
        <p className="break-words text-xs text-muted-foreground">
          {[
            state,
            i.folder && `in ${i.folder}`,
            i.modified && `changed ${day(i.modified)}`,
            i.author && `by ${i.author}`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {(i.reason ?? never) && i.state !== "skipped" && (
          <p className="mt-0.5 break-words text-xs">{i.reason ?? never}</p>
        )}
        {problem && !working && i.state !== "unreadable" && (
          <p role="alert" className="mt-0.5 break-words text-xs text-destructive">
            {problem}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {i.state === "skipped" ? (
          <Button size="sm" variant="ghost" onClick={() => unskipItem(key)}>
            <RotateCcw /> Bring back
          </Button>
        ) : (
          <>
            {!never && (
              <Button
                size="sm"
                variant={isWaiting(i) ? "default" : "outline"}
                disabled={working}
                onClick={() => void assessItems([key])}
              >
                {working
                  ? "In progress"
                  : i.state === "unreadable" || problem
                    ? "Try again"
                    : i.assessmentId
                      ? "Assess again"
                      : "Assess"}
              </Button>
            )}
            {i.state !== "there" && !working && (
              <Button size="sm" variant="ghost" onClick={() => skipItem(key)}>
                Skip
              </Button>
            )}
          </>
        )}
      </div>
    </li>
  );
}
