import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ClipboardList, Map as MapIcon, Route as RouteIcon } from "lucide-react";

import { DropZone } from "@/components/DropZone";
import { SiteShell } from "@/components/SiteShell";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EZRP — from workshop notes to an ERP plan you can run" },
      {
        name: "description",
        content:
          "Drop your workshop notes and get current-state process maps, a scope and an implementation plan you can track, for your ERP programme.",
      },
      { property: "og:title", content: "EZRP — from workshop notes to an ERP plan you can run" },
      {
        property: "og:description",
        content:
          "Current-state swimlanes with pain points and gaps, a scope built from them, and a plan you can track through go-live.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const STEPS = [
  {
    icon: MapIcon,
    n: "1",
    title: "Map",
    to: "/map",
    body: "Drop your notes. Get swimlane maps of how the work happens today, with pain points, gaps and every step traced to the row it came from.",
  },
  {
    icon: ClipboardList,
    n: "2",
    title: "Scope",
    to: "/scope",
    body: "Turn the maps into a scope: what's in, what's out, what each area drags in, and the gotchas for the vendor you've chosen.",
  },
  {
    icon: RouteIcon,
    n: "3",
    title: "Plan",
    to: "/build",
    body: "A plan you can run through five gates, from mobilise to benefits owned, and track here as the programme moves.",
  },
] as const;

const OUTPUTS = [
  [
    "Current-state swimlanes",
    "One per process, lane per role, numbered steps, ready for a revalidation workshop.",
  ],
  [
    "Pain points and gaps",
    "What the notes complain about, and what they leave unsaid, marked rather than guessed.",
  ],
  ["Downloads", "PNG, SVG and PDF for the deck, a steps CSV for the spreadsheet people."],
  ["Open questions", "What to ask next, so the second workshop is shorter than the first."],
] as const;

function Home() {
  return (
    <SiteShell>
      <section className="px-5 pb-12 pt-12 md:pt-16">
        <div className="mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="label-xs">Easy Resource Planning · Beta</p>
            <h1 className="mt-3 font-display text-4xl font-bold leading-tight md:text-5xl">
              Your workshop notes, turned into process maps, a scope and an ERP plan you can run.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
              For finance and operations leads getting ready for a new ERP. Bring the notes you
              already have. Leave with maps you can put in front of your team today.
            </p>
            <p className="mt-6 text-sm text-muted-foreground">Free to use. No sign-up to map.</p>
          </div>
          <div>
            <DropZone />
            <p className="mt-3 text-xs text-muted-foreground">
              Files are read in your browser. Only their text is sent to our AI model to draw the
              maps, and nothing is stored once you close the tab.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-surface px-5 py-12">
        <div className="mx-auto max-w-6xl">
          <p className="label-xs">How it works</p>
          <h2 className="mt-2 font-display text-3xl font-bold">Map, then scope, then plan.</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <Link
                key={s.n}
                to={s.to}
                className="group rounded-xl border border-border bg-background p-6 transition hover:border-primary/60"
              >
                <s.icon className="size-6 text-primary" />
                <h3 className="mt-4 text-xl font-semibold">
                  <span className="mr-2 font-mono text-sm text-muted-foreground">{s.n}</span>
                  {s.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm text-primary opacity-0 transition group-hover:opacity-100">
                  Open <ArrowRight className="size-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 py-12">
        <div className="mx-auto max-w-6xl md:grid md:grid-cols-[0.8fr_1.2fr] md:gap-16">
          <div>
            <p className="label-xs">What comes out</p>
            <h2 className="mt-2 font-display text-3xl font-bold">
              The maps a consultant would draw, in minutes.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Each map is a draft for revalidation, not a requirement. It says where it came from
              and what it doesn&rsquo;t know, so your team can correct it rather than start from a
              blank page.
            </p>
          </div>
          <dl className="mt-8 grid gap-5 sm:grid-cols-2 md:mt-0">
            {OUTPUTS.map(([t, d]) => (
              <div key={t} className="border-l-2 border-primary pl-4">
                <dt className="font-semibold">{t}</dt>
                <dd className="mt-1 text-sm text-muted-foreground">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="px-5">
        <div className="mx-auto max-w-6xl rounded-xl border border-border p-6 md:flex md:items-center md:justify-between md:gap-8">
          <div>
            <h2 className="text-lg font-semibold">Just exploring?</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              The library has the ERP map, field guides for every module and process, and the
              Australian obligations that differ state by state.
            </p>
          </div>
          <div className="mt-4 flex shrink-0 gap-3 md:mt-0">
            <Link to="/explore" className="text-sm text-primary hover:underline">
              The ERP map
            </Link>
            <Link to="/guides" className="text-sm text-primary hover:underline">
              Field guides
            </Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
