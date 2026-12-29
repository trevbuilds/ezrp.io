import { useNavigate } from "@tanstack/react-router";
import { FileSpreadsheet, Lock, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { FromMicrosoftButton } from "@/components/MicrosoftFiles";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { resetOutline, startOutline } from "@/lib/import/run";
import { getPrefs } from "@/lib/account";
import { track } from "@/lib/funnel";
import { getAuthState } from "@/lib/auth";
import { hasWork, projectTitle, startNewProject } from "@/lib/saved-projects";
import { allNames, listed, logActivity } from "@/lib/import/activity";
import { logBroughtIn } from "@/lib/connect/microsoft-files";
import { offerFiles } from "@/lib/import/impact";
import { harvest } from "@/lib/import/unknowns";
import { emptyIntake, getSession, pickedSheets, setSession } from "@/lib/import/session";
import {
  ACCEPTED,
  ACCEPTED_LABELS,
  readWorkbook,
  type ReadProgress,
  type ReadStage,
  type Workbook,
} from "@/lib/import/workbook";
import { ReadCancelled } from "@/lib/import/ai-read";

export const SAMPLE_URL = "/samples/sample-stakeholder-notes.csv";

/** After this long on OCR, offer Continue / Skip images / Cancel. */
const SLOW_MS = 6_000;

const STAGE_LABEL: Record<ReadStage, string> = {
  extract: "Extract",
  ocr: "OCR / image",
  map: "Map",
};

type LoadUi = {
  fileIndex: number;
  fileCount: number;
  fileName: string;
  stage: ReadStage;
  message: string;
  percent: number;
  slow: boolean;
};

type SoftAction = "continue" | "skip-images" | null;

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
  plain = false,
}: {
  compact?: boolean;
  append?: boolean;
  /** The large version on the navy homepage hero. */
  hero?: boolean;
  /** White, quieter target for the signed-in home. */
  plain?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadUi, setLoadUi] = useState<LoadUi | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  // Files dropped while a project is open wait here until the person says
  // whether they belong to it or start a new one.
  const [pending, setPending] = useState<File[] | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const softRef = useRef<SoftAction>(null);
  const skipImagesRef = useRef(false);
  const slowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      abortRef.current?.abort(new ReadCancelled());
      if (slowTimer.current) clearTimeout(slowTimer.current);
    },
    [],
  );

  function clearSlowTimer() {
    if (slowTimer.current) {
      clearTimeout(slowTimer.current);
      slowTimer.current = null;
    }
  }

  function armSlowWatch(stage: ReadStage) {
    clearSlowTimer();
    if (stage !== "ocr") {
      setLoadUi((prev) => (prev && prev.slow ? { ...prev, slow: false } : prev));
      return;
    }
    slowTimer.current = setTimeout(() => {
      setLoadUi((prev) => (prev ? { ...prev, slow: true } : prev));
    }, SLOW_MS);
  }

  function overallPercent(fileIndex: number, fileCount: number, fileFraction: number) {
    if (fileCount <= 0) return 0;
    return Math.round(((fileIndex + Math.min(1, Math.max(0, fileFraction))) / fileCount) * 100);
  }

  async function finishSession(read: Workbook[], adding: boolean) {
    const keep = adding
      ? getSession().workbooks.filter((w) => !read.some((r) => r.fileName === w.fileName))
      : [];
    const prefs =
      !adding && getAuthState().status === "signed-in" ? await getPrefs().catch(() => null) : null;
    const intake = prefs
      ? {
          ...emptyIntake,
          role: prefs.role,
          organisation: prefs.organisation,
          industry: prefs.industry,
        }
      : emptyIntake;
    setSession({
      workbooks: [...keep, ...read],
      ...(adding
        ? {}
        : {
            excluded: [],
            intake,
            chosen: [],
            ...(prefs ? { shareLessons: prefs.shareLessons } : {}),
          }),
      outline: null,
      outlineStatus: "idle",
      // A new project starts its own log.
      ...(adding ? {} : { runs: [], activity: [], activityDropped: 0 }),
    });
    const names = read.map((w) => w.fileName);
    track("notes");
    logActivity(
      "files-added",
      "Project",
      `Added ${names.length} file${names.length === 1 ? "" : "s"}: ${listed(names)}`,
      allNames(names),
    );
    resetOutline();
    void startOutline();
    // A file added to a mapped project may answer what it didn't know.
    if (adding) void harvest(pickedSheets(getSession()).filter((p) => names.includes(p.file)));
    // The map page then offers to say what it changes. Nothing runs until they ask.
    if (adding) offerFiles(read);
    if (!append) void navigate({ to: "/app/map" });
  }

  async function load(files: File[], into?: "same" | "new") {
    if (!files.length) return;
    // A response never takes on a client's notes, wherever the files were dropped.
    if (!into && hasWork(getSession()) && (!append || getSession().response)) {
      setPending(files);
      return;
    }
    if (into === "new") startNewProject();
    const adding = into !== "new" && (append || into === "same");

    abortRef.current?.abort(new ReadCancelled());
    let ctl = new AbortController();
    abortRef.current = ctl;
    softRef.current = null;
    skipImagesRef.current = false;
    let soft: SoftAction = null;

    setBusy(true);
    setErrors([]);
    setLoadUi({
      fileIndex: 0,
      fileCount: files.length,
      fileName: files[0]?.name ?? "",
      stage: "extract",
      message: "Starting…",
      percent: 0,
      slow: false,
    });

    const read: Workbook[] = [];
    const problems: string[] = [];
    let cancelled = false;

    try {
      for (const [i, f] of files.entries()) {
        soft = softRef.current;
        if (cancelled) break;
        // Continue = stop the batch after the current file resolves (text kept).
        if (soft === "continue" && read.length) break;

        const fileCtl = new AbortController();
        const onParent = () => {
          const reason = ctl.signal.reason;
          if (reason === "skip-images" || reason === "continue") fileCtl.abort(reason);
          else fileCtl.abort(reason instanceof Error ? reason : new ReadCancelled());
        };
        if (ctl.signal.aborted) onParent();
        else ctl.signal.addEventListener("abort", onParent, { once: true });

        const onProgress = (p: ReadProgress) => {
          setLoadUi({
            fileIndex: i,
            fileCount: files.length,
            fileName: f.name,
            stage: p.stage,
            message: p.message,
            percent: overallPercent(
              i,
              files.length,
              p.fileFraction ?? (p.stage === "extract" ? 0.35 : 0.75),
            ),
            slow: false,
          });
          armSlowWatch(p.stage);
        };

        setLoadUi({
          fileIndex: i,
          fileCount: files.length,
          fileName: f.name,
          stage: "extract",
          message: `File ${i + 1} of ${files.length}: opening ${f.name}…`,
          percent: overallPercent(i, files.length, 0),
          slow: false,
        });
        clearSlowTimer();

        try {
          const wb = await readWorkbook(f, {
            onProgress,
            signal: fileCtl.signal,
            skipImages: skipImagesRef.current,
          });
          if (!wb.sheets.some((s) => s.rows.length)) problems.push(`${f.name} looks empty.`);
          else read.push(wb);
        } catch (err) {
          soft = softRef.current;
          if (err instanceof ReadCancelled) {
            if (soft === "skip-images" || soft === "continue") {
              // Soft abort that escaped before text was returned — leave a note and move on.
              problems.push(`${f.name}: reading stopped early; try again if text is missing.`);
            } else {
              cancelled = true;
            }
          } else {
            problems.push(err instanceof Error ? err.message : `Couldn't read ${f.name}.`);
          }
        } finally {
          ctl.signal.removeEventListener("abort", onParent);
        }

        // Soft actions abort the controller; mint a fresh one so later extract still runs.
        soft = softRef.current;
        if (soft === "skip-images" || soft === "continue") {
          skipImagesRef.current = true;
          ctl = new AbortController();
          abortRef.current = ctl;
          if (soft === "continue") break;
        } else if (ctl.signal.aborted) {
          cancelled = true;
        }
      }

      setErrors(problems);
      if (cancelled && !read.length) return;
      if (!read.length) return;

      setLoadUi({
        fileIndex: Math.max(0, files.length - 1),
        fileCount: files.length,
        fileName: read[read.length - 1]?.fileName ?? "",
        stage: "map",
        message: "Opening the mapping screen…",
        percent: 100,
        slow: false,
      });
      clearSlowTimer();
      await finishSession(read, adding);
      logBroughtIn(files, read);
    } finally {
      clearSlowTimer();
      setBusy(false);
      setLoadUi(null);
      abortRef.current = null;
      softRef.current = null;
      skipImagesRef.current = false;
    }
  }

  function cancelReading() {
    softRef.current = null;
    skipImagesRef.current = false;
    abortRef.current?.abort(new ReadCancelled());
  }

  function skipImages() {
    softRef.current = "skip-images";
    skipImagesRef.current = true;
    abortRef.current?.abort("skip-images");
  }

  function continueNow() {
    softRef.current = "continue";
    skipImagesRef.current = true;
    abortRef.current?.abort("continue");
  }

  async function sample() {
    const res = await fetch(SAMPLE_URL);
    const blob = await res.blob();
    await load([new File([blob], "sample-stakeholder-notes.csv", { type: "text/csv" })]);
  }

  const current = projectTitle(getSession());
  const responding = !!getSession().response;
  const progressPanel = busy && loadUi && (
    <div
      className={
        hero
          ? "mt-4 w-full space-y-3 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-left"
          : plain
            ? "mt-4 w-full max-w-md space-y-3 rounded-xl border border-[#e8e8ed] bg-white px-4 py-3 text-left text-[#1d1d1f]"
            : "mt-4 w-full max-w-md space-y-3 rounded-xl border border-border bg-background px-4 py-3 text-left"
      }
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className={hero ? "font-medium text-white" : "font-medium"}>
          File {loadUi.fileIndex + 1} of {loadUi.fileCount}
        </span>
        <span className={hero ? "text-[#c6d2cc]" : "text-muted-foreground"}>
          {STAGE_LABEL[loadUi.stage]}
          {loadUi.percent > 0 ? ` · ${loadUi.percent}%` : ""}
        </span>
      </div>
      <Progress
        value={loadUi.percent}
        className={hero ? "bg-white/20 [&>div]:bg-[#ffe04a]" : undefined}
      />
      <p className={`text-sm ${hero ? "text-[#dbe7e0]" : "text-muted-foreground"}`}>
        {loadUi.message}
      </p>
      <div className="flex flex-wrap gap-2 pt-1">
        {loadUi.stage === "ocr" && (
          <>
            <Button
              size="sm"
              variant={hero ? "secondary" : "default"}
              disabled={!loadUi.slow}
              onClick={(e) => {
                e.stopPropagation();
                continueNow();
              }}
            >
              Continue
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!loadUi.slow}
              className={
                hero ? "border-white/40 bg-transparent text-white hover:bg-white/10" : undefined
              }
              onClick={(e) => {
                e.stopPropagation();
                skipImages();
              }}
            >
              Skip images
            </Button>
          </>
        )}
        <Button
          size="sm"
          variant="ghost"
          className={hero ? "text-[#c6d2cc] hover:bg-white/10 hover:text-white" : undefined}
          onClick={(e) => {
            e.stopPropagation();
            cancelReading();
          }}
        >
          Cancel
        </Button>
      </div>
      {loadUi.slow && loadUi.stage === "ocr" && (
        <p className={`text-xs ${hero ? "text-[#c6d2cc]" : "text-muted-foreground"}`}>
          Still reading pictures. Continue keeps the text and opens the map; Skip images leaves
          pictures out for the rest of this drop.
        </p>
      )}
    </div>
  );

  const chooser = (
    <Dialog open={!!pending} onOpenChange={(open) => !open && setPending(null)}>
      <DialogContent
        className={plain ? "border-[#e8e8ed] bg-white text-[#1d1d1f] sm:max-w-lg" : "sm:max-w-lg"}
      >
        <DialogHeader>
          <DialogTitle>Which project are these files for?</DialogTitle>
          <DialogDescription>
            You have <b className="text-foreground">{current}</b> open.{" "}
            {pending?.length === 1 ? pending[0]!.name : `${pending?.length ?? 0} files`}{" "}
            {responding
              ? "can’t be added to it here, because a response is kept apart from client work. Start a project for them, or add them on the response’s own page."
              : "can be added to it, or start a project of their own."}
          </DialogDescription>
        </DialogHeader>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button
            onClick={() => {
              const f = pending ?? [];
              setPending(null);
              void load(f, "new");
            }}
          >
            Start a new project
          </Button>
          {!responding && (
            <Button
              variant="outline"
              onClick={() => {
                const f = pending ?? [];
                setPending(null);
                void load(f, "same");
              }}
            >
              Add to this project
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {getAuthState().status === "signed-in"
            ? "Starting a new project leaves this one as it is, in Your projects."
            : "You're not signed in, so starting a new project clears this one from the tab. Sign in first to keep it."}
        </p>
      </DialogContent>
    </Dialog>
  );

  if (hero) {
    return (
      <div>
        {chooser}
        <div
          role="button"
          tabIndex={0}
          onClick={() => !busy && input.current?.click()}
          onKeyDown={(e) => !busy && (e.key === "Enter" || e.key === " ") && input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            if (!busy) setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            if (!busy) void load([...e.dataTransfer.files]);
          }}
          className={`flex w-full cursor-pointer flex-col items-center rounded-[6px] border border-dashed px-6 pb-7 pt-8 text-center transition ${
            over
              ? "border-[#ffe04a] bg-white/10"
              : "border-white/50 bg-white/[0.05] hover:bg-white/[0.08]"
          }`}
        >
          <span className="grid size-14 place-items-center rounded-full bg-primary text-primary-foreground">
            <Upload className="size-7" strokeWidth={1.5} />
          </span>
          <h2 className="mb-1.5 mt-4 font-sans text-[22px] font-semibold tracking-[-0.01em]">
            {busy ? "Reading your files…" : "Drop your files here"}
          </h2>
          <p className="text-[15px] text-[#c6d2cc]">
            {busy && loadUi
              ? `File ${loadUi.fileIndex + 1} of ${loadUi.fileCount} · ${STAGE_LABEL[loadUi.stage]}`
              : "Notes, meeting transcripts, procedures, slide decks, existing process maps"}
          </p>
          {!busy && (
            <div className="mb-5 mt-3.5 flex flex-wrap justify-center gap-1.5">
              {ACCEPTED_LABELS.map((t) => (
                <span
                  key={t}
                  className="rounded-md border border-white/30 px-[9px] py-1 font-mono text-[11.5px] font-medium tracking-[0.08em] text-[#dbe7e0]"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
          {progressPanel}
          {!busy && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-5">
              <span className="inline-flex items-center rounded-lg bg-primary px-[18px] py-[11px] text-[14.5px] font-semibold text-primary-foreground">
                Choose files
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void sample();
                }}
                className="text-[15px] text-[#f2f6f3] underline"
              >
                or try it with sample notes
              </button>
            </div>
          )}
          <input
            ref={input}
            type="file"
            multiple
            accept={ACCEPTED}
            className="hidden"
            disabled={busy}
            onChange={(e) => {
              void load([...(e.target.files ?? [])]);
              e.target.value = "";
            }}
          />
        </div>
        {!busy && (
          <div className="mt-3 flex justify-center text-foreground">
            <FromMicrosoftButton onFiles={(f) => void load(f)} />
          </div>
        )}
        {errors.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm text-[#fdb0c1]">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
        <p className="mt-3.5 flex items-start gap-[9px] text-[12.5px] leading-snug text-[#c6d2cc]">
          <Lock className="mt-0.5 size-[14px] shrink-0 text-[#7fd4a0]" />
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
      {chooser}
      <div
        role="button"
        tabIndex={0}
        onClick={() => !busy && input.current?.click()}
        onKeyDown={(e) => !busy && (e.key === "Enter" || e.key === " ") && input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          if (!busy) setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (!busy) void load([...e.dataTransfer.files]);
        }}
        className={`grid cursor-pointer place-items-center rounded-xl border-2 border-dashed text-center transition ${
          compact ? "px-4 py-5" : plain ? "px-6 py-8" : "px-6 py-12 md:py-14"
        } ${
          over
            ? plain
              ? "border-[#1d1d1f] bg-[#f5f5f7]"
              : "border-primary bg-primary/5"
            : plain
              ? "border-[#d2d2d7] bg-white hover:border-[#86868b]"
              : "border-border bg-surface hover:border-primary/60"
        }`}
      >
        {compact ? (
          <div className="flex w-full max-w-sm flex-col items-center">
            <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Upload className="size-4" />{" "}
              {busy
                ? `File ${(loadUi?.fileIndex ?? 0) + 1} of ${loadUi?.fileCount ?? "…"}`
                : "Add more files"}
            </p>
            {progressPanel}
          </div>
        ) : (
          <div className="flex w-full flex-col items-center">
            <FileSpreadsheet
              className={`mx-auto ${plain ? "size-8 text-[#1d1d1f]" : "size-10 text-primary"}`}
            />
            <p className="mt-3 text-lg font-semibold">
              {busy ? "Reading your files…" : "Drop your files here"}
            </p>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">
              {busy && loadUi
                ? `File ${loadUi.fileIndex + 1} of ${loadUi.fileCount} · ${STAGE_LABEL[loadUi.stage]}`
                : "Workshop notes, interview transcripts, procedures, slide decks, existing Visio or draw.io maps, even a photo of a whiteboard. As many files as you like."}
            </p>
            {progressPanel}
            {!busy && (
              <span className="mt-4 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
                Choose files
              </span>
            )}
          </div>
        )}
        <input
          ref={input}
          type="file"
          multiple
          accept={ACCEPTED}
          className="hidden"
          disabled={busy}
          onChange={(e) => {
            void load([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </div>
      {!busy && (
        <div className="mt-3 flex justify-center">
          <FromMicrosoftButton onFiles={(f) => void load(f)} />
        </div>
      )}
      {!compact && !busy && (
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
