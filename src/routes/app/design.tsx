import { createFileRoute, Link, useLocation, useNavigate } from "@tanstack/react-router";
import { Download, Printer } from "lucide-react";
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";

import {
  ErrorNote,
  NeedsMaps,
  NextBanner,
  PageHead,
  stepIndex,
  StepChips,
} from "@/components/delivery";
import { ScopeTabs, type ScopeTab } from "@/components/ScopeTabs";
import { Commentable } from "@/components/StepChat";
import { SiteShell } from "@/components/SiteShell";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useProgrammeScenario } from "@/hooks/use-programme-scenario";
import {
  decisionKey,
  integrationOpen,
  dispositionLabel,
  DISPOSITIONS,
  inputsNow,
  restoreBlueprint,
  restorePhase,
  stampBlueprint,
  stampPhase,
  startBlueprint,
  startConnects,
  startRegisters,
  dataKindLabel,
  treatmentLabel,
  reportActionLabel,
  DATA_TREATMENTS,
  REPORT_ACTIONS,
  type DataObject,
  type DataTreatment,
  type ReportItem,
  type ReportAction,
  valueStreams,
  type Blueprint,
  type BlueprintStage,
  type Connects,
  type DesignDecision,
  type Disposition,
  type FutureStep,
  type Integration,
  type SystemNode,
  type Extension,
  type Layer,
  extKindLabel,
} from "@/lib/import/phase2";
import { designBook } from "@/lib/import/books";
import { useLens, toggleLens } from "@/lib/import/lens";
import {
  optConnectView,
  optDesignTab,
  optSearchStr,
  withSearch,
  type DesignTabId,
} from "@/lib/import/programme-url";
import { setSession, useSession, type DecisionChoice } from "@/lib/import/session";
import { downloadXlsx, exportStem, type SheetOut } from "@/lib/xlsx-write";
import { Versions } from "@/components/Versions";
import { AiWorking, GenerateCard } from "@/components/AiWorking";
import { stopGenerating } from "@/lib/import/versions";

import "@/components/service-design.css";

type DesignSearch = {
  scenario?: string | undefined;
  tab?: DesignTabId | undefined;
  stream?: string | undefined;
  view?: "visual" | "detail" | undefined;
  decision?: string | undefined;
};

export const Route = createFileRoute("/app/design")({
  validateSearch: (search: Record<string, unknown>): DesignSearch => {
    const scenario = optSearchStr(search, "scenario");
    const tab = optDesignTab(search);
    const stream = optSearchStr(search, "stream");
    const view = optConnectView(search);
    const decision = optSearchStr(search, "decision");
    return {
      ...(scenario ? { scenario } : {}),
      ...(tab ? { tab } : {}),
      ...(stream ? { stream } : {}),
      ...(view ? { view } : {}),
      ...(decision ? { decision } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "Service blueprints and integrations — EZRP" },
      {
        name: "description",
        content:
          "Future-state service blueprints, the integration register, the data migration register and the report list, all from your maps.",
      },
      { property: "og:title", content: "Service blueprints and integrations — EZRP" },
      {
        property: "og:description",
        content:
          "Future-state service blueprints for each value stream, how the new ERP connects to every system around it, and the integration register, all from your maps.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DesignPage,
});

/** Outline and status colours, from service-design.css so dark mode can change them. */
const BORDER: Record<Disposition, string> = {
  adopt: "var(--edge-adopt)",
  configure: "var(--edge-configure)",
  integrate: "var(--edge-integrate)",
  retain: "var(--edge-retain)",
  decide: "var(--edge-decide)",
  retire: "var(--edge-retire)",
};

/** Soft fills behind compact status chips on the Visual diagram. */
const FILL: Record<Disposition, string> = {
  adopt: "var(--ok-soft)",
  configure: "var(--accent-soft)",
  integrate: "var(--teal-soft)",
  retain: "var(--violet-soft)",
  decide: "var(--warn-soft)",
  retire: "var(--bad-soft)",
};

type ConnectView = "visual" | "detail";

/** The register's chips share the disposition colours. */
const TREATMENT_TONE: Record<DataTreatment, Disposition> = {
  migrate: "adopt",
  archive: "retain",
  leave: "retire",
  decide: "decide",
};
const ACTION_TONE: Record<ReportAction, Disposition> = {
  keep: "retain",
  rebuild: "integrate",
  retire: "retire",
  new: "adopt",
  decide: "decide",
};

function DesignPage() {
  const s = useSession();
  const navigate = useNavigate({ from: Route.fullPath });
  const search = Route.useSearch();
  useProgrammeScenario(search.scenario);
  const done = s.runs.filter((r) => r.status === "done");
  const lens = useLens();
  const streams = lens.shown;
  const hash = useLocation({ select: (l: { hash: string }) => l.hash });
  // Prefer `?tab=`; keep legacy `#ctx` / `#ig` hashes working.
  const on: ScopeTab = search.tab ?? (hash === "ctx" || hash === "ig" ? hash : "bp");
  const stream =
    (search.stream && streams.includes(search.stream) ? search.stream : null) ?? streams[0] ?? "";
  const connectView: ConnectView = search.view ?? "visual";

  const patchSearch = (patch: Record<string, string | undefined | null>) => {
    void navigate({
      search: (prev) =>
        withSearch(
          {
            scenario: prev.scenario,
            tab: prev.tab,
            stream: prev.stream,
            view: prev.view,
            decision: prev.decision,
          },
          patch,
        ),
      resetScroll: false,
    });
  };
  const setStream = (v: string) => patchSearch({ stream: v || null, decision: null });
  const setConnectView = (v: ConnectView) =>
    patchSearch({ view: v === "visual" ? null : v, tab: "ctx" });

  useEffect(() => {
    if (!done.length) return;
    if (s.connects.status === "idle" && !s.connects.stopped) void startConnects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!streams[0]) return;
    if (search.stream && streams.includes(search.stream)) return;
    void navigate({
      search: (prev) =>
        withSearch(
          {
            scenario: prev.scenario,
            tab: prev.tab,
            stream: prev.stream,
            view: prev.view,
            decision: prev.decision,
          },
          { stream: streams[0]! },
        ),
      replace: true,
      resetScroll: false,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [streams.join("|"), search.stream]);
  const big = lens.zoom === "big" && streams.length > 1;

  useEffect(() => {
    if (!stream || big) return;
    // The blueprint is drawn on top of the systems view, so that comes first.
    // Made together, the blueprint was out of date the moment the systems landed.
    const { status, stopped } = s.connects;
    if (status === "working" || (status === "idle" && !stopped)) return;
    const bp = s.blueprints[stream];
    if (!bp || (bp.status === "idle" && !bp.stopped)) void startBlueprint(stream);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stream, big, s.connects.status]);

  const info = useMemo(() => stepIndex(s.runs), [s.runs]);
  const bp = stream ? s.blueprints[stream] : undefined;
  const connects = s.connects.data;
  const ints = (connects?.integrations ?? []).filter(
    (i) => i?.id && i.what && i.from && i.to && lens.inLens(i.map),
  );
  const touched = new Set(ints.flatMap((i) => [i.from, i.to]));
  const systems = (connects?.systems ?? []).filter(
    (x) => x?.id && x.name && (lens.all || touched.has(x.id)),
  );
  const open = ints.filter(integrationOpen).length;
  const objects = (s.registers.data?.objects ?? []).filter(
    (o) => o?.id && o.name && lens.inLens(o.map),
  );
  const reports = (s.registers.data?.reports ?? []).filter(
    (r) => r?.id && r.name && lens.inLens(r.map),
  );

  // Data and reports are only worked out when one of their tabs is opened, and
  // after the systems view, whose system names they use.
  useEffect(() => {
    if (!done.length || (on !== "dm" && on !== "rp")) return;
    const { status, stopped } = s.connects;
    if (status === "working" || (status === "idle" && !stopped)) return;
    if (s.registers.status === "idle" && !s.registers.stopped) void startRegisters();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, s.connects.status]);

  const exportAll = () => {
    const book = designBook(s, lens);
    if (book)
      downloadXlsx(
        `${exportStem(s.intake.organisation || "", "service-design")}.xlsx`,
        book.sheets,
        book.readme,
      );
  };

  return (
    <SiteShell wide={done.length > 0}>
      <div
        className={`ezd ezrp-stream px-4 ${done.length ? "w-full max-w-none py-4 md:px-6" : "mx-auto max-w-6xl px-5 py-10"}`}
      >
        {!done.length ? (
          <NeedsMaps />
        ) : (
          <>
            <PageHead
              eyebrow={`Scope · ${stream || "Service design"}`}
              title="Design the service, then the system"
              sub={`Built from your ${done.length} maps${s.scope.data ? " and the scope" : ""}. Every cell traces back to a step, a pain point or a gap. Click any cell to edit it. The decisions you make here go into your plan.`}
              actions={
                <>
                  <Button size="sm" variant="outline" onClick={() => window.print()}>
                    <Printer /> Print or PDF
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={exportAll}
                    disabled={!ints.length && !objects.length && !reports.length && !bp?.data}
                  >
                    <Download /> Excel
                  </Button>
                </>
              }
            />
            <div className="h-3" />
            <ScopeTabs on={on} zoom={on === "bp"} />

            {/* ---------------------------------------------------------- blueprint */}
            {on === "bp" && big && (
              <BigPicture
                streams={streams}
                onOpen={(v) => {
                  setStream(v);
                  setSession({ zoom: "close" });
                }}
              />
            )}
            {on === "bp" && !big && (
              <>
                <div className="sech" id="bp">
                  <h2>Service blueprint: {stream}</h2>
                  <span className="flex flex-wrap items-center gap-2">
                    {bp?.data?.stages?.length ?? 0} stages · draft for review ·
                    <select
                      value={stream}
                      onChange={(e) => setStream(e.target.value)}
                      className="rounded-md border border-border bg-white px-2 py-1 text-sm text-foreground"
                      aria-label="Value stream"
                    >
                      {streams.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                    {bp?.status === "done" && (
                      <Versions
                        what="this blueprint"
                        madeAt={bp.madeAt}
                        history={bp.history}
                        data={bp.data}
                        basis={bp.basis}
                        inputs={bp.inputs}
                        now={inputsNow("blueprint", stream)}
                        error={bp.error}
                        cut={bp.cut}
                        onRegenerate={() => void startBlueprint(stream)}
                        onRestore={(i) => restoreBlueprint(stream, i)}
                        onStamp={(n) => stampBlueprint(stream, n)}
                      />
                    )}
                  </span>
                </div>
                {bp?.status === "error" && (
                  <ErrorNote
                    text={bp.error ?? "Couldn't draft the blueprint."}
                    onRetry={() => void startBlueprint(stream)}
                  />
                )}
                {bp?.status === "working" && (
                  <AiWorking
                    text={`Drafting the future-state blueprint for ${stream}…`}
                    phase={bp}
                    onStop={() => stopGenerating("blueprint", stream)}
                    reads={`The ${stream} maps and scope`}
                  />
                )}
                {bp?.status === "idle" && bp.stopped && (
                  <GenerateCard
                    what="this blueprint"
                    onGenerate={() => void startBlueprint(stream)}
                  />
                )}
                {bp?.data && <BasisBanner stream={stream} basis={bp.data.basis} />}
                {bp?.data && (
                  <BlueprintGrid
                    stream={stream}
                    bp={bp.data}
                    info={info}
                    working={bp.status === "working"}
                  />
                )}
                <p className="mt-3 text-[13px] text-muted-foreground">
                  Every row except "Today" is generic good practice for {stream}, not drawn from how
                  you work now. The pink row is today, from your maps, so you can see the gap. Your
                  organisation sets its own future state using the steps below.
                </p>
                {bp?.data && (bp.data.decide?.length ?? 0) > 0 && (
                  <DecideSteps steps={bp.data.decide!} />
                )}
                {bp?.data && (bp.data.decisions?.length ?? 0) > 0 && (
                  <DecisionTable
                    stream={stream}
                    decisions={bp.data.decisions!}
                    info={info}
                    focus={search.decision}
                    onFocus={(key) =>
                      patchSearch({
                        decision: key ?? null,
                        tab: "bp",
                        stream: stream || null,
                      })
                    }
                  />
                )}
              </>
            )}

            {/* ---------------------------------------------------------- context diagram */}
            {on === "ctx" && (
              <>
                <div className="sech" id="ctx">
                  <h2>How it connects</h2>
                  <span>
                    {systems.length} systems from your maps · solid = agreed hand-off · dashed =
                    still to decide
                  </span>
                  {(systems.length > 0 || s.connects.status === "working") && (
                    <div className="view-toggle ml-auto" role="group" aria-label="Diagram view">
                      {(["visual", "detail"] as const).map((v) => (
                        <button
                          key={v}
                          type="button"
                          aria-pressed={connectView === v}
                          onClick={() => setConnectView(v)}
                        >
                          {v === "visual" ? "Visual" : "Detail"}
                        </button>
                      ))}
                    </div>
                  )}
                  {s.connects.status === "done" && (
                    <Versions
                      what="this"
                      madeAt={s.connects.madeAt}
                      history={s.connects.history}
                      data={s.connects.data}
                      basis={s.connects.basis}
                      inputs={s.connects.inputs}
                      now={inputsNow("connects")}
                      error={s.connects.error}
                      cut={s.connects.cut}
                      onRegenerate={() => void startConnects()}
                      onRestore={(i) => restorePhase("connects", i)}
                      onStamp={(n) => stampPhase("connects", n)}
                    />
                  )}
                </div>
                {s.connects.status === "error" && (
                  <ErrorNote
                    text={s.connects.error ?? "Couldn't work out the systems."}
                    onRetry={() => void startConnects()}
                  />
                )}
                {s.connects.status === "working" && (
                  <AiWorking
                    text="Finding every system on your maps and how each one connects…"
                    phase={s.connects}
                    onStop={() => stopGenerating("connects")}
                    reads={`${done.length} maps and the scope`}
                  />
                )}
                {s.connects.status === "idle" && s.connects.stopped && (
                  <GenerateCard what="the systems view" onGenerate={() => void startConnects()} />
                )}
                {(systems.length > 0 || s.connects.status === "working") && (
                  <ContextDiagram
                    systems={systems}
                    ints={ints}
                    standards={connects?.standards ?? ""}
                    extensions={connects ? (connects.extensions ?? undefined) : []}
                    layers={connects?.layers}
                    allSystems={connects?.systems ?? []}
                    view={connectView}
                  />
                )}
                <div className="legend">
                  {(["adopt", "integrate", "retain", "decide", "retire"] as const).map((d) => (
                    <span key={d}>
                      <i style={{ borderColor: BORDER[d], background: FILL[d] }} />
                      {d === "adopt" ? "Adopt (standard)" : dispositionLabel[d]}
                    </span>
                  ))}
                </div>
              </>
            )}

            {/* ---------------------------------------------------------- integrations */}
            {on === "ig" && (
              <>
                <div className="sech" id="ig">
                  <h2>Integrations</h2>
                  <span>
                    {ints.length} hand-offs · {open} decision{open === 1 ? "" : "s"} open · each one
                    becomes a design and test task in your plan
                  </span>
                </div>
                {ints.length > 0 && !ints.some((i) => i.frequency || i.owner) && (
                  <p className="mb-2 text-[13px] text-muted-foreground">
                    Made before frequency, volume, owner and failure handling were added. Regenerate
                    on How it connects to fill them, or type them in.
                  </p>
                )}
                {ints.length > 0 && <IntegrationTable ints={ints} systems={systems} info={info} />}
                {connects?.blocking && s.connects.status === "done" && (
                  <div className="callout">
                    <b>Decisions that block design:</b> {connects.blocking}
                  </div>
                )}
              </>
            )}

            {/* ------------------------------------------- data migration and reports */}
            {(on === "dm" || on === "rp") && (
              <>
                <div className="sech" id={on}>
                  <h2>{on === "dm" ? "Data migration" : "Reports"}</h2>
                  <span>
                    {on === "dm"
                      ? `${objects.length} kinds of record · ${objects.filter((o) => o.treatment === "decide").length} to decide · click a cell to change it`
                      : `${reports.length} reports · ${reports.filter((r) => r.action === "decide").length} to decide · click a cell to change it`}
                  </span>
                  {s.registers.status === "done" && (
                    <Versions
                      what="the data and report registers"
                      madeAt={s.registers.madeAt}
                      history={s.registers.history}
                      data={s.registers.data}
                      basis={s.registers.basis}
                      inputs={s.registers.inputs}
                      now={inputsNow("registers")}
                      error={s.registers.error}
                      cut={s.registers.cut}
                      onRegenerate={() => void startRegisters()}
                      onRestore={(i) => restorePhase("registers", i)}
                      onStamp={(n) => stampPhase("registers", n)}
                    />
                  )}
                </div>
                {s.registers.status === "error" && (
                  <ErrorNote
                    text={s.registers.error ?? "Couldn't list the data and reports."}
                    onRetry={() => void startRegisters()}
                  />
                )}
                {s.registers.status === "working" && (
                  <AiWorking
                    text="Listing the data to move and the reports people rely on…"
                    phase={s.registers}
                    onStop={() => stopGenerating("registers")}
                    reads={`${done.length} maps, the scope and the systems`}
                  />
                )}
                {s.registers.status === "idle" && s.registers.stopped && (
                  <GenerateCard
                    what="the data and report registers"
                    onGenerate={() => void startRegisters()}
                  />
                )}
                {on === "dm" && objects.length > 0 && <DataTable rows={objects} info={info} />}
                {on === "rp" && reports.length > 0 && <ReportTable rows={reports} info={info} />}
              </>
            )}

            {s.connects.status === "done" && (
              <div className="mt-6">
                <NextBanner
                  title="Next: the plan"
                  sub="Every integration, decision and moment that matters becomes a task, a test or a risk across the five gates."
                  to="/app/plan"
                  label="Build the plan"
                />
              </div>
            )}
          </>
        )}
      </div>
    </SiteShell>
  );
}

// ---------------------------------------------------------------- blueprint

type Field = Exclude<keyof BlueprintStage, "steps" | "disposition" | "map">;

function setStage(stream: string, i: number, field: Field, value: string) {
  setSession((cur) => {
    const p = cur.blueprints[stream];
    if (!p?.data) return {};
    const stages = p.data.stages.map((st, j) => (j === i ? { ...st, [field]: value } : st));
    return { blueprints: { ...cur.blueprints, [stream]: { ...p, data: { ...p.data, stages } } } };
  });
}

function Cell({
  stream,
  i,
  field,
  value,
  cls = "",
  editable,
  children,
}: {
  stream: string;
  i: number;
  field: Field;
  value: string;
  cls?: string;
  editable: boolean;
  children?: ReactNode;
}) {
  // An emptied cell stays editable once the blueprint is finished; before that it is still to come.
  if (!value && !children && !editable) return <div className={`c pending ${cls}`} />;
  return (
    <div data-stream className={`c ${cls}`}>
      {children}
      <span
        contentEditable={editable}
        suppressContentEditableWarning
        className={`outline-none ${value ? "" : "block min-h-[1.2em]"}`}
        onBlur={(e) => {
          const v = e.currentTarget.textContent ?? "";
          if (v !== value) setStage(stream, i, field, v);
        }}
      >
        {value}
      </span>
    </div>
  );
}

function BlueprintGrid({
  stream,
  bp,
  info,
  working,
}: {
  stream: string;
  bp: Partial<Blueprint>;
  info: ReturnType<typeof stepIndex>;
  working: boolean;
}) {
  const stages = (bp.stages ?? []).filter((st) => st?.name);
  if (!stages.length) return null;
  const n = stages.length;
  const edit = !working;
  const row = (
    label: string,
    sub: string,
    field: Field,
    cls = "",
    render?: (st: BlueprintStage) => ReactNode,
  ) => (
    <>
      <div className="lab">
        {label}
        <span>{sub}</span>
      </div>
      {stages.map((st, i) => (
        <Cell
          key={i}
          stream={stream}
          i={i}
          field={field}
          value={(st[field] as string | undefined) ?? ""}
          cls={cls}
          editable={edit}
        >
          {render?.(st)}
        </Cell>
      ))}
    </>
  );
  const line = (t: string) => <div className="line">{t}</div>;
  return (
    // Ask for as much width as the stages want; the CSS gives it up to the
    // screen's width and only scrolls sideways beyond that.
    <div className="bpwrap" style={{ "--need": `${170 + n * 250 + 40}px` } as CSSProperties}>
      <div className="bp" style={{ "--n": n } as CSSProperties}>
        <div />
        {stages.map((st, i) => (
          <div key={i} id={`bp-stage-${i}`} className="st" style={{ scrollMarginTop: 96 }}>
            <small>STAGE {i + 1}</small>
            <b>{st.name}</b>
            <span>{st.goal}</span>
          </div>
        ))}
        {row("Touchpoints", "What people use", "touch")}
        {row(`${bp.actor || "Customer"} does`, "Person served", "does")}
        {row(`${bp.actor || "Customer"} feels`, "In their words", "feels", "feel")}
        {line("Line of interaction")}
        {row("Frontstage", bp.frontActor || "Team in front", "front")}
        {line("Line of visibility")}
        {row("Backstage", bp.backActor || "Support", "back", "back")}
        {line("Line of internal interaction")}
        {row("Systems and records", "Typical target", "system", "sys", (st) =>
          st.disposition ? (
            <span className={`d ${st.disposition}`}>
              {dispositionLabel[st.disposition] ?? st.disposition}
            </span>
          ) : null,
        )}
        <div className="lab">
          Today<span>From your maps</span>
        </div>
        {stages.map((st, i) =>
          st.today ? (
            <div key={i} className="c today">
              <span
                contentEditable={edit}
                suppressContentEditableWarning
                className="outline-none"
                onBlur={(e) => {
                  const v = e.currentTarget.textContent ?? "";
                  if (v !== st.today) setStage(stream, i, "today", v);
                }}
              >
                {st.today}
              </span>{" "}
              {(st.steps ?? []).length > 0 && (
                <StepChips steps={st.steps} info={info.get(st.map)} mapId={st.map || undefined} />
              )}
            </div>
          ) : (
            <div key={i} className="c pending" />
          ),
        )}
        {row("Moment that matters", "Typical", "moment", "mom")}
        {row("What good looks like", "Typical outcome", "good", "good", () => "✓ ")}
      </div>
    </div>
  );
}

const CONF: Record<DesignDecision["confidence"], string> = {
  high: "Strong evidence",
  medium: "Some evidence",
  low: "Little evidence",
};

/** Says plainly what the future-state rows rest on, so nobody mistakes them for their design. */
function BasisBanner({ stream, basis }: { stream: string; basis?: string }) {
  return (
    <div className="basis">
      <b>Best-practice starting point, not your design.</b>{" "}
      {basis ||
        `The future-state rows show generic good practice for ${stream} in a modern ERP. They are not drawn from your current state, and your team decides the real future state.`}
    </div>
  );
}

/** The real-world steps an organisation takes to settle its own future state. */
function DecideSteps({ steps }: { steps: FutureStep[] }) {
  return (
    <>
      <div className="sech">
        <h2>Decide your future state</h2>
        <span>Steps your team takes in the real world</span>
      </div>
      <ol className="decide">
        {steps.map((s, i) => (
          <li key={i}>
            <small>STEP {i + 1}</small>
            <b>{s.step}</b>
            {s.who && (
              <span>
                <em>Who</em> {s.who}
              </span>
            )}
            {s.output && (
              <span>
                <em>You end with</em> {s.output}
              </span>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}

/** Each open design choice, with what we'd recommend from the evidence we have. */
function DecisionTable({
  stream,
  decisions,
  info,
  focus,
  onFocus,
}: {
  stream: string;
  decisions: DesignDecision[];
  info: ReturnType<typeof stepIndex>;
  focus?: string | undefined;
  onFocus?: ((key: string | undefined) => void) | undefined;
}) {
  const s = useSession();
  const mapName = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of s.runs) if (r.status === "done") m.set(r.id, r.map.name ?? r.name);
    return m;
  }, [s.runs]);
  const stages = s.blueprints[stream]?.data?.stages ?? [];
  const openKey = focus ?? null;
  const setOpenKey = (key: string | null) => onFocus?.(key ?? undefined);
  const [altDraft, setAltDraft] = useState("");

  useEffect(() => {
    if (!openKey) {
      setAltDraft("");
      return;
    }
    const d = decisions.find((x) => decisionKey(stream, x) === openKey);
    const choice = d ? s.decisionChoice?.[openKey] : undefined;
    setAltDraft(choice?.status === "alternative" ? (choice.note ?? "") : "");
  }, [openKey, stream, decisions, s.decisionChoice]);

  const setChoice = (key: string, status: "accepted" | "alternative", note?: string) => {
    const trimmed = note?.trim();
    const entry =
      status === "alternative"
        ? trimmed
          ? ({ status, note: trimmed } as const)
          : ({ status } as const)
        : ({ status } as const);
    setSession((cur) => ({
      decisionChoice: {
        ...cur.decisionChoice,
        [key]: entry,
      },
    }));
  };

  const scrollToStage = (stageName: string) => {
    const i = stages.findIndex((st) => st.name === stageName);
    if (i < 0) return;
    document
      .getElementById(`bp-stage-${i}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const open = openKey ? (decisions.find((d) => decisionKey(stream, d) === openKey) ?? null) : null;

  return (
    <>
      <div className="sech">
        <h2>Decisions and our recommendation</h2>
        <span>From what your files tell us. Yours to confirm.</span>
      </div>
      <div className="decs">
        {decisions.map((d, i) => {
          const key = decisionKey(stream, d);
          const choice = s.decisionChoice?.[key];
          const sourceName = d.map ? mapName.get(d.map) : undefined;
          return (
            <div
              key={i}
              role="button"
              tabIndex={0}
              className={`dec text-left transition hover:border-[oklch(0.19_0.03_165)]/50 ${
                choice ? "ring-1 ring-[oklch(0.19_0.03_165)]/25" : ""
              }`}
              onClick={() => {
                setOpenKey(key);
                setAltDraft(choice?.status === "alternative" ? (choice.note ?? "") : "");
              }}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                setOpenKey(key);
                setAltDraft(choice?.status === "alternative" ? (choice.note ?? "") : "");
              }}
            >
              <div className="dq">
                {d.stage && (
                  <small
                    className="cursor-pointer underline-offset-2 hover:underline"
                    onClick={(e) => {
                      e.stopPropagation();
                      scrollToStage(d.stage);
                    }}
                  >
                    {d.stage}
                  </small>
                )}
                <b>{d.question}</b>
                {choice && (
                  <span className="mt-1.5 inline-block rounded-full bg-[oklch(0.19_0.03_165)]/8 px-2 py-0.5 text-[11px] font-medium text-[oklch(0.19_0.03_165)]">
                    {choice.status === "accepted"
                      ? "Accepted our suggestion"
                      : `Your choice${choice.note ? `: ${choice.note}` : ""}`}
                  </span>
                )}
              </div>
              <div className="dr">
                <span className={`conf ${d.confidence}`}>{CONF[d.confidence] ?? d.confidence}</span>
                <p>
                  <em>We'd suggest</em> {d.recommendation}
                </p>
                {d.why && <p className="why2">{d.why}</p>}
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {(d.steps ?? []).length > 0 && (
                    <StepChips steps={d.steps} info={info.get(d.map)} mapId={d.map || undefined} />
                  )}
                  {d.map && (
                    <Link
                      to="/app/map"
                      search={{ map: d.map }}
                      onClick={(e) => e.stopPropagation()}
                      className="rounded border border-[#1a1a1a]/20 px-1.5 py-0.5 font-mono text-[11px] text-[#645185] underline-offset-2 hover:underline"
                      title="Open the source map"
                    >
                      Source{sourceName ? `: ${sourceName}` : ""}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Dialog
        open={!!open}
        onOpenChange={(next) => {
          if (!next) setOpenKey(null);
        }}
      >
        <DialogContent className="max-w-lg">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-xl leading-snug">
                  {open.question}
                </DialogTitle>
                <DialogDescription>
                  {open.stage ? `${open.stage} · ` : ""}
                  {CONF[open.confidence] ?? open.confidence}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <p>
                  <em className="not-italic font-semibold">We'd suggest</em> {open.recommendation}
                </p>
                {open.why && <p className="text-muted-foreground">{open.why}</p>}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(open.steps ?? []).length > 0 && (
                    <StepChips
                      steps={open.steps}
                      info={info.get(open.map)}
                      mapId={open.map || undefined}
                    />
                  )}
                  {open.map && (
                    <Link
                      to="/app/map"
                      search={{ map: open.map }}
                      className="rounded border border-[#1a1a1a]/20 px-1.5 py-0.5 font-mono text-[11px] text-[#645185] underline-offset-2 hover:underline"
                    >
                      Source{mapName.get(open.map) ? `: ${mapName.get(open.map)}` : ""}
                    </Link>
                  )}
                </div>
                {open.stage && (
                  <button
                    type="button"
                    className="text-xs text-[#645185] underline-offset-2 hover:underline"
                    onClick={() => {
                      scrollToStage(open.stage);
                      setOpenKey(null);
                    }}
                  >
                    Jump to stage on the blueprint
                  </button>
                )}
                <div>
                  <label
                    htmlFor="dec-alt"
                    className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground"
                  >
                    Your alternative (optional)
                  </label>
                  <Textarea
                    id="dec-alt"
                    value={altDraft}
                    onChange={(e) => setAltDraft(e.target.value)}
                    placeholder="If you choose differently, write it here"
                    className="mt-1.5 min-h-[72px]"
                  />
                </div>
              </div>
              <DialogFooter className="gap-2 sm:gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setChoice(decisionKey(stream, open), "alternative", altDraft);
                    setOpenKey(null);
                  }}
                >
                  Choose differently
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setChoice(decisionKey(stream, open), "accepted");
                    setOpenKey(null);
                  }}
                >
                  Accept recommendation
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

// ---------------------------------------------------------------- context diagram

/** One arrow between a system box and the ERP core, labelled with what moves. */
function Wire({
  sys,
  ints,
  side,
  compact,
}: {
  sys: SystemNode;
  ints: Integration[];
  side: "left" | "right";
  compact?: boolean;
}) {
  const mine = ints.filter((i) => i.from === sys.id || i.to === sys.id);
  if (!mine.length) return <div className="wire" />;
  const fromSys = mine.some((i) => i.from === sys.id);
  const toSys = mine.some((i) => i.to === sys.id) || mine.some((i) => /both/i.test(i.pattern));
  // Left boxes sit before the core, so "towards the ERP" points right; right boxes the reverse.
  const headEnd = side === "left" ? fromSys : toSys;
  const headStart = side === "left" ? toSys : fromSys;
  const dashed = mine.every((i) => !i.agreed);
  const short = (i: Integration) => {
    const raw = (i.label || i.what || "").trim();
    if (!compact) return raw;
    const first = raw.split(/[·|;,—–-]/)[0]?.trim() || raw;
    return first.length > 28 ? `${first.slice(0, 26)}…` : first;
  };
  const label = mine
    .map(short)
    .filter(Boolean)
    .slice(0, compact ? 1 : 2)
    .join(", ");
  const id = `ah-${sys.id}${compact ? "-v" : ""}`;
  return (
    <div className="wire" title={mine.map((i) => `${i.id}: ${i.what}`).join("\n")}>
      {label && (
        <div className={`mb-1 leading-tight${compact ? " wire-short" : ""}`}>
          {label}
          {!compact && dashed ? " (decide)" : ""}
        </div>
      )}
      <svg viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden>
        <defs>
          <marker
            id={id}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            markerUnits="userSpaceOnUse"
            orient="auto-start-reverse"
          >
            <path d="M0 1L10 5L0 9z" fill="currentColor" />
          </marker>
        </defs>
        <line
          x1="1"
          y1="6"
          x2="99"
          y2="6"
          stroke="currentColor"
          strokeWidth="1.6"
          vectorEffect="non-scaling-stroke"
          strokeDasharray={dashed ? "6 5" : undefined}
          markerEnd={headEnd ? `url(#${id})` : undefined}
          markerStart={headStart ? `url(#${id})` : undefined}
        />
      </svg>
    </div>
  );
}

function SysBox({ x, compact }: { x: SystemNode; compact?: boolean }) {
  const c = BORDER[x.disposition] ?? "var(--border)";
  const fill = FILL[x.disposition] ?? "var(--chip)";
  const status = dispositionLabel[x.disposition] ?? x.disposition;
  const tip = [x.role, x.note].filter(Boolean).join(" — ");
  if (compact) {
    return (
      <Commentable kind="system" id={x.id} label={x.name}>
        <div className="sysb compact" style={{ borderColor: c }} title={tip || undefined}>
          <b>{x.name}</b>
          <small style={{ color: c, background: fill }}>{status}</small>
        </div>
      </Commentable>
    );
  }
  return (
    <Commentable kind="system" id={x.id} label={x.name}>
      <div className="sysb" style={{ borderColor: c }} title={x.note}>
        <b>{x.name}</b>
        {x.role}
        <br />
        <small style={{ color: c }}>{status}</small>
        {x.note && (
          <span className="mt-0.5 block text-[11.5px] text-muted-foreground">{x.note}</span>
        )}
      </div>
    </Commentable>
  );
}

function ContextDiagram({
  systems,
  ints,
  standards,
  extensions,
  layers,
  allSystems,
  view,
}: {
  systems: SystemNode[];
  ints: Integration[];
  standards: string;
  extensions?: Extension[] | undefined;
  layers?: Layer[] | undefined;
  allSystems: SystemNode[];
  view: ConnectView;
}) {
  const s = useSession();
  const compact = view === "visual";
  const modules = (s.scope.data?.modules ?? []).filter((m) => m?.name);
  // Keep the two sides roughly even even when the model puts most on one side.
  let left = systems.filter((x) => x.side === "in");
  let right = systems.filter((x) => x.side !== "in");
  while (left.length > right.length + 1) right = [...right, left.pop()!];
  while (right.length > left.length + 1) left = [...left, right.pop()!];
  const rows = Math.max(left.length, right.length, 1);
  const at = (c: number, r: number | string) =>
    ({ "--c": c, "--r": typeof r === "number" ? r + 1 : r }) as CSSProperties;

  return (
    <div className={`ctx${compact ? " visual" : " detail"}`}>
      {left.flatMap((x, i) => [
        <div key={x.id} className="cell" style={at(1, i)}>
          <SysBox x={x} compact={compact} />
        </div>,
        <div key={`${x.id}-w`} className="cell wirecell" style={at(2, i)}>
          <Wire sys={x} ints={ints} side="left" compact={compact} />
        </div>,
      ])}
      <div className="cell core" style={at(3, `1 / span ${rows}`)}>
        <h4>New ERP</h4>
        <h5>Standard modules</h5>
        <div className="mods">
          {modules.length
            ? modules.map((m) => (
                <div key={m.id} title={compact ? m.why : undefined}>
                  <b>{m.name}</b>
                  {!compact && <span className="line-clamp-2 text-muted-foreground">{m.why}</span>}
                </div>
              ))
            : [1, 2, 3, 4, 5, 6].map((k) => (
                <div key={k} className={compact ? "h-8 opacity-50" : "h-14 opacity-50"} />
              ))}
        </div>
        {(extensions?.length ?? 0) > 0 && (
          <>
            <h5>Beyond standard</h5>
            <div className="mods ext">
              {extensions!
                .filter((x) => x?.name)
                .map((x) => (
                  <div key={x.id} title={x.why}>
                    <small>{extKindLabel[x.kind] ?? x.kind}</small>
                    <b>{x.name}</b>
                    {!compact && (
                      <span className="line-clamp-3 text-muted-foreground">{x.why}</span>
                    )}
                  </div>
                ))}
            </div>
          </>
        )}
        {standards && !compact && (
          <div className="mt-3 rounded-[9px] bg-[#eef0ea] px-3 py-2.5 text-[12.5px]">
            <b>Configuration standards</b> · {standards}
          </div>
        )}
        {standards && compact && (
          <div className="std-chip" title={standards}>
            Standards set
          </div>
        )}
        {!extensions && !compact && (
          <p className="mt-3 text-[12px] text-muted-foreground">
            Made before non-standard modules and layers were added. Regenerate to see them.
          </p>
        )}
      </div>
      {right.flatMap((x, i) => [
        <div key={`${x.id}-w`} className="cell wirecell" style={at(4, i)}>
          <Wire sys={x} ints={ints} side="right" compact={compact} />
        </div>,
        <div key={x.id} className="cell" style={at(5, i)}>
          <SysBox x={x} compact={compact} />
        </div>,
      ])}
      {(layers ?? [])
        .filter((l) => l?.name)
        .map((l, i) => (
          <div
            key={l.id}
            className="cell layer"
            style={at(1, rows + i)}
            title={compact ? l.what : undefined}
          >
            <div className="lname">
              <b>{l.name}</b>
              {!compact && <span>{l.what}</span>}
            </div>
            <div className="lparts">
              {(l.parts ?? []).map((p) => {
                const decide = /\(decide\)/i.test(p);
                const bare = p.replace(/\s*\(decide\)/i, "").trim();
                const sys = allSystems.find((x) => x.id === bare || x.id === p);
                const label = sys ? sys.name : bare === "erp" ? "ERP" : bare;
                return (
                  <span
                    key={p}
                    className={decide ? "decide" : ""}
                    style={
                      sys && !decide
                        ? {
                            borderColor: BORDER[sys.disposition],
                            background: compact ? FILL[sys.disposition] : undefined,
                          }
                        : undefined
                    }
                  >
                    {label}
                    {decide && <small>decide</small>}
                  </span>
                );
              })}
              {!compact && l.note && <em>{l.note}</em>}
            </div>
          </div>
        ))}
    </div>
  );
}

// ------------------------------------------------- data migration and reports

/** One editable cell: saved when you leave it. Empty ones say what goes there. */
function TextCell({
  label,
  value,
  onSave,
}: {
  label: string;
  value: string;
  onSave: (v: string) => void;
}) {
  return (
    <span
      key={value}
      role="textbox"
      aria-label={label}
      tabIndex={0}
      contentEditable
      suppressContentEditableWarning
      data-empty="Add"
      className="block min-h-[1.3em] rounded-sm outline-none focus:ring-1 focus:ring-primary/50 empty:before:text-muted-foreground/60 empty:before:content-[attr(data-empty)]"
      onBlur={(e) => {
        const v = (e.currentTarget.textContent ?? "").trim();
        if (v !== value) onSave(v);
      }}
    >
      {value}
    </span>
  );
}

function setRegisterRow(list: "objects" | "reports", id: string, field: string, value: string) {
  setSession((cur) =>
    cur.registers.data
      ? {
          registers: {
            ...cur.registers,
            data: {
              ...cur.registers.data,
              [list]: cur.registers.data[list].map((x) =>
                x.id === id ? { ...x, [field]: value } : x,
              ),
            },
          },
        }
      : {},
  );
}

function DataTable({ rows, info }: { rows: DataObject[]; info: ReturnType<typeof stepIndex> }) {
  const cell = (o: DataObject, field: keyof DataObject & string, label: string) => (
    <TextCell
      label={`${label} for ${o.name}`}
      value={String(o[field] ?? "")}
      onSave={(v) => setRegisterRow("objects", o.id, field, v)}
    />
  );
  return (
    <div className="igwrap">
      <table className="ig wide">
        <thead>
          <tr>
            <th>ID</th>
            <th>Data</th>
            <th>Where it is now</th>
            <th>Treatment</th>
            <th>History to take</th>
            <th>Volume</th>
            <th>Owner</th>
            <th>Cleansing</th>
            <th>How to check it</th>
            <th>Comes from</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((o) => (
            <tr key={o.id}>
              <td className="id">{o.id}</td>
              <td>
                <Commentable kind="data_object" id={o.id} label={o.name} className="pr-8">
                  <b>{o.name}</b>
                  <span className="block text-[12px] text-muted-foreground">
                    {dataKindLabel[o.kind] ?? o.kind}
                  </span>
                  {o.decision && (
                    <span className="mt-1 block text-[12.5px] text-[oklch(0.42_0.1_5)]">
                      Ask: {o.decision}
                    </span>
                  )}
                </Commentable>
              </td>
              <td className="note">{cell(o, "source", "Where it is now")}</td>
              <td>
                <select
                  value={o.treatment}
                  onChange={(e) => setRegisterRow("objects", o.id, "treatment", e.target.value)}
                  className={`d ${TREATMENT_TONE[o.treatment] ?? "retain"} cursor-pointer border-0`}
                  aria-label={`Treatment for ${o.name}`}
                >
                  {DATA_TREATMENTS.map((t) => (
                    <option key={t} value={t}>
                      {treatmentLabel[t]}
                    </option>
                  ))}
                </select>
              </td>
              <td>{cell(o, "history", "History to take")}</td>
              <td>{cell(o, "volume", "Volume")}</td>
              <td>{cell(o, "owner", "Owner")}</td>
              <td className="note">{cell(o, "cleansing", "Cleansing")}</td>
              <td>{cell(o, "check", "How to check it")}</td>
              <td>
                <StepChips
                  steps={o.steps ?? []}
                  info={info.get(o.map)}
                  mapId={o.map || undefined}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ReportTable({ rows, info }: { rows: ReportItem[]; info: ReturnType<typeof stepIndex> }) {
  const cell = (r: ReportItem, field: keyof ReportItem & string, label: string) => (
    <TextCell
      label={`${label} for ${r.name}`}
      value={String(r[field] ?? "")}
      onSave={(v) => setRegisterRow("reports", r.id, field, v)}
    />
  );
  return (
    <div className="igwrap">
      <table className="ig wide">
        <thead>
          <tr>
            <th>ID</th>
            <th>Report</th>
            <th>Who reads it</th>
            <th>Frequency</th>
            <th>Today</th>
            <th>Data it needs</th>
            <th>Action</th>
            <th>Comes out of</th>
            <th>Owner</th>
            <th>Comes from</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="id">{r.id}</td>
              <td>
                <Commentable kind="report" id={r.id} label={r.name} className="pr-8">
                  <b>{r.name}</b>
                  {r.decision && (
                    <span className="mt-1 block text-[12.5px] text-[oklch(0.42_0.1_5)]">
                      Ask: {r.decision}
                    </span>
                  )}
                </Commentable>
              </td>
              <td>{cell(r, "audience", "Who reads it")}</td>
              <td>{cell(r, "frequency", "Frequency")}</td>
              <td className="note">{cell(r, "today", "Today")}</td>
              <td>{cell(r, "data", "Data it needs")}</td>
              <td>
                <select
                  value={r.action}
                  onChange={(e) => setRegisterRow("reports", r.id, "action", e.target.value)}
                  className={`d ${ACTION_TONE[r.action] ?? "retain"} cursor-pointer border-0`}
                  aria-label={`Action for ${r.name}`}
                >
                  {REPORT_ACTIONS.map((a) => (
                    <option key={a} value={a}>
                      {reportActionLabel[a]}
                    </option>
                  ))}
                </select>
              </td>
              <td>{cell(r, "delivery", "Where it comes out of")}</td>
              <td>{cell(r, "owner", "Owner")}</td>
              <td>
                {r.map ? (
                  <StepChips steps={r.steps ?? []} info={info.get(r.map)} mapId={r.map} />
                ) : (
                  <span className="text-[12px] text-muted-foreground">Scope</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------- integration register

function IntegrationTable({
  ints,
  systems,
  info,
}: {
  ints: Integration[];
  systems: SystemNode[];
  info: ReturnType<typeof stepIndex>;
}) {
  const s = useSession();
  const name = (id: string) =>
    id === "erp" ? "ERP" : (systems.find((x) => x.id === id)?.name ?? id);
  const mapName = (id: string) => {
    const r = s.runs.find((x) => x.id === id);
    return r ? (r.map.name ?? r.name) : "";
  };
  const setDisposition = (id: string, d: Disposition) =>
    setSession((cur) =>
      cur.connects.data
        ? {
            connects: {
              ...cur.connects,
              data: {
                ...cur.connects.data,
                integrations: cur.connects.data.integrations.map((i) =>
                  i.id === id ? { ...i, disposition: d, agreed: d !== "decide" } : i,
                ),
              } satisfies Connects,
            },
          }
        : {},
    );
  const setIntegration = (
    id: string,
    field: "frequency" | "volume" | "owner" | "failure",
    value: string,
  ) =>
    setSession((cur) =>
      cur.connects.data
        ? {
            connects: {
              ...cur.connects,
              data: {
                ...cur.connects.data,
                integrations: cur.connects.data.integrations.map((i) =>
                  i.id === id ? { ...i, [field]: value } : i,
                ),
              } satisfies Connects,
            },
          }
        : {},
    );
  return (
    <div className="igwrap">
      <table className="ig wide">
        <thead>
          <tr>
            <th>ID</th>
            <th>From → to</th>
            <th>What moves</th>
            <th>How it works today</th>
            <th>Pattern</th>
            <th>Frequency</th>
            <th>Volume</th>
            <th>Owner</th>
            <th>On failure</th>
            <th>Disposition</th>
            <th>Comes from</th>
          </tr>
        </thead>
        <tbody>
          {ints.map((i) => (
            <tr key={i.id}>
              <td className="id">{i.id}</td>
              <td>
                <b>{name(i.from)}</b> <span className="arrow">→</span> <b>{name(i.to)}</b>
              </td>
              <td>
                <Commentable kind="integration" id={i.id} label={i.what} className="pr-8">
                  {i.what}
                  {i.decision && (
                    <span className="mt-1 block text-[12.5px] text-[oklch(0.42_0.1_5)]">
                      Ask: {i.decision}
                    </span>
                  )}
                </Commentable>
              </td>
              <td className="note">{i.today}</td>
              <td>{i.pattern}</td>
              {(["frequency", "volume", "owner", "failure"] as const).map((f) => (
                <td key={f}>
                  <TextCell
                    label={`${f === "failure" ? "What happens on failure" : f} for ${i.what}`}
                    value={i[f] ?? ""}
                    onSave={(v) => setIntegration(i.id, f, v)}
                  />
                </td>
              ))}
              <td>
                <select
                  value={i.disposition}
                  onChange={(e) => setDisposition(i.id, e.target.value as Disposition)}
                  className={`d ${i.disposition} cursor-pointer border-0`}
                  aria-label="Disposition"
                >
                  {DISPOSITIONS.map((d) => (
                    <option key={d} value={d}>
                      {dispositionLabel[d]}
                    </option>
                  ))}
                </select>
                {i.dispositionNote && (
                  <span className="mt-1 block text-[12px] text-muted-foreground">
                    {i.dispositionNote}
                  </span>
                )}
              </td>
              <td>
                <StepChips
                  steps={i.steps ?? []}
                  info={info.get(i.map)}
                  mapId={i.map || undefined}
                />
                {mapName(i.map) && (
                  <span className="mt-1 block text-[11px] text-muted-foreground">
                    {mapName(i.map)}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Every value stream in view, a row each: stages, what good looks like, open decisions. */
function BigPicture({ streams, onOpen }: { streams: string[]; onOpen: (v: string) => void }) {
  const s = useSession();
  return (
    <div className="mt-4 space-y-4">
      {streams.map((v) => {
        const p = s.blueprints[v];
        const b = p?.data;
        const stages = (b?.stages ?? []).filter((x) => x?.name);
        const open = (b?.decisions ?? []).length;
        return (
          <section key={v} className="rounded-xl border border-border bg-white p-4 text-[#1a1a1a]">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-xl font-bold">{v}</h3>
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                {b ? (
                  <>
                    {stages.length} stages · {open} decision{open === 1 ? "" : "s"} to make
                  </>
                ) : p?.status === "working" ? (
                  "Drafting…"
                ) : (
                  "Not drafted yet"
                )}
                <Button size="sm" variant="outline" onClick={() => onOpen(v)}>
                  {b ? "Close up" : "Draft it"}
                </Button>
                <button
                  type="button"
                  className="text-xs underline"
                  onClick={() => toggleLens(v, true)}
                  title="Show only this area on every Scope tab"
                >
                  Only this area
                </button>
              </div>
            </div>
            {stages.length > 0 && (
              <div
                className="grid gap-2"
                style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, 150px), 1fr))` }}
              >
                {stages.map((st, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => onOpen(v)}
                    className="min-w-0 rounded-lg border border-[#dde4df] text-left text-[12.5px] transition hover:border-primary"
                  >
                    <div className="rounded-t-lg bg-[#0a2a20] px-3 py-2 text-white">
                      <span className="block font-mono text-[10px] uppercase tracking-[0.12em] opacity-70">
                        Stage {i + 1}
                      </span>
                      <span className="font-semibold">{st.name}</span>
                    </div>
                    {st.system && <div className="px-3 pt-2 text-[#164732]">{st.system}</div>}
                    {st.good && (
                      <div className="px-3 py-2 font-medium text-[#1f7a46]">✓ {st.good}</div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
