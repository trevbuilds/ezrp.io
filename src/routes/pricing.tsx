import { createFileRoute, Link } from "@tanstack/react-router";
import { MonitorSmartphone, Save, Scale } from "lucide-react";

import { Glyph } from "@/components/site/glyph";
import { Check } from "lucide-react";

import { SiteShell } from "@/components/SiteShell";
import { Questions } from "@/components/site/Questions";
import {
  Arrow,
  CARD,
  GO,
  H2,
  LEAD,
  PRIMARY,
  SECONDARY,
  SectionHead,
  StartBand,
  TEXT_LINK,
  WRAP,
} from "@/components/site/parts";
import { everyone, extras, OPEN, plans, PROCESS, steps, type Plan } from "@/content/pricing";

const TITLE = "Pricing · Easy Resource Planning";
const ABOUT =
  "Start free with one process a week. Credit packs from A$29 are bought once, with no seats and no subscription.";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: ABOUT },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: ABOUT },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://ezrp.io/pricing" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://ezrp.io/pricing" }],
  }),
  component: Pricing,
});

const BLUE = "var(--job-choose)";

/** The button on a plan: into the product for Free, and for a pack once buying is open. */
function Action({ plan }: { plan: Plan }) {
  if (plan.id === "free")
    return (
      <Link to="/" hash="start" className={`${SECONDARY} w-full`}>
        Start free
      </Link>
    );
  if (!OPEN)
    return (
      <span
        className={`inline-flex min-h-10 w-full items-center justify-center rounded-[8px] px-4 text-[14px] font-semibold ${plan.featured ? "text-white" : "border border-foreground/15 text-muted-foreground"}`}
        style={plan.featured ? { backgroundColor: BLUE } : undefined}
      >
        Opens soon
      </span>
    );
  return (
    <Link to="/app" className={`${plan.featured ? PRIMARY : SECONDARY} w-full`}>
      Buy this pack
    </Link>
  );
}

function PlanCard({ plan }: { plan: Plan }) {
  return (
    <li
      className={`${CARD} relative flex flex-col p-6 md:p-7`}
      style={
        plan.featured ? { boxShadow: `0 0 0 2px ${BLUE}, 0 18px 40px -24px ${BLUE}` } : undefined
      }
    >
      {plan.featured && (
        <p
          className="absolute -top-3 left-6 rounded-full px-3 py-1 text-[13px] font-semibold text-white"
          style={{ backgroundColor: BLUE }}
        >
          Best for one project
        </p>
      )}
      <h2 className="text-[22px] font-semibold tracking-[-0.02em]">{plan.name}</h2>
      <p className="mt-1.5 min-h-[66px] text-[14.5px] leading-[1.45] text-muted-foreground">
        {plan.note}
      </p>
      <p className="mt-5 flex items-baseline gap-2">
        <span className="text-[44px] font-semibold leading-none tracking-[-0.04em]">
          {plan.price === 0 ? "A$0" : `A$${plan.price}`}
        </span>
      </p>
      <p className="mt-1.5 text-[14px] text-muted-foreground">{plan.unit}</p>
      <div className="mt-6">
        <Action plan={plan} />
      </div>
      <p className="mt-7 text-[14.5px] font-semibold">{plan.lead}</p>
      <ul className="mt-3 space-y-2.5">
        {plan.points.map((p) => (
          <li
            key={p}
            className="grid grid-cols-[18px_minmax(0,1fr)] gap-2.5 text-[15px] leading-[1.4]"
          >
            <Check aria-hidden className="mt-0.5 size-[18px]" style={{ color: BLUE }} />
            {p}
          </li>
        ))}
      </ul>
    </li>
  );
}

const COLS = "grid grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))] items-center gap-x-2";

function Compare() {
  const rows: [string, string[]][] = [
    ["Processes", plans.map((p) => p.processes)],
    ["Credits", plans.map((p) => p.credits)],
    ["Credits run out", ["Fresh each week", "Never", "Never", "Never"]],
  ];
  return (
    <section aria-labelledby="compare">
      <SectionHead id="compare" title="Every plan. The whole product.">
        A pack buys more processes. Not more features. Nothing held back for a higher tier.
      </SectionHead>
      <div className="mt-10 overflow-x-auto md:mt-14">
        <div className={`${CARD} min-w-[680px] px-5 py-3 md:px-8`}>
          <div className={`${COLS} border-b border-border py-4 text-[15px] font-semibold`}>
            <span />
            {plans.map((p) => (
              <span key={p.id} className="text-center">
                {p.name}
              </span>
            ))}
          </div>
          {rows.map(([name, cells]) => (
            <div key={name} className={`${COLS} border-b border-border py-3.5 text-[15px]`}>
              <span>{name}</span>
              {cells.map((c, i) => (
                <span key={i} className="text-center text-muted-foreground">
                  {c}
                </span>
              ))}
            </div>
          ))}
          {everyone.map((name) => (
            <div
              key={name}
              className={`${COLS} border-b border-border py-3.5 text-[15px] last:border-0`}
            >
              <span>{name}</span>
              {plans.map((p) => (
                <span key={p.id} className="grid place-items-center">
                  <Check aria-label="Included" className="size-[18px]" style={{ color: BLUE }} />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  return (
    <SiteShell>
      <header className={`${WRAP} pb-12 pt-14 text-center md:pb-16 md:pt-24`}>
        <h1 className="mx-auto max-w-[820px] text-balance text-[38px] font-semibold leading-[1.04] tracking-[-0.04em] md:text-[58px]">
          Start free. Pay for the processes you run.
        </h1>
        <p className={`${LEAD} mx-auto mt-6 max-w-[600px]`}>
          No seats and no subscription. A pack is bought once and lasts until you have used it.
        </p>
        {!OPEN && (
          <p className="mx-auto mt-7 inline-flex max-w-full items-center gap-2.5 rounded-full bg-[var(--panel)] px-4 py-2 text-[14.5px] shadow-[0_1px_8px_rgba(0,0,0,.05)]">
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: BLUE }}
            />
            Packs open soon. Today every account runs on the free allowance.
          </p>
        )}
      </header>

      <div className={WRAP}>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((p) => (
            <PlanCard key={p.id} plan={p} />
          ))}
        </ul>
        <p className="mt-5 text-center text-[14px] text-muted-foreground">
          Prices in Australian dollars. A process is one piece of work, such as paying a supplier or
          running a pay cycle, taken from notes to benefits.
        </p>
      </div>

      <div className={`${WRAP} space-y-28 pt-28 md:space-y-40 md:pt-40`}>
        <section
          aria-labelledby="cost"
          className="grid items-start gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
        >
          <div className="max-w-[440px]">
            <h2 id="cost" className={H2}>
              What one process costs
            </h2>
            <p className={`${LEAD} mt-4`}>
              A credit is spent each time ezrp does a piece of thinking for you. Taking one process
              all the way through uses {PROCESS}. Reading the result, editing it and exporting it
              cost nothing.
            </p>
            <p className="mt-6">
              <Link to="/product" className={GO}>
                Everything ezrp does
                <Arrow />
              </Link>
            </p>
          </div>
          <div className={`${CARD} px-6 py-3 md:px-8`}>
            {steps.map(([name, n]) => (
              <div
                key={name}
                className="flex items-center justify-between gap-6 border-b border-border py-3.5 text-[15.5px]"
              >
                <span>{name}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {n} {n === 1 ? "credit" : "credits"}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between gap-6 py-4 text-[16px] font-semibold">
              <span>One process, start to finish</span>
              <span className="tabular-nums">{PROCESS} credits</span>
            </div>
            <p className="border-t border-border py-4 text-[14.5px] text-muted-foreground">
              {extras}
            </p>
          </div>
        </section>

        <Compare />

        <section aria-labelledby="care">
          <SectionHead id="care" title="The same care. On every plan.">
            Workshop notes carry names and opinions, so ezrp holds as little of them as it can.
          </SectionHead>
          <ul className="mt-10 grid gap-3 md:mt-14 md:grid-cols-3">
            {[
              [
                "Files stay in your browser",
                "What you drop in is read there. It is never uploaded to storage and never saved.",
              ],
              [
                "You choose what is kept",
                "Only a project you save is stored, and a deleted one can be restored for thirty days.",
              ],
              [
                "No supplier pays to be here",
                "ezrp never names, ranks or scores a supplier. It writes the documents and leaves the decision to you.",
              ],
            ].map(([name, note], i) => (
              <li key={name} className={`${CARD} p-7`}>
                <Glyph
                  icon={[MonitorSmartphone, Save, Scale][i]}
                  job={(["map", "plan", "benefits"] as const)[i]!}
                  size="lg"
                  className="mb-5"
                />
                <h3 className="text-[18px] font-semibold tracking-[-0.012em]">{name}</h3>
                <p className="mt-2 text-[15.5px] leading-[1.55] text-muted-foreground">{note}</p>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-center">
            <Link to="/disclaimer" className={GO}>
              Security and privacy in full
              <Arrow />
            </Link>
          </p>
        </section>

        <Questions
          title="Pricing questions."
          items={[
            [
              "Is it really free to start?",
              "Yes. The first map needs no account. A free account takes one process a week all the way through. Every document, every export.",
            ],
            [
              "What is a credit?",
              `One piece of work by ezrp: reading your files, drawing a map, writing a scope. One process from notes to benefits uses ${PROCESS}. Viewing, editing and exporting use none.`,
            ],
            [
              "Is there a subscription?",
              "No. A pack is bought once. Its credits stay until you use them.",
            ],
            ["Do I pay per person?", "No. No seats. You pay for the processes you run."],
            [
              "Can I buy a pack today?",
              OPEN
                ? "Yes, from inside the app, whenever the free allowance runs out."
                : "Not yet. Packs open soon. Until then, if the free allowance is not enough, ask for more from inside the app and we will look at it.",
            ],
            [
              "What happens when I run out?",
              "Nothing is lost. Your project stays open to read, edit and export. New work waits for the next week's allowance or a pack.",
            ],
            [
              "Do higher plans unlock features?",
              "No. Every plan has the whole product. A larger pack only costs less per process.",
            ],
            [
              "What happens to my files?",
              <>
                They are read in your browser and never uploaded to storage.{" "}
                <Link to="/disclaimer" className={TEXT_LINK}>
                  Security and privacy
                </Link>{" "}
                sets out the rest.
              </>,
            ],
          ]}
        />
      </div>

      <StartBand title="Start with one process.">
        Drop in one workshop transcript. The first map needs no account and no card.
      </StartBand>
    </SiteShell>
  );
}
