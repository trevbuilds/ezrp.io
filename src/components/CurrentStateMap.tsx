import {
  ChevronDown,
  Download,
  FileJson,
  FileText,
  Image as ImageIcon,
  Printer,
  X,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { MapLegend, Swimlane } from "@/components/Swimlane";
import {
  counts,
  drawable,
  numberSteps,
  type PartialMap,
  type Step,
} from "@/lib/import/process-map";
import { flowOrder, type PlacedStep } from "@/lib/import/swimlane-layout";

/**
 * One current-state map laid out as a document, in the shape of the maps Trev
 * draws for clients: a provenance header that says it is a draft for
 * revalidation, three framing cards, the swimlane, then the narrative.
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
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [active, setActive] = useState<{ step: PlacedStep; x: number; y: number } | null>(null);
  const { lanes, steps, flows } = useMemo(() => drawable(map), [map]);
  const order = useMemo(() => flowOrder(steps, flows).order, [steps, flows]);
  const nums = useMemo(() => numberSteps(order), [order]);
  const c = counts(map);
  const gaps = order.filter((s) => s.kind === "gap");
  const name = map.name ?? "Mapping…";
  const programme = organisation ? `${organisation} ERP programme` : "ERP programme";

  const filesLine = files.length ? files.join(", ") : "your notes";

  return (
    <article className="csm rounded-xl border border-border bg-white p-5 text-[#1a1a1a] shadow-sm md:p-8">
      {/* ---------------------------------------------------------- header */}
      <header>
        <p className="text-sm text-[#6b6b6b]">
          {programme} · Current-state process map{map.valueStream ? ` · ${map.valueStream}` : ""}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h2 className="font-display text-3xl font-bold leading-tight md:text-4xl">{name}</h2>
          <span className="rounded-full border border-[#ffdc4a] bg-[#fff6b6] px-3 py-1 text-xs font-semibold">
            Draft for revalidation
          </span>
        </div>
        <p className="mt-2 text-sm text-[#4a4a4a]">
          As at {fmtDate(preparedAt)} · from {filesLine} · {plural(c.steps, "step")},{" "}
          {plural(c.pains, "pain point")}, {plural(c.gaps, "gap")}
          {live ? " so far" : ""}
        </p>
      </header>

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
            don&rsquo;t is a gap. Click a step to see the cell it came from. A draft, not a
            requirement: check it with the people in each lane before design.
          </Blurb>
        </div>
      </details>

      {/* ---------------------------------------------------------- the map */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <MapLegend />
        {!live && <Exports svgRef={svgRef} map={map} order={order} nums={nums} name={name} />}
      </div>
      <div className="relative mt-4 overflow-x-auto rounded-lg border border-[#e3e8f0] bg-white p-3">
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
            activeStep={active?.step.id ?? null}
            onStep={(step, r) => setActive({ step, x: r.x + r.w + 12, y: r.y })}
          />
        )}
        {active && (
          <StepPopover
            step={active.step}
            num={nums.get(active.step.id) ?? ""}
            x={active.x}
            y={active.y}
            lookup={lookup}
            onClose={() => setActive(null)}
          />
        )}
      </div>

      {/* ---------------------------------------------------------- narrative */}
      <div className="mt-3 gap-x-10 xl:columns-2">
        {gaps.length > 0 && (
          <Section title="Gaps to validate" count={gaps.length} open>
            <ul className="grid gap-2 md:grid-cols-2">
              {gaps.map((g) => (
                <li
                  key={g.id}
                  className="rounded-lg border-[1.5px] border-dashed border-[#fe9f4d] bg-[#fff5ed] p-3 text-sm"
                >
                  <b className="text-[#b25a12]">{nums.get(g.id)}.</b> {g.title}
                  {g.detail && g.detail !== "Gap: still open" && (
                    <span className="text-[#4a4a4a]"> {g.detail}</span>
                  )}
                  <span className="block text-xs text-[#b25a12]">Gap: still open</span>
                </li>
              ))}
            </ul>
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
        <h3 className="font-display text-lg font-bold">{title}</h3>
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
      <h3 className="mb-3 font-display text-xl font-bold">{title}</h3>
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

function StepPopover({
  step,
  num,
  x,
  y,
  lookup,
  onClose,
}: {
  step: Step;
  num: string;
  x: number;
  y: number;
  lookup?: ((ref: string) => string | null) | undefined;
  onClose: () => void;
}) {
  return (
    <div
      className="absolute z-10 w-72 rounded-lg border border-[#d0d7e2] bg-white p-3 text-sm shadow-lg"
      style={{ left: Math.max(8, x), top: y + 12 }}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-2 top-2 text-[#6b6b6b] hover:text-black"
      >
        <X className="size-4" />
      </button>
      <p className="pr-6 font-semibold">
        {num}. {step.title}
      </p>
      {step.detail && <p className="mt-1 text-[#4a4a4a]">{step.detail}</p>}
      {step.pain && (
        <p className="mt-2 rounded border border-[#ff6464] bg-[#ffc6c6]/50 p-2 text-xs">
          <b>Pain point{step.severity ? ` (${step.severity})` : ""}:</b> {step.pain}
        </p>
      )}
      {step.sources.length > 0 && (
        <div className="mt-2 space-y-1.5">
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
