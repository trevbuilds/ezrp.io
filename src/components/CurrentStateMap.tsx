import {
  ChevronDown,
  Download,
  Pencil,
  FileJson,
  FileSpreadsheet,
  FileText,
  History,
  Image as ImageIcon,
  Package,
  Plus,
  Printer,
  X,
  Workflow,
} from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { MapEditor } from "@/components/MapEditor";
import { MapLayers } from "@/components/MapLayers";
import { pinChatTarget } from "@/components/StepChat";
import { MapLegend, Swimlane } from "@/components/Swimlane";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  addAssumption,
  addGap,
  closeGap,
  fillGap,
  isOpenGap,
  reopenGap,
  restoreMapVersion,
  undoMapEdit,
  updateAssumption,
  updateMapName,
  updatePain,
  updateQuestion,
  updateStep,
  saveMapStructure,
} from "@/lib/import/map-edits";
import { mapEditImpact, regenerateImpact, type ImpactArea } from "@/lib/import/map-impact";
import {
  asAssumptions,
  asPains,
  asQuestions,
  counts,
  drawable,
  numberSteps,
  type MapAssumption,
  type MapPain,
  type MapQuestion,
  type PartialMap,
  type Step,
} from "@/lib/import/process-map";
import { useSession } from "@/lib/import/session";
import { flowOrder, layoutMap, type PlacedStep } from "@/lib/import/swimlane-layout";
import type { Version } from "@/lib/import/versions";
import {
  downloadMapBpmn,
  downloadMapCsv,
  downloadMapDrawio,
  downloadMapJson,
  downloadMapPack,
  downloadMapPng,
  downloadMapSvg,
  downloadMapXlsx,
  downloadMapMermaid,
  type MapExport,
} from "@/lib/map-export";

/**
 * One current-state map laid out as a document, in the shape of the maps Trev
 * draws for clients: a provenance header that says it is a draft for
 * revalidation, three framing cards, the process swimlanes, BA elicitation
 * layers (stakeholders, personas, change, workshops, requirements), then the
 * narrative.
 *
 * Finished maps are editable in place via a popover anchored beside the
 * clicked step or list card: gaps, pains, open questions and assumptions,
 * with durable undo/restore on the map's Versions history.
 */

type Props = {
  map: PartialMap;
  organisation: string;
  files: string[];
  rows: number;
  preparedAt: string;
  /** Resolves "Sheet!C14" to the cell's text, when the source file is still open. */
  lookup?: (ref: string) => string | null;
  /** While the map is still streaming in. */
  live?: boolean;
  /** Saved map run id — needed to persist edits into the session/project. */
  runId?: string;
  /** Step or gap number from a deep-link (`4`, `G1`) — open and scroll to it. */
  focusNum?: string | null;
  /** Called once the deep-link focus has been applied (so the URL can clear). */
  onFocusHandled?: () => void;
};

type AnchorRect = {
  top: number;
  left: number;
  bottom: number;
  right: number;
  width: number;
  height: number;
};

type Selection =
  | { type: "step"; id: string; anchor: AnchorRect }
  | { type: "pain"; index: number; anchor: AnchorRect }
  | { type: "question"; index: number; anchor: AnchorRect }
  | { type: "assumption"; index: number; anchor: AnchorRect };

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "map";

function rectFromEl(el: Element): AnchorRect {
  const r = el.getBoundingClientRect();
  return {
    top: r.top,
    left: r.left,
    bottom: r.bottom,
    right: r.right,
    width: r.width,
    height: r.height,
  };
}

function rectFromSvg(
  svg: SVGSVGElement,
  box: { x: number; y: number; w: number; h: number },
): AnchorRect {
  const toScreen = (x: number, y: number) => {
    const pt = svg.createSVGPoint();
    pt.x = x;
    pt.y = y;
    const m = svg.getScreenCTM();
    if (!m) return { x, y };
    const p = pt.matrixTransform(m);
    return { x: p.x, y: p.y };
  };
  const tl = toScreen(box.x, box.y);
  const br = toScreen(box.x + box.w, box.y + box.h);
  return {
    top: tl.y,
    left: tl.x,
    bottom: br.y,
    right: br.x,
    width: br.x - tl.x,
    height: br.y - tl.y,
  };
}

export function CurrentStateMap({
  map,
  organisation,
  files,
  rows,
  preparedAt,
  lookup,
  live,
  runId,
  focusNum = null,
  onFocusHandled,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const impactRef = useRef<HTMLDivElement>(null);
  const session = useSession();
  const [selection, setSelection] = useState<Selection | null>(null);
  const [addingGap, setAddingGap] = useState(false);
  const [editing, setEditing] = useState(false);
  const [addingAssumption, setAddingAssumption] = useState(false);
  const [impact, setImpact] = useState<{ stepIds: string[]; areas: ImpactArea[] } | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [titleDraft, setTitleDraft] = useState(map.name ?? "");
  const { lanes, steps, flows } = useMemo(() => drawable(map), [map]);
  const order = useMemo(() => flowOrder(steps, flows).order, [steps, flows]);
  const nums = useMemo(() => numberSteps(order), [order]);
  const c = counts(map);
  const gaps = order.filter(isOpenGap);
  const pains = asPains(map.whereItGoesWrong);
  const questions = asQuestions(map.openQuestions);
  const assumptions = asAssumptions(map.assumptions);
  const name = map.name ?? "Mapping…";
  const programme = organisation ? `${organisation} ERP programme` : "ERP programme";
  const canEdit = !!runId && !live;
  const history = runId ? (session.runs.find((r) => r.id === runId)?.history ?? []) : [];
  const laneName = (id: string) => lanes.find((l) => l.id === id)?.name ?? id;

  useEffect(() => {
    setTitleDraft(map.name ?? "");
  }, [map.name]);

  useEffect(() => {
    if (!impact) return;
    impactRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [impact]);

  // Open and scroll to a step/gap referenced from design, gotchas, scope, etc.
  useEffect(() => {
    if (!focusNum || live) return;
    const id = [...nums.entries()].find(([, n]) => n === focusNum)?.[0];
    if (!id) {
      onFocusHandled?.();
      return;
    }
    const t = window.setTimeout(() => {
      const gapEl = document.querySelector<HTMLElement>(
        `[data-step-num="${CSS.escape(focusNum)}"]`,
      );
      if (gapEl) {
        setSelection({ type: "step", id, anchor: rectFromEl(gapEl) });
        gapEl.scrollIntoView({ behavior: "smooth", block: "center" });
      } else {
        const placed = layoutMap(lanes, steps, flows, 0).steps.find((s) => s.id === id);
        const svg = svgRef.current;
        if (placed && svg) {
          const box = {
            x: placed.cx - placed.w / 2,
            y: placed.cy - placed.h / 2,
            w: placed.w,
            h: placed.h,
          };
          setSelection({ type: "step", id, anchor: rectFromSvg(svg, box) });
          svg.closest(".overflow-x-auto")?.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
          setSelection({
            type: "step",
            id,
            anchor: { top: 120, left: 80, bottom: 200, right: 280, width: 200, height: 80 },
          });
          svgRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
      onFocusHandled?.();
    }, 120);
    return () => window.clearTimeout(t);
  }, [focusNum, live, nums, lanes, steps, flows, onFocusHandled]);

  const filesLine = files.length ? files.join(", ") : "your notes";
  const stepRefs = useMemo(
    () =>
      order
        .filter((s) => s.sources.length > 0)
        .map((s) => ({
          id: s.id,
          num: nums.get(s.id) ?? "",
          title: s.title,
          sources: s.sources,
        })),
    [order, nums],
  );

  const showImpact = (stepIds: string[]) => {
    if (!runId) return;
    queueMicrotask(() => {
      const areas = mapEditImpact(runId, stepIds);
      // Always surface the result — including an empty list so we can say
      // "No downstream impact" instead of going silent after Save.
      setImpact({ stepIds, areas });
      setPicked(new Set(areas.filter((a) => a.stale).map((a) => a.key + (a.stream ?? ""))));
    });
  };

  const closeEditor = () => setSelection(null);

  const afterSave = (stepIds: string[] = []) => {
    showImpact(stepIds);
  };

  return (
    <article className="csm rounded-2xl border border-border/80 bg-white p-6 text-[#1a1a1a] md:p-10">
      <header>
        <p className="text-sm text-[#6b6b6b]">
          {programme} · Current-state process map{map.valueStream ? ` · ${map.valueStream}` : ""}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {canEdit && runId ? (
            <Input
              className="h-auto border-transparent bg-transparent px-0 font-display text-3xl font-semibold leading-tight tracking-[-0.028em] shadow-none focus-visible:border-input focus-visible:bg-white focus-visible:px-3 md:text-4xl"
              value={titleDraft}
              aria-label="Map title"
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={() => {
                const v = titleDraft.trim();
                if (!v) {
                  setTitleDraft(map.name ?? "");
                  return;
                }
                if (v !== (map.name ?? "")) {
                  updateMapName(runId, v);
                  showImpact([]);
                }
              }}
            />
          ) : (
            <h2 className="font-display text-3xl font-semibold leading-tight tracking-[-0.028em] md:text-4xl">
              {name}
            </h2>
          )}
          <span className="rounded-full border border-[#ffdc4a]/80 bg-[#fff6b6] px-3 py-1 text-xs font-medium">
            Draft for revalidation
          </span>
        </div>
        <p className="mt-2 text-sm text-[#4a4a4a]">
          As at {fmtDate(preparedAt)} · from {filesLine} · {plural(c.steps, "step")},{" "}
          {plural(c.pains, "pain point")}, {plural(c.gaps, "gap")}
          {live ? " so far" : ""}
          {canEdit ? (
            <span className="print:hidden">
              {" "}
              · click a step, gap, pain, question or assumption to edit
            </span>
          ) : null}
        </p>
      </header>

      {impact && (
        <div ref={impactRef}>
          <ImpactPreview
            areas={impact.areas}
            picked={picked}
            setPicked={setPicked}
            onConfirm={() => {
              const chosen = impact.areas.filter((a) => picked.has(a.key + (a.stream ?? "")));
              void regenerateImpact(chosen);
              setImpact(null);
            }}
            onDismiss={() => setImpact(null)}
          />
        </div>
      )}

      <details className="group mt-4 rounded-lg bg-[#f3f3f3] text-sm leading-relaxed">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5">
          <ChevronDown className="size-4 shrink-0 transition group-open:rotate-180" />
          <span className="font-semibold">About this map</span>
          {map.howItDiffers && (
            <span className="line-clamp-1 text-[#4a4a4a] group-open:hidden">
              · {map.howItDiffers}
            </span>
          )}
        </summary>
        <div className="grid gap-4 px-4 pb-4 md:grid-cols-3">
          <Blurb title="What this is">{map.whatThisIs || (live ? "Writing…" : "")}</Blurb>
          <Blurb title="How it differs">
            {map.howItDiffers || (live ? "Writing…" : "Nothing in the notes sets this apart yet.")}
          </Blurb>
          <Blurb title="How it was made">
            Read from {rows.toLocaleString("en-AU")} rows. Only what the notes say; anything they
            don&rsquo;t is a gap. Click a step to edit it or see the cell it came from. Existing
            notes and pains stay as the current-state baseline; record how they will be addressed in
            the future state. A draft, not a requirement: check it with the people in each lane
            before design.
          </Blurb>
        </div>
      </details>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <MapLegend />
        {canEdit && (
          <Button type="button" size="sm" className="print:hidden" onClick={() => setEditing(true)}>
            <Pencil className="size-3.5" /> Edit map
          </Button>
        )}
        {!live && (
          <Exports
            svgRef={svgRef}
            map={map}
            order={order}
            nums={nums}
            organisation={organisation}
            files={files}
            preparedAt={preparedAt}
          />
        )}
      </div>
      <div className="relative mt-4 min-w-0 overflow-x-auto rounded-lg border border-[#e4e9e6] bg-white p-3">
        {steps.length === 0 ? (
          <div className="grid h-48 place-items-center text-sm text-[#6b6b6b]">
            {live ? "Reading the notes for this process…" : "No steps came back for this process."}
          </div>
        ) : (
          <Swimlane
            ref={svgRef}
            lanes={lanes}
            steps={steps}
            flows={flows}
            pendingRows={live ? 2 : 0}
            live={!!live}
            fill
            activeStep={selection?.type === "step" ? selection.id : null}
            onStep={(step, box) => {
              const svg = svgRef.current;
              if (!svg) {
                setSelection({
                  type: "step",
                  id: step.id,
                  anchor: { top: 120, left: 80, bottom: 200, right: 280, width: 200, height: 80 },
                });
                return;
              }
              setSelection({ type: "step", id: step.id, anchor: rectFromSvg(svg, box) });
            }}
          />
        )}
      </div>

      {canEdit && runId && editing && (
        <MapEditor
          map={map}
          onClose={() => setEditing(false)}
          onSave={(next, changed) => {
            saveMapStructure(runId, next);
            setEditing(false);
            setSelection(null);
            afterSave(changed);
          }}
        />
      )}

      <MapLayers map={map} live={!!live} />

      <div className="mt-3 gap-x-10 xl:columns-2">
        {(gaps.length > 0 || canEdit) && (
          <Section title="Gaps to validate" count={gaps.length} open>
            {canEdit && (
              <p className="mb-2 text-xs text-[#6b6b6b] print:hidden">
                Click a gap to edit wording, turn it into a step, or mark it validated — not needed.
                Missing something the notes never said? Add a gap.
              </p>
            )}
            <ul className="grid gap-2 md:grid-cols-2">
              {gaps.map((g) => (
                <li key={g.id}>
                  <button
                    type="button"
                    data-step-num={nums.get(g.id) ?? ""}
                    className={`w-full rounded-lg border-[1.5px] border-dashed border-[#5f7168] bg-[#ffffff] p-3 text-left text-sm transition print:cursor-default ${
                      selection?.type === "step" && selection.id === g.id
                        ? "ring-2 ring-[#0b5c3f] print:ring-0"
                        : "hover:border-[#0b5c3f]"
                    }`}
                    onClick={(e) =>
                      setSelection({ type: "step", id: g.id, anchor: rectFromEl(e.currentTarget) })
                    }
                  >
                    <b className="text-[#33433a]">{nums.get(g.id)}.</b> {g.title}
                    {g.detail && g.detail !== "Gap: still open" && (
                      <span className="text-[#4a4a4a]"> {g.detail}</span>
                    )}
                    <span className="block text-xs text-[#33433a]">
                      {g.edited ? "Gap: updated on this map" : "Gap: still open"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {canEdit && runId && (
              <div className="mt-3 break-inside-avoid print:hidden">
                {addingGap ? (
                  <AddGapForm
                    lanes={lanes}
                    onCancel={() => setAddingGap(false)}
                    onAdd={(title, detail, lane) => {
                      const id = addGap(runId, { title, detail, lane });
                      setAddingGap(false);
                      if (id) {
                        afterSave([id]);
                      }
                    }}
                  />
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setAddingGap(true)}
                  >
                    <Plus className="size-3.5" /> Add a gap
                  </Button>
                )}
              </div>
            )}
          </Section>
        )}

        {!!map.howItWorksToday?.length && (
          <Section title="How it works today" count={map.howItWorksToday.length}>
            <ol className="space-y-2 text-sm leading-relaxed">
              {map.howItWorksToday.map((h, i) => (
                <li key={i} className="flex gap-3">
                  <span className="w-6 shrink-0 text-right font-mono text-xs leading-6 text-[#6b6b6b]">
                    {nums.get(h?.stepId ?? "") ?? ""}
                  </span>
                  <span>{h?.text}</span>
                </li>
              ))}
            </ol>
          </Section>
        )}

        {pains.length > 0 && (
          <Section title="Where it goes wrong" count={pains.length} open>
            {canEdit && (
              <p className="mb-2 text-xs text-[#6b6b6b] print:hidden">
                Click a pain to record strategies or options, add notes, or mark it validated.
              </p>
            )}
            <div className="grid gap-3 md:grid-cols-2">
              {pains.map((w, i) => (
                <button
                  key={i}
                  type="button"
                  className={`rounded-lg border p-3 text-left text-sm transition print:cursor-default ${
                    w.closed ? "border-[#7a9280] bg-[#eef3ef]" : "border-[#ff6464] bg-[#ffc6c6]/40"
                  } ${
                    selection?.type === "pain" && selection.index === i
                      ? "ring-2 ring-[#0b5c3f] print:ring-0"
                      : "hover:brightness-[0.98]"
                  }`}
                  onClick={(e) =>
                    setSelection({ type: "pain", index: i, anchor: rectFromEl(e.currentTarget) })
                  }
                >
                  <p className="font-semibold">{w.title}</p>
                  <p className="mt-1 text-[#4a4a4a]">{w.text}</p>
                  {w.closed && (
                    <span className="mt-2 block text-xs font-medium text-[#3d5345]">
                      Validated · closed
                    </span>
                  )}
                  {!w.closed && w.strategies && (
                    <span className="mt-2 block text-xs text-[#6b6b6b]">
                      <span className="print:hidden">Has strategies recorded</span>
                      <span className="hidden print:inline">Options: {w.strategies}</span>
                    </span>
                  )}
                </button>
              ))}
            </div>
          </Section>
        )}

        {(assumptions.length > 0 || canEdit) && (
          <Section title="Assumptions" count={assumptions.length} open>
            {canEdit && (
              <p className="mb-2 text-xs text-[#6b6b6b] print:hidden">
                Facts this map rests on. Click to confirm, challenge, or record options and notes.
              </p>
            )}
            <ul className="grid gap-2 md:grid-cols-2">
              {assumptions.map((a, i) => (
                <li key={i}>
                  <button
                    type="button"
                    className={`w-full rounded-lg border p-3 text-left text-sm transition print:cursor-default ${
                      a.status === "confirmed"
                        ? "border-[#7a9280] bg-[#eef3ef]"
                        : a.status === "challenged"
                          ? "border-[#5f7168] bg-[#ffffff]"
                          : "border-[#d1d9d4] bg-[#f7f8fa]"
                    } ${
                      selection?.type === "assumption" && selection.index === i
                        ? "ring-2 ring-[#0b5c3f] print:ring-0"
                        : "hover:border-[#53b287]"
                    }`}
                    onClick={(e) =>
                      setSelection({
                        type: "assumption",
                        index: i,
                        anchor: rectFromEl(e.currentTarget),
                      })
                    }
                  >
                    <p className="font-semibold">{a.text}</p>
                    <span className="mt-1 block text-xs capitalize text-[#6b6b6b]">
                      {(a.status ?? "assumed").replace("-", " ")}
                      {a.strategies ? " · has options" : ""}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {canEdit && runId && (
              <div className="mt-3 break-inside-avoid print:hidden">
                {addingAssumption ? (
                  <AddAssumptionForm
                    onCancel={() => setAddingAssumption(false)}
                    onAdd={(text) => {
                      const idx = addAssumption(runId, { text, status: "assumed" });
                      setAddingAssumption(false);
                      if (idx !== null) afterSave([]);
                    }}
                  />
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setAddingAssumption(true)}
                  >
                    <Plus className="size-3.5" /> Add an assumption
                  </Button>
                )}
              </div>
            )}
          </Section>
        )}

        {(!!map.systems?.length || !!map.records?.length) && (
          <Section
            title="Systems and records"
            count={(map.systems?.length ?? 0) + (map.records?.length ?? 0)}
          >
            <div className="grid gap-6 md:grid-cols-2">
              <Pills
                title="Systems"
                items={map.systems ?? []}
                cls="border-[#2dc75c] bg-[#adf0c7] text-[#0c4a22]"
              />
              <Pills
                title="Records that move"
                items={map.records ?? []}
                cls="border-[#8f7fee] bg-[#dedaff] text-[#2e2573]"
              />
            </div>
          </Section>
        )}

        {map.notCovered && (
          <Section title="Not covered here">
            <p className="text-sm leading-relaxed text-[#4a4a4a]">{map.notCovered}</p>
          </Section>
        )}

        {questions.length > 0 && (
          <Section title="Open questions" count={questions.filter(isOpenQ).length} open>
            {canEdit && (
              <p className="mb-2 text-xs text-[#6b6b6b] print:hidden">
                Click a question to address or answer it, and keep notes with the map.
              </p>
            )}
            <ul className="grid gap-2 md:grid-cols-2">
              {questions.map((q, i) => (
                <li key={i}>
                  <button
                    type="button"
                    className={`w-full rounded-lg border p-3 text-left text-sm transition print:cursor-default ${
                      (q.status ?? "open") === "answered"
                        ? "border-[#7a9280] bg-[#eef3ef]"
                        : (q.status ?? "open") === "addressed"
                          ? "border-[#53b287] bg-[#f1f6f3]"
                          : "border-[#d1d9d4] bg-white"
                    } ${
                      selection?.type === "question" && selection.index === i
                        ? "ring-2 ring-[#0b5c3f] print:ring-0"
                        : "hover:border-[#53b287]"
                    }`}
                    onClick={(e) =>
                      setSelection({
                        type: "question",
                        index: i,
                        anchor: rectFromEl(e.currentTarget),
                      })
                    }
                  >
                    <p>{q.text}</p>
                    <span className="mt-1 block text-xs capitalize text-[#6b6b6b]">
                      {q.status ?? "open"}
                      {q.answer && (
                        <span className="normal-case">
                          <span className="print:hidden">
                            {` · ${q.answer.slice(0, 80)}${q.answer.length > 80 ? "…" : ""}`}
                          </span>
                          <span className="hidden print:inline">{` · ${q.answer}`}</span>
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {(stepRefs.length > 0 || files.length > 0) && (
          <Section title="References and sources" count={stepRefs.length || undefined} open>
            {files.length > 0 && (
              <p className="mb-2 text-sm text-[#4a4a4a]">Built from {files.join(", ")}.</p>
            )}
            {stepRefs.length > 0 && (
              <ul className="space-y-2 text-sm">
                {stepRefs.map((r) => (
                  <li key={r.id} className="break-inside-avoid">
                    <span className="font-medium">
                      {r.num ? `${r.num}. ` : ""}
                      {r.title}
                    </span>
                    <span className="mt-0.5 block font-mono text-xs text-[#2d483b]">
                      {r.sources.join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        )}
      </div>

      {!live && (
        <p className="mt-6 rounded-lg border border-[#ffdc4a] bg-[#fff6b6]/60 px-4 py-2.5 text-sm">
          <b>Before you use this:</b> walk it through with each lane, close the gaps, and note who
          confirmed it.
        </p>
      )}

      {selection && (
        <AnchoredEditor
          selection={selection}
          map={map}
          steps={steps}
          nums={nums}
          laneName={laneName}
          lookup={lookup}
          runId={runId}
          canEdit={canEdit}
          history={history}
          onClose={closeEditor}
          onSaved={(ids) => afterSave(ids)}
        />
      )}
    </article>
  );
}

const isOpenQ = (q: MapQuestion) => (q.status ?? "open") === "open";

function AnchoredEditor({
  selection,
  map,
  steps,
  nums,
  laneName,
  lookup,
  runId,
  canEdit,
  history,
  onClose,
  onSaved,
}: {
  selection: Selection;
  map: PartialMap;
  steps: Step[];
  nums: Map<string, string>;
  laneName: (id: string) => string;
  lookup?: ((ref: string) => string | null) | undefined;
  runId?: string | undefined;
  canEdit: boolean;
  history: Version<PartialMap>[];
  onClose: () => void;
  onSaved: (stepIds: string[]) => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: selection.anchor.top, left: selection.anchor.right + 12 });

  useLayoutEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const panel = el.getBoundingClientRect();
    const gap = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const a = selection.anchor;
    let left = a.right + gap;
    if (left + panel.width > vw - 8) left = a.left - panel.width - gap;
    if (left < 8) left = Math.max(8, Math.min(vw - panel.width - 8, a.left));
    let top = a.top;
    if (top + panel.height > vh - 8) top = Math.max(8, vh - panel.height - 8);
    if (top < 8) top = 8;
    setPos({ top, left });
    // Keep the selection roughly in view when the popover would sit off-screen.
    const mid = (a.top + a.bottom) / 2;
    if (mid < 48 || mid > vh - 48) {
      window.scrollBy({ top: mid - vh / 2, behavior: "smooth" });
    }
  }, [selection]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <>
      <button
        type="button"
        className="fixed inset-0 z-40 cursor-default bg-black/15 print:hidden"
        aria-label="Dismiss editor"
        onClick={onClose}
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        style={{ top: pos.top, left: pos.left }}
        className="fixed z-50 flex max-h-[min(36rem,calc(100vh-1rem))] w-[min(22rem,calc(100vw-1rem))] flex-col overflow-y-auto rounded-lg border border-[#d1d9d4] bg-white p-4 text-sm shadow-lg print:hidden"
      >
        {selection.type === "step" && (
          <StepEditor
            step={steps.find((s) => s.id === selection.id) ?? null}
            num={nums.get(selection.id) ?? ""}
            lane={laneName(steps.find((s) => s.id === selection.id)?.lane ?? "")}
            lookup={lookup}
            runId={runId}
            canEdit={canEdit}
            history={history}
            onClose={onClose}
            onSaved={onSaved}
          />
        )}
        {selection.type === "pain" && (
          <PainEditor
            pain={asPains(map.whereItGoesWrong)[selection.index] ?? null}
            index={selection.index}
            runId={runId}
            canEdit={canEdit}
            history={history}
            onClose={onClose}
            onSaved={() => onSaved([])}
          />
        )}
        {selection.type === "question" && (
          <QuestionEditor
            question={asQuestions(map.openQuestions)[selection.index] ?? null}
            index={selection.index}
            runId={runId}
            canEdit={canEdit}
            history={history}
            onClose={onClose}
            onSaved={() => onSaved([])}
          />
        )}
        {selection.type === "assumption" && (
          <AssumptionEditor
            assumption={asAssumptions(map.assumptions)[selection.index] ?? null}
            index={selection.index}
            runId={runId}
            canEdit={canEdit}
            history={history}
            onClose={onClose}
            onSaved={() => onSaved([])}
          />
        )}
      </aside>
    </>,
    document.body,
  );
}

function HistoryBlock({
  runId,
  history,
  onClose,
  onRestored,
}: {
  runId: string;
  history: Version<PartialMap>[];
  onClose: () => void;
  onRestored: () => void;
}) {
  if (!history.length) {
    return (
      <p className="mt-3 border-t border-[#e4e9e6] pt-3 text-[11px] text-[#6b6b6b]">
        No earlier versions yet. Each save keeps one so you can undo.
      </p>
    );
  }
  const when = (iso: string) =>
    new Date(iso).toLocaleString("en-AU", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  return (
    <div className="mt-3 space-y-2 border-t border-[#e4e9e6] pt-3">
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#6b6b6b]">
        <History className="size-3.5" /> Edit history
      </p>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="w-full"
        onClick={() => {
          if (undoMapEdit(runId)) {
            onRestored();
            onClose();
          }
        }}
      >
        Undo last change
      </Button>
      <ul className="max-h-36 space-y-2 overflow-y-auto">
        {history.slice(0, 6).map((v, i) => (
          <li key={`${v.at}-${i}`} className="flex items-start justify-between gap-2 text-xs">
            <span className="min-w-0">
              <span className="font-medium">{when(v.at)}</span>
              {v.note && <span className="block text-[#6b6b6b]">{v.note}</span>}
            </span>
            <button
              type="button"
              className="shrink-0 rounded border border-border px-2 py-0.5 hover:border-primary"
              onClick={() => {
                restoreMapVersion(runId, i);
                onRestored();
                onClose();
              }}
            >
              Restore
            </button>
          </li>
        ))}
      </ul>
      <p className="text-[11px] leading-snug text-[#6b6b6b]">
        Restoring keeps the version you&rsquo;re on. History is saved with the map.
      </p>
    </div>
  );
}

function PanelHeader({
  label,
  sub,
  onClose,
}: {
  label: string;
  sub?: string;
  onClose: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-2">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-[#6b6b6b]">{label}</p>
        {sub && <p className="mt-0.5 text-xs text-[#6b6b6b]">{sub}</p>}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close panel"
        className="text-[#6b6b6b] hover:text-black"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

function StepEditor({
  step,
  num,
  lane,
  lookup,
  runId,
  canEdit,
  history,
  onClose,
  onSaved,
}: {
  step: Step | null;
  num: string;
  lane: string;
  lookup?: ((ref: string) => string | null) | undefined;
  runId?: string | undefined;
  canEdit: boolean;
  history: Version<PartialMap>[];
  onClose: () => void;
  onSaved: (stepIds: string[]) => void;
}) {
  const [title, setTitle] = useState(step?.title ?? "");
  const [detail, setDetail] = useState(step?.detail ?? "");
  const [pain, setPain] = useState(step?.pain ?? "");
  const [severity, setSeverity] = useState<Step["severity"]>(step?.severity ?? "");
  const [strategies, setStrategies] = useState(step?.strategies ?? "");
  const [resolution, setResolution] = useState(step?.resolution ?? "");
  /** Baseline exists when the step already had a note — edits capture resolution. */
  const [hadDetail, setHadDetail] = useState(!!step?.detail?.trim());
  /** Baseline exists when the step already had a pain — edits capture strategies. */
  const [hadPain, setHadPain] = useState(!!step?.pain?.trim());
  const [savedFlash, setSavedFlash] = useState(false);

  // Reset the form when a different step is opened. Do not clear the save
  // flash when the same step's session copy updates after Save.
  useEffect(() => {
    setTitle(step?.title ?? "");
    setDetail(step?.detail ?? "");
    setPain(step?.pain ?? "");
    setSeverity(step?.severity ?? "");
    setStrategies(step?.strategies ?? "");
    setResolution(step?.resolution ?? "");
    setHadDetail(!!step?.detail?.trim());
    setHadPain(!!step?.pain?.trim());
    setSavedFlash(false);
  }, [step?.id]);

  useEffect(() => {
    setTitle(step?.title ?? "");
    setDetail(step?.detail ?? "");
    setPain(step?.pain ?? "");
    setSeverity(step?.severity ?? "");
    setStrategies(step?.strategies ?? "");
    setResolution(step?.resolution ?? "");
  }, [
    step?.title,
    step?.detail,
    step?.pain,
    step?.severity,
    step?.strategies,
    step?.resolution,
    step?.kind,
    step?.closed,
  ]);

  useEffect(() => {
    if (!savedFlash) return;
    const t = window.setTimeout(() => setSavedFlash(false), 2500);
    return () => window.clearTimeout(t);
  }, [savedFlash]);

  if (!step) {
    return (
      <>
        <PanelHeader label="Step" onClose={onClose} />
        <p className="mt-3 text-sm text-[#6b6b6b]">That step is no longer on the map.</p>
      </>
    );
  }

  const fields = () => ({ title, detail, pain, severity, strategies, resolution });
  const markSaved = () => {
    setSavedFlash(true);
    onSaved([step.id]);
  };
  const save = () => {
    if (!runId || !title.trim()) return;
    if (step.filledFromGap && step.kind === "task") fillGap(runId, step.id, fields());
    else updateStep(runId, step.id, fields());
    markSaved();
  };

  const lockNoteBaseline = step.kind !== "gap" && hadDetail;
  const showNoteResolution =
    lockNoteBaseline || !!resolution.trim() || (step.kind === "gap" && hadDetail);
  const showPainStrategies = hadPain || !!strategies.trim();

  return (
    <>
      <PanelHeader
        label={
          step.kind === "gap" ? (step.closed ? `Closed gap ${num}` : `Gap ${num}`) : `Step ${num}`
        }
        sub={`Lane: ${lane}`}
        onClose={onClose}
      />

      {canEdit && runId ? (
        <div className="mt-3 space-y-3">
          <label className="block text-xs text-[#6b6b6b]">
            Title
            <Input
              className="mt-1"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="What happens at this step"
            />
          </label>

          {lockNoteBaseline ? (
            <>
              <div className="rounded-md border border-[#e4e9e6] bg-[#f8f9fb] p-2.5">
                <p className="text-xs font-semibold text-[#6b6b6b]">Current note</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-[#4a4a4a]">
                  {detail.trim() || "—"}
                </p>
              </div>
              <label className="block text-xs text-[#6b6b6b]">
                How this is addressed
                <Textarea
                  className="mt-1 min-h-[72px]"
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                  maxLength={400}
                  placeholder="Future-state resolution, option, or change for this note"
                />
              </label>
            </>
          ) : (
            <>
              <label className="block text-xs text-[#6b6b6b]">
                Note
                <Textarea
                  className="mt-1 min-h-[72px]"
                  value={detail}
                  onChange={(e) => setDetail(e.target.value)}
                  maxLength={400}
                  placeholder="What happens here, or what is still unknown"
                />
              </label>
              {showNoteResolution && (
                <label className="block text-xs text-[#6b6b6b]">
                  How this is addressed
                  <Textarea
                    className="mt-1 min-h-[64px]"
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    maxLength={400}
                    placeholder="Future-state resolution, option, or change for this note"
                  />
                </label>
              )}
            </>
          )}

          {step.kind !== "gap" && (
            <>
              {showPainStrategies ? (
                <>
                  <div className="rounded-md border border-[#ff6464]/40 bg-[#ffc6c6]/30 p-2.5">
                    <p className="text-xs font-semibold text-[#6b6b6b]">
                      Current pain{severity ? ` (${severity})` : ""}
                    </p>
                    <p className="mt-1 text-sm text-[#4a4a4a] whitespace-pre-wrap">
                      {pain.trim() || "—"}
                    </p>
                  </div>
                  <label className="block text-xs text-[#6b6b6b]">
                    Strategies / options
                    <Textarea
                      className="mt-1 min-h-[64px]"
                      value={strategies}
                      onChange={(e) => setStrategies(e.target.value)}
                      maxLength={400}
                      placeholder="Ways to handle this in the future state, options to test"
                    />
                  </label>
                  <label className="block text-xs text-[#6b6b6b]">
                    Severity
                    <select
                      className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-sm"
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value as Step["severity"])}
                    >
                      <option value="">None</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </label>
                </>
              ) : (
                <>
                  <label className="block text-xs text-[#6b6b6b]">
                    Pain point
                    <Textarea
                      className="mt-1 min-h-[56px]"
                      value={pain}
                      onChange={(e) => setPain(e.target.value)}
                      maxLength={300}
                      placeholder="Leave blank if none"
                    />
                  </label>
                  <label className="block text-xs text-[#6b6b6b]">
                    Severity
                    <select
                      className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-sm"
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value as Step["severity"])}
                    >
                      <option value="">None</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </label>
                </>
              )}
            </>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" onClick={save} disabled={!title.trim()}>
              Save
            </Button>
            {step.kind === "gap" && !step.closed && (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={!title.trim()}
                  onClick={() => {
                    fillGap(runId, step.id, fields());
                    markSaved();
                  }}
                >
                  Turn into a step
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    closeGap(runId, step.id, fields());
                    markSaved();
                  }}
                >
                  Mark validated — not needed
                </Button>
              </>
            )}
            {(step.closed || step.filledFromGap) && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  reopenGap(runId, step.id, fields());
                  markSaved();
                }}
              >
                Reopen as gap
              </Button>
            )}
            {savedFlash && (
              <span role="status" className="text-xs font-medium text-[#3d5345]">
                Saved
              </span>
            )}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                pinChatTarget({
                  kind: "map_step",
                  id: step.id,
                  label: step.title || `Step ${num}`,
                });
                onClose();
              }}
            >
              Comment in chat
            </Button>
          </div>
          <HistoryBlock
            runId={runId}
            history={history}
            onClose={onClose}
            onRestored={() => onSaved(step ? [step.id] : [])}
          />
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          <p className="font-semibold">
            {num}. {step.title}
          </p>
          {step.detail && <p className="text-[#4a4a4a]">{step.detail}</p>}
          {step.resolution && (
            <p className="text-xs text-[#4a4a4a]">
              <b>How addressed:</b> {step.resolution}
            </p>
          )}
          {step.pain && (
            <p className="rounded border border-[#ff6464] bg-[#ffc6c6]/50 p-2 text-xs">
              <b>Pain point{step.severity ? ` (${step.severity})` : ""}:</b> {step.pain}
            </p>
          )}
          {step.strategies && (
            <p className="text-xs text-[#4a4a4a]">
              <b>Strategies / options:</b> {step.strategies}
            </p>
          )}
        </div>
      )}

      {step.sources.length > 0 && (
        <div className="mt-4 space-y-1.5 border-t border-[#e4e9e6] pt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#6b6b6b]">
            From your notes
          </p>
          {step.sources.slice(0, 4).map((ref) => {
            const text = lookup?.(ref);
            return (
              <p key={ref} className="text-xs leading-snug">
                <span className="font-mono text-[#2d483b]">{ref}</span>
                {text && <span className="block text-[#4a4a4a]">“{text.slice(0, 220)}”</span>}
              </p>
            );
          })}
        </div>
      )}
    </>
  );
}

function PainEditor({
  pain,
  index,
  runId,
  canEdit,
  history,
  onClose,
  onSaved,
}: {
  pain: MapPain | null;
  index: number;
  runId?: string | undefined;
  canEdit: boolean;
  history: Version<PartialMap>[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(pain?.title ?? "");
  const [text, setText] = useState(pain?.text ?? "");
  const [strategies, setStrategies] = useState(pain?.strategies ?? "");
  const [notes, setNotes] = useState(pain?.notes ?? "");

  useEffect(() => {
    setTitle(pain?.title ?? "");
    setText(pain?.text ?? "");
    setStrategies(pain?.strategies ?? "");
    setNotes(pain?.notes ?? "");
  }, [pain?.title, pain?.text, pain?.strategies, pain?.notes, pain?.closed, index]);

  if (!pain) {
    return (
      <>
        <PanelHeader label="Pain" onClose={onClose} />
        <p className="mt-3 text-sm text-[#6b6b6b]">That pain is no longer on the map.</p>
      </>
    );
  }

  const save = (closed = !!pain.closed) => {
    if (!runId || !title.trim()) return;
    updatePain(runId, index, { title, text, strategies, notes, closed });
    onSaved();
  };

  return (
    <>
      <PanelHeader label={pain.closed ? "Closed pain" : "Where it goes wrong"} onClose={onClose} />
      {canEdit && runId ? (
        <div className="mt-3 space-y-3">
          <label className="block text-xs text-[#6b6b6b]">
            Title
            <Input
              className="mt-1"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="A short name for it"
            />
          </label>
          <label className="block text-xs text-[#6b6b6b]">
            Description
            <Textarea
              className="mt-1 min-h-[64px]"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="What happens, and who it affects"
            />
          </label>
          <label className="block text-xs text-[#6b6b6b]">
            Strategies / options
            <Textarea
              className="mt-1 min-h-[64px]"
              value={strategies}
              onChange={(e) => setStrategies(e.target.value)}
              placeholder="Ways to handle this, options to test"
            />
          </label>
          <label className="block text-xs text-[#6b6b6b]">
            Notes
            <Textarea
              className="mt-1 min-h-[48px]"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Who said it, when, and anything to follow up"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" disabled={!title.trim()} onClick={() => save()}>
              Save
            </Button>
            {!pain.closed ? (
              <Button type="button" size="sm" variant="outline" onClick={() => save(true)}>
                Mark validated — closed
              </Button>
            ) : (
              <Button type="button" size="sm" variant="outline" onClick={() => save(false)}>
                Reopen pain
              </Button>
            )}
          </div>
          <HistoryBlock runId={runId} history={history} onClose={onClose} onRestored={onSaved} />
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          <p className="font-semibold">{pain.title}</p>
          <p className="text-[#4a4a4a]">{pain.text}</p>
        </div>
      )}
    </>
  );
}

function QuestionEditor({
  question,
  index,
  runId,
  canEdit,
  history,
  onClose,
  onSaved,
}: {
  question: MapQuestion | null;
  index: number;
  runId?: string | undefined;
  canEdit: boolean;
  history: Version<PartialMap>[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [text, setText] = useState(question?.text ?? "");
  const [answer, setAnswer] = useState(question?.answer ?? "");
  const [notes, setNotes] = useState(question?.notes ?? "");
  const [status, setStatus] = useState<MapQuestion["status"]>(question?.status ?? "open");

  useEffect(() => {
    setText(question?.text ?? "");
    setAnswer(question?.answer ?? "");
    setNotes(question?.notes ?? "");
    setStatus(question?.status ?? "open");
  }, [question?.text, question?.answer, question?.notes, question?.status, index]);

  if (!question) {
    return (
      <>
        <PanelHeader label="Open question" onClose={onClose} />
        <p className="mt-3 text-sm text-[#6b6b6b]">That question is no longer on the map.</p>
      </>
    );
  }

  const save = (nextStatus = status) => {
    if (!runId || !text.trim()) return;
    updateQuestion(runId, index, { text, answer, notes, status: nextStatus });
    onSaved();
  };

  return (
    <>
      <PanelHeader label="Open question" onClose={onClose} />
      {canEdit && runId ? (
        <div className="mt-3 space-y-3">
          <label className="block text-xs text-[#6b6b6b]">
            Question
            <Textarea
              className="mt-1 min-h-[56px]"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="What you still need to find out"
            />
          </label>
          <label className="block text-xs text-[#6b6b6b]">
            Answer / how to address it
            <Textarea
              className="mt-1 min-h-[64px]"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="What you found, or the next step to close it"
            />
          </label>
          <label className="block text-xs text-[#6b6b6b]">
            Notes
            <Textarea
              className="mt-1 min-h-[48px]"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Who said it, when, and anything to follow up"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" disabled={!text.trim()} onClick={() => save()}>
              Save
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setStatus("addressed");
                save("addressed");
              }}
            >
              Mark addressed
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setStatus("answered");
                save("answered");
              }}
            >
              Mark answered
            </Button>
            {status !== "open" && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setStatus("open");
                  save("open");
                }}
              >
                Reopen
              </Button>
            )}
          </div>
          <HistoryBlock runId={runId} history={history} onClose={onClose} onRestored={onSaved} />
        </div>
      ) : (
        <p className="mt-3">{question.text}</p>
      )}
    </>
  );
}

function AssumptionEditor({
  assumption,
  index,
  runId,
  canEdit,
  history,
  onClose,
  onSaved,
}: {
  assumption: MapAssumption | null;
  index: number;
  runId?: string | undefined;
  canEdit: boolean;
  history: Version<PartialMap>[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [text, setText] = useState(assumption?.text ?? "");
  const [strategies, setStrategies] = useState(assumption?.strategies ?? "");
  const [notes, setNotes] = useState(assumption?.notes ?? "");
  const [status, setStatus] = useState<MapAssumption["status"]>(assumption?.status ?? "assumed");

  useEffect(() => {
    setText(assumption?.text ?? "");
    setStrategies(assumption?.strategies ?? "");
    setNotes(assumption?.notes ?? "");
    setStatus(assumption?.status ?? "assumed");
  }, [assumption?.text, assumption?.strategies, assumption?.notes, assumption?.status, index]);

  if (!assumption) {
    return (
      <>
        <PanelHeader label="Assumption" onClose={onClose} />
        <p className="mt-3 text-sm text-[#6b6b6b]">That assumption is no longer on the map.</p>
      </>
    );
  }

  const save = (nextStatus = status) => {
    if (!runId || !text.trim()) return;
    updateAssumption(runId, index, { text, strategies, notes, status: nextStatus });
    onSaved();
  };

  return (
    <>
      <PanelHeader label="Assumption" onClose={onClose} />
      {canEdit && runId ? (
        <div className="mt-3 space-y-3">
          <label className="block text-xs text-[#6b6b6b]">
            Assumed fact
            <Textarea
              className="mt-1 min-h-[56px]"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="What you are taking as true until someone confirms it"
            />
          </label>
          <label className="block text-xs text-[#6b6b6b]">
            Strategies / options if it fails
            <Textarea
              className="mt-1 min-h-[64px]"
              value={strategies}
              onChange={(e) => setStrategies(e.target.value)}
              placeholder="What you would do if this proves wrong"
            />
          </label>
          <label className="block text-xs text-[#6b6b6b]">
            Notes
            <Textarea
              className="mt-1 min-h-[48px]"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Who said it, when, and anything to follow up"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" disabled={!text.trim()} onClick={() => save()}>
              Save
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setStatus("confirmed");
                save("confirmed");
              }}
            >
              Confirm
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setStatus("challenged");
                save("challenged");
              }}
            >
              Challenge
            </Button>
            {status !== "assumed" && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setStatus("assumed");
                  save("assumed");
                }}
              >
                Back to assumed
              </Button>
            )}
          </div>
          <HistoryBlock runId={runId} history={history} onClose={onClose} onRestored={onSaved} />
        </div>
      ) : (
        <p className="mt-3">{assumption.text}</p>
      )}
    </>
  );
}

function ImpactPreview({
  areas,
  picked,
  setPicked,
  onConfirm,
  onDismiss,
}: {
  areas: ImpactArea[];
  picked: Set<string>;
  setPicked: (next: Set<string>) => void;
  onConfirm: () => void;
  onDismiss: () => void;
}) {
  const keyOf = (a: ImpactArea) => a.key + (a.stream ?? "");
  if (!areas.length) {
    return (
      <div
        role="status"
        className="mt-4 rounded-lg border border-[#c6e6c8] bg-[#f3faf3] p-4 text-sm print:hidden"
      >
        <p className="font-semibold text-[#1a1a1a]">Saved</p>
        <p className="mt-1 text-[#4a4a4a]">
          No downstream impact. Nothing else on this project cites this change or needs regenerating
          from the updated map.
        </p>
        <div className="mt-3">
          <Button type="button" size="sm" variant="ghost" onClick={onDismiss}>
            Dismiss
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div
      role="status"
      className="mt-4 rounded-lg border border-[#c2e4d2] bg-[#f1f6f3] p-4 text-sm print:hidden"
    >
      <p className="font-semibold text-[#1a1a1a]">Saved — how this edit flows on</p>
      <p className="mt-1 text-[#4a4a4a]">
        Nothing regenerates until you confirm. Tick only the areas you want rebuilt from the updated
        map.
      </p>
      <ul className="mt-3 space-y-3">
        {areas.map((a) => {
          const k = keyOf(a);
          return (
            <li key={k} className="rounded-md border border-[#c2e4d2] bg-white p-3">
              <label className="flex cursor-pointer items-start gap-2">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={picked.has(k)}
                  onChange={(e) => {
                    const next = new Set(picked);
                    if (e.target.checked) next.add(k);
                    else next.delete(k);
                    setPicked(next);
                  }}
                />
                <span>
                  <span className="font-medium">{a.label}</span>
                  {a.stale && (
                    <span className="ml-2 rounded-full bg-[oklch(0.94_0.07_85)] px-2 py-0.5 text-[11px] font-medium text-[oklch(0.42_0.1_5)]">
                      Out of date
                    </span>
                  )}
                  {a.citations.length > 0 && (
                    <ul className="mt-1 list-disc pl-4 text-xs text-[#4a4a4a]">
                      {a.citations.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  )}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" size="sm" disabled={!picked.size} onClick={onConfirm}>
          Regenerate selected
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDismiss}>
          Not now
        </Button>
      </div>
    </div>
  );
}

function AddGapForm({
  lanes,
  onCancel,
  onAdd,
}: {
  lanes: { id: string; name: string }[];
  onCancel: () => void;
  onAdd: (title: string, detail: string, lane: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("Gap: still open");
  const [lane, setLane] = useState(lanes[0]?.id ?? "");
  return (
    <div className="rounded-lg border border-dashed border-[#5f7168] bg-[#ffffff] p-3">
      <p className="text-xs font-semibold text-[#33433a]">Add a missing gap</p>
      <label className="mt-2 block text-xs text-[#6b6b6b]">
        Title
        <Input
          className="mt-1 bg-white"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="For example Nobody owns supplier bank changes"
        />
      </label>
      <label className="mt-2 block text-xs text-[#6b6b6b]">
        Note
        <Textarea
          className="mt-1 min-h-[56px] bg-white"
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          placeholder="What is missing, and who would know"
        />
      </label>
      <label className="mt-2 block text-xs text-[#6b6b6b]">
        Lane
        <select
          className="mt-1 flex h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
          value={lane}
          onChange={(e) => setLane(e.target.value)}
        >
          {lanes.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </label>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={!title.trim() || !lane}
          onClick={() => onAdd(title, detail, lane)}
        >
          Add gap
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function AddAssumptionForm({
  onCancel,
  onAdd,
}: {
  onCancel: () => void;
  onAdd: (text: string) => void;
}) {
  const [text, setText] = useState("");
  return (
    <div className="rounded-lg border border-dashed border-[#d1d9d4] bg-[#f7f8fa] p-3">
      <p className="text-xs font-semibold text-[#2d483b]">Add an assumption</p>
      <label className="mt-2 block text-xs text-[#6b6b6b]">
        Assumed fact
        <Textarea
          className="mt-1 min-h-[56px] bg-white"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="What this map is taking as given"
        />
      </label>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button type="button" size="sm" disabled={!text.trim()} onClick={() => onAdd(text)}>
          Add assumption
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function Blurb({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-[#4a4a4a]">{children}</p>
    </div>
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function Section({
  title,
  count,
  open,
  children,
}: {
  title: string;
  count?: number | undefined;
  open?: boolean | undefined;
  children: React.ReactNode;
}) {
  open ??= true;
  return (
    <details open={open} className="group mb-3 break-inside-avoid border-t border-[#e4e9e6] pt-3">
      <summary className="flex cursor-pointer list-none items-center gap-2">
        <ChevronDown className="size-4 shrink-0 text-[#6b6b6b] transition group-open:rotate-180" />
        <h3 className="font-display text-lg font-semibold tracking-[-0.02em]">{title}</h3>
        {count !== undefined && <span className="text-sm text-[#6b6b6b]">{count}</span>}
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

function Pills({ title, items, cls }: { title: string; items: string[]; cls: string }) {
  if (!items.length) return null;
  return (
    <div>
      <h3 className="mb-3 font-display text-xl font-semibold tracking-[-0.02em]">{title}</h3>
      <div className="flex flex-wrap gap-2">
        {items.map((s) => (
          <span key={s} className={`rounded-full border px-3 py-1 text-xs font-medium ${cls}`}>
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- exports

function Exports({
  svgRef,
  ...rest
}: Omit<MapExport, "svg"> & { svgRef: React.RefObject<SVGSVGElement | null> }) {
  const btn =
    "inline-flex items-center gap-1.5 rounded border border-[#d1d9d4] bg-white px-2.5 py-1 text-xs text-[#2d483b] transition hover:border-[#53b287]";
  const run = (f: (m: MapExport) => unknown) => () => {
    const svg = svgRef.current;
    if (!svg) return;
    void Promise.resolve(f({ ...rest, svg })).catch(() => undefined);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <button
        type="button"
        className={`${btn} border-[#0f3d2e] bg-[#0f3d2e] text-white hover:border-[#17845a]`}
        onClick={run(downloadMapPack)}
        title="PNG, SVG, draw.io, BPMN, Excel, CSV and JSON in one zip, with a README"
      >
        <Package className="size-3.5" /> Map pack (.zip)
      </button>
      <button type="button" className={btn} onClick={run(downloadMapPng)}>
        <ImageIcon className="size-3.5" /> PNG
      </button>
      <button type="button" className={btn} onClick={run(downloadMapSvg)}>
        <Download className="size-3.5" /> SVG
      </button>
      <button
        type="button"
        className={btn}
        onClick={() => {
          document.querySelectorAll<HTMLDetailsElement>(".csm details").forEach((d) => {
            d.open = true;
          });
          window.print();
        }}
      >
        <Printer className="size-3.5" /> PDF
      </button>
      <button
        type="button"
        className={btn}
        onClick={run(downloadMapDrawio)}
        title="An editable diagram for draw.io (diagrams.net)"
      >
        <Workflow className="size-3.5" /> draw.io
      </button>
      <button
        type="button"
        className={btn}
        onClick={run(downloadMapBpmn)}
        title="BPMN 2.0, for process modelling tools"
      >
        <Workflow className="size-3.5" /> BPMN
      </button>
      <button
        type="button"
        className={btn}
        onClick={run(downloadMapMermaid)}
        title="Mermaid text, for wikis and documents that draw it"
      >
        <Workflow className="size-3.5" /> Mermaid
      </button>
      <button type="button" className={btn} onClick={run(downloadMapXlsx)}>
        <FileSpreadsheet className="size-3.5" /> Steps (Excel)
      </button>
      <button type="button" className={btn} onClick={run(downloadMapCsv)}>
        <FileText className="size-3.5" /> CSV
      </button>
      <button type="button" className={btn} onClick={run(downloadMapJson)}>
        <FileJson className="size-3.5" /> JSON
      </button>
    </div>
  );
}
