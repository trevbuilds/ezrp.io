import { createFileRoute, Link } from "@tanstack/react-router";

import { Hammer, PencilRuler, Rocket, Scale, TrendingUp } from "lucide-react";

import { Glyph } from "@/components/site/glyph";
import { SiteShell } from "@/components/SiteShell";
import { LEAD, PageHead, SectionHead, StartBand, TEXT_LINK, WRAP } from "@/components/site/parts";
import { gates } from "@/content/build";
import { deliverables } from "@/content/deliverables";

const TITLE = "Method: change capacity, not software · Easy Resource Planning";
const ABOUT =
  "Why change capacity is the real constraint in an ERP programme, the five gates that keep one honest, and what has to be true before each gate opens.";

const GATE_ICON = [Scale, PencilRuler, Hammer, Rocket, TrendingUp];
const GATE_JOB = ["scope", "choose", "plan", "change", "benefits"] as const;

export const Route = createFileRoute("/framework")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: ABOUT },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: ABOUT },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Method,
});

/** The guide that goes deepest on each gate, in gate order. */
const READ_FIRST: { slug: string; label: string }[] = [
  { slug: "governance", label: "Programme governance" },
  { slug: "fit-to-standard", label: "Requirements and fit-to-standard" },
  { slug: "testing", label: "ERP testing" },
  { slug: "cutover-and-go-live", label: "Cutover and go live" },
  { slug: "benefits-realisation", label: "Benefits realisation" },
];

function Method() {
  return (
    <SiteShell>
      <PageHead title="The constraint is change capacity. Not software.">
        Programmes rarely fail on features. They fail because an organisation can only absorb so
        much change at once. And nobody maps how much is being asked for.
      </PageHead>

      <div className={`${WRAP} space-y-24 pt-20 md:space-y-32 md:pt-28`}>
        <section aria-labelledby="gates">
          <SectionHead id="gates" title="Five gates. One question each.">
            A gate opens when its question has an honest yes. The points beside it are what an
            honest yes looks like, so nobody has to argue from how things feel.
          </SectionHead>
          <ol className="mt-10 border-t border-foreground md:mt-14">
            {gates.map((gate, i) => (
              <li
                key={gate.name}
                className="grid gap-x-16 gap-y-6 border-b border-border py-9 md:py-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
              >
                <div>
                  <p className="flex items-center gap-3 text-[15px] text-muted-foreground">
                    <Glyph icon={GATE_ICON[i]} job={GATE_JOB[i] ?? "plan"} />
                    Gate {i + 1}: {gate.name}
                  </p>
                  <h3 className="mt-2 max-w-[440px] text-balance text-[26px] font-medium leading-[1.16] tracking-[-0.026em] md:text-[31px]">
                    {gate.question}
                  </h3>
                  {READ_FIRST[i] && (
                    <p className="mt-5 text-[15px]">
                      <Link
                        to="/guides/$slug"
                        params={{ slug: READ_FIRST[i].slug }}
                        className={TEXT_LINK}
                      >
                        {READ_FIRST[i].label}
                      </Link>
                    </p>
                  )}
                </div>
                <ul className="divide-y divide-border">
                  {gate.criteria.map((line) => (
                    <li
                      key={line}
                      className="py-3.5 text-[16px] leading-[1.55] first:pt-0 last:pb-0 lg:first:pt-1"
                    >
                      {line}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="papers">
          <SectionHead id="papers" title="What to write down. What to gather first.">
            The useful part of a template isn’t its headings. It is knowing what you need in hand
            before you can fill them in truthfully.
          </SectionHead>
          <ul className="mt-10 grid gap-x-16 border-t border-foreground md:mt-14 lg:grid-cols-2">
            {deliverables.map((d) => (
              <li key={d.slug} className="border-b border-border py-7">
                <h3 className="text-[21px] font-medium tracking-[-0.02em]">
                  <Link to="/app/build/$slug" params={{ slug: d.slug }} className={TEXT_LINK}>
                    {d.name}
                  </Link>
                </h3>
                <p className={`${LEAD} mt-3 text-[16px]`}>{d.summary}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <StartBand title="See how much you are asking for.">
        Map the work as it runs today. The scope and a plan through these gates follow from it.
      </StartBand>
    </SiteShell>
  );
}
