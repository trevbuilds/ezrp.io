import { createFileRoute, Link } from "@tanstack/react-router";

import { SemanticBrain } from "@/components/SemanticBrain";
import { SiteShell } from "@/components/SiteShell";
import { PageHead, SECONDARY, SectionHead, TEXT_LINK, WRAP } from "@/components/site/parts";
import { SolutionFinder } from "@/components/SolutionFinder";
import { guideBySlug, guides } from "@/content/guides";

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
  return (
    <SiteShell>
      <PageHead
        colour="plan"
        title="Map how much change you are asking for."
        aside={
          <Link to="/framework" className={TEXT_LINK}>
            Why change capacity is the limit
          </Link>
        }
      >
        Pick one part of the business and see what it is tied to: the modules, the processes and the
        Australian obligations that move when it does.
      </PageHead>

      <section aria-label="How the guides connect" className="dark bg-[#00402d] text-white">
        <div className={`${WRAP} py-6 md:py-10`}>
          <SemanticBrain />
        </div>
      </section>

      <div className={`${WRAP} space-y-24 pb-20 pt-20 md:space-y-32 md:pb-28 md:pt-28`}>
        <section aria-labelledby="finder">
          <SectionHead id="finder" title="Tell us three things, we’ll scope it.">
            The scoping tool opens with your answers filled in and shows what that area drags in.
          </SectionHead>
          <div className="mt-10 md:mt-14">
            <SolutionFinder />
          </div>
        </section>

        <section aria-labelledby="steps">
          <SectionHead id="steps" title="Guides for the step you are on.">
            Each guide shows how a process runs, what a map of it usually misses, the scope lines it
            tends to become and what to measure.
          </SectionHead>
          <ol className="mt-10 border-t border-foreground md:mt-14">
            {STEPS.map((step) => (
              <li
                key={step.name}
                className="grid gap-x-16 gap-y-4 border-b border-border py-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
              >
                <div>
                  <h3 className="text-[22px] font-medium tracking-[-0.022em]">
                    <Link to={step.to} className="hover:underline">
                      {step.name}
                    </Link>
                  </h3>
                  <p className="mt-2 text-[16px] leading-[1.6] text-muted-foreground">
                    {step.line}
                  </p>
                </div>
                <ul className="grid content-start gap-x-8 gap-y-3 text-[16px] sm:grid-cols-2">
                  {step.guides.map((slug) => (
                    <li key={slug}>
                      <Link to="/guides/$slug" params={{ slug }} className={TEXT_LINK}>
                        {guideBySlug.get(slug)?.topic ?? slug}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          <Link to="/guides" className={`${SECONDARY} mt-8`}>
            Search all {guides.length} guides
          </Link>
        </section>
      </div>
    </SiteShell>
  );
}
