import { createFileRoute, Link } from "@tanstack/react-router";

import { DropZone } from "@/components/DropZone";
import { LoggedInHome } from "@/components/LoggedInHome";
import { SiteShell } from "@/components/SiteShell";
import { useAuth } from "@/lib/auth";
import type { SavedProject } from "@/lib/saved-projects";

type HomeSearch = { home?: "signed-in" };

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): HomeSearch => ({
    ...(typeof search["home"] === "string" && search["home"] === "signed-in"
      ? { home: "signed-in" as const }
      : {}),
  }),
  head: () => ({
    meta: [
      { title: "EZRP — map the change from workshop notes to a plan you can run" },
      {
        name: "description",
        content:
          "Drop your workshop notes and get current-state process maps, a scope and an implementation plan you can track — for finance, HCM, PPM and enterprise change.",
      },
      {
        property: "og:title",
        content: "EZRP — map the change from workshop notes to a plan you can run",
      },
      {
        property: "og:description",
        content:
          "Current-state swimlanes with pain points and gaps, a scope built from them, and a plan you can track through go-live. ERP and beyond.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

/** Fixture list for `?home=signed-in` in local DEV only. */
const PREVIEW_PROJECTS: SavedProject[] = [
  {
    id: "preview-1",
    name: "Northbank Water · Procure to pay",
    data: {},
    meta: { phase: "Scope" },
    createdAt: "2026-03-01T00:00:00.000Z",
    updatedAt: "2026-03-08T00:00:00.000Z",
  },
  {
    id: "preview-2",
    name: "Atlas Vista · Hire to retire",
    data: {},
    meta: { phase: "Map" },
    createdAt: "2026-02-12T00:00:00.000Z",
    updatedAt: "2026-03-05T00:00:00.000Z",
  },
  {
    id: "preview-3",
    name: "Metro Health · Close the books",
    data: {},
    meta: {},
    createdAt: "2026-01-20T00:00:00.000Z",
    updatedAt: "2026-02-28T00:00:00.000Z",
  },
];

const JOURNEY = [
  {
    n: 1,
    name: "Map",
    to: "/map" as const,
    title: "See how work runs today",
    body: "Current-state swimlanes with pain points and gaps marked from your notes — every step traces back to its source.",
  },
  {
    n: 2,
    name: "Scope",
    to: "/scope" as const,
    title: "Decide what you are buying",
    body: "Turn maps into modules, fit and gap, and what stays as it is. Vendor chosen? Gotchas are flagged before design.",
  },
  {
    n: 3,
    name: "Plan",
    to: "/build" as const,
    title: "Build a plan you can run",
    body: "A five-gate plan with tasks, owners and risks — from mobilising through to benefits owned.",
  },
  {
    n: 4,
    name: "Deliver",
    to: "/deliver" as const,
    title: "Track the programme",
    body: "Keep delivery moving: work, decisions and risks in one place through cut-over and after.",
  },
] as const;

function MarketingHero() {
  return (
    <div className="px-5 pb-14 md:px-12 lg:pb-16">
      <div className="mx-auto grid max-w-[1248px] items-center gap-10 pt-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16 lg:pt-14">
        <div className="text-center lg:text-left">
          <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#ffb48f]/90">
            Map the change · ERP and beyond
          </p>
          <h1 className="mx-auto my-5 max-w-[640px] font-display text-[34px] font-semibold leading-[1.08] tracking-[-0.028em] md:text-[44px] lg:mx-0 xl:text-[50px]">
            Your workshop notes, turned into{" "}
            <em className="not-italic text-[#ffb48f]">process maps, a scope and a plan</em> you can
            run.
          </h1>
          <p className="mx-auto max-w-[560px] text-[17px] leading-relaxed text-[#c9cee0] lg:mx-0">
            For teams changing finance, HCM, PPM or the wider operating model. Drop in what you
            already have and work through it yourself.
          </p>
        </div>
        <DropZone hero />
      </div>
    </div>
  );
}

/** Quiet mid-page for guests: journey, who it is for, soft next steps — no product tour. */
function MarketingHome() {
  return (
    <div className="mx-auto max-w-[880px] px-5 md:px-12">
      <section className="pt-20 md:pt-28" aria-labelledby="how-it-works">
        <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          How it works
        </p>
        <h2
          id="how-it-works"
          className="mt-3 max-w-[28ch] font-display text-[28px] font-semibold leading-[1.15] tracking-[-0.024em] md:text-[34px]"
        >
          Map → scope → plan → deliver.
        </h2>
        <p className="mt-4 max-w-[540px] text-[16px] leading-relaxed text-muted-foreground">
          EZRP takes workshop notes and turns them into the artefacts an ERP programme actually
          runs on — then keeps that work in one place through go-live.
        </p>

        <ol className="mt-14 divide-y divide-border/80 border-y border-border/80">
          {JOURNEY.map((step) => (
            <li key={step.name} className="grid gap-3 py-8 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-8">
              <div className="flex items-baseline gap-2.5 text-[13px] font-medium text-muted-foreground sm:pt-1">
                <span className="font-mono text-[11px] tracking-[0.06em] tabular-nums">
                  {String(step.n).padStart(2, "0")}
                </span>
                <span className="text-foreground">{step.name}</span>
              </div>
              <div>
                <h3 className="font-display text-[18px] font-semibold tracking-[-0.015em]">
                  {step.title}
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{step.body}</p>
                <Link
                  to={step.to}
                  className="mt-3 inline-block text-[13px] font-medium text-primary underline-offset-4 hover:underline"
                >
                  Open {step.name}
                </Link>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="py-20 md:py-24" aria-labelledby="who-for">
        <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          Who it is for
        </p>
        <h2
          id="who-for"
          className="mt-3 max-w-[28ch] font-display text-[28px] font-semibold leading-[1.15] tracking-[-0.024em] md:text-[34px]"
        >
          Programme teams changing how the business runs.
        </h2>
        <p className="mt-4 max-w-[540px] text-[16px] leading-relaxed text-muted-foreground">
          Finance, HCM and PPM transformations — and the operating-model work that sits around
          them. Australian locale guidance (ABA, super, Single Touch Payroll, awards) sits in the
          library when you need it.
        </p>
      </section>

      <section
        className="border-t border-border/80 pb-8 pt-16 md:pb-10 md:pt-20"
        aria-labelledby="start-elsewhere"
      >
        <h2
          id="start-elsewhere"
          className="font-display text-[22px] font-semibold tracking-[-0.02em] md:text-[24px]"
        >
          Or start from the library
        </h2>
        <p className="mt-3 max-w-[480px] text-[15px] leading-relaxed text-muted-foreground">
          Prefer a guided entry? Pick an industry pack, read the five-gate framework, or browse
          process guides — then drop notes when you are ready to map.
        </p>
        <ul className="mt-8 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:gap-x-10 sm:gap-y-3">
          <li>
            <Link
              to="/start"
              className="text-[14px] font-medium text-foreground underline-offset-4 hover:underline"
            >
              Start from your industry
            </Link>
          </li>
          <li>
            <Link
              to="/framework"
              className="text-[14px] font-medium text-foreground underline-offset-4 hover:underline"
            >
              The five-gate framework
            </Link>
          </li>
          <li>
            <Link
              to="/guides"
              className="text-[14px] font-medium text-foreground underline-offset-4 hover:underline"
            >
              Process guides
            </Link>
          </li>
          <li>
            <Link
              to="/locales"
              className="text-[14px] font-medium text-foreground underline-offset-4 hover:underline"
            >
              Australia and other locales
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}

function Home() {
  const auth = useAuth();
  const { home: homePreview } = Route.useSearch();
  const showSignedInPreview = import.meta.env.DEV && homePreview === "signed-in";
  // Guests keep the marketing hero while auth resolves; signed-in swaps in after.
  const signedIn = showSignedInPreview || auth.status === "signed-in";
  const hero = showSignedInPreview ? (
    <LoggedInHome
      userId="preview"
      name="Trevin"
      deletionRequestedAt={null}
      previewProjects={PREVIEW_PROJECTS}
    />
  ) : auth.status === "signed-in" ? (
    <LoggedInHome
      userId={auth.userId}
      name={auth.name}
      deletionRequestedAt={auth.deletionRequestedAt}
    />
  ) : (
    <MarketingHero />
  );
  return <SiteShell hero={hero}>{signedIn ? null : <MarketingHome />}</SiteShell>;
}
