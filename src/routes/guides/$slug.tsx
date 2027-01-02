import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { ArticleBody } from "@/components/ArticleBody";
import { EndToEndFlow } from "@/components/EndToEndFlow";
import { FieldTested } from "@/components/FieldLessons";
import {
  artefactsFor,
  GuideArtefacts,
  GuideHandoffs,
  GuideSteps,
  handoffsFor,
  ReadNext,
} from "@/components/GuideConnections";
import { GuideVisual } from "@/components/GuideVisual";
import { GuideActions, GuideAsk, GuideComments, GuideFeedback, GuideNotes, useWikiReady } from "@/components/GuideWiki";
import { SiteShell } from "@/components/SiteShell";
import { loadArticle } from "@/content/article-loader";
import { sourcesOf, type Article } from "@/content/article";
import { flowBySlug } from "@/content/flows";
import { ancestorsOf, guideBySlug, pillarOf, type Guide } from "@/content/guides";
import { computeScope, serialisePicks } from "@/content/scope";
import { setStoredPicks, useStoredPicks } from "@/hooks/use-scope";
import { anchorOf } from "@/lib/library/anchor";

export const Route = createFileRoute("/guides/$slug")({
  loader: async ({ params }) => {
    const guide = guideBySlug.get(params.slug);
    if (!guide) throw notFound();
    // Article bodies are markdown, fetched per route rather than bundled.
    const article = await loadArticle(params.slug);
    return { guide, article };
  },
  head: ({ loaderData }) => {
    const guide = loaderData?.guide as Guide | undefined;
    const title = guide ? `${guide.topic} — EZRP guide` : "Guide — EZRP";
    // Prefer the article intro for meta when present — it is written for the
    // first screen. Fall back to the taxonomy definition, then a generic line.
    const description =
      (loaderData?.article as Article | undefined)?.intro ??
      guide?.definition ??
      (guide
        ? `Where ${guide.topic} sits in the EZRP delivery map, plus its recorded workflow and related guides.`
        : "EZRP guide");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: GuidePage,
});

const month = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-AU", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

/** The article with its sources lifted out, so they can close the page. */
function splitSources(article: Article): { main: Article; sources: Article | null } {
  const at = article.blocks.findIndex((b) => b.kind === "sources");
  if (at < 0) return { main: article, sources: null };
  const from = article.blocks[at - 1]?.kind === "h" ? at - 1 : at;
  return {
    main: {
      ...article,
      blocks: [...article.blocks.slice(0, from), ...article.blocks.slice(at + 1)],
    },
    sources: { ...article, blocks: article.blocks.slice(from, at + 1) },
  };
}

function GuidePage() {
  const { guide, article } = Route.useLoaderData() as {
    guide: Guide;
    article: Article | null;
  };
  const wiki = useWikiReady();
  const trail = ancestorsOf(guide.slug);
  const pillar = pillarOf(guide.slug);
  const flow = flowBySlug.get(guide.slug);
  const split = article ? splitSources(article) : null;
  const sourceCount = article ? sourcesOf(article).length : 0;

  // This page has no picks in its URL, so the basket is the scope here.
  const basket = useStoredPicks();
  const inScope = basket.includes(guide.slug);
  const toggleScope = () =>
    setStoredPicks(
      inScope ? basket.filter((slug) => slug !== guide.slug) : [...basket, guide.slug],
    );

  const contents = [
    { id: "at-a-glance", label: "At a glance" },
    ...(split?.main.blocks ?? []).flatMap((b) =>
      b.kind === "h" ? [{ id: anchorOf(b.text), label: b.text }] : [],
    ),
    ...(artefactsFor(guide).length
      ? [{ id: "what-has-to-exist", label: "What has to exist before this is done" }]
      : []),
    ...(handoffsFor(guide.slug).length
      ? [{ id: "data-in-and-out", label: "Data in and out" }]
      : []),
    ...(sourceCount ? [{ id: "sources", label: "Sources" }] : []),
    { id: "ask", label: "Ask about this guide" },
    { id: "my-notes", label: "My notes" },
    ...(wiki.comments ? [{ id: "comments", label: "Comments" }] : []),
    ...(wiki.feedback ? [{ id: "suggest-edit", label: "Suggest an edit" }] : []),
  ];
  // Sections a reader can point a suggestion at.
  const editable = contents.filter(
    (c) => !["ask", "my-notes", "comments", "suggest-edit", "at-a-glance"].includes(c.id),
  );
  const toc = (
    <ul className="space-y-2 border-l border-border text-[0.8125rem] leading-snug">
      {contents.map((c) => (
        <li key={c.id}>
          <a
            href={`#${c.id}`}
            className="-ml-px block border-l border-transparent pl-3 text-muted-foreground transition hover:border-primary hover:text-foreground"
          >
            {c.label}
          </a>
        </li>
      ))}
    </ul>
  );

  const facet =
    "rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition hover:border-primary hover:text-foreground";

  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl px-5 pt-10 md:pt-12 xl:grid xl:max-w-6xl xl:grid-cols-[minmax(0,1fr)_14rem] xl:gap-16">
        <article className="min-w-0">
          <nav aria-label="Where this sits" className="label-xs flex flex-wrap items-center gap-2">
            <Link to="/guides" className="hover:text-foreground">
              Library
            </Link>
            {trail.map((t) => (
              <span key={t.slug} className="flex items-center gap-2">
                <span aria-hidden="true">/</span>
                <Link
                  to="/guides/$slug"
                  params={{ slug: t.slug }}
                  className="hover:text-foreground"
                >
                  {t.topic}
                </Link>
              </span>
            ))}
          </nav>

          <h1 className="mt-4 text-3xl font-bold leading-tight md:text-[2.75rem]">{guide.topic}</h1>

          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            {article?.intro ??
              guide.definition ??
              "Nothing written on this topic yet. What it covers and what it connects to are below."}
          </p>

          {sourceCount > 0 && article?.checked && (
            <p className="mt-4 text-sm text-muted-foreground">
              Checked {month(article.checked)} against{" "}
              <a
                href="#sources"
                className="font-medium text-foreground underline decoration-primary/50 underline-offset-[3px] hover:decoration-primary"
              >
                {sourceCount} published {sourceCount === 1 ? "source" : "sources"}
              </a>
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={toggleScope}
              aria-pressed={inScope}
              className={`min-h-10 rounded border px-4 py-2 font-display text-sm font-semibold transition ${
                inScope
                  ? "border-primary bg-primary text-primary-foreground hover:brightness-110"
                  : "border-border hover:border-primary"
              }`}
            >
              {inScope ? "In scope ✓" : "Add to scope"}
            </button>
            {basket.length > 0 && (
              <Link
                to="/app/scope"
                search={{ pick: serialisePicks(basket) }}
                className="inline-flex min-h-10 items-center rounded px-3 py-2 text-sm font-semibold text-primary hover:underline"
              >
                View scope ({basket.length})
              </Link>
            )}
            <GuideActions guide={guide} />
          </div>

          <GuideSteps guide={guide} article={article} />

          <GuideVisual guide={guide} article={article} />

          {contents.length > 3 && (
            <details className="mt-8 rounded-lg border border-border px-4 py-3 xl:hidden print:hidden">
              <summary className="cursor-pointer text-sm font-semibold">On this page</summary>
              <div className="mt-3 pb-1">{toc}</div>
            </details>
          )}

          {flow && <EndToEndFlow flow={flow} />}
          {split && <ArticleBody article={split.main} />}

          <GuideArtefacts guide={guide} />
          <GuideHandoffs guide={guide} />
          <Implied guide={guide} basket={basket} inScope={inScope} />
          <FieldTested slug={guide.slug} />
          {split?.sources && <ArticleBody article={split.sources} />}
          <GuideAsk guide={guide} />
          <GuideNotes guide={guide} />
          <GuideComments guide={guide} />
          <GuideFeedback guide={guide} sections={editable} />
          <ReadNext guide={guide} />

          <footer className="mt-10 border-t border-border pt-5 print:hidden">
            {/* Facets: every tag is a way back into the filtered library. */}
            <div className="flex flex-wrap items-center gap-2">
              {guide.domain && (
                <Link to="/guides" search={{ domain: guide.domain }} className={facet}>
                  {guide.domain}
                </Link>
              )}
              {guide.valueStream && (
                <Link to="/guides" search={{ stream: guide.valueStream }} className={facet}>
                  {guide.valueStream}
                </Link>
              )}
              {guide.categories.map((c) => (
                <Link key={c} to="/guides" search={{ category: c }} className={facet}>
                  {c}
                </Link>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-5 text-sm">
              {pillar && (
                <Link
                  to="/pillars/$slug"
                  params={{ slug: pillar.slug }}
                  className="font-semibold text-primary hover:underline"
                >
                  All of {pillar.topic}
                </Link>
              )}
              {guide.sourceUrl && (
                <a
                  href={guide.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-muted-foreground hover:text-foreground"
                >
                  Original article
                </a>
              )}
            </div>
          </footer>
        </article>

        {contents.length > 3 && (
          <aside className="hidden xl:block print:hidden">
            <nav
              aria-label="On this page"
              className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto pb-4"
            >
              <p className="label-xs mb-3">On this page</p>
              {toc}
            </nav>
          </aside>
        )}
      </div>
    </SiteShell>
  );
}

/** What picking this one topic would actually imply. */
function Implied({ guide, basket, inScope }: { guide: Guide; basket: string[]; inScope: boolean }) {
  if (!guide.streams.length) return null;
  const scope = computeScope([guide.slug]);
  if (scope.topics.length < 2) return null;
  const all = inScope ? basket : [...basket, guide.slug];
  return (
    <section className="panel mt-12 rounded-lg p-5 print:hidden">
      <h2 className="text-base font-semibold">If you change this</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
        It touches {scope.topics.length} topics across{" "}
        {scope.modules.length === 1 ? "one module" : `${scope.modules.length} modules`}
        {scope.draggedIn.length > 0 && (
          <>
            , including{" "}
            <strong className="text-foreground">
              {scope.draggedIn.map((slug) => guideBySlug.get(slug)?.topic ?? slug).join(" and ")}
            </strong>
            , which you might not expect
          </>
        )}
        .
      </p>
      <Link
        to="/app/scope"
        search={{ pick: serialisePicks(all) }}
        // Put it in the basket first, so the scope page opens on a basket that
        // already matches and the saved scope (if there is one) is extended
        // rather than treated as a different scope.
        onClick={() => setStoredPicks(all)}
        className="mt-3 inline-block rounded bg-primary px-4 py-2 font-display text-sm font-semibold text-primary-foreground transition hover:brightness-110"
      >
        {inScope || basket.length === 0 ? "See what comes with it" : "Add it and see what comes"}
      </Link>
    </section>
  );
}
