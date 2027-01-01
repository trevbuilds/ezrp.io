import React, { useMemo, useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import { createFileRoute, Link } from "@tanstack/react-router";

import { NewInLibrary } from "@/components/FieldLessons";
import { MyLibrary } from "@/components/GuideWiki";
import { SiteShell } from "@/components/SiteShell";
import { PageHead, WRAP } from "@/components/site/parts";
import { parsePicks, serialisePicks } from "@/content/scope";
import { useLibrarySearch, type LibraryHit } from "@/hooks/use-library-search";
import { useScopeSync } from "@/hooks/use-scope";
import { anchorOf } from "@/lib/library/anchor";
import {
  allConsiderations,
  allJurisdictions,
  allScopes,
  erpBands,
  jurisdictionName,
} from "@/content/model";
import {
  allBusinessDomains,
  allCategories,
  considerationsOf,
  allValueStreams,
  childrenOf,
  guideBySlug,
  guides,
  pillars,
  sitsOnStream,
  streamsInDomain,
  type BusinessDomain,
  type Guide,
} from "@/content/guides";

/**
 * Library filters live in the URL so a filtered view is linkable — the home
 * page map links straight into a scoped branch, and a domain or value stream
 * view can be shared as a link.
 */
type GuideSearch = {
  /** Comma-separated slugs in the scope basket, carried through browsing. */
  pick?: string | undefined;
  q?: string | undefined;
  module?: string | undefined;
  domain?: string | undefined;
  stream?: string | undefined;
  category?: string | undefined;
  consideration?: string | undefined;
  scope?: string | undefined;
  /** An AU state or territory, the layer under Local-AU. */
  state?: string | undefined;
};

const str = (v: unknown) => (typeof v === "string" && v.length > 0 ? v : undefined);

/** Facets with nothing behind them are hidden rather than shown empty. */
const liveDomains = allBusinessDomains.filter((d) => guides.some((g) => g.domain === d));
const liveStreams = allValueStreams.filter((s) => guides.some((g) => sitsOnStream(g, s)));

export const Route = createFileRoute("/guides/")({
  validateSearch: (search: Record<string, unknown>): GuideSearch => ({
    pick: str(search["pick"]),
    q: str(search["q"]),
    module: str(search["module"]),
    domain: str(search["domain"]),
    stream: str(search["stream"]),
    category: str(search["category"]),
    consideration: str(search["consideration"]),
    scope: str(search["scope"]),
    state: str(search["state"]),
  }),
  head: () => ({
    meta: [
      { title: "Guide library — EZRP" },
      {
        name: "description",
        content:
          "Search every EZRP guide in your own words: how each ERP process runs, what a current-state map misses, what to put in scope and what to measure, with published sources.",
      },
      { property: "og:title", content: "Guide library — EZRP" },
      {
        property: "og:description",
        content:
          "Search every EZRP guide in your own words: how each process runs, what maps miss, what to scope and what to measure.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GuideLibrary,
});

/** True when `g` is the branch root, its child, or its grandchild. */
function inBranch(g: Guide, root: string) {
  if (g.slug === root) return true;
  if (g.parent === root) return true;
  const parent = g.parent ? guideBySlug.get(g.parent) : undefined;
  return parent?.parent === root;
}

/** Everything under an area, each topic followed by the topics inside it. */
const inTreeOrder = (slug: string): Guide[] =>
  childrenOf(slug).flatMap((g) => [g, ...inTreeOrder(g.slug)]);

function GuideLibrary() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [q, setQ] = useState(search.q ?? "");

  // A filter change is a navigation, and a navigation scrolls to the top
  // unless told not to. Nobody picking a facet halfway down the tree wants to
  // be sent back to the heading.
  const set = (patch: Partial<GuideSearch>) =>
    navigate({
      search: (prev: GuideSearch) => ({ ...prev, ...patch }),
      replace: true,
      resetScroll: false,
    });

  const toggle = (key: keyof GuideSearch, value: string) =>
    set({ [key]: search[key] === value ? undefined : value });

  // Picks live in the URL while browsing; the basket carries them across a
  // guide page or a bare visit and puts them back here.
  useScopeSync(search.pick, (pick) => set({ pick }));

  // Expansion is independent of filtering: a branch can be opened to look
  // inside without narrowing the results to it.
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [navOpen, setNavOpen] = useState(false);

  const picks = parsePicks(search.pick);
  const pickedSet = useMemo(() => new Set(picks), [picks]);
  const togglePick = (slug: string) =>
    set({
      pick: serialisePicks(
        pickedSet.has(slug) ? picks.filter((item) => item !== slug) : [...picks, slug],
      ),
    });

  const activeModule = search.module ? guideBySlug.get(search.module) : undefined;

  const query = (search.q ?? "").trim();
  const { hits, searching } = useLibrarySearch(query);

  const results = useMemo(() => {
    const kept = guides.filter((g) => {
      if (search.module && !inBranch(g, search.module)) return false;
      if (search.domain && g.domain !== search.domain) return false;
      if (search.stream && !sitsOnStream(g, search.stream)) return false;
      if (search.category && !g.categories.includes(search.category as never)) return false;
      if (search.consideration && !considerationsOf(g.slug).includes(search.consideration as never))
        return false;
      if (search.scope && !g.scope.includes(search.scope as never)) return false;
      // A state narrows to the topics whose rule actually changes at that
      // border, not to everything that applies there.
      if (search.state && !g.jurisdictions.includes(search.state as never)) return false;
      return true;
    });
    if (!query) return kept.map((guide) => ({ guide, hit: null as LibraryHit | null }));
    // The best answer first, and only guides that pass the filters.
    const bySlug = new Map(kept.map((g) => [g.slug, g]));
    return hits.flatMap((hit) => {
      const guide = bySlug.get(hit.slug);
      return guide ? [{ guide, hit: hit as LibraryHit | null }] : [];
    });
  }, [
    query,
    hits,
    search.module,
    search.domain,
    search.stream,
    search.category,
    search.consideration,
    search.scope,
    search.state,
  ]);

  // Narrow the streams to the chosen domain, so the two layers read as a
  // hierarchy rather than as two unrelated filters. A link can ask for a part
  // of a stream, which is offered while it is in use.
  const streamGroups = liveDomains
    .filter((band) => !search.domain || band === search.domain)
    .map((band) => ({
      band: band as string,
      streams: streamsInDomain(band).filter((s) => liveStreams.includes(s)),
    }))
    .filter((group) => group.streams.length > 0);
  if (search.stream && !streamGroups.some((g) => g.streams.includes(search.stream!)))
    streamGroups.unshift({ band: "Showing now", streams: [search.stream] });

  const hasFilter = Boolean(
    search.module ||
    search.domain ||
    search.stream ||
    search.category ||
    search.consideration ||
    search.scope ||
    search.state ||
    search.q,
  );
  /** With nothing asked for, the library reads as a contents page. */
  const shelves = hasFilter
    ? null
    : allBusinessDomains
        .map((band) => ({
          band,
          areas: pillars
            .filter((p) => p.domain === band)
            .map((p) => ({ pillar: p, guides: inTreeOrder(p.slug) })),
        }))
        .filter((s) => s.areas.length > 0);
  const loose = guides.filter((g) => g.domain === null);
  const ask = (words: string) => {
    setQ(words);
    set({ q: words });
  };

  return (
    <SiteShell>
      <PageHead title={activeModule ? activeModule.topic : "How ERP work really runs."}>
        {activeModule?.definition ??
          "Each guide shows how a process runs, what a map of it usually misses, what to put in scope and what to measure. Process guides list the published pages behind them."}
      </PageHead>
      <section className={`${WRAP} pb-12 pt-8 md:pt-10`}>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              set({ q: e.target.value || undefined });
            }}
            aria-label="Search the library"
            placeholder="Ask in your own words"
            className="h-14 w-full rounded-[5px] border border-foreground/30 bg-card pl-12 pr-4 text-[17px] outline-none focus:border-primary focus:ring-2 focus:ring-ring/30"
          />
        </div>
        {!hasFilter && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="text-muted-foreground">Try</span>
            {QUESTIONS.map((words) => (
              <button
                key={words}
                onClick={() => ask(words)}
                className="py-1 text-left underline decoration-primary/50 underline-offset-[3px] transition hover:decoration-primary"
              >
                {words}
              </button>
            ))}
          </div>
        )}

        {!hasFilter && <MyLibrary />}
        {!hasFilter && <NewInLibrary />}

        {picks.length > 0 && (
          <div className="panel sticky top-16 z-30 mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-primary/40 p-3 shadow-lg backdrop-blur">
            <span className="label-xs mr-1">Scope</span>
            {picks.map((slug) => (
              <span
                key={slug}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-0.5 text-xs text-primary-foreground"
              >
                {guideBySlug.get(slug)?.topic ?? slug}
                <button
                  onClick={() => togglePick(slug)}
                  aria-label={`Remove ${guideBySlug.get(slug)?.topic ?? slug} from scope`}
                  className="opacity-70 transition hover:opacity-100"
                >
                  ✕
                </button>
              </span>
            ))}
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Link
                to="/app/scope"
                search={{ pick: search.pick }}
                className="rounded bg-primary px-4 py-2 font-display text-sm font-semibold text-primary-foreground transition hover:brightness-110"
              >
                View scope ({picks.length}) →
              </Link>
              <Link
                to="/app/build"
                search={{ pick: search.pick }}
                className="rounded border border-border px-4 py-2 font-display text-sm font-semibold text-muted-foreground transition hover:border-primary hover:text-foreground"
              >
                Build →
              </Link>
              <button
                onClick={() => set({ pick: undefined })}
                className="text-xs text-muted-foreground underline hover:text-foreground"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16">
          {/* On a phone the tree would push every result below the fold. */}
          <button
            onClick={() => setNavOpen((v) => !v)}
            aria-expanded={navOpen}
            className="flex items-center justify-between rounded border border-border px-3 py-2 text-sm text-muted-foreground transition hover:text-foreground lg:hidden"
          >
            <span>Browse by module, concern or locality</span>
            <ChevronRight className={`size-4 transition-transform ${navOpen ? "rotate-90" : ""}`} />
          </button>
          {/*
            Two trees, kept apart, both with their own expand toggles so a
            branch can be opened to look inside without filtering to it — the
            pattern SAP Help uses, which is what makes a deep tree navigable.

            The ERP is what the system does. Delivery — PMO, programme
            governance, cutover, change adoption — is how a programme is run,
            so it sits with the guidance rather than among the modules.
          */}
          <nav
            className={`space-y-7 ${navOpen ? "" : "hidden lg:block"} lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto`}
          >
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <p className="label-xs">ERP Modules</p>
                <button
                  onClick={() => setOpen(new Set())}
                  className="font-mono text-[0.625rem] text-muted-foreground transition hover:text-foreground"
                >
                  collapse all
                </button>
              </div>
              <ul className="mt-3 space-y-0.5">
                <li>
                  <button
                    onClick={() => set({ module: undefined, domain: undefined })}
                    className={`py-0.5 text-sm transition hover:text-foreground ${
                      search.module || search.domain
                        ? "text-muted-foreground"
                        : "font-semibold text-primary"
                    }`}
                  >
                    All areas
                  </button>
                </li>
                {erpBands().map((band) => (
                  <TreeBranch
                    key={band}
                    id={`band:${band}`}
                    label={band}
                    tone="band"
                    open={open}
                    setOpen={setOpen}
                    active={search.domain === band}
                    onSelect={() => toggle("domain", band)}
                  >
                    {pillars
                      .filter((p) => p.domain === band)
                      .map((m) => (
                        <TreeBranch
                          key={m.slug}
                          id={`module:${m.slug}`}
                          label={m.topic}
                          open={open}
                          setOpen={setOpen}
                          active={search.module === m.slug}
                          onSelect={() => toggle("module", m.slug)}
                        >
                          {childrenOf(m.slug).map((c) => (
                            <TreeLeaf
                              key={c.slug}
                              label={c.topic}
                              active={search.module === c.slug}
                              onSelect={() => toggle("module", c.slug)}
                            />
                          ))}
                        </TreeBranch>
                      ))}
                  </TreeBranch>
                ))}
              </ul>
            </div>

            <div>
              <p className="label-xs">Considerations</p>
              <ul className="mt-3 space-y-0.5">
                <li>
                  <button
                    onClick={() => set({ consideration: undefined, scope: undefined })}
                    className={`py-0.5 text-sm transition hover:text-foreground ${
                      search.consideration ? "text-muted-foreground" : "font-semibold text-primary"
                    }`}
                  >
                    All concerns
                  </button>
                </li>
                {allConsiderations.map((concern) => (
                  <TreeLeaf
                    key={concern}
                    label={concern}
                    size="sm"
                    active={search.consideration === concern}
                    onSelect={() => toggle("consideration", concern)}
                  />
                ))}
              </ul>
            </div>

            <div>
              <p className="label-xs">Locales</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Where the guidance holds. Combines with any concern above.
              </p>
              <ul className="mt-3 space-y-0.5">
                <li>
                  <button
                    onClick={() => set({ scope: undefined, state: undefined })}
                    className={`py-0.5 text-sm transition hover:text-foreground ${
                      search.scope || search.state
                        ? "text-muted-foreground"
                        : "font-semibold text-primary"
                    }`}
                  >
                    Everywhere
                  </button>
                </li>
                {allScopes.map((sc) =>
                  // Local-AU is the only scope with a layer under it: payroll
                  // tax, long service leave and workers compensation are state
                  // obligations, not national ones.
                  sc === "Local-AU" ? (
                    <TreeBranch
                      key={sc}
                      id="scope:Local-AU"
                      label={sc}
                      mono
                      open={open}
                      setOpen={setOpen}
                      active={search.scope === sc && !search.state}
                      onSelect={() =>
                        set({ scope: search.scope === sc ? undefined : sc, state: undefined })
                      }
                    >
                      {allJurisdictions.map((code) => (
                        <TreeLeaf
                          key={code}
                          label={`${code} — ${jurisdictionName[code]}`}
                          size="sm"
                          active={search.state === code}
                          onSelect={() =>
                            set({
                              state: search.state === code ? undefined : code,
                              scope: search.state === code ? search.scope : "Local-AU",
                            })
                          }
                        />
                      ))}
                    </TreeBranch>
                  ) : (
                    <TreeLeaf
                      key={sc}
                      label={sc}
                      mono
                      active={search.scope === sc}
                      onSelect={() => toggle("scope", sc)}
                    />
                  ),
                )}
              </ul>
              <Link
                to="/locales"
                className="mt-2 inline-block text-xs text-primary transition hover:brightness-110"
              >
                What changes state by state →
              </Link>
            </div>

            <div>
              <p className="label-xs">Delivery</p>
              <p className="mt-1 text-xs text-muted-foreground">
                How a programme is run, rather than what the ERP does.
              </p>
              <ul className="mt-3 space-y-0.5">
                {pillars
                  .filter((p) => p.domain === "Delivery")
                  .map((m) => (
                    <TreeBranch
                      key={m.slug}
                      id={`module:${m.slug}`}
                      label={m.topic}
                      open={open}
                      setOpen={setOpen}
                      active={search.module === m.slug}
                      onSelect={() => toggle("module", m.slug)}
                    >
                      {childrenOf(m.slug).map((c) => (
                        <TreeLeaf
                          key={c.slug}
                          label={c.topic}
                          active={search.module === c.slug}
                          onSelect={() => toggle("module", c.slug)}
                        />
                      ))}
                    </TreeBranch>
                  ))}
              </ul>
            </div>
          </nav>

          <div className="min-w-0">
            {/* The flow axis: the nav carries structure, this carries streams. */}
            <div className="grid gap-3 sm:grid-cols-2">
              <Picker
                label="Value stream"
                any="Every value stream"
                value={search.stream}
                onChange={(stream) => set({ stream })}
              >
                {streamGroups.map((group) => (
                  <optgroup key={group.band} label={group.band}>
                    {group.streams.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </Picker>
              <Picker
                label="Kind of guide"
                any="Every kind"
                value={search.category}
                onChange={(category) => set({ category })}
              >
                {allCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Picker>
            </div>

            <div className="mt-6 flex min-h-6 items-center gap-3">
              <p className="label-xs" aria-live="polite">
                {results.length} {results.length === 1 ? "guide" : "guides"}
                {searching ? ", still reading" : ""}
              </p>
              {hasFilter && (
                <button
                  onClick={() => {
                    setQ("");
                    navigate({
                      search: (prev: GuideSearch) => ({ pick: prev.pick }),
                      resetScroll: false,
                    });
                  }}
                  className="text-xs text-muted-foreground underline hover:text-foreground"
                >
                  Clear filters
                </button>
              )}
            </div>

            {shelves ? (
              <div className="pb-6">
                {shelves.map(({ band, areas }) => (
                  <section key={band} className="mt-14 first:mt-6">
                    <h2 className="border-b border-foreground pb-3 text-[26px] font-medium tracking-[-0.026em]">
                      {band}
                    </h2>
                    {areas.map(({ pillar, guides: inside }) => (
                      <Shelf key={pillar.slug} pillar={pillar} guides={inside} />
                    ))}
                  </section>
                ))}
                {loose.length > 0 && (
                  <section className="mt-8">
                    <h2 className="border-b border-foreground pb-3 text-[26px] font-medium tracking-[-0.026em]">
                      About the library
                    </h2>
                    <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                      {loose.map((g) => (
                        <li key={g.slug}>
                          <Link
                            to="/guides/$slug"
                            params={{ slug: g.slug }}
                            className="hover:text-primary"
                          >
                            {g.topic}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            ) : (
              <div className={`mt-3 grid gap-3 pb-6 ${query ? "" : "md:grid-cols-2"}`}>
                {results.map(({ guide, hit }) => (
                  <ResultCard
                    key={guide.slug}
                    guide={guide}
                    hit={hit}
                    picked={pickedSet.has(guide.slug)}
                    onPick={() => togglePick(guide.slug)}
                  />
                ))}
                {results.length === 0 && !searching && (
                  <div className="panel rounded-lg p-5 text-sm md:col-span-2">
                    <p className="font-semibold">No guide covers that yet.</p>
                    <p className="mt-1 text-muted-foreground">
                      Try the name of the process, or{" "}
                      {hits.length > 0 && query ? "clear the filters: " : "browse by area instead."}
                      {hits.length > 0 &&
                        query &&
                        `${hits.length} ${hits.length === 1 ? "guide matches" : "guides match"} outside them.`}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </SiteShell>
  );
}

/** Questions people bring, in the words they use. Each finds its guide. */
const QUESTIONS = [
  "supplier changed their bank details",
  "super due 7 days after payday",
  "month end takes too long",
  "who signs off go-live",
];

function Shelf({ pillar, guides: inside }: { pillar: Guide; guides: Guide[] }) {
  return (
    <div className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-[13rem_minmax(0,1fr)]">
      <div>
        <Link
          to="/guides/$slug"
          params={{ slug: pillar.slug }}
          className="text-[17px] font-medium tracking-[-0.012em] hover:text-primary"
        >
          {pillar.topic}
        </Link>
        {pillar.definition && (
          <p className="mt-1 line-clamp-3 text-[0.8125rem] leading-relaxed text-muted-foreground">
            {pillar.definition}
          </p>
        )}
      </div>
      <ul className="grid content-start gap-x-6 min-[480px]:grid-cols-2">
        {inside.map((g) => (
          <li key={g.slug} className="border-b border-border/70">
            <Link
              to="/guides/$slug"
              params={{ slug: g.slug }}
              className="block py-2.5 text-[15px] transition hover:text-primary"
            >
              {g.topic}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ResultCard({
  guide,
  hit,
  picked,
  onPick,
}: {
  guide: Guide;
  hit: LibraryHit | null;
  picked: boolean;
  onPick: () => void;
}) {
  return (
    <div className="panel rounded-lg p-4 transition hover:border-primary">
      <div className="flex items-start justify-between gap-3">
        <Link to="/guides/$slug" params={{ slug: guide.slug }} className="group min-w-0">
          {guide.parent && (
            <p className="label-xs">{guideBySlug.get(guide.parent)?.topic ?? guide.parent}</p>
          )}
          <h2 className="mt-0.5 font-display text-lg font-semibold group-hover:text-primary">
            {guide.topic}
          </h2>
        </Link>
        <button
          onClick={onPick}
          aria-pressed={picked}
          aria-label={picked ? `Remove ${guide.topic} from scope` : `Add ${guide.topic} to scope`}
          className={`shrink-0 rounded-full border px-3 py-1.5 text-xs transition ${
            picked
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border text-muted-foreground hover:border-primary hover:text-foreground"
          }`}
        >
          {picked ? "In scope ✓" : "+ Scope"}
        </button>
      </div>
      {guide.definition && (
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{guide.definition}</p>
      )}
      {hit?.snippet && hit.heading && (
        <Link
          to="/guides/$slug"
          params={{ slug: guide.slug }}
          hash={anchorOf(hit.heading)}
          className="mt-3 block border-l-2 border-primary/60 pl-3 text-sm leading-relaxed transition hover:border-primary"
        >
          {hit.snippet}
          <span className="mt-0.5 block text-xs text-muted-foreground">In “{hit.heading}”</span>
        </Link>
      )}
    </div>
  );
}

/** A branch with a chevron toggle: open it, or select it, independently. */
function TreeBranch({
  id,
  label,
  tone = "item",
  mono = false,
  open,
  setOpen,
  active,
  onSelect,
  children,
}: {
  id: string;
  label: string;
  tone?: "band" | "item";
  /** Matches TreeLeaf, so a branch can sit in a monospaced list. */
  mono?: boolean;
  open: Set<string>;
  setOpen: (next: Set<string>) => void;
  active: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  const kids = React.Children.toArray(children).filter(Boolean);
  const isOpen = open.has(id);
  const toggleOpen = () => {
    const next = new Set(open);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setOpen(next);
  };

  return (
    <li>
      <div className="flex items-center gap-1">
        {kids.length > 0 ? (
          <button
            onClick={toggleOpen}
            aria-expanded={isOpen}
            aria-label={`${isOpen ? "Collapse" : "Expand"} ${label}`}
            className="flex size-4 shrink-0 items-center justify-center text-muted-foreground transition hover:text-foreground"
          >
            <ChevronRight className={`size-3 transition-transform ${isOpen ? "rotate-90" : ""}`} />
          </button>
        ) : (
          <span className="size-4 shrink-0" />
        )}
        <button
          onClick={onSelect}
          className={`py-0.5 text-left transition hover:text-foreground ${
            tone === "band" ? "font-display text-sm" : mono ? "font-mono text-xs" : "text-sm"
          } ${active ? "font-semibold text-primary" : tone === "band" ? "text-foreground" : "text-muted-foreground"}`}
        >
          {label}
        </button>
      </div>
      {isOpen && kids.length > 0 && (
        <ul className="ml-2 mt-0.5 space-y-0.5 border-l border-border pl-3">{kids}</ul>
      )}
    </li>
  );
}

function TreeLeaf({
  label,
  active,
  onSelect,
  mono = false,
  size = "xs",
}: {
  label: string;
  active: boolean;
  onSelect: () => void;
  mono?: boolean;
  size?: "xs" | "sm";
}) {
  return (
    <li className="flex items-center gap-1">
      <span className="size-4 shrink-0" />
      <button
        onClick={onSelect}
        className={`py-0.5 text-left transition hover:text-foreground ${
          mono ? "font-mono text-[0.7rem] uppercase" : size === "sm" ? "text-sm" : "text-xs"
        } ${active ? "font-semibold text-primary" : "text-muted-foreground"}`}
      >
        {label}
      </button>
    </li>
  );
}

function Picker({
  label,
  any,
  value,
  onChange,
  children,
}: {
  label: string;
  any: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="min-w-0">
      <span className="label-xs">{label}</span>
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || undefined)}
        className={`mt-1 block h-11 w-full min-w-0 rounded border bg-card px-3 text-sm outline-none focus:border-primary ${
          value ? "border-primary font-semibold" : "border-input"
        }`}
      >
        <option value="">{any}</option>
        {children}
      </select>
    </label>
  );
}
