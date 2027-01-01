import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { OpenSample } from "@/components/sample/OpenSample";
import { Swimlane } from "@/components/Swimlane";
import { sampleMaps } from "@/content/sample-project/maps";
import { sampleWorkbook } from "@/content/sample-project/notes";
import { stepNos } from "@/content/sample-project/programme";
import { flowOrder } from "@/lib/import/swimlane-layout";

import { excerpt, outcomes } from "./evidence";

/** The step each map opens on: the one with the most to show. */
const OPENS_ON: Record<string, string> = {
  "pay-supplier": "fix",
  "buy-on-order": "g-allow",
  "close-month": "late",
  "pay-crew": "rules",
};

/** Tall enough to read a whole lane, short enough to leave the page's heading in view. */
const PANE = "lg:h-[clamp(560px,calc(100vh-250px),980px)]";

const MAPS = sampleMaps.map((m) => {
  const flows = m.steps.flatMap((s) => (s.next ?? []).map((n) => ({ from: s.id, ...n })));
  return { ...m, flows, order: flowOrder(m.steps, flows).order };
});

type Line = { d: string; x: number; y: number };

/**
 * The homepage's centrepiece: a real map drawn by the product, beside the notes
 * it was read from. Pick any step and a line runs from it to the sentence it
 * came from, with what that sentence became underneath.
 */
export function ProcessEvidence({ onOwnNotes }: { onOwnNotes: () => void }) {
  const [mapId, setMapId] = useState(MAPS[0]!.id);
  const [stepId, setStepId] = useState(OPENS_ON[MAPS[0]!.id]!);
  const [line, setLine] = useState<Line | null>(null);
  const [big, setBig] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const cited = useRef<HTMLTableRowElement>(null);

  const map = MAPS.find((m) => m.id === mapId)!;
  const at = map.order.findIndex((s) => s.id === stepId);
  const step = map.order[at]!;
  const no = stepNos(mapId, [stepId])[0]!;
  const source = excerpt(step.sources[0] ?? "");
  const became = outcomes(mapId, step);

  const box = useCallback(
    () => view.current?.querySelector<SVGGElement>(`[data-step="${CSS.escape(stepId)}"]`) ?? null,
    [stepId],
  );

  // The thread from the step to its sentence, redrawn as either end moves.
  const draw = useCallback(() => {
    const [f, v, r, g] = [frame.current, view.current, cited.current, box()];
    if (!f || !v || !r || !g) return setLine(null);
    const [fb, vb, rb, gb] = [f, v, r, g].map((e) => e.getBoundingClientRect()) as [
      DOMRect,
      DOMRect,
      DOMRect,
      DOMRect,
    ];
    const y = gb.top + gb.height / 2;
    const beside = rb.left >= vb.right - 1;
    if (!beside || y < vb.top + 4 || y > vb.bottom - 4) return setLine(null);
    const x0 = Math.min(gb.right, vb.right) - fb.left;
    const x1 = vb.right - fb.left;
    const x2 = rb.left - fb.left;
    const y0 = y - fb.top;
    const y1 = rb.top + rb.height / 2 - fb.top;
    const mid = x1 + (x2 - x1) / 2;
    setLine({ d: `M${x0} ${y0} H${mid} V${y1} H${x2}`, x: x0, y: y0 });
  }, [box]);

  useEffect(() => {
    const v = view.current;
    if (!v) return;
    let raf = 0;
    const queue = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    };
    queue();
    // Once more after the map has finished drawing itself in.
    const settle = setTimeout(queue, 2700);
    const ro = new ResizeObserver(queue);
    ro.observe(v);
    if (v.firstElementChild) ro.observe(v.firstElementChild);
    v.addEventListener("scroll", queue, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(settle);
      ro.disconnect();
      v.removeEventListener("scroll", queue);
    };
  }, [draw, mapId]);

  /** Brings the step into the map's own window, without moving the page. */
  const reveal = useCallback(
    (smooth: boolean) => {
      const [v, g] = [view.current, box()];
      if (!v || !g) return;
      const [vb, gb] = [v.getBoundingClientRect(), g.getBoundingClientRect()];
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const roomy = gb.top > vb.top + 60 && gb.bottom < vb.bottom - 40;
      const wide = gb.left > vb.left && gb.right < vb.right;
      if (roomy && wide) return;
      v.scrollTo({
        top: roomy ? v.scrollTop : v.scrollTop + gb.top - vb.top - (vb.height - gb.height) / 2,
        left: wide ? v.scrollLeft : v.scrollLeft + gb.left - vb.left - (vb.width - gb.width) / 2,
        behavior: smooth && !calm ? "smooth" : "auto",
      });
    },
    [box],
  );
  const first = useRef(true);
  useEffect(() => {
    reveal(!first.current);
    first.current = false;
  }, [reveal, mapId]);

  // Expanded: the whole window, Escape to leave, and the page behind stays put.
  useEffect(() => {
    if (!big) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setBig(false);
    const was = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = was;
      window.removeEventListener("keydown", esc);
    };
  }, [big]);
  useEffect(() => {
    const t = setTimeout(() => {
      reveal(false);
      draw();
    }, 60);
    return () => clearTimeout(t);
  }, [big, reveal, draw]);

  const pickMap = (id: string) => {
    setMapId(id);
    setStepId(OPENS_ON[id] ?? MAPS.find((m) => m.id === id)!.order[0]!.id);
  };
  const go = (by: number) => {
    const next = map.order[(at + by + map.order.length) % map.order.length]!;
    setStepId(next.id);
  };

  const kind =
    step.kind === "gap"
      ? "Not in the notes"
      : step.pain
        ? "Pain point"
        : step.kind === "decision"
          ? "Decision"
          : "";

  return (
    <div
      ref={frame}
      className={`overflow-hidden border border-foreground/20 bg-card ${
        big
          ? "fixed inset-2 z-[60] flex flex-col rounded-[10px] shadow-[0_0_0_100vmax_rgba(15,20,18,.55)] md:inset-4"
          : "relative rounded-[6px] shadow-[0_40px_80px_-48px_rgba(15,45,34,.45)]"
      }`}
    >
      <div className="flex items-stretch justify-between border-b border-border">
        <div
          role="group"
          aria-label="Sample maps"
          className="flex min-w-0 overflow-x-auto [scrollbar-width:none]"
        >
          {MAPS.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={m.id === mapId}
              onClick={() => pickMap(m.id)}
              className={`-mb-px whitespace-nowrap border-b-2 px-4 py-3.5 text-[14.5px] transition-colors md:px-5 ${
                m.id === mapId
                  ? "border-foreground font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {m.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onOwnNotes}
          className="hidden shrink-0 border-l border-border px-5 text-[14.5px] font-medium hover:bg-muted lg:block"
        >
          Use your own notes
        </button>
        <button
          type="button"
          onClick={() => setBig((b) => !b)}
          aria-pressed={big}
          className="hidden shrink-0 items-center gap-2 border-l border-border px-5 text-[14.5px] font-medium hover:bg-muted lg:flex"
        >
          {big ? <Minimize2 aria-hidden className="size-4" /> : <Maximize2 aria-hidden className="size-4" />}
          {big ? "Close" : "Expand"}
        </button>
      </div>

      <div
        className={`grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_440px] ${
          big ? "min-h-0 flex-1 overflow-y-auto lg:grid-rows-1 lg:overflow-hidden" : ""
        }`}
      >
        <div
          ref={view}
          tabIndex={0}
          role="region"
          aria-label={`Map: ${map.name}. Scrolls.`}
          className={`h-[400px] overflow-auto bg-white p-3 ${big ? "lg:h-full" : PANE}`}
        >
          <div
            className={`w-max min-w-full [zoom:.68] sm:[zoom:.8] xl:[zoom:.86] ${
              big ? "min-[1700px]:[zoom:1.1]" : "min-[1500px]:[zoom:1] min-[2000px]:[zoom:1.25]"
            }`}
          >
            <Swimlane
              key={mapId}
              lanes={map.lanes}
              steps={map.steps}
              flows={map.flows}
              activeStep={stepId}
              onStep={(s) => setStepId(s.id)}
            />
          </div>
        </div>

        <div className={`flex min-w-0 flex-col border-t border-border bg-card ${big ? "lg:h-full" : PANE} lg:overflow-y-auto lg:border-l lg:border-t-0`}>
          <div className="flex items-start justify-between gap-4 p-5 pb-4 lg:p-6 lg:pb-5">
            <div className="min-w-0" aria-live="polite">
              <p className="text-[14px] text-muted-foreground">
                {no.startsWith("G") ? `Gap ${no.slice(1)}` : `Step ${no}`}
                {kind && (
                  <span
                    className={
                      step.pain || step.kind === "gap" ? "text-[#a32649] dark:text-[#ff9db3]" : ""
                    }
                  >
                    , {kind.toLowerCase()}
                  </span>
                )}
              </p>
              <h3 className="mt-1 text-[21px] font-medium leading-[1.2] tracking-[-0.02em]">
                {step.title}
              </h3>
            </div>
            <div className="flex shrink-0">
              <button
                type="button"
                aria-label="Previous step"
                onClick={() => go(-1)}
                className="grid size-10 place-items-center rounded-l-[5px] border border-border hover:bg-muted"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Next step"
                onClick={() => go(1)}
                className="-ml-px grid size-10 place-items-center rounded-r-[5px] border border-border hover:bg-muted"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>

          {source && (
            <div>
              <p className="flex justify-between gap-3 border-y border-border bg-muted px-5 py-2 text-[13px] text-muted-foreground lg:px-6">
                <span className="truncate">{sampleWorkbook.fileName}</span>
                <span className="shrink-0">
                  {source.sheet}, cell {source.cell}
                </span>
              </p>
              <table className="w-full text-left text-[14px] leading-[1.45]">
                <tbody>
                  {source.rows.map((r) => (
                    <tr
                      key={r.no}
                      ref={r.cited ? cited : undefined}
                      className={`border-b border-border align-top ${
                        r.cited ? "bg-[var(--marker)] text-[#0f2a20]" : "text-muted-foreground/75"
                      }`}
                    >
                      <th
                        scope="row"
                        className={`w-11 border-r border-border px-2 py-3 text-center text-[13px] font-normal tabular-nums ${
                          r.cited ? "bg-[#0b5c3f] text-white" : "bg-muted"
                        }`}
                      >
                        {r.no}
                      </th>
                      <td className="px-4 py-3">
                        {r.cited ? (
                          <>
                            <span className="block text-[16px] font-medium leading-[1.45]">
                              “{r.said}”
                            </span>
                            <span className="mt-1 block text-[13.5px] text-[#0f2a20]/75">
                              {r.who}
                            </span>
                          </>
                        ) : (
                          <span className="line-clamp-1">{r.said}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="p-5 lg:p-6">
            <h4 className="text-[14px] font-medium tracking-normal">
              {became.length ? "What that sentence became" : "Kept as it is today"}
            </h4>
            {became.length ? (
              <dl className="mt-2">
                {became.map((o) => (
                  <div
                    key={o.step}
                    className="grid grid-cols-[64px_minmax(0,1fr)_auto] gap-3 border-b border-border py-2.5 text-[14.5px] leading-[1.4] last:border-0"
                  >
                    <dt className="text-muted-foreground">{o.step}</dt>
                    <dd>{o.text}</dd>
                    <dd className="tabular-nums text-muted-foreground">{o.ref}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-2 text-[14.5px] leading-[1.5] text-muted-foreground">
                Nothing in scope depends on this step, so no line was written for it.
              </p>
            )}
          </div>

          <p className="mt-auto border-t border-border px-5 py-4 text-[13.5px] leading-[1.5] text-muted-foreground lg:px-6">
            Northbank Water is made up.{" "}
            <OpenSample className="font-medium text-foreground underline underline-offset-4">
              Open the whole project
            </OpenSample>{" "}
            in the app, no sign-in.
          </p>
        </div>
      </div>

      {line && (
        <svg aria-hidden className="pointer-events-none absolute inset-0 size-full">
          <path d={line.d} fill="none" stroke="#17845a" strokeWidth="2" />
          <circle cx={line.x} cy={line.y} r="4.5" fill="#17845a" />
        </svg>
      )}
    </div>
  );
}
