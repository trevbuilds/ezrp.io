import { useNavigate } from "@tanstack/react-router";
import { FileSpreadsheet, Lock, Upload } from "lucide-react";
import { useRef, useState } from "react";

import { resetOutline, startOutline } from "@/lib/import/run";
import { emptyIntake, getSession, setSession } from "@/lib/import/session";
import { ACCEPTED, ACCEPTED_LABELS, readWorkbook, type Workbook } from "@/lib/import/workbook";

export const SAMPLE_URL = "/samples/sample-stakeholder-notes.csv";

/**
 * Drop anything about how the work is done today: notes, transcripts,
 * procedures, decks, existing process maps, photos. Most files are read in the
 * browser and only their text goes on to be mapped; PDFs and pictures are
 * sent to our AI model to be read, and not kept. Reading starts the outline call straight away, so the
 * processes are usually ready by the time the questions are answered.
 */
export function DropZone({
  compact = false,
  append = false,
  hero = false,
}: {
  compact?: boolean;
  append?: boolean;
  /** The large version on the navy homepage hero. */
  hero?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [errors, setErrors] = useState<string[]>([]);

  async function load(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    const read: Workbook[] = [];
    const problems: string[] = [];
    for (const f of files) {
      try {
        setStatus(`Opening ${f.name}…`);
        const wb = await readWorkbook(f, setStatus);
        if (!wb.sheets.some((s) => s.rows.length)) problems.push(`${f.name} looks empty.`);
        else read.push(wb);
      } catch (err) {
        problems.push(err instanceof Error ? err.message : `Couldn't read ${f.name}.`);
      }
    }
    setErrors(problems);
    setBusy(false);
    setStatus("");
    if (!read.length) return;
    const keep = append
      ? getSession().workbooks.filter((w) => !read.some((r) => r.fileName === w.fileName))
      : [];
    setSession({
      workbooks: [...keep, ...read],
      ...(append ? {} : { excluded: [], intake: emptyIntake, chosen: [] }),
      outline: null,
      outlineStatus: "idle",
      // Adding files keeps the maps already drawn; only new processes get drawn.
      ...(append ? {} : { runs: [] }),
    });
    resetOutline();
    void startOutline();
    if (!append) void navigate({ to: "/map" });
  }

  async function sample() {
    const res = await fetch(SAMPLE_URL);
    const blob = await res.blob();
    await load([new File([blob], "sample-stakeholder-notes.csv", { type: "text/csv" })]);
  }

  if (hero) {
    return (
      <div>
        <div
          role="button"
          tabIndex={0}
          onClick={() => input.current?.click()}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            void load([...e.dataTransfer.files]);
          }}
          className={`mx-auto mt-10 flex max-w-[860px] cursor-pointer flex-col items-center rounded-[20px] border-2 border-dashed px-8 pb-[34px] pt-10 transition ${
            over
              ? "border-[#ffb48f] bg-white/10"
              : "border-[#f6f1ea]/55 bg-white/[0.055] hover:bg-white/[0.08]"
          }`}
        >
          <span className="grid size-[68px] place-items-center rounded-full bg-primary text-white">
            <Upload className="size-[34px]" strokeWidth={1.5} />
          </span>
          <h2 className="mb-1.5 mt-[18px] font-sans text-[26px] font-semibold tracking-[-0.01em]">
            {busy ? "Reading your files…" : "Drop your files here"}
          </h2>
          <p className="text-[15.5px] text-[#c9cee0]">
            {busy && status
              ? status
              : "Notes, meeting transcripts, procedures, slide decks, existing process maps"}
          </p>
          <div className="mb-[22px] mt-4 flex flex-wrap justify-center gap-2">
            {ACCEPTED_LABELS.map((t) => (
              <span
                key={t}
                className="rounded-md border border-white/30 px-[9px] py-1 font-mono text-[11.5px] font-medium tracking-[0.08em] text-[#e7e2d9]"
              >
                {t}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <span className="inline-flex items-center rounded-lg bg-primary px-[18px] py-[11px] text-[14.5px] font-semibold text-white">
              Choose files
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void sample();
              }}
              className="text-[15px] text-[#f6f1ea] underline"
            >
              or try it with sample notes
            </button>
          </div>
          <input
            ref={input}
            type="file"
            multiple
            accept={ACCEPTED}
            className="hidden"
            onChange={(e) => {
              void load([...(e.target.files ?? [])]);
              e.target.value = "";
            }}
          />
        </div>
        {errors.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm text-[#ffb3a3]">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
        <p className="mt-[22px] flex items-center justify-center gap-[9px] text-sm text-[#c9cee0]">
          <Lock className="size-[15px] shrink-0 text-[#7fd4a0]" />
          <span>
            Your files are read in your browser and only their text is sent to our AI model. PDFs
            and pictures are sent to be read. Nothing is stored once you close the tab, unless you
            sign in to save your work.
          </span>
        </p>
      </div>
    );
  }

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void load([...e.dataTransfer.files]);
        }}
        className={`grid cursor-pointer place-items-center rounded-xl border-2 border-dashed text-center transition ${
          compact ? "px-4 py-5" : "px-6 py-12 md:py-14"
        } ${over ? "border-primary bg-primary/5" : "border-border bg-surface hover:border-primary/60"}`}
      >
        {compact ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Upload className="size-4" /> {busy ? status || "Reading…" : "Add more files"}
          </p>
        ) : (
          <div>
            <FileSpreadsheet className="mx-auto size-10 text-primary" />
            <p className="mt-3 text-lg font-semibold">
              {busy ? "Reading your files…" : "Drop your files here"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {busy && status
                ? status
                : "Workshop notes, interview transcripts, procedures, slide decks, existing Visio or draw.io maps, even a photo of a whiteboard. As many files as you like."}
            </p>
            <span className="mt-4 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
              Choose files
            </span>
          </div>
        )}
        <input
          ref={input}
          type="file"
          multiple
          accept={ACCEPTED}
          className="hidden"
          onChange={(e) => {
            void load([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </div>
      {!compact && (
        <p className="mt-3 text-sm text-muted-foreground">
          No notes handy?{" "}
          <button
            type="button"
            onClick={() => void sample()}
            className="text-primary hover:underline"
          >
            Try it with sample notes
          </button>{" "}
          from a made-up finance team.
        </p>
      )}
      {errors.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm text-destructive">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
