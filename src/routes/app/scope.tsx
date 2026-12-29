import { createFileRoute, Link } from "@tanstack/react-router";

import { MapsScope } from "@/components/MapsScope";
import { ScopeStatement } from "@/components/ScopeStatement";
import { SiteShell } from "@/components/SiteShell";
import { guideBySlug } from "@/content/guides";
import { moduleLabel } from "@/content/labels";
import { programmes } from "@/content/programmes";
import { computeScope, parsePicks, serialisePicks } from "@/content/scope";
import type { DataFlow } from "@/content/integrations";
import { ScopeSaveStatus } from "@/components/ScopeSaveStatus";
import { useProgrammeScenario } from "@/hooks/use-programme-scenario";
import { useScopeSync } from "@/hooks/use-scope";
import { useSession } from "@/lib/import/session";

type ScopeSearch = {
  scenario?: string | undefined;
  pick?: string | undefined;
  /** Selected module on the maps-driven Scope web. */
  mod?: string | undefined;
  /** Peek open on that module: its scope lines, or the maps that pull it in. */
  peek?: "lines" | "maps" | undefined;
  /** Focus a scope line from programme search. */
  line?: string | undefined;
  /** "fit" opens fit and gap; otherwise the scope statement. */
  view?: "fit" | undefined;
};

export const Route = createFileRoute("/app/scope")({
  validateSearch: (search: Record<string, unknown>): ScopeSearch => {
    const scenario =
      typeof search["scenario"] === "string" && search["scenario"].trim()
        ? search["scenario"].trim()
        : undefined;
    const pick = typeof search["pick"] === "string" && search["pick"] ? search["pick"] : undefined;
    const mod = typeof search["mod"] === "string" && search["mod"] ? search["mod"] : undefined;
    const peekRaw = search["peek"];
    const peek = peekRaw === "lines" || peekRaw === "maps" ? peekRaw : undefined;
    const line = typeof search["line"] === "string" && search["line"] ? search["line"] : undefined;
    const view = search["view"] === "fit" ? ("fit" as const) : undefined;
    return {
      ...(view ? { view } : {}),
      ...(scenario ? { scenario } : {}),
      ...(pick ? { pick } : {}),
      ...(mod ? { mod } : {}),
      ...(peek ? { peek } : {}),
      ...(line ? { line } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "Your scope — EZRP" },
      {
        name: "description",
        content:
          "Pick the areas you intend to change and see the end-to-end that implies: the value streams they sit on, the modules they drag in, and the concerns they raise.",
      },
      { property: "og:title", content: "Your scope — EZRP" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        property: "og:description",
        content:
          "Pick the areas you intend to change and see the end-to-end that implies: the value streams they sit on, the modules they drag in, and the concerns they raise.",
      },
    ],
  }),
  component: ScopePage,
});

/**
 * With maps in this tab, scope comes from them: the scope statement first
 * (what Scope produces and what's in and out), fit and gap at ?view=fit.
 * Otherwise scope comes from library picks.
 */
function ScopePage() {
  const search = Route.useSearch();
  useProgrammeScenario(search.scenario);
  const s = useSession();
  if (!search.pick && s.runs.some((r) => r.status === "done"))
    return (
      <SiteShell wide>
        <div className="ezrp-stream w-full max-w-none px-4 py-4 md:px-6">
          {search.view === "fit" || search.mod || search.peek || search.line ? (
            <MapsScope />
          ) : (
            <ScopeStatement />
          )}
        </div>
      </SiteShell>
    );
  return <LibraryScopePage />;
}

function LibraryScopePage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const picks = parsePicks(search.pick);
  const scope = computeScope(picks);

  // The URL is the scope; the basket remembers it between pages and puts it
  // back when this page is opened bare.
  useScopeSync(search.pick, (pick) => navigate({ search: { pick }, replace: true }));

  // Dropping a pick rewrites the URL; without resetScroll the page jumps to
  // the top, which is the last thing you want when you are comparing sections.
  const write = (next: string[]) =>
    navigate({ search: { pick: serialisePicks(next) }, replace: true, resetScroll: false });
  const drop = (slug: string) => write(picks.filter((item) => item !== slug));
  /** Promote an implied topic to an explicit pick — "yes, we are changing that". */
  const add = (slug: string) => write([...picks, slug]);

  /** Which recipe this scope started from, when the picks still match one. */
  const recipe = programmes.find(
    (programme) =>
      programme.picks.length === picks.length &&
      programme.picks.every((slug) => picks.includes(slug)),
  );

  if (picks.length === 0) {
    return (
      <SiteShell>
        <section className="mx-auto max-w-3xl px-5 pt-12 pb-6">
          <p className="label-xs">Scope</p>
          <h1 className="mt-3 text-3xl font-bold md:text-4xl">Nothing picked yet</h1>
          <p className="mt-4 text-base text-muted-foreground">
            Choose the areas you intend to change and this page works out the rest — the value
            streams they sit on, the modules the work actually happens in, and the concerns that
            come with them.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link
              to="/guides"
              className="rounded bg-primary px-4 py-2 font-display text-sm font-semibold text-primary-foreground transition hover:brightness-110"
            >
              Browse the library
            </Link>
            <Link
              to="/start"
              className="rounded border border-border px-4 py-2 font-display text-sm font-semibold text-muted-foreground transition hover:border-primary hover:text-foreground"
            >
              Answer four questions first
            </Link>
          </div>

          {/* A recipe is a starting point, not an answer. Take one and change it. */}
          <section className="mt-10">
            <p className="label-xs">Or start from a recipe</p>
            <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
              A worked scope for a common shape of programme. Take it, then add and drop areas until
              it matches what you are actually changing — the whole point is that you remix it.
            </p>
            <div className="mt-3 space-y-2">
              {programmes.map((programme) => (
                <Link
                  key={programme.slug}
                  to="/app/scope"
                  search={{ pick: serialisePicks(programme.picks) }}
                  className="panel block rounded-lg p-4 transition hover:border-primary"
                >
                  <h2 className="font-display text-base font-semibold">{programme.name}</h2>
                  <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                    {programme.summary}
                  </p>
                  <p className="mt-2 font-mono text-xs text-muted-foreground">
                    {programme.picks.length} areas · start here and change it
                  </p>
                </Link>
              ))}
            </div>
          </section>
        </section>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <section className="mx-auto max-w-4xl px-5 pt-12 pb-6">
        <p className="label-xs">Scope</p>
        <h1 className="mt-3 text-3xl font-bold md:text-4xl">
          {scope.picked.length} {scope.picked.length === 1 ? "area" : "areas"} implies{" "}
          {scope.topics.length} topics across {scope.modules.length}{" "}
          {scope.modules.length === 1 ? "module" : "modules"}
        </h1>

        {recipe && (
          <p className="mt-3 text-sm text-muted-foreground">
            Started from the <strong className="text-foreground">{recipe.name}</strong> recipe —{" "}
            <Link
              to="/app/build/template/$slug"
              params={{ slug: recipe.slug }}
              className="text-primary hover:underline"
            >
              see the full worked plan
            </Link>
            . Add or drop anything below; it is a starting point, not an answer.
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          {scope.picked.map((guide) => (
            <span
              key={guide.slug}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground"
            >
              {guide.topic}
              <button
                onClick={() => drop(guide.slug)}
                aria-label={`Remove ${guide.topic} from scope`}
                className="opacity-70 transition hover:opacity-100"
              >
                ✕
              </button>
            </span>
          ))}
        </div>

        {/* The two things to do with a scope, where they can be seen. */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link
            to="/app/build"
            search={{ pick: search.pick }}
            className="rounded bg-primary px-4 py-2 font-display text-sm font-semibold text-primary-foreground transition hover:brightness-110"
          >
            Build from this scope →
          </Link>
          <Link
            to="/guides"
            search={{ pick: search.pick }}
            className="rounded border border-border px-4 py-2 font-display text-sm font-semibold text-muted-foreground transition hover:border-primary hover:text-foreground"
          >
            + Add more areas
          </Link>
        </div>
        <div className="mt-3">
          <ScopeSaveStatus />
        </div>

        {scope.unknown.length > 0 && (
          <p className="mt-3 text-xs text-muted-foreground">
            Not in the library: {scope.unknown.join(", ")}
          </p>
        )}

        {/* The finding that matters most, stated first. */}
        {scope.draggedIn.length > 0 && (
          <section className="panel mt-8 rounded-lg border-l-2 border-primary p-5">
            <p className="label-xs">You did not pick these</p>
            <h2 className="mt-2 text-xl font-semibold">
              {scope.draggedIn.map(moduleLabel).join(", ")}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Your streams cross into{" "}
              {scope.draggedIn.length === 1 ? "this module" : "these modules"}, so the work happens
              there too. That is the part most scoping exercises miss.
            </p>
          </section>
        )}

        <section className="mt-8">
          <p className="label-xs">The end-to-end</p>
          <div className="mt-3 space-y-3">
            {scope.topStreams.map((stream) => {
              const subs = scope.streams.filter((item) => item.parent === stream.slug);
              return (
                <div key={stream.slug} className="panel rounded-lg p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold">{stream.name}</h3>
                    <p className="font-mono text-xs text-muted-foreground">
                      {stream.modules.map(moduleLabel).join("  →  ")}
                    </p>
                  </div>
                  {subs.length > 0 && (
                    <ol className="mt-3 space-y-1.5">
                      {subs.map((sub, index) => (
                        <li key={sub.slug} className="flex gap-3 text-sm">
                          <span className="font-mono text-xs text-primary">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="text-muted-foreground">
                            {sub.name}
                            {scope.impliedStreams.some((item) => item.slug === sub.slug) && (
                              <em className="ml-2 not-italic text-primary">implied</em>
                            )}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {(scope.flows.external.length > 0 || scope.flows.straddling.length > 0) && (
          <section className="mt-8">
            <p className="label-xs">Data in and out</p>
            <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
              What actually crosses the boundary, which way, how often, and what it costs when it
              stops.
            </p>

            {scope.flows.straddling.length > 0 && (
              <div className="mt-3">
                <p className="font-mono text-xs text-primary">Crosses your scope boundary</p>
                <div className="mt-2 space-y-2">
                  {scope.flows.straddling.map((flow, index) => (
                    <FlowRow key={`s${index}`} flow={flow} highlight />
                  ))}
                </div>
              </div>
            )}

            {scope.flows.external.length > 0 && (
              <div className="mt-4">
                <p className="font-mono text-xs text-muted-foreground">
                  Interfaces outside the ERP
                </p>
                <div className="mt-2 space-y-2">
                  {scope.flows.external.map((flow, index) => (
                    <FlowRow key={`e${index}`} flow={flow} />
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {scope.integrations.length > 0 && (
          <section className="mt-8">
            <p className="label-xs">Integration points</p>
            <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
              Every module boundary a stream crosses is an interface. The ones marked straddle your
              scope — you are changing one side and not the other, which is the interface most often
              missed at scoping and found during testing.
            </p>
            <div className="mt-3 space-y-2">
              {scope.integrations.map((point, index) => (
                <div
                  key={`${point.stream.slug}-${index}`}
                  className={`panel rounded-lg p-3 ${point.straddles ? "border-l-2 border-primary" : ""}`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-mono text-xs">
                      <span className="text-foreground">{moduleLabel(point.from)}</span>
                      <span className="mx-2 text-primary">→</span>
                      <span className="text-foreground">{moduleLabel(point.to)}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">{point.stream.name}</p>
                  </div>
                  {point.straddles && (
                    <p className="mt-1 text-xs text-primary">
                      One side of this is outside your scope
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {scope.phases.length > 0 && (
          <section className="mt-8">
            <p className="label-xs">The order to do it in</p>
            <div className="mt-3 space-y-3">
              {scope.phases.map((phase, index) => (
                <div key={index} className="panel rounded-lg p-4">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs text-primary">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <p className="font-display text-base font-semibold">
                        {phase.map((sub) => sub.name).join(", ")}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {index === 0
                          ? "Nothing in scope blocks these — they can start together."
                          : "Unblocked once the phase above is standing."}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 max-w-2xl text-xs text-muted-foreground">
              Sequence is a delivery judgement rather than a fact about the taxonomy. These are
              proposals from common tier-1 ordering —{" "}
              <a
                href="https://github.com/trevbuilds/ezrp.io/discussions"
                target="_blank"
                rel="noreferrer"
                className="text-primary hover:underline"
              >
                argue with them
              </a>
              .
            </p>
          </section>
        )}

        {scope.prerequisites.length > 0 && (
          <section className="panel mt-8 rounded-lg p-5">
            <p className="label-xs">Assumed already in place</p>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              This scope depends on{" "}
              <strong className="text-foreground">
                {scope.prerequisites.map((sub) => sub.name).join(", ")}
              </strong>{" "}
              without including {scope.prerequisites.length === 1 ? "it" : "them"}. Fine if
              {scope.prerequisites.length === 1 ? " it is" : " they are"} already standing and
              staying as {scope.prerequisites.length === 1 ? "it is" : "they are"} — a gap in the
              plan otherwise.
            </p>
          </section>
        )}

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <section className="panel rounded-lg p-4">
            <p className="label-xs">Concerns raised</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {scope.considerations.map((item) => (
                <Link
                  key={item}
                  to="/guides"
                  search={{ q: item }}
                  className="rounded-full border border-primary px-2 py-0.5 text-xs text-primary transition hover:brightness-110"
                >
                  {item}
                </Link>
              ))}
            </div>
          </section>

          <section className="panel rounded-lg p-4">
            <p className="label-xs">Australian obligations in scope</p>
            {scope.localAu.length > 0 ? (
              <ul className="mt-3 space-y-1.5">
                {scope.localAu.map((guide) => (
                  <li key={guide.slug} className="text-sm">
                    <Link
                      to="/guides/$slug"
                      params={{ slug: guide.slug }}
                      className="text-muted-foreground transition hover:text-foreground"
                    >
                      {guide.topic}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Nothing AU-specific in this scope.
              </p>
            )}
          </section>
        </div>

        <section className="mt-8">
          <p className="label-xs">Everything in scope — {scope.topics.length} topics</p>
          <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
            The ones you chose, and the ones they brought with them. An implied topic cannot be
            dropped on its own — it is here because of a pick, and the pick is named.
          </p>

          <div className="mt-4">
            <p className="font-mono text-xs text-primary">
              You picked these — {scope.picked.length}
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {scope.picked.map((guide) => (
                <div
                  key={guide.slug}
                  className="panel rounded border-l-2 border-primary p-3 text-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to="/guides/$slug"
                      params={{ slug: guide.slug }}
                      className="font-semibold transition hover:text-primary"
                    >
                      {guide.topic}
                    </Link>
                    <button
                      onClick={() => drop(guide.slug)}
                      className="shrink-0 font-mono text-[0.65rem] uppercase text-muted-foreground transition hover:text-foreground"
                    >
                      descope
                    </button>
                  </div>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {guide.level ?? "Topic"} · {guide.module ? moduleLabel(guide.module) : "—"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {scope.implied.length > 0 && (
            <div className="mt-6">
              <p className="font-mono text-xs text-muted-foreground">
                Came with them — {scope.implied.length} you did not pick
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {scope.implied.map((guide) => {
                  const because = scope.impliedBy[guide.slug] ?? [];
                  return (
                    <div
                      key={guide.slug}
                      className="rounded border border-dashed border-border p-3 text-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to="/guides/$slug"
                          params={{ slug: guide.slug }}
                          className="text-muted-foreground transition hover:text-foreground"
                        >
                          {guide.topic}
                        </Link>
                        <button
                          onClick={() => add(guide.slug)}
                          className="shrink-0 font-mono text-[0.65rem] uppercase text-primary transition hover:brightness-110"
                        >
                          + scope it
                        </button>
                      </div>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {guide.level ?? "Topic"} · {guide.module ? moduleLabel(guide.module) : "—"}
                      </span>
                      {because.length > 0 && (
                        <span className="mt-1 block text-xs text-muted-foreground">
                          here because of{" "}
                          {because.map((slug) => guideBySlug.get(slug)?.topic ?? slug).join(", ")}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to="/guides"
              search={{ pick: search.pick }}
              className="rounded border border-border px-3 py-1.5 font-display text-xs font-semibold text-muted-foreground transition hover:border-primary hover:text-foreground"
            >
              Scope more from the library →
            </Link>
            <Link
              to="/start"
              className="rounded border border-border px-3 py-1.5 font-display text-xs font-semibold text-muted-foreground transition hover:border-primary hover:text-foreground"
            >
              Change the context
            </Link>
          </div>
        </section>

        <section className="panel mt-8 rounded-lg border-l-2 border-primary p-5">
          <p className="label-xs">Next</p>
          <h2 className="mt-2 text-xl font-semibold">This is a diagnosis, not a plan</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Build takes the same scope and turns it into the documents somebody has to write — the
            investment brief, the business case, the plans — starting with what each one needs as an
            input before its headings can be answered honestly.
          </p>
          <Link
            to="/app/build"
            search={{ pick: search.pick }}
            className="mt-3 inline-block rounded bg-primary px-3 py-1.5 font-display text-xs font-semibold text-primary-foreground transition hover:brightness-110"
          >
            Build it →
          </Link>
        </section>

        <section className="panel mt-4 rounded-lg p-5">
          <p className="label-xs">Share this scope</p>
          <p className="mt-2 text-sm text-muted-foreground">
            The scope is in the address bar. Send the link and the other person sees the same
            picture.
          </p>
        </section>
      </section>
    </SiteShell>
  );
}

/** One data flow: what moves, which way, how often, and the cost of losing it. */
function FlowRow({ flow, highlight = false }: { flow: DataFlow; highlight?: boolean }) {
  const other = guideBySlug.get(flow.counterpart)?.topic ?? flow.counterpart;
  const owner = guideBySlug.get(flow.topic)?.topic ?? flow.topic;
  return (
    <div className={`panel rounded-lg p-3 ${highlight ? "border-l-2 border-primary" : ""}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm">
          <span className="font-semibold">{flow.payload}</span>
          <span className="mx-2 font-mono text-xs text-primary">
            {flow.direction === "in" ? "←" : "→"}
          </span>
          <span className="text-muted-foreground">{other}</span>
        </p>
        <p className="font-mono text-[0.65rem] uppercase text-muted-foreground">{flow.cadence}</p>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        <span className="text-foreground">{owner}</span> · without it: {flow.breaks}
      </p>
    </div>
  );
}

/** Kept out of the component so the empty state can use it too. */
export const scopeHasTopic = (pick: string | undefined, slug: string) =>
  parsePicks(pick).includes(slug) && Boolean(guideBySlug.get(slug));
