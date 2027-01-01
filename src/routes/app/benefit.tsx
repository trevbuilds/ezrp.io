import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { docControl } from "@/lib/import/doc-control";
import { ArrowRight, Download, Plus, Printer } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { NextPage, StageTabs } from "@/components/StageTabs";
import { ErrorNote, NeedsMaps, PageHead, stepIndex, StepChips } from "@/components/delivery";
import { DownloadEverything, ProjectPackButton } from "@/components/ProjectPackButton";
import { Commentable } from "@/components/StepChat";
import { SiteShell } from "@/components/SiteShell";
import { Button } from "@/components/ui/button";
import {
  addBenefit,
  addReading,
  BENEFIT_STATUSES,
  derivedStatus,
  baselineOf,
  benefitReadme,
  benefitSheets,
  editBenefit,
  expected,
  goLive,
  monthsSince,
  setBenefitStatus,
  setBenefitTrack,
  startBenefits,
  statusOfBenefit,
  targetOf,
  targetText,
  type Benefit,
  type BenefitStatus,
  type BenefitTrack,
} from "@/lib/import/benefits";
import { useProgrammeScenario } from "@/hooks/use-programme-scenario";
import { optSearchStr, withSearch } from "@/lib/import/programme-url";
import { useSession } from "@/lib/import/session";
import { downloadXlsx, exportStem } from "@/lib/xlsx-write";
import { useWidth } from "@/hooks/use-width";
import { ShareLessons } from "@/components/ShareLessons";
import { Versions } from "@/components/Versions";
import { AiWorking, GenerateCard } from "@/components/AiWorking";
import { stopGenerating } from "@/lib/import/versions";
import { benefitsInputsNow } from "@/lib/import/benefits";
import { fmtShort, restorePhase, stampPhase } from "@/lib/import/phase2";

/**
 * Every benefit traced from a pain point on a map. In Plan (`?view=plan`) the
 * register is drafted and agreed, ready for the business case. In Benefit the
 * same register is tracked month by month from go-live.
 * Follows the 09 mock-up.
 */
type BenefitSearch = {
  scenario?: string | undefined;
  /** Selected benefit id. */
  b?: string | undefined;
  /** "plan" is the register as agreed in Plan; otherwise the page tracks it. */
  view?: "plan" | undefined;
};

export const Route = createFileRoute("/app/benefit")({
  validateSearch: (search: Record<string, unknown>): BenefitSearch => {
    const scenario = optSearchStr(search, "scenario");
    const b = optSearchStr(search, "b");
    return {
      ...(scenario ? { scenario } : {}),
      ...(b ? { b } : {}),
      ...(search["view"] === "plan" ? { view: "plan" as const } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "Benefit — EZRP" },
      {
        name: "description",
        content:
          "A benefits register traced from your process maps: measure, baseline, target and owner for each benefit, tracked from go-live until it is business as usual.",
      },
      { property: "og:title", content: "Benefit — EZRP" },
      {
        property: "og:description",
        content:
          "A benefits register traced from your process maps: measure, baseline, target and owner for each benefit, tracked from go-live until it is business as usual.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BenefitPage,
});

const STATUS_CLS: Record<BenefitStatus, string> = {
  "On track": "bg-[#e7f6ec] text-[#1f7a45]",
  Realised: "bg-[#e7f6ec] text-[#1f7a45]",
  Behind: "bg-[#ffe1e1] text-[#b42323]",
  "Baseline needed": "bg-[#fff1c2] text-[#7a5a00]",
  "Not started": "bg-[#f1f1f1] text-[#5a6860]",
};
const LINE = "oklch(0.42 0.095 160)";

function BenefitPage() {
  const s = useSession();
  const navigate = useNavigate({ from: Route.fullPath });
  const search = Route.useSearch();
  useProgrammeScenario(search.scenario);
  const done = s.runs.filter((r) => r.status === "done");
  const data = s.benefits.data;
  const working = s.benefits.status === "working";
  const benefits = (data?.benefits ?? []).filter((b) => b?.id && b.title);
  const track = s.benefitTrack;
  const info = useMemo(() => stepIndex(s.runs), [s.runs]);
  const live = goLive(s);
  const nowMonth = monthsSince(live);
  const picked =
    (search.b && benefits.some((b) => b.id === search.b) ? search.b : null) ??
    benefits[0]?.id ??
    null;
  const setPicked = (id: string | null) => {
    void navigate({
      search: (prev) =>
        withSearch({ scenario: prev.scenario, b: prev.b, view: prev.view }, { b: id ?? null }),
      resetScroll: false,
    });
  };
  const sel = benefits.find((b) => b.id === picked) ?? benefits[0];

  const planning = search.view === "plan";

  // Drafted in Plan only. Opening the tracking page never spends a credit.
  useEffect(() => {
    if (!planning) return;
    if (s.benefits.status === "idle" && !s.benefits.stopped && done.length) void startBenefits();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planning]);

  const statuses = benefits.map((b) => statusOfBenefit(b, track[b.id]));
  const pains = benefits.filter((b) => !(b.steps ?? []).some((x) => x.startsWith("G"))).length;
  const gaps = benefits.length - pains;
  const owners = benefits.filter((b) => track[b.id]?.who?.trim()).length;
  const baselines = benefits.filter((b) => baselineOf(b, track[b.id]) != null).length;
  const targets = benefits.filter((b) => targetOf(b, track[b.id]) != null).length;
  const good = statuses.filter((x) => x === "On track" || x === "Realised").length;
  const behind = statuses.filter((x) => x === "Behind").length;
  const attention = benefits.filter((b) => {
    const st = statusOfBenefit(b, track[b.id]);
    return (!planning && st === "Behind") || st === "Baseline needed";
  });

  const exportRegister = () =>
    data &&
    downloadXlsx(
      `${exportStem(s.intake.organisation || "", "benefits")}.xlsx`,
      benefitSheets({ ...data, benefits }, track),
      {
        ...benefitReadme({ ...data, benefits }, track, s.intake.organisation || ""),
        control: docControl(s),
      },
    );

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
              eyebrow={planning ? "Plan" : "Benefit"}
              title={planning ? "Benefits register" : "Track benefits"}
              sub={
                <>
                  {planning
                    ? "Every benefit starts from a pain point on your maps. Agree its measure, baseline, target and owner here, then put a value on it in the business case."
                    : "Record a reading for each benefit from go-live until it is business as usual. The baselines and targets are the ones agreed in Plan."}{" "}
                  {nowMonth < 0
                    ? `Go-live is planned for ${live.toLocaleDateString("en-AU", { month: "long", year: "numeric" })}.`
                    : nowMonth === 0
                      ? "Go-live month."
                      : `Month ${nowMonth} after go-live.`}
                </>
              }
              actions={
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={exportRegister}
                    disabled={!benefits.length}
                  >
                    <Download /> Export register (Excel)
                  </Button>
                  <ProjectPackButton />
                  <DownloadEverything />
                  <Button size="sm" variant="outline" onClick={() => window.print()}>
                    <Printer /> Benefits report (PDF)
                  </Button>
                  <Button
                    size="sm"
                    disabled={working}
                    onClick={() => setPicked(addBenefit())}
                    className="bg-[oklch(0.19_0.03_165)] text-white hover:bg-[oklch(0.25_0.03_165)]"
                  >
                    <Plus /> Add a benefit
                  </Button>
                </>
              }
            />

            <StageTabs on={planning ? "register" : "benefits"} />

            {s.benefits.status === "error" && (
              <ErrorNote
                text={s.benefits.error ?? "Couldn't work out the benefits."}
                onRetry={() => void startBenefits()}
              />
            )}
            {working && (
              <AiWorking
                text="Tracing benefits from the pain points on your maps…"
                phase={s.benefits}
                onStop={() => stopGenerating("benefits")}
                reads={`${done.length} maps and the scope`}
              />
            )}
            {!planning && !benefits.length && !working && (
              <div className="rounded-xl border border-dashed border-border p-6 text-sm">
                <p>There are no benefits to track yet. They are drafted and agreed in Plan.</p>
                <Button asChild size="sm" className="mt-3">
                  <Link to="/app/benefit" search={{ view: "plan" }}>
                    Open the benefits register <ArrowRight />
                  </Link>
                </Button>
              </div>
            )}
            {planning && s.benefits.status === "idle" && s.benefits.stopped && (
              <GenerateCard what="the benefits" onGenerate={() => void startBenefits()} />
            )}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Tile label={planning ? "Benefits" : "Benefits tracked"} value={`${benefits.length}`}>
                {pains} fix{pains === 1 ? "es" : ""} a pain point, {gaps} close
                {gaps === 1 ? "s" : ""} a gap
              </Tile>
              <Tile label="Owners named" value={`${owners}`} of={benefits.length} bar>
                {owners === benefits.length && owners > 0
                  ? "Every benefit has one owner"
                  : "Name a person for each role below"}
              </Tile>
              <Tile label="Baselines set" value={`${baselines}`} of={benefits.length} bar>
                {benefits.length - baselines} with no number yet. Check each one before cutover.
              </Tile>
              {planning ? (
                <Tile label="Targets set" value={`${targets}`} of={benefits.length} bar>
                  The business case counts on these
                </Tile>
              ) : (
                <Tile label="On track or realised" value={`${good}`} of={benefits.length}>
                  {behind} behind · next review {nextReview(live)}
                </Tile>
              )}
            </div>

            {benefits.length > 0 && (
              <section className="rounded-xl border border-border bg-white p-4 text-[#1a1a1a]">
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-base font-semibold">
                    Benefits register{" "}
                    <span className="text-sm font-normal text-muted-foreground">
                      baseline from your maps · owners are roles until you name people
                      {planning ? "" : " · pick a row to record readings"}
                    </span>
                  </h2>
                  <Versions
                    what="the benefits"
                    madeAt={s.benefits.madeAt}
                    history={s.benefits.history}
                    data={s.benefits.data}
                    basis={s.benefits.basis}
                    inputs={s.benefits.inputs}
                    now={working ? null : benefitsInputsNow()}
                    error={s.benefits.status === "done" ? s.benefits.error : undefined}
                    cut={s.benefits.cut}
                    working={working}
                    onRegenerate={() => void startBenefits()}
                    onRestore={(i) => restorePhase("benefits", i)}
                    onStamp={(n) => stampPhase("benefits", n)}
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[980px] text-sm">
                    <thead className="text-left font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#6b6b6b]">
                      <tr>
                        <th className="py-2 pr-3 font-normal">ID</th>
                        <th className="py-2 pr-3 font-normal">Benefit and measure</th>
                        <th className="py-2 pr-3 font-normal">Baseline</th>
                        <th className="py-2 pr-3 font-normal">Target</th>
                        <th className="py-2 pr-3 font-normal">Owner</th>
                        {!planning && (
                          <>
                            <th className="py-2 pr-3 font-normal">Trend</th>
                            <th className="py-2 pr-3 font-normal">Status</th>
                          </>
                        )}
                        <th className="py-2 font-normal">Comes from</th>
                      </tr>
                    </thead>
                    <tbody>
                      {benefits.map((b) => {
                        const t = track[b.id];
                        const st = statusOfBenefit(b, t);
                        const base = baselineOf(b, t);
                        const target = targetOf(b, t);
                        return (
                          <tr
                            key={b.id}
                            onClick={() => setPicked(b.id)}
                            className={`cursor-pointer border-t border-[#eef1ef] align-middle transition ${
                              sel?.id === b.id ? "bg-primary/5" : "hover:bg-[#f7f9f7]"
                            }`}
                          >
                            <td className="py-3 pr-3 font-mono text-xs text-muted-foreground">
                              {b.id}
                            </td>
                            <td className="py-3 pr-3">
                              <Commentable
                                kind="benefit"
                                id={b.id}
                                label={b.title}
                                className="pr-8"
                              >
                                <Editable
                                  className="font-semibold"
                                  value={b.title}
                                  label="Benefit"
                                  onSave={(v) => editBenefit(b.id, { title: v })}
                                />
                                <Editable
                                  className="text-[12.5px] text-muted-foreground"
                                  value={b.measure}
                                  label="Measure"
                                  onSave={(v) => editBenefit(b.id, { measure: v })}
                                />
                              </Commentable>
                            </td>
                            <td className="py-3 pr-3">
                              <NumberCell
                                value={base}
                                unit={b.unit}
                                placeholder={b.baseline || "Not known"}
                                label={`Baseline for ${b.id}`}
                                onSave={(n) => setBenefitTrack(b.id, { baselineValue: n })}
                              />
                            </td>
                            <td className="py-3 pr-3">
                              <NumberCell
                                value={target}
                                unit={b.unit}
                                placeholder="Set"
                                label={`Target for ${b.id}`}
                                onSave={(n) => setBenefitTrack(b.id, { targetValue: n })}
                              />
                              <label className="mt-1 flex items-center gap-1 text-[11.5px] text-muted-foreground">
                                by month
                                <input
                                  type="number"
                                  min={1}
                                  max={36}
                                  placeholder="12"
                                  defaultValue={b.targetMonth || ""}
                                  onClick={(e) => e.stopPropagation()}
                                  onBlur={(e) => {
                                    const n = Number(e.target.value);
                                    if (n > 0 && n !== b.targetMonth)
                                      editBenefit(b.id, { targetMonth: n });
                                  }}
                                  aria-label={`Month after go-live for ${b.id}`}
                                  className="w-12 rounded border border-border bg-white px-1 py-0.5 font-mono text-[11.5px] text-foreground"
                                />
                              </label>
                            </td>
                            <td className="py-3 pr-3">
                              <Editable
                                value={b.owner}
                                label="Owner role"
                                onSave={(v) => editBenefit(b.id, { owner: v })}
                              />
                              <input
                                key={t?.who ?? ""}
                                defaultValue={t?.who ?? ""}
                                placeholder="Name a person"
                                onClick={(e) => e.stopPropagation()}
                                onBlur={(e) => {
                                  if (e.target.value !== (t?.who ?? ""))
                                    setBenefitTrack(b.id, { who: e.target.value });
                                }}
                                aria-label={`Person who owns ${b.id}`}
                                className="mt-1 w-full min-w-0 rounded border border-transparent bg-transparent px-1 py-0.5 text-[12px] text-muted-foreground hover:border-border focus:border-border focus:bg-white"
                              />
                            </td>
                            {!planning && (
                              <>
                                <td className="py-3 pr-3">
                                  <Spark b={b} t={t} />
                                </td>
                                <td className="py-3 pr-3">
                                  <select
                                    value={t?.status ?? ""}
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={(e) => {
                                      const v = e.target.value as BenefitStatus | "";
                                      setBenefitStatus(b.id, v || null);
                                    }}
                                    aria-label={`Status of ${b.id}`}
                                    title={
                                      t?.status ? "Set by hand" : "Worked out from the readings"
                                    }
                                    className={`rounded-full border-0 px-2 py-0.5 text-xs font-medium ${STATUS_CLS[st]}`}
                                  >
                                    <option value="">{derivedStatus(b, t)} (auto)</option>
                                    {BENEFIT_STATUSES.map((x) => (
                                      <option key={x} value={x}>
                                        {x}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                              </>
                            )}
                            <td className="py-3">
                              <StepChips
                                steps={b.steps ?? []}
                                info={info.get(b.map)}
                                mapId={b.map || undefined}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {benefits.length > 0 && (
              <div className="grid grid-cols-1 items-start gap-3 2xl:grid-cols-[minmax(0,1fr)_20rem]">
                <div className="space-y-3">
                  <PainToPayoff benefits={benefits} sel={sel?.id} onPick={setPicked} />
                  {sel && !planning && (
                    <BenefitDetail key={sel.id} b={sel} t={track[sel.id]} nowMonth={nowMonth} />
                  )}
                </div>
                <aside className="space-y-4">
                  <section className="rounded-xl border border-border bg-white p-4 text-[#1a1a1a]">
                    <h2 className="text-lg font-semibold">
                      Needs attention{" "}
                      <span className="text-sm font-normal text-muted-foreground">
                        {attention.length}
                      </span>
                    </h2>
                    {attention.length === 0 && (
                      <p className="mt-2 text-sm text-muted-foreground">
                        {planning ? "Every benefit has a baseline." : "Nothing behind right now."}
                      </p>
                    )}
                    <ul className="mt-2 divide-y divide-[#eef1ef]">
                      {attention.map((b) => {
                        const st = statusOfBenefit(b, track[b.id]);
                        return (
                          <li key={b.id} className="py-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_CLS[st]}`}
                            >
                              {st === "Baseline needed" ? "Baseline" : st}
                            </span>
                            <button
                              type="button"
                              onClick={() => setPicked(b.id)}
                              className="mt-1.5 block text-left text-sm font-semibold hover:underline"
                            >
                              {b.id} {b.title}
                            </button>
                            <p className="text-[13px] text-muted-foreground">
                              {st === "Behind"
                                ? `Behind the target line. ${b.owner || "The owner"} reviews what's in the way at the next review.`
                                : b.baselineHow}
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                </aside>
              </div>
            )}

            {benefits.length > 0 && !planning && <ReviewRhythm nowMonth={nowMonth} />}

            {benefits.length > 0 && !planning && <ShareLessons />}

            {planning && !working && <NextPage from="register" />}

            {benefits.length > 0 && !planning && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[oklch(0.19_0.03_165)] px-6 py-5 text-[#f2f6f3]">
                <div>
                  <p className="font-display text-xl">Close the loop</p>
                  <p className="text-sm text-[#f2f6f3]/75">
                    Lessons from what landed and what didn&rsquo;t feed the next value
                    stream&rsquo;s maps.
                  </p>
                </div>
                <Button asChild>
                  <Link to="/app/map">
                    Map the next value stream <ArrowRight />
                  </Link>
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </SiteShell>
  );
}

// ---------------------------------------------------------------- pieces

const fmt = (v: number, unit: string) =>
  unit === "%" ? `${round(v)}%` : unit ? `${round(v)} ${unit}` : `${round(v)}`;
const round = (v: number) => (Math.abs(v) >= 10 ? Math.round(v) : Math.round(v * 10) / 10);

/** The next quarterly review: three, six, nine or twelve months after go-live. */
function nextReview(live: Date): string {
  const now = new Date();
  for (let m = 3; m <= 36; m += 3) {
    const d = new Date(live);
    d.setMonth(d.getMonth() + m);
    if (d > now) return `${fmtShort(d)} ${d.getFullYear()}`;
  }
  return "not set";
}

function Tile({
  label,
  value,
  of,
  bar,
  children,
}: {
  label: string;
  value: string;
  of?: number | undefined;
  bar?: boolean | undefined;
  children: ReactNode;
}) {
  const pct = of ? (100 * Number(value)) / of : 0;
  return (
    <div className="rounded-xl border border-border bg-white p-4 text-[#1a1a1a]">
      <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#6b6b6b]">{label}</p>
      <p className="mt-1 font-display text-3xl">
        {value}
        {of !== undefined && (
          <em className="ml-1.5 font-mono text-base not-italic text-[#6b6b6b]">of {of}</em>
        )}
      </p>
      <div className="mt-1 text-xs text-[#6b6b6b]">{children}</div>
      {bar && (
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-[#e4e9e6]">
          <div className="h-full bg-[oklch(0.19_0.03_165)]" style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}

/** Baseline then each month's reading. */
function series(b: Benefit, t?: BenefitTrack): { month: number; value: number }[] {
  const base = baselineOf(b, t);
  const rs = t?.readings ?? [];
  return base != null && !rs.some((r) => r.month === 0) ? [{ month: 0, value: base }, ...rs] : rs;
}

function Spark({ b, t }: { b: Benefit; t?: BenefitTrack | undefined }) {
  const pts = series(b, t);
  if (pts.length < 2) return <span className="text-xs text-muted-foreground">From go-live</span>;
  const w = 90;
  const h = 24;
  const vs = pts.map((p) => p.value);
  const lo = Math.min(...vs);
  const hi = Math.max(...vs);
  const span = hi - lo || 1;
  const last = pts.at(-1)!.month || 1;
  const d = pts
    .map(
      (p) =>
        `${((p.month / last) * w).toFixed(1)},${(h - 2 - ((p.value - lo) / span) * (h - 4)).toFixed(1)}`,
    )
    .join(" ");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
      <polyline points={d} fill="none" stroke={LINE} strokeWidth="1.8" />
    </svg>
  );
}

function PainToPayoff({
  benefits,
  sel,
  onPick,
}: {
  benefits: Benefit[];
  sel?: string | undefined;
  onPick: (id: string) => void;
}) {
  const s = useSession();
  const lane = (map: string) => s.runs.find((r) => r.id === map)?.map.name ?? "";
  const words = (b: Benefit) => targetText(b, s.benefitTrack[b.id]);
  const shown = benefits.slice(0, 4);
  const col = "flex flex-col gap-2.5 border-l border-dashed border-border px-2.5 first:border-l-0";
  const node = "rounded-[9px] border px-3 py-2 text-[13px]";
  const tag = "block font-mono text-[10.5px] opacity-70";
  return (
    <section className="rounded-xl border border-border bg-white p-4 text-[#1a1a1a]">
      <h2 className="text-lg font-semibold">
        From pain to payoff{" "}
        <span className="text-sm font-normal text-muted-foreground">
          how each benefit traces back{benefits.length > 4 ? " · first four shown" : ""}
        </span>
      </h2>
      <div className="mt-3 grid gap-3 md:hidden">
        {shown.map((b) => (
          <button
            data-stream
            key={b.id}
            type="button"
            onClick={() => onPick(b.id)}
            className={`grid gap-1.5 rounded-xl border border-border p-2.5 text-left ${sel === b.id ? "ring-2 ring-primary/50" : ""}`}
          >
            <div className={`${node} border-[#ff9a9a] bg-[#ffeaea]`}>
              <span className={tag}>
                Pain · {(b.steps ?? []).join(", ") || "—"}
                {lane(b.map) ? ` · ${lane(b.map)}` : ""}
              </span>
              {b.pain}
            </div>
            <div className={`${node} border-border bg-[#eef2f0]`}>
              <span className={tag}>Capability · {b.capabilityRef || "Scope"}</span>
              {b.capability}
            </div>
            <div className={`${node} border-[1.5px] border-[oklch(0.55_0.12_155)] bg-white`}>
              <span className={tag}>Benefit · {b.id}</span>
              {words(b) ? `${words(b)}: ` : ""}
              {b.measure}
            </div>
            <div className={`${node} border-transparent bg-[oklch(0.19_0.03_165)] text-[#f2f6f3]`}>
              <span className={tag}>Objective</span>
              {b.objective}
            </div>
          </button>
        ))}
      </div>
      <div className="mt-3 hidden overflow-x-auto md:block">
        <div className="grid min-w-[720px] grid-cols-4">
          {[
            "Pain point on the map",
            "Capability in scope",
            "Benefit and measure",
            "What it serves",
          ].map((h, i) => (
            <div key={h} className={col}>
              <p className="px-0.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                {h}
              </p>
              {shown.map((b) => {
                const on = sel === b.id ? "ring-2 ring-primary/50" : "";
                const click = { onClick: () => onPick(b.id), role: "button" as const };
                if (i === 0)
                  return (
                    <div
                      key={b.id}
                      {...click}
                      className={`${node} ${on} border-[#ff9a9a] bg-[#ffeaea]`}
                    >
                      <span className={tag}>
                        {(b.steps ?? []).join(", ") || "—"}
                        {lane(b.map) ? ` · ${lane(b.map)}` : ""}
                      </span>
                      {b.pain}
                    </div>
                  );
                if (i === 1)
                  return (
                    <div
                      key={b.id}
                      {...click}
                      className={`${node} ${on} border-border bg-[#eef2f0]`}
                    >
                      <span className={tag}>{b.capabilityRef || "Scope"}</span>
                      {b.capability}
                    </div>
                  );
                if (i === 2)
                  return (
                    <div
                      key={b.id}
                      {...click}
                      className={`${node} ${on} border-[1.5px] border-[oklch(0.55_0.12_155)] bg-white`}
                    >
                      <span className={tag}>{b.id}</span>
                      {words(b) ? `${words(b)}: ` : ""}
                      {b.measure}
                    </div>
                  );
                return (
                  <div
                    key={b.id}
                    {...click}
                    className={`${node} ${on} border-transparent bg-[oklch(0.19_0.03_165)] text-[#f2f6f3]`}
                  >
                    <span className={tag}>Objective</span>
                    {b.objective}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function BenefitDetail({
  b,
  t,
  nowMonth,
}: {
  b: Benefit;
  t?: BenefitTrack | undefined;
  nowMonth: number;
}) {
  const base = baselineOf(b, t);
  const target = targetOf(b, t);
  const pts = series(b, t);
  const [month, setMonth] = useState(Math.max(0, nowMonth));
  const [value, setValue] = useState("");
  const last = pts.at(-1);
  const horizon = Math.max(12, b.targetMonth || 6, last?.month ?? 0);

  const [wrap, width] = useWidth<HTMLDivElement>();
  const W = Math.max(300, width || 900);
  const H = 220;
  const exp = Array.from({ length: horizon + 1 }, (_, m) => ({ m, v: expected(b, t, m) }));
  const vals = [
    ...pts.map((p) => p.value),
    ...exp.map((e) => e.v).filter((v): v is number => v != null),
  ];
  const lo = vals.length ? Math.min(0, ...vals) : 0;
  const hi = vals.length ? Math.max(...vals) * 1.1 || 1 : 1;
  const X = (m: number) => 44 + (m * (W - 64)) / horizon;
  const Y = (v: number) => H - 26 - ((v - lo) / (hi - lo)) * (H - 44);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => lo + (hi - lo) * f);

  const numInput = (label: string, v: number | null, on: (n: number | null) => void) => (
    <label className="text-xs text-muted-foreground">
      {label}
      <input
        type="number"
        key={v ?? "none"}
        defaultValue={v ?? ""}
        placeholder="Not set"
        onBlur={(e) => {
          const n = e.target.value === "" ? null : Number(e.target.value);
          if (n !== v) on(n);
        }}
        className="mt-1 block w-24 rounded-md border border-border px-2 py-1 font-mono text-sm text-foreground"
      />
    </label>
  );

  return (
    <section className="rounded-xl border border-border bg-white p-4 text-[#1a1a1a]">
      <h2 className="text-lg font-semibold">
        {b.id} {b.title}{" "}
        <span className="text-sm font-normal text-muted-foreground">
          target (dashed) against actual · owner: {b.owner || "not set"}
        </span>
      </h2>
      {pts.length > 0 || exp.some((e) => e.v != null) ? (
        <div ref={wrap} className="mt-2 w-full">
          <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block max-w-full">
            {ticks.map((v) => (
              <g key={v}>
                <line x1={44} x2={W - 20} y1={Y(v)} y2={Y(v)} stroke="#eee" />
                <text x={4} y={Y(v) + 4} fontSize={11} fill="#888">
                  {round(v)}
                  {b.unit === "%" ? "%" : ""}
                </text>
              </g>
            ))}
            {Array.from({ length: horizon + 1 }, (_, m) => m)
              .filter((m) => m % Math.max(1, Math.round(horizon / (W < 560 ? 4 : 6))) === 0)
              .map((m) => (
                <text key={m} x={X(m)} y={H - 6} fontSize={11} fill="#888" textAnchor="middle">
                  {m === 0 ? "Go-live" : `M${m}`}
                </text>
              ))}
            {exp.every((e) => e.v != null) && (
              <polyline
                points={exp.map((e) => `${X(e.m)},${Y(e.v!)}`).join(" ")}
                fill="none"
                stroke="#9aaaa1"
                strokeWidth={2}
                strokeDasharray="6 5"
              />
            )}
            {pts.length > 1 && (
              <polyline
                points={pts.map((p) => `${X(p.month)},${Y(p.value)}`).join(" ")}
                fill="none"
                stroke={LINE}
                strokeWidth={2.6}
              />
            )}
            {last && (
              <>
                <circle cx={X(last.month)} cy={Y(last.value)} r={4.5} fill={LINE} />
                <text
                  x={X(last.month) + (X(last.month) > W - 140 ? -8 : 8)}
                  y={Y(last.value) - 8}
                  fontSize={12}
                  fill="#0d2c1e"
                  textAnchor={X(last.month) > W - 140 ? "end" : "start"}
                >
                  {fmt(last.value, b.unit)}
                  {last.month ? ` at month ${last.month}` : " at go-live"}
                </text>
              </>
            )}
          </svg>
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">No baseline yet. {b.baselineHow}</p>
      )}
      <p className="mt-1 text-[13px] text-muted-foreground">
        {b.howMeasured
          ? `Measured from ${b.howMeasured.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}. `
          : ""}
        The owner confirms the number at each review.
      </p>
      <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-[#eef1ef] pt-4">
        <label className="text-xs text-muted-foreground">
          Who owns it
          <input
            key={t?.who ?? ""}
            defaultValue={t?.who ?? ""}
            placeholder={b.owner}
            onBlur={(e) => {
              if (e.target.value !== (t?.who ?? "")) setBenefitTrack(b.id, { who: e.target.value });
            }}
            className="mt-1 block w-44 rounded-md border border-border px-2 py-1 text-sm text-foreground"
          />
        </label>
        {numInput("Baseline", base, (n) => setBenefitTrack(b.id, { baselineValue: n }))}
        {numInput("Target", target, (n) => setBenefitTrack(b.id, { targetValue: n }))}
        <span className="mx-1 h-8 w-px bg-border" />
        <label className="text-xs text-muted-foreground">
          Reading for
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="mt-1 block rounded-md border border-border px-2 py-1 text-sm text-foreground"
          >
            {Array.from({ length: Math.max(13, nowMonth + 2) }, (_, m) => (
              <option key={m} value={m}>
                {m === 0 ? "Go-live" : `Month ${m}`}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-muted-foreground">
          Value{b.unit ? ` (${b.unit})` : ""}
          <input
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={pts.length ? `Last: ${pts[pts.length - 1]!.value}` : "Measured"}
            className="mt-1 block w-24 rounded-md border border-border px-2 py-1 font-mono text-sm text-foreground"
          />
        </label>
        <Button
          size="sm"
          disabled={value === ""}
          onClick={() => {
            addReading(b.id, { month, value: Number(value) });
            setValue("");
          }}
        >
          Record
        </Button>
      </div>
    </section>
  );
}

function ReviewRhythm({ nowMonth }: { nowMonth: number }) {
  const stages = [
    {
      when: "Before cutover",
      title: "Lock the baselines",
      text: "Measure every benefit the old way, so there is something to compare.",
      on: nowMonth < 0,
    },
    {
      when: "Go-live + 30 days",
      title: "Hypercare check",
      text: "Are the measures being captured at all? Fix the reports first.",
      on: nowMonth >= 0 && nowMonth < 2,
    },
    {
      when: "Every quarter",
      title: "Owners report",
      text: "Each owner confirms the number, the trend and what's in the way.",
      on: nowMonth >= 2 && nowMonth < 12,
    },
    {
      when: "Month 12",
      title: "Hand to business as usual",
      text: "Benefits that landed move to the team's own KPIs. The rest get a plan or are closed.",
      on: nowMonth >= 12,
    },
  ];
  return (
    <section className="rounded-xl border border-border bg-white p-4 text-[#1a1a1a]">
      <h2 className="text-lg font-semibold">
        Review rhythm{" "}
        <span className="text-sm font-normal text-muted-foreground">
          agreed by gate 5, Benefits owned
        </span>
      </h2>
      <div className="mt-3 grid gap-3 md:grid-cols-4">
        {stages.map((x) => (
          <div
            key={x.title}
            className={`rounded-[11px] border bg-white px-3.5 py-3 text-[13px] ${
              x.on ? "border-primary ring-1 ring-primary" : "border-border"
            }`}
          >
            <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-primary">
              {x.when}
            </p>
            <p className="font-semibold">{x.title}</p>
            <p className="text-muted-foreground">{x.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Text you can click and change in place. Saves when you leave it. */
function Editable({
  value,
  label,
  className = "",
  onSave,
}: {
  value: string;
  label: string;
  className?: string;
  onSave: (v: string) => void;
}) {
  return (
    <span
      role="textbox"
      aria-label={label}
      contentEditable
      suppressContentEditableWarning
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
      onBlur={(e) => {
        const v = (e.currentTarget.textContent ?? "").trim();
        if (v && v !== value) onSave(v);
      }}
      className={`block rounded px-1 -mx-1 outline-none hover:bg-[#f1f4f2] focus:bg-white focus:ring-1 focus:ring-border ${className}`}
    >
      {value}
    </span>
  );
}

/** A number cell: shows the worked-out value and lets you type your own. */
function NumberCell({
  value,
  unit,
  placeholder,
  label,
  onSave,
}: {
  value: number | null;
  unit: string;
  placeholder: string;
  label: string;
  onSave: (n: number | null) => void;
}) {
  return (
    <span className="flex items-center gap-1 font-mono text-[12.5px]">
      <input
        type="number"
        key={value ?? "none"}
        defaultValue={value ?? ""}
        placeholder={placeholder}
        onClick={(e) => e.stopPropagation()}
        onBlur={(e) => {
          const n = e.target.value === "" ? null : Number(e.target.value);
          if (n !== value) onSave(n);
        }}
        aria-label={label}
        className="w-24 min-w-0 rounded border border-transparent bg-transparent px-1 py-0.5 hover:border-border focus:border-border focus:bg-white placeholder:text-muted-foreground"
      />
      {unit && value != null && <span className="text-muted-foreground">{unit}</span>}
    </span>
  );
}
