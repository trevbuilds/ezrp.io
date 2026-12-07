import { useNavigate } from "@tanstack/react-router";
import { FileSpreadsheet, Upload } from "lucide-react";
import { useRef, useState } from "react";

import { resetOutline, startOutline } from "@/lib/import/run";
import { emptyIntake, getSession, setSession } from "@/lib/import/session";
import { ACCEPTED, readWorkbook, type Workbook } from "@/lib/import/workbook";

export const SAMPLE_URL = "/samples/sample-stakeholder-notes.csv";

/**
 * Drop workshop notes here. Files are read in the browser; only their text
 * goes on to be mapped. Reading starts the outline call straight away, so the
 * processes are usually ready by the time the questions are answered.
 */
export function DropZone({
  compact = false,
  append = false,
}: {
  compact?: boolean;
  append?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  async function load(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    const read: Workbook[] = [];
    const problems: string[] = [];
    for (const f of files) {
      try {
        const wb = await readWorkbook(f);
        if (!wb.sheets.some((s) => s.rows.length)) problems.push(`${f.name} looks empty.`);
        else read.push(wb);
      } catch (err) {
        problems.push(err instanceof Error ? err.message : `Couldn't read ${f.name}.`);
      }
    }
    setErrors(problems);
    setBusy(false);
    if (!read.length) return;
    const keep = append
      ? getSession().workbooks.filter((w) => !read.some((r) => r.fileName === w.fileName))
      : [];
    setSession({
      workbooks: [...keep, ...read],
      ...(append ? {} : { excluded: [], intake: emptyIntake, chosen: [] }),
      outline: null,
      outlineStatus: "idle",
      runs: [],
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
            <Upload className="size-4" /> {busy ? "Reading…" : "Add more files"}
          </p>
        ) : (
          <div>
            <FileSpreadsheet className="mx-auto size-10 text-primary" />
            <p className="mt-3 text-lg font-semibold">
              {busy ? "Reading your files…" : "Drop your notes here"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Workshop notes, stakeholder interviews, a process list. Excel, CSV or Word, as many
              files as you like.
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
