/**
 * The picture at the top of every guide. Nothing here is written separately:
 * the flow is the article's own steps (or the recorded workflow), the handoffs
 * are the ones listed under "Data in and out", and the rest is the taxonomy.
 * Edit the content and the picture follows.
 */
import { Link } from "@tanstack/react-router";
import type { CSSProperties, ReactNode } from "react";

import { handoffsFor } from "@/components/GuideConnections";
import { plainText, type Article } from "@/content/article";
import { ancestorsOf, childrenOf, type BusinessDomain, type Guide } from "@/content/guides";
import type { JobId } from "@/content/jobs";

/** One solid colour per part of the business, from the website's six. */
const TONE: Record<BusinessDomain, JobId> = {
  Finance: "map",
  "People/HCM": "benefits",
  "Customer & Revenue": "choose",
  Operations: "plan",
  Assets: "scope",
  "Projects & Portfolio": "change",
  "Data & Technology": "choose",
  Delivery: "benefits",
};

/** Guides whose "steps" are a set of things, so no arrow is drawn between them. */
const UNORDERED = new Set(["atlas", "guides"]);

const SHOWN = 6;

/** The first steps block, which ArticleBody gives ids so the picture can link to it. */
function flowOf(guide: Guide, article: Article | null) {
  const blocks = article?.blocks ?? [];
  const at = blocks.findIndex((b) => b.kind === "steps");
  const block = blocks[at];
  if (block?.kind === "steps") {
    const heading = blocks
      .slice(0, at)
      .reverse()
      .find((b) => b.kind === "h" || b.kind === "sub");
    return {
      caption: heading && "text" in heading ? plainText(heading.text) : "How the work runs",
      steps: block.items.map((s, n) => ({ title: plainText(s.title), href: `#step-${n + 1}` })),
    };
  }
  return {
    caption: "How the work runs",
    steps: guide.workflow.map((title) => ({ title, href: null as string | null })),
  };
}

export function GuideVisual({ guide, article }: { guide: Guide; article: Article | null }) {
  const { caption, steps } = flowOf(guide, article);
  const handoffs = handoffsFor(guide.slug);
  const kids = childrenOf(guide.slug);
  const tone = guide.domain ? TONE[guide.domain] : "map";
  const ordered = !UNORDERED.has(guide.slug);
  const colour = { "--tone": `var(--job-${tone})`, "--tone-ink": `var(--job-${tone}-ink)` };

  return (
    <section aria-labelledby="at-a-glance" className="mt-10" style={colour as CSSProperties}>
      <h2 id="at-a-glance" className="scroll-mt-28 text-2xl font-semibold">
        At a glance
      </h2>

      <div className="mt-4 space-y-3">
        {steps.length > 0 && (
          <Block title={caption}>
            <Flow steps={steps} ordered={ordered} />
          </Block>
        )}

        {handoffs.length > 0 && <Moves guide={guide} />}

        {kids.length > 0 && (
          <Block title={`Inside ${guide.topic}`}>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {kids.map((k) => (
                <li key={k.slug} className="min-w-0">
                  <Tile slug={k.slug}>{k.topic}</Tile>
                </li>
              ))}
            </ul>
          </Block>
        )}

        {!steps.length && <Place guide={guide} />}
      </div>
    </section>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <figure className="rounded-[20px] bg-[var(--tone)] p-3 sm:p-5">
      <figcaption className="mb-3 px-1 text-sm font-semibold text-[var(--tone-ink)] sm:mb-4">
        {title}
      </figcaption>
      {children}
    </figure>
  );
}

const card = "rounded-[10px] bg-[var(--panel)] text-foreground shadow-[0_1px_10px_rgba(0,0,0,.12)]";

/**
 * Steps in order: down the page on a phone, and left to right then back again
 * from `sm` up, so the path never breaks and never scrolls sideways.
 */
function Flow({
  steps,
  ordered,
}: {
  steps: Array<{ title: string; href: string | null }>;
  ordered: boolean;
}) {
  return (
    <ol className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
      {steps.map((s, i) => {
        const row = Math.floor(i / 3);
        const back = row % 2 === 1;
        const col = back ? 2 - (i % 3) : i % 3;
        const last = i === steps.length - 1;
        const turns = i % 3 === 2;
        const inner = (
          <>
            {ordered && (
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--tone)] text-xs font-semibold text-[var(--tone-ink)]">
                {i + 1}
              </span>
            )}
            <span className="min-w-0 text-[0.875rem] font-semibold leading-snug">{s.title}</span>
          </>
        );
        const box = `${card} flex h-full min-h-14 items-center gap-3 p-3`;
        return (
          <li
            key={s.title}
            className="relative min-w-0 sm:[grid-column:var(--col)] sm:[grid-row:var(--row)]"
            style={{ "--col": col + 1, "--row": row + 1 } as CSSProperties}
          >
            {s.href ? (
              <a href={s.href} className={`${box} transition hover:-translate-y-0.5`}>
                {inner}
              </a>
            ) : (
              <div className={box}>{inner}</div>
            )}
            {ordered && !last && (
              <>
                <Join way="down" className="sm:hidden" />
                <Join way={turns ? "down" : back ? "left" : "right"} className="hidden sm:block" />
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** The short line and arrowhead sitting in the gap after a step. */
function Join({ way, className }: { way: "down" | "left" | "right"; className: string }) {
  const place = {
    down: "left-1/2 top-full h-4 w-4 -translate-x-1/2 sm:h-5 sm:w-5",
    right: "left-full top-1/2 h-5 w-5 -translate-y-1/2",
    left: "right-full top-1/2 h-5 w-5 -translate-y-1/2",
  }[way];
  const turn = { down: "rotate(90deg)", right: undefined, left: "rotate(180deg)" }[way];
  return (
    <span aria-hidden="true" className={`absolute ${place} ${className}`}>
      <svg
        viewBox="0 0 20 20"
        className="size-full text-[var(--tone-ink)]"
        style={{ transform: turn }}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
      >
        <path d="M0 10h17M11 4l6 6-6 6" />
      </svg>
    </span>
  );
}

/** What arrives, the topic, and what leaves. */
function Moves({ guide }: { guide: Guide }) {
  const all = handoffsFor(guide.slug);
  const side = (way: "in" | "out") => all.filter((h) => h.way === way);
  const column = (way: "in" | "out") => {
    const rows = side(way);
    if (!rows.length) return <div className="hidden md:block" />;
    return (
      <div className="min-w-0">
        <p className="mb-2 px-1 text-xs font-semibold text-[var(--tone-ink)]">
          {way === "in" ? "Comes in" : "Goes out"}
        </p>
        <ul className="space-y-2">
          {rows.slice(0, SHOWN).map((h) => (
            <li key={`${h.payload}${h.other}`} className={`${card} px-3 py-2`}>
              <span className="block text-[0.8125rem] font-semibold leading-snug">{h.payload}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {way === "in" ? "from" : "to"} {h.other}
              </span>
            </li>
          ))}
        </ul>
        {rows.length > SHOWN && (
          <a
            href="#data-in-and-out"
            className="mt-2 inline-block px-1 text-xs font-semibold text-[var(--tone-ink)] underline underline-offset-4"
          >
            {rows.length - SHOWN} more
          </a>
        )}
      </div>
    );
  };
  const arrow = (show: boolean) => (
    <div aria-hidden="true" className="flex items-center justify-center text-[var(--tone-ink)]">
      {show && (
        <svg
          viewBox="0 0 20 20"
          className="size-6 rotate-90 md:rotate-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
        >
          <path d="M1 10h16M11 4l6 6-6 6" />
        </svg>
      )}
    </div>
  );

  return (
    <Block title="What moves">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_1.5rem_minmax(0,0.8fr)_1.5rem_minmax(0,1fr)]">
        {column("in")}
        {arrow(side("in").length > 0)}
        <div className="flex items-center justify-center rounded-[14px] bg-[var(--night)] px-3 py-10 md:self-center md:justify-self-stretch text-center text-base font-semibold text-white">
          {guide.topic}
        </div>
        {arrow(side("out").length > 0)}
        {column("out")}
      </div>
    </Block>
  );
}

function Tile({ slug, children }: { slug: string; children: ReactNode }) {
  return (
    <Link
      to="/guides/$slug"
      params={{ slug }}
      className={`${card} flex h-full min-h-12 items-center px-3 py-2 text-[0.8125rem] font-semibold leading-snug transition hover:-translate-y-0.5`}
    >
      {children}
    </Link>
  );
}

/** For a guide with no sequence of its own: where it sits and what is beside it. */
function Place({ guide }: { guide: Guide }) {
  const trail = ancestorsOf(guide.slug);
  const beside = guide.parent ? childrenOf(guide.parent).filter((g) => g.slug !== guide.slug) : [];
  return (
    <Block title="Where it sits">
      <ol className="flex flex-col items-start gap-2">
        {trail.map((t, i) => (
          <li key={t.slug} style={{ marginLeft: `${i * 1.25}rem` }}>
            <Tile slug={t.slug}>{t.topic}</Tile>
          </li>
        ))}
        <li style={{ marginLeft: `${trail.length * 1.25}rem` }}>
          <span className="flex min-h-12 items-center rounded-[10px] bg-[var(--night)] px-4 text-sm font-semibold text-white">
            {guide.topic}
          </span>
        </li>
      </ol>
      {beside.length > 0 && (
        <>
          <p className="mb-2 mt-4 px-1 text-xs font-semibold text-[var(--tone-ink)]">Beside it</p>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {beside.map((g) => (
              <li key={g.slug} className="min-w-0">
                <Tile slug={g.slug}>{g.topic}</Tile>
              </li>
            ))}
          </ul>
        </>
      )}
    </Block>
  );
}
