import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";

import { SiteShell } from "@/components/SiteShell";
import { Swimlane } from "@/components/Swimlane";
import { normaliseMap, ProcessMapSchema, type ProcessMap } from "@/lib/import/process-map";
import { columnLetter, readWorkbook, sheetsToText, type Workbook } from "@/lib/import/workbook";

export const Route = createFileRoute("/import")({
  head: () => ({
    meta: [
      { title: "Map your own notes — EZRP" },
      {
        name: "description",
        content:
          "Upload your stakeholder notes or process inventory as a spreadsheet and get current-state swimlanes, pain points and open questions back, each traced to the cell it came from.",
      },
      { property: "og:title", content: "Map your own notes — EZRP" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: ImportPage,
});

type Run =
  | { status: "idle" }
  | { status: "running"; chars: number; started: number }
  | { status: "error"; message: string }
  | { status: "done"; map: ProcessMap };

const SAMPLE_URL = "/samples/sample-stakeholder-notes.csv";

function ImportPage() {
  const [book, setBook] = useState<Workbook | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [previewSheet, setPreviewSheet] = useState<string | null>(null);
  const [focus, setFocus] = useState("");
  const [readError, setReadError] = useState<string | null>(null);
  const [run, setRun] = useState<Run>({ status: "idle" });

  const chosen = useMemo(
    () => book?.sheets.filter((s) => picked.has(s.name)) ?? [],
    [book, picked],
  );
  const payload = useMemo(() => sheetsToText(chosen), [chosen]);

  async function load(file: File) {
    setReadError(null);
    setRun({ status: "idle" });
    if (file.name.toLowerCase().endsWith(".json")) {
      // A map downloaded earlier: reopen it without another run.
      try {
        const map = normaliseMap(ProcessMapSchema.parse(JSON.parse(await file.text())));
        setBook(null);
        setRun({ status: "done", map });
      } catch {
        setReadError("That .json file isn't a map downloaded from this page.");
      }
      return;
    }
    try {
      const wb = await readWorkbook(file);
      const withContent = wb.sheets.filter((s) => s.rows.some((r) => r.some(Boolean)));
      if (!withContent.length) throw new Error("No sheet in that file has anything in it.");
      setBook({ ...wb, sheets: withContent });
      setPicked(new Set(withContent.map((s) => s.name)));
      setPreviewSheet(withContent[0]!.name);
    } catch (err) {
      setBook(null);
      setReadError(err instanceof Error ? err.message : "That file couldn't be read.");
    }
  }

  async function loadSample() {
    const res = await fetch(SAMPLE_URL);
    const blob = await res.blob();
    await load(new File([blob], "sample-stakeholder-notes.csv", { type: "text/csv" }));
  }

  async function generate() {
    if (!book || !chosen.length) return;
    setRun({ status: "running", chars: 0, started: Date.now() });
    try {
      const res = await fetch("/api/import-map", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ fileName: book.fileName, text: payload.text, focus }),
      });
      if (!res.ok || !res.body) {
        const err = (await res.json().catch(() => null)) as { message?: string } | null;
        throw new Error(err?.message ?? `The importer returned an error (${res.status}).`);
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        let cut: number;
        while ((cut = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, cut).trim();
          buffer = buffer.slice(cut + 1);
          if (!line) continue;
          const msg = JSON.parse(line) as
            | { type: "progress"; chars: number }
            | { type: "result"; map: ProcessMap }
            | { type: "error"; message: string };
          if (msg.type === "progress")
            setRun((r) => (r.status === "running" ? { ...r, chars: msg.chars } : r));
          else if (msg.type === "error") throw new Error(msg.message);
          else if (msg.type === "result") {
            setRun({ status: "done", map: msg.map });
            return;
          }
        }
      }
      throw new Error("The connection closed before the map was finished. Try again.");
    } catch (err) {
      setRun({
        status: "error",
        message: err instanceof Error ? err.message : "Something went wrong.",
      });
    }
  }

  return (
    <SiteShell>
      <section className="mx-auto max-w-5xl px-5 pt-12 pb-6">
        <p className="label-xs">Bring your own notes</p>
        <h1 className="mt-3 text-3xl font-bold md:text-4xl">
          Turn your spreadsheet into current-state swimlanes.
        </h1>
        <p className="mt-4 max-w-2xl text-base text-muted-foreground">
          Upload the stakeholder notes, workshop notes or process inventory you already keep in
          Excel. You get back swimlane maps of how the work happens today, the pain points the notes
          record and the questions still open. Every step points back to the cell it came from, so
          you can check it against the source.
        </p>
        <div className="panel mt-6 rounded-lg border-l-2 border-accent p-4 text-sm text-muted-foreground">
          <strong className="text-foreground">What happens to your file.</strong> It is opened in
          your browser. Only the text of the sheets you tick is sent to Claude (Anthropic&rsquo;s
          AI) to draw the map. EZRP doesn&rsquo;t keep the file or the map: download what you want
          to keep. If your notes name people, check you&rsquo;re allowed to share them with an AI
          service first.
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 pb-6">
        <div className="panel rounded-lg p-5">
          <p className="label-xs">1. Your file</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="cursor-pointer rounded bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90">
              Choose .xlsx or .csv
              <input
                type="file"
                accept=".xlsx,.csv,.tsv,.json"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void load(f);
                  e.target.value = "";
                }}
              />
            </label>
            <button
              type="button"
              onClick={() => void loadSample()}
              className="text-sm text-primary hover:underline"
            >
              or try a made-up sample
            </button>
            {book && <span className="text-sm text-muted-foreground">{book.fileName}</span>}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            You can also reopen a map you downloaded earlier (.json).
          </p>
          {readError && <p className="mt-3 text-sm text-destructive">{readError}</p>}

          {book && (
            <>
              <p className="label-xs mt-6">2. Sheets to send</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {book.sheets.map((s) => {
                  const rows = s.rows.filter((r) => r.some(Boolean)).length;
                  const on = picked.has(s.name);
                  return (
                    <span
                      key={s.name}
                      className="inline-flex items-center gap-2 rounded border border-border px-3 py-1.5 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => {
                          const next = new Set(picked);
                          if (on) next.delete(s.name);
                          else next.add(s.name);
                          setPicked(next);
                        }}
                        aria-label={`Send ${s.name}`}
                      />
                      <button
                        type="button"
                        className="hover:underline"
                        onClick={() => setPreviewSheet(s.name)}
                      >
                        {s.name}
                      </button>
                      <span className="text-muted-foreground">{rows} rows</span>
                    </span>
                  );
                })}
              </div>
              {previewSheet && <SheetPreview book={book} name={previewSheet} />}

              <p className="label-xs mt-6">3. Anything to focus on (optional)</p>
              <textarea
                value={focus}
                onChange={(e) => setFocus(e.target.value)}
                rows={2}
                placeholder="For example: only accounts payable, or treat the shared mailbox as its own lane"
                className="mt-2 w-full rounded border border-border bg-background p-3 text-sm"
              />

              <div className="mt-4 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  disabled={!chosen.length || run.status === "running"}
                  onClick={() => void generate()}
                  className="rounded bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                >
                  {run.status === "running" ? "Mapping…" : "Draw the maps"}
                </button>
                <span className="text-xs text-muted-foreground">
                  {payload.text.length.toLocaleString("en-AU")} characters from {chosen.length}{" "}
                  sheet
                  {chosen.length === 1 ? "" : "s"}
                  {payload.truncated &&
                    " — too long, so the end is cut off. Untick a sheet to send less."}
                </span>
              </div>
            </>
          )}

          {run.status === "running" && (
            <p className="mt-4 text-sm text-muted-foreground">
              Reading your notes and drawing the maps. This usually takes one to three minutes
              {run.chars > 0
                ? ` (${run.chars.toLocaleString("en-AU")} characters written so far)`
                : ""}
              .
            </p>
          )}
          {run.status === "error" && <p className="mt-4 text-sm text-destructive">{run.message}</p>}
        </div>
      </section>

      {run.status === "done" && <MapResult map={run.map} />}
    </SiteShell>
  );
}

function SheetPreview({ book, name }: { book: Workbook; name: string }) {
  const sheet = book.sheets.find((s) => s.name === name);
  if (!sheet) return null;
  const rows = sheet.rows
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => r.some(Boolean))
    .slice(0, 8);
  const cols = Math.min(8, Math.max(...rows.map(({ r }) => r.length)));
  return (
    <div className="mt-3 overflow-x-auto rounded border border-border">
      <table className="w-full text-xs">
        <thead className="bg-muted text-muted-foreground">
          <tr>
            <th className="px-2 py-1 text-left">#</th>
            {Array.from({ length: cols }, (_, c) => (
              <th key={c} className="px-2 py-1 text-left">
                {columnLetter(c)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ r, i }) => (
            <tr key={i} className="border-t border-border">
              <td className="px-2 py-1 text-muted-foreground">{i + 1}</td>
              {Array.from({ length: cols }, (_, c) => (
                <td key={c} className="max-w-[16rem] truncate px-2 py-1" title={r[c] ?? ""}>
                  {r[c] ?? ""}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="px-2 py-1 text-xs text-muted-foreground">Preview of {name}: first rows only.</p>
    </div>
  );
}

// ---------------------------------------------------------------- result

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "map";

function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const svgText = (svg: SVGSVGElement) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(svg)}`;

async function downloadPng(svg: SVGSVGElement, name: string) {
  const scale = 2;
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svgText(svg)], { type: "image/svg+xml" }));
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Couldn't render the image."));
    img.src = url;
  });
  const canvas = document.createElement("canvas");
  canvas.width = svg.width.baseVal.value * scale;
  canvas.height = svg.height.baseVal.value * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  ctx.drawImage(img, 0, 0);
  URL.revokeObjectURL(url);
  canvas.toBlob((b) => b && download(name, b), "image/png");
}

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

function stepsCsv(map: ProcessMap): string {
  const header = [
    "Process",
    "Order",
    "Lane",
    "Step",
    "Kind",
    "System",
    "Note",
    "Pain points",
    "Sources",
  ];
  const lines = [header.join(",")];
  for (const p of map.processes) {
    const lanes = new Map(p.lanes.map((l) => [l.id, l.name]));
    p.steps.forEach((s, i) => {
      const pains = map.painPoints
        .filter((pp) => pp.processId === p.id && pp.stepId === s.id)
        .map((pp) => pp.text);
      lines.push(
        [
          p.name,
          String(i + 1),
          lanes.get(s.lane) ?? s.lane,
          s.label,
          s.kind,
          s.system,
          s.note,
          pains.join("; "),
          s.sources.join(" "),
        ]
          .map(csvCell)
          .join(","),
      );
    });
  }
  return lines.join("\n");
}

const SEVERITY = {
  high: "bg-destructive text-destructive-foreground",
  medium: "bg-primary/15 text-primary",
  low: "bg-muted text-muted-foreground",
} as const;

function MapResult({ map }: { map: ProcessMap }) {
  const svgRefs = useRef(new Map<string, SVGSVGElement>());
  const [selected, setSelected] = useState<{ processId: string; stepId: string } | null>(null);
  const base = slug(map.title);

  return (
    <section className="mx-auto max-w-6xl px-5 pb-16">
      <div className="panel rounded-lg p-5">
        <p className="label-xs">Current state</p>
        <h2 className="mt-2 text-2xl font-bold">{map.title}</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">{map.summary}</p>
        <p className="mt-2 text-xs text-muted-foreground">
          {map.processes.length} process{map.processes.length === 1 ? "" : "es"},{" "}
          {map.processes.reduce((n, p) => n + p.steps.length, 0)} steps, {map.painPoints.length}{" "}
          pain points, {map.openQuestions.length} open questions. Drafted by AI from your notes:
          check it before you share it.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <button
            type="button"
            className="rounded border border-border px-3 py-1.5 hover:bg-muted"
            onClick={() =>
              download(`${base}-steps.csv`, new Blob([stepsCsv(map)], { type: "text/csv" }))
            }
          >
            Steps and pain points (.csv)
          </button>
          <button
            type="button"
            className="rounded border border-border px-3 py-1.5 hover:bg-muted"
            onClick={() =>
              download(
                `${base}.json`,
                new Blob([JSON.stringify(map, null, 2)], { type: "application/json" }),
              )
            }
          >
            Whole map (.json, reopens here)
          </button>
        </div>
      </div>

      {map.processes.map((p) => {
        const pains = map.painPoints.filter((pp) => pp.processId === p.id);
        const step =
          selected?.processId === p.id ? p.steps.find((s) => s.id === selected.stepId) : undefined;
        return (
          <article key={p.id} className="mt-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold">{p.name}</h3>
                <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{p.purpose}</p>
              </div>
              <div className="flex gap-2 text-sm">
                <button
                  type="button"
                  className="rounded border border-border px-3 py-1.5 hover:bg-muted"
                  onClick={() => {
                    const svg = svgRefs.current.get(p.id);
                    if (svg)
                      download(
                        `${slug(p.name)}.svg`,
                        new Blob([svgText(svg)], { type: "image/svg+xml" }),
                      );
                  }}
                >
                  SVG
                </button>
                <button
                  type="button"
                  className="rounded border border-border px-3 py-1.5 hover:bg-muted"
                  onClick={() => {
                    const svg = svgRefs.current.get(p.id);
                    if (svg) void downloadPng(svg, `${slug(p.name)}.png`);
                  }}
                >
                  PNG
                </button>
              </div>
            </div>
            <div className="mt-3 overflow-x-auto rounded-lg border border-border bg-white">
              <Swimlane
                ref={(el) => {
                  if (el) svgRefs.current.set(p.id, el);
                }}
                process={p}
                painPoints={map.painPoints}
                onSelectStep={(stepId) => setSelected({ processId: p.id, stepId })}
              />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Click a step to see its source. Dashed arrows are rework loops; red badges count pain
              points.
            </p>
            {step && (
              <div className="panel mt-3 rounded-lg p-4 text-sm">
                <p className="font-semibold">{step.label}</p>
                {step.system && <p className="mt-1 text-muted-foreground">System: {step.system}</p>}
                {step.note && <p className="mt-1">{step.note}</p>}
                <p className="mt-1 text-xs text-muted-foreground">
                  Source: {step.sources.join(", ") || "not cited"}
                </p>
              </div>
            )}
            {pains.length > 0 && (
              <ul className="mt-4 space-y-2">
                {pains.map((pp, i) => (
                  <li key={i} className="flex gap-3 text-sm">
                    <span
                      className={`h-fit rounded px-2 py-0.5 text-xs font-semibold ${SEVERITY[pp.severity]}`}
                    >
                      {pp.severity}
                    </span>
                    <span>
                      {pp.text}
                      <span className="ml-2 text-xs text-muted-foreground">
                        {pp.sources.join(", ")}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </article>
        );
      })}

      {map.painPoints.some((pp) => !map.processes.some((p) => p.id === pp.processId)) && (
        <div className="mt-8">
          <h3 className="text-lg font-bold">Other pain points</h3>
          <ul className="mt-2 list-disc pl-5 text-sm">
            {map.painPoints
              .filter((pp) => !map.processes.some((p) => p.id === pp.processId))
              .map((pp, i) => (
                <li key={i}>{pp.text}</li>
              ))}
          </ul>
        </div>
      )}

      {map.openQuestions.length > 0 && (
        <div className="panel mt-8 rounded-lg p-5">
          <p className="label-xs">Questions to take back to the client</p>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">
            {map.openQuestions.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
