import { Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Circle, CircleAlert, FileText, Lock } from "lucide-react";
import { useEffect, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { exportStem } from "@/lib/xlsx-write";
import { AiWorking, GenerateCard } from "@/components/AiWorking";
import { ChangeBar } from "@/components/ChangeControl";
import { ErrorNote, NextBanner, PageHead } from "@/components/delivery";
import { PublishToConfluenceButton } from "@/components/PublishToConfluence";
import { ScopeTabs } from "@/components/ScopeTabs";
import { baselineOf } from "@/lib/import/change";
import { useLens } from "@/lib/import/lens";
import {
  CONSTRAINT_FIELDS,
  fitLabel,
  FITS,
  inputsNow,
  integrationOpen,
  startScope,
  valueStreams,
  type Fit,
  designDecisions,
} from "@/lib/import/phase2";
import { futureInputsNow, futureMaps } from "@/lib/import/future-map";
import { openQuestionsOn } from "@/lib/import/process-map";
import { byCategory } from "@/lib/import/question-groups";
import { included, requirements, weightsSet } from "@/lib/import/selection";
import { getSession, useSession } from "@/lib/import/session";
import { isStale, stopGenerating, type Kept } from "@/lib/import/versions";

/**
 * The Scope step's front page: what Scope produces, each deliverable's state,
 * and the scope statement itself (in, out, open decisions, assumptions),
 * which is what a steering committee signs off and baselines.
 */

const FIT_COLOUR: Record<Fit, string> = {
  standard: "#1f7a45",
  configure: "#645185",
  gap: "#c03865",
  validate: "#fe8ca8",
};

type State = "none" | "working" | "ready" | "stale" | "baselined";
const STATE: Record<State, { label: string; cls: string; icon: ReactNode }> = {
  none: {
    label: "Not made yet",
    cls: "bg-[#eef1ef] text-[#6b6b6b]",
    icon: <Circle className="size-3.5" aria-hidden />,
  },
  working: {
    label: "Working",
    cls: "bg-[#f0e9ff] text-[#645185]",
    icon: <Circle className="size-3.5 animate-pulse" aria-hidden />,
  },
  ready: {
    label: "Ready",
    cls: "bg-[#e7f6ec] text-[#1f7a45]",
    icon: <CheckCircle2 className="size-3.5" aria-hidden />,
  },
  stale: {
    label: "Out of date",
    cls: "bg-[oklch(0.94_0.07_85)] text-[oklch(0.42_0.1_5)]",
    icon: <CircleAlert className="size-3.5" aria-hidden />,
  },
  baselined: {
    label: "Baselined",
    cls: "bg-[#1f7a45] text-white",
    icon: <Lock className="size-3.5" aria-hidden />,
  },
};

function stateOf(p: Kept<unknown> | undefined, now: () => string): State {
  if (!p) return "none";
  if (p.status === "working") return "working";
  if (!p.data || p.status !== "done") return "none";
  return isStale(p, now()) ? "stale" : "ready";
}

type Deliverable = {
  name: string;
  what: string;
  who: string;
  state: State;
  count: string;
  to: "/app/scope" | "/app/gotchas" | "/app/design" | "/app/select" | "/app/changes";
  search?: { view: "fit" } | { tab: "fs" };
  hash?: string;
};

export function ScopeStatement() {
  const s = useSession();
  const done = s.runs.filter((r) => r.status === "done");
  const scope = s.scope.data;
  const working = s.scope.status === "working";

  // Scope is the first thing this step makes, so it starts here as it does on Fit and gap.
  useEffect(() => {
    const cur = getSession();
    if (
      cur.scope.status === "idle" &&
      !cur.scope.stopped &&
      cur.runs.some((r) => r.status === "done")
    )
      void startScope();
  }, []);

  // The Areas filter slices the statement like every other Scope tab.
  const lens = useLens();
  // A module left out on Fit and gap is out of scope here, not in it.
  const out = new Set(s.modulesOut ?? []);
  const lines = (scope?.lines ?? []).filter(
    (l) => l?.id && l.text && l.module && !out.has(l.module) && lens.inLens(l.map),
  );
  const modules = (scope?.modules ?? []).filter(
    (m) => m?.id && m.name && !out.has(m.id) && (lens.all || lines.some((l) => l.module === m.id)),
  );
  const modulesOut = (scope?.modules ?? []).filter((m) => m?.id && m.name && out.has(m.id));
  const outside = (scope?.outside ?? []).filter((o) => o?.name);
  const gotchas = (s.gotchas.data?.gotchas ?? []).filter((g) => g?.id);
  const carried = gotchas.filter((g) => !s.leftOut.includes(g.id));
  const leftOut = gotchas.filter((g) => s.leftOut.includes(g.id));
  const streams = valueStreams(s.runs);
  const bps = streams.filter((v) => s.blueprints[v]?.data && s.blueprints[v]?.status === "done");
  const bpStale = streams.some(
    (v) => stateOf(s.blueprints[v], () => inputsNow("blueprint", v)) === "stale",
  );
  const futures = futureMaps(s);
  const futureStale = futures.some(
    ({ run }) => stateOf(s.futures[run.id], () => futureInputsNow(run.id) ?? "") === "stale",
  );
  const ints = (s.connects.data?.integrations ?? []).filter((i) => i?.id);
  const systems = (s.connects.data?.systems ?? []).filter((x) => x?.name);
  const base = baselineOf(s, "scope");
  const gaps = lines.filter((l) => l.fit === "gap").length;
  const scopeState = stateOf(s.scope, () => inputsNow("scope"));

  const deliverables: Deliverable[] = [
    {
      name: "Scope statement",
      what: "What's in and out, module by module, with the open decisions and assumptions.",
      who: "Signed off by the sponsor or steering committee",
      state: base ? "baselined" : scopeState,
      count: scope ? `${modules.length} modules · ${outside.length} outside` : "",
      to: "/app/scope",
      hash: "statement",
    },
    {
      name: "Fit-gap register",
      what: "Every scope line, the step it comes from, and how well a standard ERP fits it.",
      who: "For vendor demos and the partner's own fit-gap",
      state: scopeState,
      count: scope ? `${lines.length} lines · ${gaps} gap${gaps === 1 ? "" : "s"}` : "",
      to: "/app/scope",
      search: { view: "fit" },
    },
    {
      name: "Gotchas and vendor questions",
      what: "What usually trips teams up on your steps, and what to ask before you commit.",
      who: "For vendor selection and design workshops",
      state: stateOf(s.gotchas, () => inputsNow("gotchas")),
      count: s.gotchas.data ? `${carried.length} carried · ${leftOut.length} left out` : "",
      to: "/app/gotchas",
    },
    {
      name: "Future state maps",
      what: "Each process as it could run, beside how it runs today, with what changes and what to decide.",
      who: "For process owners and the people in each lane",
      state: futures.length === 0 ? "none" : futureStale ? "stale" : "ready",
      count: `${futures.length} of ${s.runs.filter((r) => r.status === "done").length} processes`,
      to: "/app/design",
      search: { tab: "fs" },
    },
    {
      name: "Service blueprints",
      what: "Future state per value stream: what people do, what happens behind it, the system.",
      who: "For future-state design workshops",
      state: bps.length === 0 ? "none" : bpStale ? "stale" : "ready",
      count: streams.length ? `${bps.length} of ${streams.length} value streams` : "",
      to: "/app/design",
      hash: "bp",
    },
    {
      name: "Context diagram",
      what: "The new ERP and every system around it, with what happens to each one.",
      who: "For the solution architect and enterprise architecture",
      state: stateOf(s.connects, () => inputsNow("connects")),
      count: s.connects.data ? `${systems.length} systems` : "",
      to: "/app/design",
      hash: "ctx",
    },
    {
      name: "Integration register",
      what: "One row per hand-off between systems: what moves, the pattern, the decision.",
      who: "For integration design and the test plan",
      state: stateOf(s.connects, () => inputsNow("connects")),
      count: s.connects.data
        ? `${ints.length} integrations · ${ints.filter(integrationOpen).length} to decide`
        : "",
      to: "/app/design",
      hash: "ig",
    },
    {
      name: "Selection pack",
      what: "Requirements, weighted criteria, a request for proposal, demo scripts and blank scoring sheets.",
      who: "For the evaluation panel and the suppliers it invites",
      state: scopeState,
      count: scope
        ? `${included(requirements(s)).length} requirements${weightsSet(s) ? "" : " · weights to set"}`
        : "",
      to: "/app/select",
    },
  ];
  const readyCount = deliverables.filter((d) => d.state !== "none" && d.state !== "working").length;

  // Decisions to settle before the scope is signed off.
  const undecided = outside.filter((o) => o.kind === "undecided");
  const intDecisions = ints.filter(integrationOpen);
  const decideFirst = gotchas.filter((g) => g.kind === "decide" && !s.leftOut.includes(g.id));
  const toDesign = designDecisions(s).length;
  const asks = openQuestionsOn(s.runs.filter((r) => r.status === "done"));
  const vendor =
    s.intake.vendor && !/not chosen|another/i.test(s.intake.vendor) ? s.intake.vendor : "";
  const constraints = CONSTRAINT_FIELDS.filter((f) => s.constraints?.[f.key]?.trim());

  return (
    <div className="space-y-6">
      <PageHead
        eyebrow="Scope"
        title={scope?.title ? `Scope statement: ${scope.title}` : "Scope statement"}
        actions={
          scope &&
          !working && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  const [{ scopeDoc }, { downloadDocx }] = await Promise.all([
                    import("@/lib/import/scope-doc"),
                    import("@/lib/docx-write"),
                  ]);
                  const doc = scopeDoc(getSession());
                  if (doc)
                    downloadDocx(
                      `${exportStem(s.intake.organisation || "", "scope-statement")}.docx`,
                      doc,
                    );
                }}
              >
                <FileText /> Scope statement (Word)
              </Button>
              <PublishToConfluenceButton />
            </>
          )
        }
        sub={`Scope produces ${deliverables.length} deliverables from your ${done.length} map${done.length === 1 ? "" : "s"}. ${readyCount} of ${deliverables.length} ready.`}
      />

      <ScopeTabs on="statement" />

      <ChangeBar area="scope" />

      {s.scope.status === "error" && (
        <ErrorNote
          text={s.scope.error ?? "Couldn't work out the scope."}
          onRetry={() => void startScope()}
        />
      )}
      {working && (
        <AiWorking
          text="Reading your maps and working out what they pull into scope…"
          phase={s.scope}
          onStop={() => stopGenerating("scope")}
          reads={`${done.length} maps`}
        />
      )}
      {s.scope.status === "idle" && s.scope.stopped && (
        <GenerateCard what="the scope" onGenerate={() => void startScope()} />
      )}

      <section aria-labelledby="produces">
        <h2 id="produces" className="font-display text-xl font-bold">
          What Scope produces
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {deliverables.map((d) => (
            <Link
              key={d.name}
              to={d.to}
              {...(d.search ? { search: d.search } : {})}
              {...(d.hash ? { hash: d.hash } : {})}
              className="group flex flex-col rounded-xl border border-border bg-white p-4 text-[#1a1a1a] transition hover:border-primary"
            >
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">{d.name}</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-medium ${STATE[d.state].cls}`}
                >
                  {STATE[d.state].icon}
                  {STATE[d.state].label}
                </span>
              </span>
              <span className="mt-1 text-sm text-[#4a4a4a]">{d.what}</span>
              <span className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3 text-xs text-muted-foreground">
                <span>{d.who}</span>
                <span className="font-mono text-foreground">
                  {d.count || (
                    <span className="inline-flex items-center gap-1 text-primary">
                      Open <ArrowRight className="size-3" />
                    </span>
                  )}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {scope && (
        <div
          id="statement"
          className="grid scroll-mt-48 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
        >
          <section className="rounded-xl border border-border bg-white p-5 text-[#1a1a1a]">
            <h2 className="text-lg font-semibold">In scope</h2>
            <p className="text-sm text-muted-foreground">
              {streams.length} value stream{streams.length === 1 ? "" : "s"} ({streams.join(", ")}
              ), {done.length} process{done.length === 1 ? "" : "es"} mapped, {lines.length} scope
              lines.
            </p>
            <ul className="mt-3 divide-y divide-[#eef1ef]">
              {modules.map((m) => {
                const ls = lines.filter((l) => l.module === m.id);
                return (
                  <li
                    key={m.id}
                    className="grid grid-cols-1 gap-2 py-2.5 sm:grid-cols-[minmax(0,1fr)_10rem] sm:items-center"
                  >
                    <span className="min-w-0">
                      <span className="block font-medium">{m.name}</span>
                      <span className="text-xs text-muted-foreground">{m.why}</span>
                    </span>
                    <span>
                      <span className="flex h-1.5 overflow-hidden rounded-full bg-[#e4e9e6]">
                        {FITS.map((f) => {
                          const n = ls.filter((l) => l.fit === f).length;
                          return (
                            <span
                              key={f}
                              title={`${n} ${fitLabel[f].toLowerCase()}`}
                              style={{
                                width: `${ls.length ? (100 * n) / ls.length : 0}%`,
                                background: FIT_COLOUR[f],
                              }}
                            />
                          );
                        })}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {ls.length} line{ls.length === 1 ? "" : "s"}
                        {ls.some((l) => l.fit === "gap")
                          ? ` · ${ls.filter((l) => l.fit === "gap").length} gap`
                          : ""}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          <div className="space-y-4">
            <section className="rounded-xl border border-border bg-white p-5 text-[#1a1a1a]">
              <h2 className="text-lg font-semibold">Out of scope</h2>
              {outside.filter((o) => o.kind === "stays").length === 0 &&
              modulesOut.length === 0 &&
              leftOut.length === 0 ? (
                <p className="mt-1 text-sm text-muted-foreground">
                  Nothing named as out of scope yet. Saying what isn&rsquo;t changing matters as
                  much as what is.
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-sm">
                  {modulesOut.map((m) => (
                    <li key={m.id}>
                      <b>{m.name}</b>:{" "}
                      <span className="text-muted-foreground">
                        left out of this programme on Fit and gap.
                      </span>
                    </li>
                  ))}
                  {outside
                    .filter((o) => o.kind === "stays")
                    .map((o) => (
                      <li key={o.name}>
                        <b>{o.name}</b>: <span className="text-muted-foreground">{o.note}</span>
                      </li>
                    ))}
                  {leftOut.map((g) => (
                    <li key={g.id} className="text-muted-foreground">
                      Gotcha left out of the plan: {g.title}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-border bg-white p-5 text-[#1a1a1a]">
              <h2 className="text-lg font-semibold">To settle before sign-off</h2>
              <ul className="mt-2 space-y-1.5 text-sm">
                {undecided.map((o) => (
                  <li key={o.name}>
                    <b>In or out: {o.name}</b>.{" "}
                    <span className="text-muted-foreground">{o.note}</span>
                  </li>
                ))}
                <Settle
                  n={decideFirst.length}
                  to="/app/gotchas"
                  text="gotcha to decide before design"
                  many="gotchas to decide before design"
                />
                <Settle
                  n={intDecisions.length}
                  to="/app/design"
                  hash="ig"
                  text="integration decision"
                  many="integration decisions"
                />
                <Settle
                  n={toDesign}
                  to="/app/design"
                  hash="bp"
                  text="future-state design decision"
                  many="future-state design decisions"
                />
                {asks.length > 0 && (
                  <li>
                    <Link to="/app/map" className="hover:text-primary">
                      <b>{asks.length}</b>{" "}
                      {asks.length === 1
                        ? "question the maps leave open"
                        : "questions the maps leave open"}{" "}
                      →
                    </Link>
                    <div className="mt-1.5 space-y-1">
                      {byCategory(asks, (q) => q.text).map((g) => (
                        <details key={g.category} className="rounded-md border border-border px-3">
                          <summary className="cursor-pointer py-1.5">
                            {g.category}{" "}
                            <span className="text-muted-foreground">{g.items.length}</span>
                          </summary>
                          <ul className="space-y-1.5 pb-2 pl-4">
                            {g.items.map((q) => (
                              <li key={`${q.mapId}-${q.text}`} className="list-disc">
                                {q.text}{" "}
                                <span className="text-muted-foreground">({q.mapName})</span>
                              </li>
                            ))}
                          </ul>
                        </details>
                      ))}
                    </div>
                  </li>
                )}
                {!undecided.length &&
                  !asks.length &&
                  !decideFirst.length &&
                  !intDecisions.length &&
                  !toDesign && (
                    <li className="text-muted-foreground">
                      Nothing open that we can see. Gotchas, blueprints and integrations add to this
                      once they&rsquo;re made.
                    </li>
                  )}
              </ul>
            </section>

            <section className="rounded-xl border border-border bg-white p-5 text-[#1a1a1a]">
              <h2 className="text-lg font-semibold">Assumptions and constraints</h2>
              <ul className="mt-2 space-y-1.5 text-sm">
                <li>
                  {vendor
                    ? `Target system: ${vendor}.`
                    : "No target system chosen yet: fit is vendor-neutral."}
                </li>
                <li>
                  Fit is a first pass from general ERP knowledge, to be confirmed with your vendor
                  or implementation partner.
                </li>
                {s.constraints?.date && <li>Fixed go-live date: {s.constraints.date}</li>}
                {constraints.map((f) => (
                  <li key={f.key}>
                    {f.label}: {s.constraints?.[f.key]}
                  </li>
                ))}
                {!constraints.length && !s.constraints?.date && (
                  <li className="text-muted-foreground">
                    No constraints recorded.{" "}
                    <Link to="/app/plan" className="text-primary underline">
                      Add them on Plan
                    </Link>
                    .
                  </li>
                )}
              </ul>
            </section>
          </div>
        </div>
      )}

      {scope && !working && (
        <NextBanner
          title="Next: the fit and gap, line by line"
          sub="Check each line's first-pass fit, then the gotchas, blueprints and integrations."
          to="/app/scope"
          label="Open fit and gap"
          search={{ view: "fit" }}
        />
      )}
    </div>
  );
}

function Settle({
  n,
  to,
  hash,
  text,
  many,
}: {
  n: number;
  to: "/app/map" | "/app/gotchas" | "/app/design";
  hash?: string;
  text: string;
  many: string;
}) {
  if (!n) return null;
  return (
    <li>
      <Link to={to} {...(hash ? { hash } : {})} className="hover:text-primary">
        <b>{n}</b> {n === 1 ? text : many} →
      </Link>
    </li>
  );
}
