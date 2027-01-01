/**
 * The picture at the top of every guide. Nothing here is written separately:
 * the flow is the article's own steps (or the recorded workflow), the handoffs
 * are the ones listed under "Data in and out", and the rest is the taxonomy.
 * Edit the content and the picture follows.
 */
import { Link } from "@tanstack/react-router";
import type { CSSProperties, ReactNode } from "react";

import { handoffsFor } from "@/components/GuideConnections";
import { iconFor } from "@/components/guide-icons";
import { plainText, type Article } from "@/content/article";
import { ancestorsOf, childrenOf, type Guide } from "@/content/guides";
import { tint, type JobId } from "@/content/jobs";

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
  const ordered = !UNORDERED.has(guide.slug);

  return (
    <section aria-labelledby="at-a-glance" className="mt-10">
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

        {kids.length > 0 && <Inside guide={guide} kids={kids} />}

        {!steps.length && <Place guide={guide} />}
      </div>
    </section>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <figure className="panel rounded-lg p-3 sm:p-4">
      <figcaption className="mb-3 px-1 text-sm font-semibold">{title}</figcaption>
      {children}
    </figure>
  );
}

const card = "rounded-lg border border-border bg-card text-foreground";

/** Icons take the six job colours in turn, so neighbours never match. */
const HUES: JobId[] = ["map", "plan", "choose", "benefits", "change", "scope"];
const hue = (i: number) => HUES[i % HUES.length]!;

function Badge({ words, i, large = false }: { words: string; i: number; large?: boolean }) {
  const Icon = iconFor(words);
  return (
    <span
      aria-hidden
      style={tint(hue(i))}
      className={`grid shrink-0 place-items-center rounded-full ${large ? "size-14" : "size-9"}`}
    >
      <Icon className={large ? "size-6" : "size-[18px]"} strokeWidth={2} />
    </span>
  );
}

/** A dashed line that runs the way the work does. Still for people who ask for less motion. */
function Line({ d, className }: { d: string; className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute overflow-visible text-primary ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
    >
      <path d={d} vectorEffect="non-scaling-stroke" className="thread-flow" />
    </svg>
  );
}

const ACROSS = 4;

/**
 * Steps in order as one drawn path: down the page on a phone, and from `sm` up
 * across, round the end and back again, so it never breaks or scrolls sideways.
 * Rows are the same height, which is what lets each line land on the next icon.
 */
function Flow({
  steps,
  ordered,
}: {
  steps: Array<{ title: string; href: string | null }>;
  ordered: boolean;
}) {
  return (
    <ol className="grid auto-rows-fr grid-cols-1 px-1 sm:grid-cols-4 sm:px-5">
      {steps.map((s, i) => {
        const row = Math.floor(i / ACROSS);
        const back = row % 2 === 1;
        const col = back ? ACROSS - 1 - (i % ACROSS) : i % ACROSS;
        const next = ordered && i < steps.length - 1;
        const turns = i % ACROSS === ACROSS - 1;
        const inner = (
          <>
            <span className="relative z-10 shrink-0 rounded-full bg-card p-1 ring-1 ring-border transition group-hover:ring-2 group-hover:ring-primary">
              <Badge words={s.title} i={i} large />
              {ordered && (
                <span className="absolute -right-1 -top-1 grid size-6 place-items-center rounded-full border border-border bg-card font-mono text-[0.6875rem] font-semibold text-foreground">
                  {i + 1}
                </span>
              )}
            </span>
            <span className="min-w-0 text-[0.875rem] font-semibold leading-snug sm:px-1.5 sm:text-center sm:text-[0.8125rem]">
              {s.title}
            </span>
          </>
        );
        const box =
          "group relative flex h-full items-center gap-3 py-2 sm:flex-col sm:justify-start sm:gap-2 sm:py-3";
        return (
          <li
            key={s.title}
            className="relative min-w-0 sm:[grid-column:var(--col)] sm:[grid-row:var(--row)]"
            style={{ "--col": col + 1, "--row": row + 1 } as CSSProperties}
          >
            {next && (
              <>
                {/* Phone: straight down through the icons. */}
                <Line d="M0 0V100" className="left-8 top-1/2 h-full w-px sm:hidden" />
                {turns ? (
                  <Line
                    d={back ? "M100 0H25C-8 0-8 100 25 100H100" : "M0 0H75C108 0 108 100 75 100H0"}
                    className={`top-11 hidden h-full sm:block ${
                      back ? "-left-5 w-[calc(50%+1.25rem)]" : "left-1/2 w-[calc(50%+1.25rem)]"
                    }`}
                  />
                ) : (
                  <Line
                    d={back ? "M100 0H0" : "M0 0H100"}
                    className={`top-11 hidden h-px w-full sm:block ${back ? "right-1/2" : "left-1/2"}`}
                  />
                )}
              </>
            )}
            {s.href ? (
              <a href={s.href} className={box}>
                {inner}
              </a>
            ) : (
              <div className={box}>{inner}</div>
            )}
          </li>
        );
      })}
    </ol>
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
        <p className="mb-2 px-1 text-xs font-semibold text-muted-foreground">
          {way === "in" ? "Comes in" : "Goes out"}
        </p>
        <ul className="space-y-2">
          {rows.slice(0, SHOWN).map((h, i) => (
            <li
              key={`${h.payload}${h.other}`}
              className={`${card} flex items-center gap-2.5 px-2.5 py-2`}
            >
              <Badge words={`${h.payload} ${h.other}`} i={way === "in" ? i : i + 3} />
              <span className="min-w-0">
                <span className="block text-[0.8125rem] font-semibold leading-snug">
                  {h.payload}
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {way === "in" ? "from" : "to"} {h.other}
                </span>
              </span>
            </li>
          ))}
        </ul>
        {rows.length > SHOWN && (
          <a
            href="#data-in-and-out"
            className="mt-2 inline-block px-1 text-xs font-semibold text-muted-foreground underline underline-offset-4"
          >
            {rows.length - SHOWN} more
          </a>
        )}
      </div>
    );
  };
  const link = (show: boolean) => (
    <div aria-hidden="true" className="relative min-h-8">
      {show && (
        <>
          <Line d="M50 0V100" className="inset-0 size-full md:hidden" />
          <Line d="M0 50H100" className="inset-0 hidden size-full md:block" />
        </>
      )}
    </div>
  );
  const Icon = iconFor(guide.topic);

  return (
    <Block title="What moves">
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_3rem_9rem_3rem_minmax(0,1fr)]">
        {column("in")}
        {link(side("in").length > 0)}
        <div className="flex flex-col items-center justify-center gap-3 self-center justify-self-center">
          <span className="rounded-full border-2 border-dashed border-primary p-2">
            <span
              aria-hidden
              style={tint("map")}
              className="grid size-20 place-items-center rounded-full"
            >
              <Icon className="size-9" strokeWidth={1.8} />
            </span>
          </span>
          <span className="text-center text-base font-semibold">{guide.topic}</span>
        </div>
        {link(side("out").length > 0)}
        {column("out")}
      </div>
    </Block>
  );
}

/** The topic at the top and its parts branching from it. */
function Inside({ guide, kids }: { guide: Guide; kids: Guide[] }) {
  return (
    <Block title={`Inside ${guide.topic}`}>
      <div className="flex flex-col items-center">
        <span className={`${card} flex items-center gap-2.5 border-primary py-2 pl-2 pr-4`}>
          <Badge words={guide.topic} i={0} />
          <span className="text-sm font-semibold">{guide.topic}</span>
        </span>
        <span aria-hidden="true" className="h-4 w-0.5 bg-primary" />
      </div>
      <div
        aria-hidden="true"
        className="mx-6 h-3 rounded-t-2xl border-x-2 border-t-2 border-primary/50"
      />
      <ul className="mt-1 flex flex-wrap justify-center gap-2">
        {kids.map((k, i) => (
          <li key={k.slug} className="w-[calc(50%-0.25rem)] sm:w-[calc(25%-0.375rem)]">
            <Tile slug={k.slug} i={i + 1}>
              {k.topic}
            </Tile>
          </li>
        ))}
      </ul>
    </Block>
  );
}

function Tile({ slug, i, children }: { slug: string; i: number; children: string }) {
  return (
    <Link
      to="/guides/$slug"
      params={{ slug }}
      className={`${card} flex h-full flex-col items-center gap-2 px-2 py-3 text-center text-[0.8125rem] font-semibold leading-snug transition hover:-translate-y-0.5 hover:border-primary`}
    >
      <Badge words={children} i={i} />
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
      <ol className="flex flex-col items-center">
        {[...trail, guide].map((t, i) => (
          <li key={t.slug} className="flex w-full max-w-56 flex-col items-center">
            {i > 0 && <span aria-hidden="true" className="h-4 w-0.5 bg-primary" />}
            {t.slug === guide.slug ? (
              <span
                className={`${card} flex w-full flex-col items-center gap-2 border-2 border-primary px-3 py-3 text-sm font-semibold`}
              >
                <Badge words={t.topic} i={i} />
                {t.topic}
              </span>
            ) : (
              <div className="w-full">
                <Tile slug={t.slug} i={i}>
                  {t.topic}
                </Tile>
              </div>
            )}
          </li>
        ))}
      </ol>
      {beside.length > 0 && (
        <>
          <p className="mb-2 mt-4 px-1 text-xs font-semibold text-muted-foreground">Beside it</p>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {beside.map((g, i) => (
              <li key={g.slug} className="min-w-0">
                <Tile slug={g.slug} i={i + 1}>
                  {g.topic}
                </Tile>
              </li>
            ))}
          </ul>
        </>
      )}
    </Block>
  );
}
