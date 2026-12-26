import { createFileRoute, Link } from "@tanstack/react-router";

import { DomainPackIntro, DomainPackSwitch } from "@/components/DomainPackSwitch";
import { SiteShell } from "@/components/SiteShell";
import { guides, pillars } from "@/content/guides";
import { packs } from "@/content/packs";
import { setStoredPack, useDomainPack, useDomainPackId } from "@/hooks/use-domain-pack";

export const Route = createFileRoute("/framework")({
  head: () => ({
    meta: [
      { title: "The EZRP framework — change capacity, not software" },
      {
        name: "description",
        content:
          "Why change capacity is the real constraint in enterprise delivery, and how the EZRP map, library and assistant work together across finance, HCM and PPM.",
      },
      { property: "og:title", content: "The EZRP framework" },
      {
        property: "og:description",
        content:
          "Change capacity as the constraint, the pillars that organise the work, and the loop that keeps delivery honest — ERP and beyond.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Framework,
});

const loop = [
  {
    step: "Map",
    body: "Start from the picture. Every module, process and workflow step sits in one place, so scope is a position on a map instead of a line in a spreadsheet.",
  },
  {
    step: "Decide",
    body: "Governance, change requests and specifications are recorded where the work lives, so decisions stay attached to the process they affect.",
  },
  {
    step: "Deliver",
    body: "Cutover, functional implementation and the go-live checklist follow the same structure the map already describes.",
  },
  {
    step: "Learn",
    body: "Health checks and readiness reviews feed back into the guides, so the next project starts further along.",
  },
];

function Framework() {
  const packId = useDomainPackId();
  const pack = useDomainPack();

  return (
    <SiteShell>
      <article className="mx-auto max-w-3xl px-5 pb-16 pt-16">
        <p className="label-xs">Framework · ERP and beyond</p>
        <h1 className="mt-4 text-3xl font-semibold leading-[1.08] tracking-[-0.028em] md:text-5xl">
          The constraint is change capacity, not software.
        </h1>
        <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
          Programmes rarely fail on features. They fail because an organisation can only absorb so
          much change at once — and nobody maps how much is being asked for. EZRP makes that
          visible for finance, HCM, PPM and the wider operating model: the modules in play, the
          processes inside them, and the workflow steps people will have to learn on Monday.
        </p>

        <section className="mt-10">
          <div className="flex flex-wrap items-center gap-3">
            <p className="label-xs">Domain pack</p>
            <DomainPackSwitch value={packId} onChange={(id) => setStoredPack(id)} />
          </div>
          <DomainPackIntro packId={packId} className="mt-3" />
          <p className="mt-3 text-sm text-muted-foreground">
            Demo path:{" "}
            <Link
              to="/guides/$slug"
              params={{ slug: pack.demo.slug }}
              className="text-primary hover:underline"
            >
              {pack.demo.label}
            </Link>
            {pack.templates[0] ? (
              <>
                {" "}
                · template{" "}
                <Link
                  to="/build/template/$slug"
                  params={{ slug: pack.templates[0] }}
                  className="text-primary hover:underline"
                >
                  {pack.templates[0]}
                </Link>
              </>
            ) : null}
            .
          </p>
        </section>

        <section className="mt-16">
          <h2 className="text-xl font-semibold tracking-[-0.02em]">
            Three things hold the work together
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              {
                t: "Structure",
                b: `${pillars.length} pillars organise ${guides.length} guides across ${packs.length} domain packs, from financial accounting to workforce and capital.`,
              },
              {
                t: "Process",
                b: "Each guide records the workflow steps as they are actually run, not as a vendor diagram.",
              },
              {
                t: "Language",
                b: "One shared vocabulary across finance, people, projects and IT, so conversations start from the same map.",
              },
            ].map((c) => (
              <div key={c.t} className="panel rounded-2xl p-5">
                <p className="label-xs">{c.t}</p>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{c.b}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-16">
          <h2 className="text-xl font-semibold tracking-[-0.02em]">The EZRP loop</h2>
          <ol className="mt-6 space-y-4">
            {loop.map((l, i) => (
              <li key={l.step} className="panel rounded-2xl p-5">
                <p className="text-xs font-medium text-primary">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-1.5 font-display text-lg font-semibold tracking-[-0.02em]">
                  {l.step}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{l.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="panel mt-16 rounded-2xl p-7">
          <h2 className="font-display text-xl font-semibold tracking-[-0.02em]">
            Not sure how to describe the change?
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Use <span className="text-foreground">Ask the library</span> in the corner — the
            assistant helps you name what is in scope, maps it to modules and guides in this
            library, and points you toward Start, Scope, Build and Locales. On a live programme
            screen the same chat becomes <span className="text-foreground">Ask or change</span>{" "}
            and can edit that step&rsquo;s work once you confirm. Corrections belong in Feedback →
            GitHub.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/start"
              search={{ pack: packId === "finance" ? undefined : packId }}
              className="inline-block rounded-lg bg-primary px-4 py-2.5 font-display text-sm font-semibold text-primary-foreground transition hover:brightness-110"
            >
              Start with {pack.label}
            </Link>
            <Link
              to="/guides"
              className="inline-block rounded-lg border border-border px-4 py-2.5 font-display text-sm font-semibold transition hover:border-primary"
            >
              Browse the library
            </Link>
          </div>
        </section>
      </article>
    </SiteShell>
  );
}
