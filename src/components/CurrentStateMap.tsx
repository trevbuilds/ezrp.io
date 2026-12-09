import {
  ChevronDown,
  Download,
  FileJson,
  FileText,
  Image as ImageIcon,
  Plus,
  Printer,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { MapLegend, Swimlane } from "@/components/Swimlane";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  addGap,
  closeGap,
  fillGap,
  isOpenGap,
  reopenGap,
  updateMapName,
  updateStep,
} from "@/lib/import/map-edits";
import {
  mapEditImpact,
  regenerateImpact,
  type ImpactArea,
} from "@/lib/import/map-impact";
import {
  counts,
  drawable,
  numberSteps,
  type PartialMap,
  type Step,
} from "@/lib/import/process-map";
import { flowOrder } from "@/lib/import/swimlane-layout";

/**
 * One current-state map laid out as a document, in the shape of the maps Trev
 * draws for clients: a provenance header that says it is a draft for
 * revalidation, three framing cards, the swimlane, then the narrative.
 *
 * Finished maps are editable in place via a side panel: steps, pains and gaps
 * (fill, close as not needed, or reopen). After a save, an impact preview lists
 * what would change downstream — nothing regenerates until confirmed.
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
};

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "map";

export function CurrentStateMap({
  map,
  organisation,
  files,
  rows,
  preparedAt,
  lookup,
  live,
  runId,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const impactRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [addingGap, setAddingGap] = useState(false);
  const [impact, setImpact] = useState<{ stepIds: string[]; areas: ImpactArea[] } | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [titleDraft, setTitleDraft] = useState(map.name ?? "");
  const { lanes, steps, flows } = useMemo(() => drawable(map), [map]);
  const order = useMemo(() => flowOrder(steps, flows).order, [steps, flows]);
  const nums = useMemo(() => numberSteps(order), [order]);
  const c = counts(map);
  const gaps = order.filter(isOpenGap);
  const name = map.name ?? "Mapping…";
  const programme = organisation ? `${organisation} ERP programme` : "ERP programme";
  const canEdit = !!runId && !live;
  const active = activeId ? (steps.find((s) => s.id === activeId) ?? null) : null;
  const laneName = (id: string) => lanes.find((l) => l.id === id)?.name ?? id;

  useEffect(() => {
    setTitleDraft(map.name ?? "");
  }, [map.name]);

  useEffect(() => {
    if (!impact) return;
    impactRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [impact]);

  const filesLine = files.length ? files.join(", ") : "your notes";

  const showImpact = (stepIds: string[]) => {
    if (!runId) return;
    // Defer so session state from the edit is visible to the impact helpers.
    queueMicrotask(() => {
      const areas = mapEditImpact(runId, stepIds);
      // Always surface the result — including an empty list so we can say
      // "No downstream impact" instead of going silent after Save.
      setImpact({ stepIds, areas });
      setPicked(new Set(areas.filter((a) => a.stale).map((a) => a.key + (a.stream ?? ""))));
    });
  };

  return (
    <article className="csm rounded-2xl border border-border/80 bg-white p-6 text-[#1a1a1a] md:p-10">
      {/* ---------------------------------------------------------- header */}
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
          {canEdit ? " · click a step to edit" : ""}
        </p>
      </header>

      {impact && (
        <div ref={impactRef}>
          <ImpactPreview
            areas={impact.areas}
            picked={picked}
            setPicked={setPicked}
            onConfirm={() => {
              const chosen = impact.areas.filter((a) =>
                picked.has(a.key + (a.stream ?? "")),
              );
              regenerateImpact(chosen);
              setImpact(null);
            }}
            onDismiss={() => setImpact(null)}
          />
        </div>
      )}

      {/* ---------------------------------------------------------- framing, folded */}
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
            don&rsquo;t is a gap. Click a step to edit it or see the cell it came from. A draft, not
            a requirement: check it with the people in each lane before design.
          </Blurb>
        </div>
      </details>

      {/* ---------------------------------------------------------- the map + side panel */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <MapLegend />
        {!live && <Exports svgRef={svgRef} map={map} order={order} nums={nums} name={name} />}
      </div>
      <div
        className={`mt-4 grid gap-3 ${active ? "lg:grid-cols-[minmax(0,1fr)_20rem]" : ""}`}
      >
        <div className="relative min-w-0 overflow-x-auto rounded-lg border border-[#e3e8f0] bg-white p-3">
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
              activeStep={activeId}
              onStep={(step) => setActiveId(step.id)}
            />
          )}
        </div>
        {active && (
          <StepSidePanel
            step={active}
            num={nums.get(active.id) ?? ""}
            lane={laneName(active.lane)}
            lookup={lookup}
            runId={runId}
            canEdit={canEdit}
            onClose={() => setActiveId(null)}
            onSaved={(id) => showImpact([id])}
          />
        )}
      </div>

      {/* ---------------------------------------------------------- narrative */}
      <div className="mt-3 gap-x-10 xl:columns-2">
        {(gaps.length > 0 || canEdit) && (
          <Section title="Gaps to validate" count={gaps.length} open>
            {canEdit && (
              <p className="mb-2 text-xs text-[#6b6b6b]">
                Edit any step on the map. For a gap: save wording, turn it into a step, or mark it
                validated — not needed. Missing something the notes never said? Add a gap.
              </p>
            )}
            <ul className="grid gap-2 md:grid-cols-2">
              {gaps.map((g) => (
                <li
                  key={g.id}
                  className="rounded-lg border-[1.5px] border-dashed border-[#fe9f4d] bg-[#fff5ed] p-3 text-sm"
                >
                  <button
                    type="button"
                    className="w-full text-left"
                    onClick={() => setActiveId(g.id)}
                  >
                    <b className="text-[#b25a12]">{nums.get(g.id)}.</b> {g.title}
                    {g.detail && g.detail !== "Gap: still open" && (
                      <span className="text-[#4a4a4a]"> {g.detail}</span>
                    )}
                    <span className="block text-xs text-[#b25a12]">
                      {g.edited ? "Gap: updated on this map" : "Gap: still open"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {canEdit && runId && (
              <div className="mt-3 break-inside-avoid">
                {addingGap ? (
                  <AddGapForm
                    lanes={lanes}
                    onCancel={() => setAddingGap(false)}
                    onAdd={(title, detail, lane) => {
                      const id = addGap(runId, { title, detail, lane });
                      setAddingGap(false);
                      if (id) {
                        setActiveId(id);
                        showImpact([id]);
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

        {!!map.whereItGoesWrong?.length && (
          <Section title="Where it goes wrong" count={map.whereItGoesWrong.length} open>
            <div className="grid gap-3 md:grid-cols-2">
              {map.whereItGoesWrong.map((w, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-[#ff6464] bg-[#ffc6c6]/40 p-3 text-sm"
                >
                  <p className="font-semibold">{w?.title}</p>
                  <p className="mt-1 text-[#4a4a4a]">{w?.text}</p>
                </div>
              ))}
            </div>
          </Section>
        )}

        {map.changeImpact && (
          <Section title="What a new ERP changes here">
            <p className="text-sm leading-relaxed text-[#4a4a4a]">{map.changeImpact}</p>
          </Section>
        )}

        {!!map.whoIsInvolved?.length && (
          <Section title="Who is involved" count={map.whoIsInvolved.length}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-[#6b6b6b]">
                  <tr>
                    <th className="py-2 pr-4">Role</th>
                    <th className="py-2 pr-4">Where</th>
                    <th className="py-2">What they do here</th>
                  </tr>
                </thead>
                <tbody>
                  {map.whoIsInvolved.map((w, i) => (
                    <tr key={i} className="border-t border-[#e3e8f0] align-top">
                      <td className="py-2 pr-4 font-medium">{w?.role}</td>
                      <td className="py-2 pr-4 text-[#4a4a4a]">{w?.where}</td>
                      <td className="py-2 text-[#4a4a4a]">{w?.does}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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

        {!!map.openQuestions?.length && (
          <Section title="Open questions" count={map.openQuestions.length}>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
              {map.openQuestions.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ul>
          </Section>
        )}
      </div>

      {!live && (
        <p className="mt-6 rounded-lg border border-[#ffdc4a] bg-[#fff6b6]/60 px-4 py-2.5 text-sm">
          <b>Before you use this:</b> walk it through with each lane, close the gaps, and note who
          confirmed it.
        </p>
      )}
    </article>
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
          No downstream impact. Nothing else on this project cites this change or needs
          regenerating from the updated map.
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
      className="mt-4 rounded-lg border border-[#c6dcff] bg-[#f0f5fd] p-4 text-sm print:hidden"
    >
      <p className="font-semibold text-[#1a1a1a]">Saved — how this edit flows on</p>
      <p className="mt-1 text-[#4a4a4a]">
        Nothing regenerates until you confirm. Tick only the areas you want rebuilt from the
        updated map.
      </p>
      <ul className="mt-3 space-y-3">
        {areas.map((a) => {
          const k = keyOf(a);
          return (
            <li key={k} className="rounded-md border border-[#c6dcff] bg-white p-3">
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
                    <span className="ml-2 rounded-full bg-[oklch(0.94_0.07_85)] px-2 py-0.5 text-[11px] font-medium text-[oklch(0.42_0.1_70)]">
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

function StepSidePanel({
  step,
  num,
  lane,
  lookup,
  runId,
  canEdit,
  onClose,
  onSaved,
}: {
  step: Step;
  num: string;
  lane: string;
  lookup?: ((ref: string) => string | null) | undefined;
  runId?: string | undefined;
  canEdit: boolean;
  onClose: () => void;
  onSaved: (stepId: string) => void;
}) {
  const [title, setTitle] = useState(step.title);
  const [detail, setDetail] = useState(step.detail);
  const [pain, setPain] = useState(step.pain ?? "");
  const [severity, setSeverity] = useState<Step["severity"]>(step.severity ?? "");
  const [closing, setClosing] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  // Reset the form when a different step is opened. Do not clear the save
  // flash when the same step's session copy updates after Save — that flash
  // is the in-panel confirmation.
  useEffect(() => {
    setTitle(step.title);
    setDetail(step.detail);
    setPain(step.pain ?? "");
    setSeverity(step.severity ?? "");
    setClosing(false);
    setSavedFlash(false);
  }, [step.id]);

  useEffect(() => {
    setTitle(step.title);
    setDetail(step.detail);
    setPain(step.pain ?? "");
    setSeverity(step.severity ?? "");
  }, [step.title, step.detail, step.pain, step.severity, step.kind, step.closed]);

  useEffect(() => {
    if (!savedFlash) return;
    const t = window.setTimeout(() => setSavedFlash(false), 2500);
    return () => window.clearTimeout(t);
  }, [savedFlash]);

  const fields = () => ({ title, detail, pain, severity });

  const markSaved = () => {
    setSavedFlash(true);
    onSaved(step.id);
  };

  const save = () => {
    if (!runId || !title.trim()) return;
    if (step.filledFromGap && step.kind === "task") {
      fillGap(runId, step.id, fields());
    } else {
      updateStep(runId, step.id, fields());
    }
    markSaved();
  };

  return (
    <aside className="flex max-h-[36rem] flex-col overflow-y-auto rounded-lg border border-[#d0d7e2] bg-white p-4 text-sm shadow-sm print:hidden">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#6b6b6b]">
            {step.kind === "gap"
              ? step.closed
                ? `Closed gap ${num}`
                : `Gap ${num}`
              : `Step ${num}`}
          </p>
          <p className="mt-0.5 text-xs text-[#6b6b6b]">Lane: {lane}</p>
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

      {canEdit && runId ? (
        <div className="mt-3 space-y-3">
          <label className="block text-xs text-[#6b6b6b]">
            Title
            <Input
              className="mt-1"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
            />
          </label>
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
          {step.kind !== "gap" && (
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

          {closing && step.kind === "gap" && !step.closed ? (
            <div className="space-y-2 rounded-md border border-[#fe9f4d]/50 bg-[#fff5ed] p-3">
              <p className="text-xs font-semibold text-[#b25a12]">Close this gap</p>
              <Button
                type="button"
                size="sm"
                className="w-full"
                disabled={!title.trim()}
                onClick={() => {
                  fillGap(runId, step.id, fields());
                  setClosing(false);
                  markSaved();
                }}
              >
                Turn into a step
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="w-full"
                onClick={() => {
                  closeGap(runId, step.id, fields());
                  setClosing(false);
                  markSaved();
                }}
              >
                Mark validated — not needed
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="w-full"
                onClick={() => setClosing(false)}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={save} disabled={!title.trim()}>
                Save
              </Button>
              {step.kind === "gap" && !step.closed && (
                <Button type="button" size="sm" variant="secondary" onClick={() => setClosing(true)}>
                  Close gap…
                </Button>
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
              <Button type="button" size="sm" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
            </div>
          )}
          {savedFlash && (
            <p role="status" className="text-xs font-medium text-[#1a6b3a]">
              Saved — check the impact note above the map.
            </p>
          )}
          <p className="text-[11px] leading-snug text-[#6b6b6b]">
            Edits stay on the saved map. A redraw keeps them when the same step can be matched. After
            save, you&rsquo;ll see what else may need regenerating — nothing runs until you confirm.
          </p>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          <p className="font-semibold">
            {num}. {step.title}
          </p>
          {step.detail && <p className="text-[#4a4a4a]">{step.detail}</p>}
          {step.pain && (
            <p className="rounded border border-[#ff6464] bg-[#ffc6c6]/50 p-2 text-xs">
              <b>Pain point{step.severity ? ` (${step.severity})` : ""}:</b> {step.pain}
            </p>
          )}
        </div>
      )}

      {step.sources.length > 0 && (
        <div className="mt-4 space-y-1.5 border-t border-[#e3e8f0] pt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#6b6b6b]">
            From your notes
          </p>
          {step.sources.slice(0, 4).map((ref) => {
            const text = lookup?.(ref);
            return (
              <p key={ref} className="text-xs leading-snug">
                <span className="font-mono text-[#33415c]">{ref}</span>
                {text && <span className="block text-[#4a4a4a]">“{text.slice(0, 220)}”</span>}
              </p>
            );
          })}
        </div>
      )}
    </aside>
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
    <div className="rounded-lg border border-dashed border-[#fe9f4d] bg-[#fff5ed] p-3">
      <p className="text-xs font-semibold text-[#b25a12]">Add a missing gap</p>
      <label className="mt-2 block text-xs text-[#6b6b6b]">
        Title
        <Input className="mt-1 bg-white" value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="mt-2 block text-xs text-[#6b6b6b]">
        Note
        <Textarea
          className="mt-1 min-h-[56px] bg-white"
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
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
    <details open={open} className="group mb-3 break-inside-avoid border-t border-[#e3e8f0] pt-3">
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

function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function svgText(svg: SVGSVGElement) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  return new XMLSerializer().serializeToString(clone);
}

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

function Exports({
  svgRef,
  map,
  order,
  nums,
  name,
}: {
  svgRef: React.RefObject<SVGSVGElement | null>;
  map: PartialMap;
  order: Step[];
  nums: Map<string, string>;
  name: string;
}) {
  const base = slug(name);
  const btn =
    "inline-flex items-center gap-1.5 rounded border border-[#d0d7e2] bg-white px-2.5 py-1 text-xs text-[#33415c] transition hover:border-[#659df2]";

  const svg = () =>
    svgRef.current &&
    download(`${base}.svg`, new Blob([svgText(svgRef.current)], { type: "image/svg+xml" }));

  const png = () => {
    const el = svgRef.current;
    if (!el) return;
    const w = el.width.baseVal.value;
    const h = el.height.baseVal.value;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = w * 2;
      canvas.height = h * 2;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((b) => b && download(`${base}.png`, b), "image/png");
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText(el))}`;
  };

  const csv = () => {
    const lanes = new Map((map.lanes ?? []).map((l) => [l.id, l.name]));
    const head = [
      "#",
      "Lane",
      "Kind",
      "Step",
      "Detail",
      "Done by",
      "System",
      "Pain point",
      "Severity",
      "Sources",
    ];
    const lines = order.map((s) =>
      [
        nums.get(s.id) ?? "",
        lanes.get(s.lane) ?? s.lane,
        s.kind,
        s.title,
        s.detail,
        s.doneBy,
        s.tag,
        s.pain,
        s.severity,
        s.sources.join(" "),
      ]
        .map((v) => csvCell(String(v ?? "")))
        .join(","),
    );
    download(
      `${base}-steps.csv`,
      new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" }),
    );
  };

  const json = () =>
    download(
      `${base}.json`,
      new Blob([JSON.stringify(map, null, 2)], { type: "application/json" }),
    );

  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      <button type="button" className={btn} onClick={png}>
        <ImageIcon className="size-3.5" /> PNG
      </button>
      <button type="button" className={btn} onClick={svg}>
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
      <button type="button" className={btn} onClick={csv}>
        <FileText className="size-3.5" /> Steps (CSV)
      </button>
      <button type="button" className={btn} onClick={json}>
        <FileJson className="size-3.5" /> JSON
      </button>
    </div>
  );
}
