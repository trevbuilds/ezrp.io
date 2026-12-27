import { createFileRoute, Link } from "@tanstack/react-router";

import { SiteShell } from "@/components/SiteShell";
import { PageHead, SectionHead, TEXT_LINK, WRAP } from "@/components/site/parts";
import { guides } from "@/content/guides";
import { jurisdictionFields, jurisdictions } from "@/content/jurisdictions";

export const Route = createFileRoute("/locales/")({
  head: () => ({
    meta: [
      { title: "Locales — EZRP" },
      {
        name: "description",
        content:
          "The layer under Local-AU: payroll tax, long service leave, workers compensation, procurement and public finance obligations, state by state.",
      },
      { property: "og:title", content: "Locales — EZRP" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        property: "og:description",
        content:
          "The layer under Local-AU: payroll tax, long service leave, workers compensation, procurement and public finance obligations, state by state.",
      },
    ],
  }),
  component: LocalesIndex,
});

/** Topics whose rule actually changes at a state border. */
const varying = guides.filter((guide) => guide.jurisdictions.length > 0);
/** Australian obligations that do not vary — the contrast is the point. */
const federal = guides.filter(
  (guide) => guide.scope.includes("Local-AU") && guide.jurisdictions.length === 0,
);

function LocalesIndex() {
  return (
    <SiteShell>
      <PageHead
        colour="benefits"
        title="&ldquo;Applies in Australia&rdquo; is not precise enough to configure anything."
      >
        Some Australian obligations are federal and the same everywhere. Others have a different
        threshold, a different scheme and a different instrument in each state, so an employer
        working across a border is running two rules rather than one rule twice.
      </PageHead>

      <div className={`${WRAP} space-y-24 pb-20 pt-16 md:space-y-32 md:pb-28 md:pt-24`}>
        <section aria-labelledby="eight">
          <SectionHead id="eight" title="Eight states and territories." />
          <ul className="mt-10 border-t border-foreground md:mt-12">
            {jurisdictions.map((item) => (
              <li key={item.code} className="border-b border-border">
                <Link
                  to="/locales/$code"
                  params={{ code: item.code }}
                  className="group grid gap-x-8 gap-y-1 py-5 transition-colors hover:bg-muted sm:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] sm:items-baseline"
                >
                  <span className="text-[22px] font-medium tracking-[-0.022em]">{item.name}</span>
                  <span className="text-[16px] text-muted-foreground">
                    Payroll tax goes to {item.revenueOffice}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="Which rules change" className="grid gap-x-16 gap-y-14 lg:grid-cols-2">
          <div>
            <h2 className="text-[26px] font-medium tracking-[-0.026em] md:text-[30px]">
              Changes by state
            </h2>
            <ul className="mt-6 border-t border-foreground">
              {varying.map((guide) => (
                <li
                  key={guide.slug}
                  className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-border py-3.5 text-[16px]"
                >
                  <Link to="/guides/$slug" params={{ slug: guide.slug }} className={TEXT_LINK}>
                    {guide.topic}
                  </Link>
                  <span className="text-[14px] text-muted-foreground">
                    {guide.jurisdictions.length < 8 ? guide.jurisdictions.join(", ") : "All eight"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-[26px] font-medium tracking-[-0.026em] md:text-[30px]">
              The same everywhere
            </h2>
            <ul className="mt-6 border-t border-foreground">
              {federal.map((guide) => (
                <li key={guide.slug} className="border-b border-border py-3.5 text-[16px]">
                  <Link to="/guides/$slug" params={{ slug: guide.slug }} className={TEXT_LINK}>
                    {guide.topic}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="check">
          <SectionHead id="check" title="What is worth checking, and why.">
            Thresholds, rates and dates are deliberately not recorded here. They change at least
            annually, so each page names the body, the act and the scheme to go to for the current
            number.
          </SectionHead>
          <dl className="mt-10 border-t border-foreground md:mt-14">
            {jurisdictionFields.map((field) => (
              <div
                key={field.key}
                className="grid gap-x-16 gap-y-2 border-b border-border py-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
              >
                <dt className="text-[19px] font-medium tracking-[-0.018em]">{field.label}</dt>
                <dd className="text-[16px] leading-[1.6] text-muted-foreground">{field.why}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-[16px] text-muted-foreground">
            Found something wrong?{" "}
            <a
              href="https://github.com/trevbuilds/ezrp.io/issues/new?labels=feedback"
              target="_blank"
              rel="noreferrer"
              className={`${TEXT_LINK} text-foreground`}
            >
              Send a correction
            </a>
          </p>
        </section>
      </div>
    </SiteShell>
  );
}
