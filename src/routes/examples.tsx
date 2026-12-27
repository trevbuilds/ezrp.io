import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";

import { DocSheet } from "@/components/home/Deliverables";
import { OpenSample, type SampleStep } from "@/components/sample/OpenSample";
import { SiteShell } from "@/components/SiteShell";
import { Swimlane } from "@/components/Swimlane";
import { BOARD, PageHead, PRIMARY, StartBand, WRAP } from "@/components/site/parts";
import { flows } from "@/content/flows";
import { guideBySlug } from "@/content/guides";
import { tint, type JobId } from "@/content/jobs";
import { sampleMaps } from "@/content/sample-project/maps";

const TITLE = "Examples you can open · Easy Resource Planning";
const ABOUT =
  "Finished process maps, a scope, a selection pack, a programme plan and end-to-end flows. Open any of them in the app, no sign-in.";

export const Route = createFileRoute("/examples")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: ABOUT },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: ABOUT },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://ezrp.io/examples" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://ezrp.io/examples" }],
  }),
  component: Examples,
});

const KINDS = ["Process maps", "Documents", "End-to-end flows"] as const;
type Kind = (typeof KINDS)[number];

const DOCUMENTS: { id: string; job: JobId; to: SampleStep; name: string; note: string }[] = [
  {
    id: "scope",
    job: "scope",
    to: "/scope",
    name: "Scope statement",
    note: "What fits, what needs setting up and what is missing",
  },
  {
    id: "register",
    job: "choose",
    to: "/select",
    name: "Selection pack",
    note: "Requirements, tender request, demo scripts and blank scoring",
  },
  {
    id: "plan",
    job: "plan",
    to: "/plan",
    name: "Programme plan",
    note: "Tasks, owners and risks through five gates",
  },
  {
    id: "benefits",
    job: "benefits",
    to: "/benefit",
    name: "Benefits register",
    note: "A baseline, a target and an owner for each",
  },
];

const OPEN =
  "inline-flex min-h-10 shrink-0 items-center rounded-[5px] border border-foreground/25 px-4 text-[14.5px] font-medium transition-colors hover:border-foreground";

/** One example: a cropped look at the real thing, its name, and the way in. */
function Card({
  job,
  look,
  name,
  note,
  action,
}: {
  job: JobId;
  look: ReactNode;
  name: string;
  note: string;
  action: ReactNode;
}) {
  return (
    <li className="flex min-w-0 flex-col">
      <div aria-hidden inert className={`${BOARD} relative h-[300px] overflow-hidden px-6 pt-6`}>
        <span className="absolute right-4 top-4 z-10 size-3 rounded-full" style={tint(job)} />
        {look}
      </div>
      <div className="mt-4 flex items-start justify-between gap-5">
        <div className="min-w-0">
          <h3 className="text-[20px] font-medium leading-[1.2] tracking-[-0.018em]">{name}</h3>
          <p className="mt-1 text-[15px] leading-[1.5] text-muted-foreground">{note}</p>
        </div>
        {action}
      </div>
    </li>
  );
}

function Group({ kind, note, children }: { kind: Kind; note: string; children: ReactNode }) {
  return (
    <section aria-label={kind}>
      <div className="mb-7 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2 border-t border-foreground pt-5">
        <h2 className="text-[28px] font-medium tracking-[-0.028em]">{kind}</h2>
        <p className="text-[15.5px] text-muted-foreground">{note}</p>
      </div>
      {children}
    </section>
  );
}

function Examples() {
  const [only, setOnly] = useState<Kind | null>(null);
  const shows = (k: Kind) => only === null || only === k;
  return (
    <SiteShell>
      <PageHead
        title="Open a finished one and take it apart."
        aside={<OpenSample className={PRIMARY}>Open the whole project</OpenSample>}
      >
        One made-up water utility, from interview notes to benefits. Everything opens in the real
        app and you can edit it, no sign-in.
      </PageHead>

      <div className={`${WRAP} pt-8`}>
        <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
          {[null, ...KINDS].map((k) => (
            <button
              key={k ?? "all"}
              type="button"
              aria-pressed={only === k}
              onClick={() => setOnly(k)}
              className={`min-h-10 rounded-[5px] px-4 text-[15px] transition-colors ${
                only === k
                  ? "bg-foreground text-background"
                  : "bg-muted text-foreground hover:bg-secondary"
              }`}
            >
              {k ?? "All"}
            </button>
          ))}
        </div>

        <div className="mt-12 space-y-20 md:space-y-24">
          {shows("Process maps") && (
            <Group kind="Process maps" note="Every step cites the interview it came from.">
              <ul className="grid gap-x-6 gap-y-12 md:grid-cols-2">
                {sampleMaps.map((m) => (
                  <Card
                    key={m.id}
                    job="map"
                    look={
                      <div className="w-max bg-white p-3 [zoom:.62]">
                        <Swimlane
                          lanes={m.lanes}
                          steps={m.steps}
                          flows={m.steps.flatMap((s) =>
                            (s.next ?? []).map((n) => ({ from: s.id, ...n })),
                          )}
                        />
                      </div>
                    }
                    name={m.name}
                    note={`${m.steps.length} steps across ${m.lanes.length} lanes, ${m.steps.filter((s) => s.pain).length} pain points`}
                    action={
                      <OpenSample map={m.id} className={OPEN}>
                        Open
                      </OpenSample>
                    }
                  />
                ))}
              </ul>
            </Group>
          )}

          {shows("Documents") && (
            <Group kind="Documents" note="Made from those four maps.">
              <ul className="grid gap-x-6 gap-y-12 md:grid-cols-2">
                {DOCUMENTS.map((d) => (
                  <Card
                    key={d.id}
                    job={d.job}
                    look={
                      <div className="mx-auto w-[780px] max-w-none [zoom:.62]">
                        <DocSheet id={d.id} />
                      </div>
                    }
                    name={d.name}
                    note={d.note}
                    action={
                      <OpenSample to={d.to} className={OPEN}>
                        Open
                      </OpenSample>
                    }
                  />
                ))}
              </ul>
              <p className="mt-10 text-[15.5px] text-muted-foreground">
                Not sure how to write up your notes?{" "}
                <a
                  href="/samples/sample-stakeholder-notes.csv"
                  download
                  className="font-medium text-foreground underline underline-offset-4"
                >
                  Download sample interview notes
                </a>{" "}
                and use the same columns.
              </p>
            </Group>
          )}

          {shows("End-to-end flows") && (
            <Group
              kind="End-to-end flows"
              note="From the library. Follow a process across systems."
            >
              <ul className="grid gap-x-10 md:grid-cols-2 xl:grid-cols-3">
                {flows.map((f) => (
                  <li key={f.slug} className="border-b border-border py-5">
                    <Link to="/guides/$slug" params={{ slug: f.slug }} className="group block">
                      <span className="text-[19px] font-medium tracking-[-0.015em] underline-offset-4 group-hover:underline">
                        {guideBySlug.get(f.slug)?.topic ?? f.title}
                      </span>
                      <span className="mt-1 block text-[15px] leading-[1.5] text-muted-foreground">
                        {f.lanes.map((l) => l.layer).join(", ")}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Group>
          )}
        </div>
      </div>

      <StartBand title="Now try it with yours.">
        A spreadsheet, a transcript or a page of typing is enough. Your first map needs no account.
      </StartBand>
    </SiteShell>
  );
}
