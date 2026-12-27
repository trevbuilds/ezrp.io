import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, ExternalLink } from "lucide-react";
import { useEffect, useMemo } from "react";

import {
  ErrorNote,
  NeedsMaps,
  NextBanner,
  PageHead,
  stepIndex,
  StepChips,
} from "@/components/delivery";
import { ScopeTabs } from "@/components/ScopeTabs";
import { Commentable } from "@/components/StepChat";
import { useLens } from "@/lib/import/lens";
import { SiteShell } from "@/components/SiteShell";
import { Button } from "@/components/ui/button";
import { VENDORS } from "@/lib/import/guesses";
import { logActivity } from "@/lib/import/activity";
import { setSession, useSession } from "@/lib/import/session";
import { Versions } from "@/components/Versions";
import { AiWorking, GenerateCard } from "@/components/AiWorking";
import { stopGenerating } from "@/lib/import/versions";
import {
  gotchaLabel,
  inputsNow,
  restorePhase,
  stampPhase,
  startGotchas,
  type Gotcha,
  type GotchaKind,
} from "@/lib/import/phase2";
import { useProgrammeScenario } from "@/hooks/use-programme-scenario";
import { optSearchStr } from "@/lib/import/programme-url";
import { focusSearchTarget } from "@/lib/import/search-focus";

type GotchaSearch = { scenario?: string | undefined; g?: string | undefined };

export const Route = createFileRoute("/gotchas")({
  validateSearch: (search: Record<string, unknown>): GotchaSearch => {
    const scenario = optSearchStr(search, "scenario");
    const g = optSearchStr(search, "g");
    return {
      ...(scenario ? { scenario } : {}),
      ...(g ? { g } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "Gotchas to check — EZRP" },
      {
        name: "description",
        content:
          "Where the way you work today tends to collide with how your chosen ERP works, tied to the step on your map each one affects.",
      },
      { property: "og:title", content: "Gotchas to check — EZRP" },
      {
        property: "og:description",
        content:
          "Where the way you work today tends to collide with how your chosen ERP works, tied to the step on your map each one affects.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GotchasPage,
});

const KIND_CLS: Record<GotchaKind, string> = {
  decide: "bg-[#ffe1e1] text-[#b42323]",
  pilot: "bg-[#fff1c2] text-[#7a5a00]",
  validate: "bg-[#ffe7d9] text-[#c2410c]",
  know: "bg-[#f1f1f1] text-[#5b6478]",
};
const PLAN_AS: Record<Gotcha["planAs"], string> = {
  decision: "Design decision",
  test: "Test",
  task: "Task",
  risk: "Risk",
};
const PLAN_HINT: Record<Gotcha["planAs"], string> = {
  decision: "Settle it before design is signed off",
  test: "Prove it with your own data in testing",
  task: "A piece of work someone owns",
  risk: "Watch it on the risk register",
};

function GotchasPage() {
  const s = useSession();
  const focus = Route.useSearch();
  useProgrammeScenario(focus.scenario);
  const done = s.runs.filter((r) => r.status === "done");
  const data = s.gotchas.data;
  const working = s.gotchas.status === "working";
  const vendor =
    s.intake.vendor && !/not chosen|another/i.test(s.intake.vendor) ? s.intake.vendor : "";

  useEffect(() => {
    if (s.gotchas.status === "idle" && !s.gotchas.stopped && done.length) void startGotchas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const info = useMemo(() => stepIndex(s.runs), [s.runs]);
  const lens = useLens();
  const gotchas = (data?.gotchas ?? []).filter((g) => g?.id && g.title && lens.inLens(g.map));
  const mapName = new Map(done.map((r) => [r.id, r.map.name ?? r.name]));

  const toggle = (id: string) =>
    setSession((cur) => ({
      leftOut: cur.leftOut.includes(id)
        ? cur.leftOut.filter((x) => x !== id)
        : [...cur.leftOut, id],
    }));
  const carryAs = (id: string, k: Gotcha["planAs"]) =>
    setSession((cur) => ({
      leftOut: cur.leftOut.filter((x) => x !== id),
      gotchaAs: { ...cur.gotchaAs, [id]: k },
    }));
  const changeVendor = (v: string) => {
    setSession((cur) => ({ intake: { ...cur.intake, vendor: v }, leftOut: [], gotchaAs: {} }));
    logActivity("details-changed", "Project", "Changed the project details: heading to");
    void startGotchas();
  };

  // Where they land: count by map.
  const byMap = new Map<string, number>();
  for (const g of gotchas) byMap.set(g.map, (byMap.get(g.map) ?? 0) + 1);

  useEffect(() => {
    if (!focus.g || working) return;
    focusSearchTarget(`gotcha:${focus.g}`);
  }, [focus.g, working, gotchas.length]);

  return (
    <SiteShell wide={done.length > 0}>
      <div
        className={`ezrp-stream px-4 ${done.length ? "w-full max-w-none space-y-4 py-4 md:px-6" : "mx-auto max-w-6xl space-y-6 px-5 py-10"}`}
      >
        {!done.length ? (
          <NeedsMaps />
        ) : (
          <>
            <PageHead
              eyebrow="Scope"
              title={vendor ? `Gotchas to check on ${vendor}` : "Questions to put to every vendor"}
              sub={
                vendor
                  ? `You're heading to ${vendor}. These are the places where the way you work today tends to collide with how the system works, tied to the step each one affects.`
                  : "You haven't chosen a system, so these are the places where the way you work today tends to collide with modern cloud ERPs. Put them to every vendor in a demonstration."
              }
              actions={
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={working || !gotchas.length}
                    onClick={async () => {
                      const [{ gotchasBook }, { downloadXlsx, exportStem }] = await Promise.all([
                        import("@/lib/import/books"),
                        import("@/lib/xlsx-write"),
                      ]);
                      const book = gotchasBook(s, lens);
                      if (book)
                        downloadXlsx(
                          `${exportStem(s.intake.organisation || "", "gotchas")}.xlsx`,
                          book.sheets,
                          book.readme,
                        );
                    }}
                  >
                    <Download /> Gotchas (Excel)
                  </Button>
                  <select
                    value={vendor || "Not chosen yet"}
                    onChange={(e) => changeVendor(e.target.value)}
                    disabled={working}
                    className="rounded-full border border-border bg-[oklch(0.19_0.055_265)] px-4 py-2 text-sm font-medium text-white"
                    aria-label="Target system"
                  >
                    {[...VENDORS, "Not chosen yet"].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                  <Versions
                    what="the gotchas"
                    madeAt={s.gotchas.madeAt}
                    history={s.gotchas.history}
                    data={s.gotchas.data}
                    basis={s.gotchas.basis}
                    inputs={s.gotchas.inputs}
                    now={working ? null : inputsNow("gotchas")}
                    error={s.gotchas.status === "done" ? s.gotchas.error : undefined}
                    cut={s.gotchas.cut}
                    working={working}
                    onRegenerate={() => void startGotchas()}
                    onRestore={(i) => restorePhase("gotchas", i)}
                    onStamp={(n) => stampPhase("gotchas", n)}
                  />
                </>
              }
            />

            <ScopeTabs on="gotchas" />

            <div className="rounded-xl border border-[#ffdc4a] bg-[#fff6b6]/60 px-4 py-2.5 text-sm">
              <b>General advice.</b> Each gotcha says what is typical, not what your contract or
              configuration will do. The source named on each card is a suggestion of where to look and has not been
              checked, so find it and read it yourself, and check with your implementer. Leave out any that don&rsquo;t apply.
            </div>

            {s.gotchas.status === "error" && (
              <ErrorNote
                text={s.gotchas.error ?? "Couldn't work out the gotchas."}
                onRetry={() => void startGotchas()}
              />
            )}
            {working && (
              <AiWorking
                text="Checking your steps against common trouble spots…"
                phase={s.gotchas}
                onStop={() => stopGenerating("gotchas")}
                reads={`${done.length} maps and the scope`}
              />
            )}
            {s.gotchas.status === "idle" && s.gotchas.stopped && (
              <GenerateCard what="the gotchas" onGenerate={() => void startGotchas()} />
            )}

            <div className="grid grid-cols-1 items-start gap-3 2xl:grid-cols-[minmax(0,1fr)_16rem]">
              <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(100%,20rem),1fr))]">
                {gotchas.map((g) => {
                  const out = s.leftOut.includes(g.id);
                  return (
                    <Commentable
                      key={g.id}
                      kind="gotcha"
                      id={g.id}
                      label={g.title}
                      className={out ? "opacity-55" : ""}
                    >
                    <article
                      data-stream
                      data-search-id={`gotcha:${g.id}`}
                      className="grid gap-3 rounded-xl border border-border bg-white p-3.5 pr-10 text-[#1a1a1a] md:grid-cols-[1fr_11rem]"
                    >
                      <div>
                        {g.kind && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${KIND_CLS[g.kind] ?? ""}`}
                          >
                            {gotchaLabel[g.kind] ?? g.kind}
                          </span>
                        )}
                        <h2 className="mt-2 text-lg font-semibold leading-snug">{g.title}</h2>
                        {g.body && (
                          <p className="mt-1.5 text-sm leading-relaxed text-[#4a4a4a]">{g.body}</p>
                        )}
                        {g.ask && (
                          <div className="mt-3 rounded-md border-l-4 border-[oklch(0.19_0.055_265)] bg-[#e9f0fb] px-4 py-2.5 text-sm">
                            <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#5b6478]">
                              Ask your implementer
                            </p>
                            <p className="mt-0.5">{g.ask}</p>
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col gap-2 border-border text-sm md:border-l md:pl-5">
                        <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#5b6478]">
                          Lands on your map
                        </p>
                        <StepChips
                          steps={g.steps ?? []}
                          info={info.get(g.map)}
                          mapId={g.map || undefined}
                        />
                        {g.map ? (
                          <Link
                            to="/map"
                            search={{ map: g.map }}
                            className="text-xs text-[#3f5d8c] underline-offset-2 hover:underline"
                          >
                            {mapName.get(g.map) ?? "Open source map"}
                          </Link>
                        ) : (
                          <p className="text-xs text-muted-foreground">{mapName.get(g.map) ?? ""}</p>
                        )}
                        {g.source && (
                          <a
                            href={`https://www.google.com/search?q=${encodeURIComponent(g.search || g.source)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-start gap-1 text-xs text-[#3f5d8c] underline"
                          >
                            <ExternalLink className="mt-0.5 size-3 shrink-0" />
                            <span>
                              Search for: {g.source}
                              <span className="block text-[11px] text-muted-foreground no-underline">
                                Suggested by AI as a place to look. It has not been checked, so
                                confirm it exists.
                              </span>
                            </span>
                          </a>
                        )}
                        {!working && (
                          <fieldset className="mt-auto pt-2">
                            <legend className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#5b6478]">
                              Carry into the plan as
                            </legend>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {(["decision", "test", "task", "risk"] as const).map((k) => {
                                const on = !out && (s.gotchaAs?.[g.id] ?? g.planAs) === k;
                                return (
                                  <button
                                    key={k}
                                    type="button"
                                    aria-pressed={on}
                                    title={PLAN_HINT[k]}
                                    onClick={() => carryAs(g.id, k)}
                                    className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                                      on
                                        ? "border-[oklch(0.19_0.055_265)] bg-[oklch(0.19_0.055_265)] text-white"
                                        : "border-border bg-white text-[#1a1a1a] hover:border-[oklch(0.19_0.055_265)]/60"
                                    }`}
                                  >
                                    {PLAN_AS[k]}
                                    {k === g.planAs && !on ? " (suggested)" : ""}
                                  </button>
                                );
                              })}
                              <button
                                type="button"
                                aria-pressed={out}
                                onClick={() => toggle(g.id)}
                                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                                  out
                                    ? "border-destructive/60 bg-destructive/10 text-destructive"
                                    : "border-dashed border-border bg-white text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                {out ? "Left out · add back" : "Leave out"}
                              </button>
                            </div>
                            {!out && (
                              <p className="mt-1.5 text-xs text-muted-foreground">
                                {PLAN_HINT[s.gotchaAs?.[g.id] ?? g.planAs]}
                              </p>
                            )}
                          </fieldset>
                        )}
                      </div>
                    </article>
                    </Commentable>
                  );
                })}
              </div>

              <aside className="space-y-4 lg:sticky lg:top-24">
                <div className="rounded-xl border border-border bg-white p-4 text-sm text-[#1a1a1a]">
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#5b6478]">
                    Where they land
                  </p>
                  <ul className="mt-3 divide-y divide-[#eef0f4]">
                    {[...byMap]
                      .sort((a, b) => b[1] - a[1])
                      .map(([m, n]) => (
                        <li key={m} className="flex justify-between gap-3 py-2">
                          <span>{mapName.get(m) ?? m}</span>
                          <b>{n}</b>
                        </li>
                      ))}
                  </ul>
                  <p className="mt-3 text-xs text-muted-foreground">
                    {gotchas.length -
                      s.leftOut.filter((id) => gotchas.some((g) => g.id === id)).length}{" "}
                    of {gotchas.length} go into the plan.
                  </p>
                </div>
                <p className="px-1 text-xs text-muted-foreground">
                  Scope not right?{" "}
                  <Link to="/scope" className="underline">
                    Back to the scope
                  </Link>
                </p>
              </aside>
            </div>

            {!working && gotchas.length > 0 && (
              <NextBanner
                title="Next: design the service"
                sub="Service blueprints for each value stream, how the new system connects to everything around it, and the integration register."
                to="/design"
                label="See the blueprints"
              />
            )}
          </>
        )}
      </div>
    </SiteShell>
  );
}
