/**
 * How a guide connects to the rest of the site: the five steps it feeds, what
 * has to be produced, what it hands over and to whom, and where to read next.
 * Everything here is derived from the article and the model, so a guide that
 * gains a scope line or a data flow gains it here too.
 */
import { Link } from "@tanstack/react-router";
import { ArrowDown } from "lucide-react";
import type { ReactNode } from "react";

import { mapChecksOf, metricsOf, scopeLinesOf, type Article } from "@/content/article";
import {
  artefactKindLabel,
  artefactsBySubModule,
  artefactsByTopic,
  type Artefact,
} from "@/content/build";
import { childrenOf, guideBySlug, type Guide } from "@/content/guides";
import { flowsFor, inboundTo, type DataFlow } from "@/content/integrations";
import { relatedBySlug } from "@/content/related";
import { anchorOfBlock } from "@/lib/library/anchor";
import { tokens } from "@/lib/library/search";

export const artefactsFor = (guide: Guide): Artefact[] =>
  artefactsByTopic[guide.slug] ??
  (guide.subModule ? (artefactsBySubModule[guide.subModule] ?? []) : []);

type Handoff = {
  way: "in" | "out";
  payload: string;
  /** The guide on the other end, when there is one. */
  slug: string | null;
  other: string;
  cadence: string;
  breaks: string | null;
};

const sameThing = (a: string, b: string) => {
  const x = new Set(tokens(a));
  const y = new Set(tokens(b));
  const shared = [...x].filter((t) => y.has(t)).length;
  return shared >= Math.min(x.size, y.size) * 0.5;
};

/** Both ends' account of what moves, with each handoff listed once. */
export function handoffsFor(slug: string): Handoff[] {
  const name = (s: string) => guideBySlug.get(s)?.topic ?? s;
  const seen: Handoff[] = [];
  const add = (h: Handoff) => {
    const twin = seen.some(
      (s) => s.way === h.way && s.other === h.other && sameThing(s.payload, h.payload),
    );
    if (!twin) seen.push(h);
  };
  flowsFor(slug).forEach((f: DataFlow) =>
    add({
      way: f.direction,
      payload: f.payload,
      slug: guideBySlug.has(f.counterpart) ? f.counterpart : null,
      other: name(f.counterpart),
      cadence: f.cadence,
      breaks: f.breaks,
    }),
  );
  inboundTo(slug).forEach((f: DataFlow) =>
    add({
      way: f.direction === "out" ? "in" : "out",
      payload: f.payload,
      slug: guideBySlug.has(f.topic) ? f.topic : null,
      other: name(f.topic),
      cadence: f.cadence,
      breaks: null,
    }),
  );
  return seen;
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** What this guide gives each of the five steps. Steps it has nothing for are left out. */
export function GuideSteps({ guide, article }: { guide: Guide; article: Article | null }) {
  const checks = article ? mapChecksOf(article).length : 0;
  const lines = article ? scopeLinesOf(article).length : 0;
  const measures = article ? metricsOf(article).length : 0;
  const artefacts = artefactsFor(guide).length;
  const handoffs = handoffsFor(guide.slug).length;

  const steps = [
    checks && {
      name: "Map",
      to: "/app/map" as const,
      anchor: anchorOfBlock(article!, "checks"),
      gives: count(checks, "thing your map may miss", "things your map may miss"),
    },
    lines && {
      name: "Scope",
      to: "/app/scope" as const,
      anchor: anchorOfBlock(article!, "scope"),
      gives: count(lines, "scope line to start from", "scope lines to start from"),
    },
    artefacts && {
      name: "Plan",
      to: "/app/plan" as const,
      anchor: "what-has-to-exist",
      gives: count(artefacts, "thing to produce", "things to produce"),
    },
    handoffs && {
      name: "Deliver",
      to: "/app/deliver" as const,
      anchor: "data-in-and-out",
      gives: count(handoffs, "handoff to test", "handoffs to test"),
    },
    measures && {
      name: "Benefit",
      to: "/app/benefit" as const,
      anchor: anchorOfBlock(article!, "metrics"),
      gives: count(measures, "measure to baseline", "measures to baseline"),
    },
  ].filter((s) => !!s && !!s.anchor) as {
    name: string;
    to: "/app/map" | "/app/scope" | "/app/plan" | "/app/deliver" | "/app/benefit";
    anchor: string;
    gives: string;
  }[];
  if (steps.length < 2) return null;

  return (
    <section aria-label="Use this guide in your project" className="mt-8 print:hidden">
      <p className="label-xs">Use it in your project</p>
      <ul
        className="mt-3 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-[repeat(var(--steps),minmax(0,1fr))]"
        style={{ "--steps": steps.length } as React.CSSProperties}
      >
        {steps.map((s) => (
          <li
            key={s.name}
            className="flex items-center justify-between gap-3 bg-card p-3 sm:flex-col sm:items-start sm:justify-start sm:p-3.5"
          >
            <a href={`#${s.anchor}`} className="group min-w-0 sm:grow">
              <span className="font-display text-sm font-semibold">{s.name}</span>
              <span className="mt-0.5 block text-[0.8125rem] leading-snug text-muted-foreground group-hover:text-foreground">
                {s.gives}
                <ArrowDown aria-hidden="true" className="ml-1 inline size-3 text-primary" />
              </span>
            </a>
            <Link
              to={s.to}
              className="shrink-0 py-1 text-xs font-semibold text-primary hover:underline sm:py-0"
            >
              Open {s.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SectionHeading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="mt-12 scroll-mt-28 text-2xl font-semibold">
      {children}
    </h2>
  );
}

export function GuideArtefacts({ guide }: { guide: Guide }) {
  const artefacts = artefactsFor(guide);
  if (!artefacts.length) return null;
  return (
    <section>
      <SectionHeading id="what-has-to-exist">What has to exist before this is done</SectionHeading>
      <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
        Put these in the plan with a name against each. They are things that either exist or don't,
        so progress is easy to call.
      </p>
      <ul className="mt-4 divide-y divide-border border-y border-border">
        {artefacts.map((a) => (
          <li key={a.name} className="grid gap-x-4 gap-y-1 py-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            <span className="min-w-0 text-[0.9375rem] font-medium">
              {a.topic && a.topic !== guide.slug && guideBySlug.has(a.topic) ? (
                <Link
                  to="/guides/$slug"
                  params={{ slug: a.topic }}
                  className="underline decoration-primary/50 underline-offset-[3px] transition hover:decoration-primary"
                >
                  {a.name}
                </Link>
              ) : (
                a.name
              )}
            </span>
            <span className="text-[0.8125rem] text-muted-foreground sm:text-right">
              {artefactKindLabel[a.kind]}, owned by {a.owner}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function GuideHandoffs({ guide }: { guide: Guide }) {
  const all = handoffsFor(guide.slug);
  if (!all.length) return null;
  const groups = [
    { title: "Comes in", word: "from", rows: all.filter((h) => h.way === "in") },
    { title: "Goes out", word: "to", rows: all.filter((h) => h.way === "out") },
  ].filter((g) => g.rows.length);
  return (
    <section>
      <SectionHeading id="data-in-and-out">Data in and out</SectionHeading>
      <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
        Every line is a handoff to design, build and test, whether a system carries it or a person
        does.
      </p>
      <div className={`mt-4 grid gap-6 ${groups.length > 1 ? "md:grid-cols-2" : ""}`}>
        {groups.map((g) => (
          <div key={g.title} className="min-w-0">
            <h3 className="font-display text-base font-semibold text-primary">{g.title}</h3>
            <ul className="mt-2 divide-y divide-border border-y border-border">
              {g.rows.map((h) => (
                <li key={`${h.payload}${h.other}`} className="py-3 text-sm">
                  <p className="font-medium">{h.payload}</p>
                  <p className="mt-0.5 text-muted-foreground">
                    {g.word}{" "}
                    {h.slug ? (
                      <Link
                        to="/guides/$slug"
                        params={{ slug: h.slug }}
                        className="text-foreground underline decoration-primary/50 underline-offset-[3px] transition hover:decoration-primary"
                      >
                        {h.other}
                      </Link>
                    ) : (
                      h.other
                    )}
                    , {h.cadence.charAt(0).toLowerCase() + h.cadence.slice(1)}
                  </p>
                  {h.breaks && (
                    <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">
                      Without it: {h.breaks.charAt(0).toLowerCase() + h.breaks.slice(1)}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

const found = (slugs: string[]) =>
  slugs.map((s) => guideBySlug.get(s)).filter((g): g is Guide => Boolean(g));

/** The hand-picked next guides, then everything else that sits close. */
export function ReadNext({ guide }: { guide: Guide }) {
  const next = found(relatedBySlug[guide.slug] ?? []).slice(0, 4);
  const kids = childrenOf(guide.slug).filter((g) => !next.includes(g));
  const siblings = guide.parent ? childrenOf(guide.parent) : [];
  const pointsHere = Object.entries(relatedBySlug)
    .filter(([slug, to]) => slug !== guide.slug && to.includes(guide.slug))
    .map(([slug]) => slug);
  const shown = new Set([guide.slug, ...next.map((g) => g.slug), ...kids.map((g) => g.slug)]);
  const near = [...new Set([...found(pointsHere), ...siblings])]
    .filter((g) => !shown.has(g.slug))
    .slice(0, 14);
  if (!next.length && !kids.length && !near.length) return null;

  const cards = (list: Guide[]) => (
    <div className="mt-3 grid gap-2 sm:grid-cols-2">
      {list.map((g) => (
        <Link
          key={g.slug}
          to="/guides/$slug"
          params={{ slug: g.slug }}
          className="panel rounded-lg p-4 transition hover:border-primary"
        >
          <span className="block font-display text-[0.9375rem] font-semibold">{g.topic}</span>
          {g.definition && (
            <span className="mt-1 line-clamp-2 text-[0.8125rem] leading-relaxed text-muted-foreground">
              {g.definition}
            </span>
          )}
        </Link>
      ))}
    </div>
  );

  return (
    <div className="print:hidden">
      {next.length > 0 && (
        <section>
          <SectionHeading id="read-next">Read next</SectionHeading>
          {cards(next)}
        </section>
      )}
      {kids.length > 0 && (
        <section>
          <SectionHeading id="inside-this-area">Inside this area</SectionHeading>
          {cards(kids)}
        </section>
      )}
      {near.length > 0 && (
        <section className="mt-8">
          <p className="label-xs">Close to this</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {near.map((g) => (
              <Link
                key={g.slug}
                to="/guides/$slug"
                params={{ slug: g.slug }}
                className="rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground transition hover:border-primary hover:text-foreground"
              >
                {g.topic}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
