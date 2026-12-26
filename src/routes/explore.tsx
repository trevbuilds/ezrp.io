import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { DomainPackIntro, DomainPackSwitch } from "@/components/DomainPackSwitch";
import { SemanticBrain } from "@/components/SemanticBrain";
import { SiteShell } from "@/components/SiteShell";
import { SolutionFinder } from "@/components/SolutionFinder";
import { Button } from "@/components/ui/button";
import { guideBySlug, guides } from "@/content/guides";
import { setStoredPack, useDomainPack, useDomainPackId } from "@/hooks/use-domain-pack";

export const Route = createFileRoute("/explore")({
  head: () => ({
    meta: [
      {
        title: "Map the change — EZRP",
      },
      {
        name: "description",
        content:
          "Enterprise programmes fail on change capacity, not features. EZRP maps finance, HCM and PPM modules, processes and Australian obligations so you can see what a change actually asks for.",
      },
      {
        property: "og:title",
        content: "EZRP — map the change before you absorb it",
      },
      {
        property: "og:description",
        content:
          "See what a change drags in across modules and value streams — finance, HCM, PPM and beyond — with Australian federal vs state obligations mapped alongside the work.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Explore,
});

/** The five steps, each with the guides people need while they are on it. */
const STEPS = [
  {
    name: "Map",
    to: "/map",
    line: "See how the work happens today, and what the interviews left out.",
    guides: ["process-mapping", "accounts-payable", "order-to-cash", "payroll"],
  },
  {
    name: "Scope",
    to: "/scope",
    line: "Decide what the new system does, and where standard is good enough.",
    guides: ["fit-to-standard", "integration", "sod-and-rbac", "master-data-management"],
  },
  {
    name: "Plan",
    to: "/plan",
    line: "Work out the order, the money and who decides.",
    guides: ["erp-project-budgeting", "governance", "data-migration", "change-impact-and-training"],
  },
  {
    name: "Deliver",
    to: "/deliver",
    line: "Test it end to end, then switch over without losing a day.",
    guides: ["testing", "cutover-and-go-live", "actions-and-decisions", "change-requests"],
  },
  {
    name: "Benefit",
    to: "/benefit",
    line: "Baseline the numbers early and prove they moved.",
    guides: [
      "benefits-realisation",
      "erp-health-check",
      "financial-close",
      "business-intelligence",
    ],
  },
] as const;

function Explore() {
  const packId = useDomainPackId();
  const pack = useDomainPack();

  return (
    <SiteShell>
      <section className="dark cover-grid relative overflow-hidden bg-background px-5 py-12 text-foreground md:px-8 md:py-16 lg:px-12">
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-8">
          <div>
            <p className="label-xs">Easy Resource Planning · ERP and beyond</p>
            <h1 className="mt-3 max-w-4xl text-4xl font-bold leading-tight md:text-5xl">
              Map how much change you are asking for.
            </h1>
            <p className="mt-5 max-w-3xl text-base leading-relaxed text-muted-foreground md:text-lg">
              Programmes rarely fail on features. They fail because an organisation can only absorb
              so much change at once — and nobody maps how much is being asked for. EZRP makes the
              shape of the work visible across finance, HCM, PPM and the wider operating model:
              modules, processes, value streams, and the Australian obligations that differ federal
              vs state.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <DomainPackSwitch value={packId} onChange={(id) => setStoredPack(id)} size="sm" />
            </div>
            <DomainPackIntro packId={packId} className="mt-3 max-w-2xl" />
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild>
                <Link to="/start" search={{ pack: packId === "finance" ? undefined : packId }}>
                  Scope a change <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/framework">Understand the framework</Link>
              </Button>
            </div>
            <p className="mt-5 max-w-2xl text-sm text-muted-foreground">
              Working in Australia?{" "}
              <Link to="/locales" className="text-primary hover:underline">
                Locales
              </Link>{" "}
              maps federal vs state obligations — payroll tax, long service leave, workers
              compensation and the rest — without embedding rates that go stale.
            </p>
            <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
              New here? Start with the guide to{" "}
              <Link
                to="/guides/$slug"
                params={{ slug: pack.demo.slug }}
                className="text-primary hover:underline"
              >
                {pack.demo.label}
              </Link>
              , then add it to your scope.
            </p>
          </div>
          <div className="w-full min-w-0">
            <SemanticBrain />
          </div>
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-6xl px-5">
        <p className="label-xs">Find your starting point</p>
        <h2 className="mt-2 text-2xl font-bold md:text-3xl">
          Tell us three things, we'll scope it.
        </h2>
        <p className="mb-5 mt-2 max-w-2xl text-sm text-muted-foreground">
          Pick a domain pack, your industry and the area you are changing. We open the scoping tool
          with your answers filled in and show what that area drags in.
        </p>
        <SolutionFinder />
      </section>

      <section className="mx-auto mt-16 max-w-6xl px-5">
        <h2 className="text-2xl font-bold md:text-3xl">Guides for the step you are on</h2>
        <p className="mt-2 max-w-2xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          Each guide shows how a process runs, what a map of it usually misses, the scope lines it
          tends to become and what to measure.
        </p>
        <ol className="mt-6 border-t border-border">
          {STEPS.map((step) => (
            <li
              key={step.name}
              className="grid gap-x-10 gap-y-3 border-b border-border py-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
            >
              <div>
                <h3 className="text-lg font-semibold">
                  <Link to={step.to} className="hover:text-primary">
                    {step.name}
                  </Link>
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.line}</p>
              </div>
              <ul className="grid content-start gap-x-8 sm:grid-cols-2">
                {step.guides.map((slug) => (
                  <li key={slug}>
                    <Link
                      to="/guides/$slug"
                      params={{ slug }}
                      className="block py-1.5 text-sm font-medium underline decoration-primary/40 underline-offset-[3px] transition hover:decoration-primary"
                    >
                      {guideBySlug.get(slug)?.topic ?? slug}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-2xl text-sm text-muted-foreground">
            There are {guides.length} guides. You can search them in your own words.
          </p>
          <Button asChild>
            <Link to="/guides">
              Search the library <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}
