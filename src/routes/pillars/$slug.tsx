import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { SiteShell } from "@/components/SiteShell";
import { PageHead, TEXT_LINK, WRAP } from "@/components/site/parts";
import { childrenOf, guideBySlug, type Guide } from "@/content/guides";

export const Route = createFileRoute("/pillars/$slug")({
  loader: ({ params }) => {
    const pillar = guideBySlug.get(params.slug);
    if (!pillar || pillar.parent !== null) throw notFound();
    return { pillar };
  },
  head: ({ loaderData }) => {
    const pillar = loaderData?.pillar as Guide | undefined;
    const title = pillar ? `${pillar.topic} — EZRP library` : "Library — EZRP";
    const description =
      pillar?.definition ??
      (pillar
        ? `Every EZRP guide under ${pillar.topic}, with the processes and workflow steps it covers.`
        : "EZRP library");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: PillarPage,
});

function PillarPage() {
  const { pillar } = Route.useLoaderData();
  const kids = childrenOf(pillar.slug);

  return (
    <SiteShell>
      <PageHead
        colour="map"
        title={pillar.topic}
        aside={
          <p className="flex flex-wrap gap-x-7 gap-y-2 text-[16px]">
            <Link to="/guides/$slug" params={{ slug: pillar.slug }} className={TEXT_LINK}>
              Read the {pillar.topic} guide
            </Link>
            <Link to="/guides" className={TEXT_LINK}>
              All guides
            </Link>
          </p>
        }
      >
        {pillar.definition}
      </PageHead>
      <section className={`${WRAP} pb-20 pt-10 md:pb-28 md:pt-14`}>
        {pillar.workflow.length > 0 && (
          <p className="mb-10 text-[16px] text-muted-foreground">
            {pillar.workflow.join(", then ")}
          </p>
        )}
        <ul className="border-t border-foreground">
          {kids.map((k) => {
            const grandKids = childrenOf(k.slug);
            return (
              <li
                key={k.slug}
                className="grid gap-x-16 gap-y-3 border-b border-border py-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
              >
                <h2 className="text-[22px] font-medium tracking-[-0.022em]">
                  <Link to="/guides/$slug" params={{ slug: k.slug }} className={TEXT_LINK}>
                    {k.topic}
                  </Link>
                </h2>
                <div className="space-y-3 text-[16px] leading-[1.6] text-muted-foreground">
                  {k.definition && <p>{k.definition}</p>}
                  {k.workflow.length > 0 && <p>{k.workflow.join(", then ")}</p>}
                  {grandKids.length > 0 && (
                    <p className="flex flex-wrap gap-x-6 gap-y-2 text-foreground">
                      {grandKids.map((g) => (
                        <Link
                          key={g.slug}
                          to="/guides/$slug"
                          params={{ slug: g.slug }}
                          className={TEXT_LINK}
                        >
                          {g.topic}
                        </Link>
                      ))}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {kids.length === 0 && (
          <p className="text-[16px] text-muted-foreground">No guides sit under this area yet.</p>
        )}
      </section>
    </SiteShell>
  );
}
