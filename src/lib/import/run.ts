import { getAuthState } from "@/lib/auth";
import { allNames, listed, logActivity, trackOwn } from "./activity";
import { parsePartialJson } from "./partial-json";
import type { Company, Outline, PartialMap } from "./process-map";
import type { ToCheck } from "./gotcha-sources";
import type { Saved } from "./impact-spec";
import type { Constraints } from "./phase2";
import { mergeMapEdits, pushMapSnapshot, restoreMapVersion } from "./map-edits";
import {
  getSession,
  isReadOnly,
  refuseChange,
  pickedSheets,
  setSession,
  updateRun,
  type Intake,
  type MapRun,
} from "./session";
import { statedDate } from "./stated-date";
import { stepLines } from "./swimlane-layout";
import { onProjectReset, sameProject } from "./project-epoch";
import { fingerprint, type Version } from "./versions";
import { sheetsToText } from "./workbook";
import { aiFetch, getOwnKey } from "@/lib/allowance";
import { currentProjectId } from "@/lib/saved-projects";

/**
 * Drives the mapping calls from the browser: one quick outline, then one map
 * per chosen process, three at a time, each streaming so the swimlane draws
 * in step by step.
 */

type Req = {
  mode:
    | "outline"
    | "map"
    | "layers"
    | "scope"
    | "gotchas"
    | "gotcha-sources"
    | "plan"
    | "connects"
    | "registers"
    | "tests"
    | "blueprint"
    | "future"
    | "paper"
    | "benefits"
    | "lessons"
    | "unknowns"
    | "impact"
    | "rfx-read"
    | "rfx-answer"
    | "criteria";
  files: string[];
  text: string;
  context: Intake;
  process?: { id: string; name: string; covers: string };
  others?: string[];
  drawn?: string;
  stream?: string;
  /** Mode "gotcha-sources": what to look for a published source on. */
  gotchas?: ToCheck[];
  /** Mode "impact": what the material is, and the saved project to compare it with. */
  impact?: { name: string; date: string; author: string; saved: Saved };
  projectId?: string;
  idempotencyKey?: string;
};

/** The answer hit its length limit: what came through is in `text`. */
export class TooLongError extends Error {
  constructor(
    message: string,
    readonly text: string,
  ) {
    super(message);
  }
}

/** Stopped by the person, not failed. */
export class StoppedError extends Error {
  constructor() {
    super("Stopped.");
  }
}

/** The most the mapping endpoint takes (LIMITS in routes/api/import-map.ts). */
const MOST = {
  files: 60,
  short: 200,
  note: 8000,
  name: 300,
  covers: 2000,
  others: 60,
  drawn: 60_000,
};

/** Long notes keep their newest lines: they are added to at the end. */
function newest(note: string): string {
  if (note.length <= MOST.note) return note;
  const tail = note.slice(-(MOST.note - 40));
  const line = tail.indexOf("\n");
  return `[… earlier notes left out]\n${line >= 0 && line < 2000 ? tail.slice(line + 1) : tail}`;
}

/**
 * Trims a request to what the endpoint takes. Notes grow with every answer
 * given on a map, and one that was too long used to fail every step in the
 * project with no way back.
 */
export function fitRequest<T extends Req>(req: T): T {
  const c = req.context;
  const short = (v: string | undefined) => (v ?? "").slice(0, MOST.short);
  return {
    ...req,
    files:
      req.files.length > MOST.files
        ? [
            ...req.files.slice(0, MOST.files - 1),
            `and ${req.files.length - MOST.files + 1} more files`,
          ]
        : req.files,
    context: {
      ...c,
      role: short(c.role),
      organisation: short(c.organisation),
      industry: short(c.industry),
      size: short(c.size),
      vendor: short(c.vendor),
      golive: short(c.golive),
      more: Object.fromEntries(Object.entries(c.more ?? {}).map(([k, v]) => [k, newest(v ?? "")])),
    },
    ...(req.process
      ? {
          process: {
            ...req.process,
            name: req.process.name.slice(0, MOST.name),
            covers: (req.process.covers ?? "").slice(0, MOST.covers),
          },
        }
      : {}),
    ...(req.others
      ? { others: req.others.slice(0, MOST.others).map((x) => x.slice(0, MOST.name)) }
      : {}),
  };
}

/** Nothing at all (not even a heartbeat) for this long means the stream has died. */
const STALL_MS = 120_000;

/**
 * Posts to the mapping endpoint and calls onText with the JSON so far, as it
 * grows. Pass a signal to stop it. If the line goes quiet for two minutes
 * (the server sends a heartbeat while the AI thinks, so silence means it has
 * died) it fails rather than spinning for ever.
 */
export async function streamJson(
  req: Req,
  onText: (text: string) => void,
  onThinking?: (text?: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  if (isReadOnly()) {
    refuseChange();
    throw new StoppedError();
  }
  const own = new AbortController();
  let stalled = false;
  let reader: ReadableStreamDefaultReader<string> | null = null;
  const stop = () => {
    own.abort();
    void reader?.cancel().catch(() => {});
  };
  if (signal?.aborted) throw new StoppedError();
  signal?.addEventListener("abort", stop);
  let timer: ReturnType<typeof setTimeout> | null = null;
  const alive = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      stalled = true;
      stop();
    }, STALL_MS);
  };
  alive();
  try {
    const projectId = req.projectId ?? currentProjectId() ?? undefined;
    const res = await aiFetch("/api/import-map", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...fitRequest(req),
        ...(projectId ? { projectId } : {}),
      }),
      signal: own.signal,
    });
    if (!res.ok || !res.body) {
      const body = (await res.json().catch(() => null)) as { message?: string } | null;
      throw new Error(
        body?.message ??
          (res.status >= 500
            ? `The site couldn't finish that request (error ${res.status}). Try again in a moment.`
            : `That request failed (error ${res.status}).`),
      );
    }
    reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    let text = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (own.signal.aborted) throw new StoppedError();
      if (done) break;
      alive();
      buffer += value;
      let cut: number;
      while ((cut = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, cut).trim();
        buffer = buffer.slice(cut + 1);
        if (!line) continue;
        const msg = JSON.parse(line) as {
          type: string;
          text?: string;
          message?: string;
          code?: string;
        };
        if (msg.type === "delta") {
          text += msg.text ?? "";
          onText(text);
        } else if (msg.type === "thinking") onThinking?.(msg.text);
        else if (msg.type === "error") {
          if (msg.code === "too_long")
            throw new TooLongError(msg.message ?? "This ran long and was cut off.", text);
          throw new Error(msg.message ?? "Something went wrong.");
        }
      }
    }
    return text;
  } catch (err) {
    if (signal?.aborted) throw new StoppedError();
    if (stalled)
      throw new Error("The AI stopped responding, so we stopped waiting. Try again in a moment.");
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}

function notes() {
  const s = getSession();
  const picked = pickedSheets(s);
  const { text, truncated } = sheetsToText(picked);
  return { s, text, truncated, files: s.workbooks.map((w) => w.fileName) };
}

const norm = (x: string) =>
  x
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

let outlinePromise: Promise<void> | null = null;
let outlineStop = new AbortController();

/** Reads which processes the notes cover. Safe to call more than once. */
export function startOutline(): Promise<void> {
  if (outlinePromise) return outlinePromise;
  const { s, text, files } = notes();
  if (!text.trim()) return Promise.resolve();
  setSession({ outlineStatus: "reading", outline: null, outlineError: undefined });
  let filled = false;
  const { signal } = outlineStop;
  const current = () => !signal.aborted;
  const onText = (t: string) => {
    if (!current()) return;
    const partial = parsePartialJson<Outline>(t);
    if (partial?.processes) setSession({ outline: partial });
    // The company block comes first: once its last field has started, the rest
    // are whole, so the intake can fill in while the processes are still read.
    const c = partial?.company;
    if (c && c.evidence !== undefined && !filled) {
      filled = true;
      setSession((cur) => ({
        intake: fillFromFiles(cur.intake, c),
        constraints: constraintsFromFiles(cur.constraints, c),
      }));
    }
  };
  outlinePromise = streamJson(
    { mode: "outline", files, text, context: s.intake },
    onText,
    undefined,
    signal,
  )
    .then((t) => {
      if (!current()) return;
      const outline = JSON.parse(t) as Outline;
      // Everything the notes cover is drawn by default: thin ones come back
      // with their gaps marked rather than being left off.
      const all = outline.processes.filter((p) => p?.id);
      setSession((cur) => ({
        outline,
        outlineStatus: "done",
        // New processes are picked by default; ones already mapped stay as they are.
        // One you unticked stays unticked, even when it comes back under another id.
        chosen: [
          ...cur.chosen.filter(
            (id) => all.some((p) => p.id === id) || cur.runs.some((r) => r.id === id),
          ),
          ...all
            .filter(
              (p) =>
                !cur.chosen.includes(p.id) &&
                !(cur.unticked ?? []).some((name) => norm(name) === norm(p.name)) &&
                !cur.runs.some((r) => r.id === p.id || norm(r.name) === norm(p.name)),
            )
            .map((p) => p.id),
        ],
        intake: fillFromFiles(cur.intake, outline.company),
        constraints: constraintsFromFiles(cur.constraints, outline.company),
      }));
      const n = all.length;
      void import("@/lib/notifications-ready").then(({ reportReady, withProjectContext }) => {
        const headline =
          n === 1 ? "Import ready · 1 process found" : `Import ready · ${n} processes found`;
        const notice = withProjectContext(getSession(), headline);
        reportReady("import_ready", notice.title, { ...notice, href: "/app/map" });
      });
    })
    .catch((err: unknown) => {
      // Read again with other files, or another project opened: not a failure.
      if (!current()) return;
      outlinePromise = null;
      setSession({
        outlineStatus: "error",
        outlineError: err instanceof Error ? err.message : "Couldn't read the notes.",
      });
    });
  return outlinePromise;
}

/** Constraints the files state, put into any constraint still empty. */
function constraintsFromFiles(now: Constraints | undefined, c: Company | undefined): Constraints {
  const out: Constraints = { ...now };
  const keys = {
    date: "other",
    blackout: "blackout",
    team: "team",
    budget: "budget",
    legacy: "legacy",
    other: "other",
  } as const;
  for (const line of c?.constraints ?? []) {
    const m = /^(date|blackout|team|budget|legacy|other)\s*:\s*(.+)$/i.exec(line.trim());
    if (!m) continue;
    const k = keys[m[1]!.toLowerCase() as keyof typeof keys];
    const said = m[2]!.trim();
    const isDate = m[1]!.toLowerCase() === "date";
    // A stated go-live date sets the gates, not just the words beside them.
    if (isDate && !now?.date && !out.date) {
      const day = statedDate(said);
      if (day) out.date = day;
    }
    if (now?.[k]?.trim()) continue;
    const v = isDate ? `Go-live: ${said.replace(/^go[- ]?live\s*:?\s*/i, "")}` : said;
    out[k] = out[k] ? `${out[k]}; ${v}` : v;
  }
  return out;
}

/** Company details the files state, put into any intake answer still empty. */
export function fillFromFiles(intake: Intake, c: Company | undefined): Intake {
  if (!c) return intake;
  const take = (now: string, v: string | undefined) => (now.trim() ? now : (v ?? "").trim());
  return {
    ...intake,
    organisation: take(intake.organisation, c.organisation),
    role: take(intake.role, c.role),
    industry: take(intake.industry, c.industry),
    size: take(intake.size, c.size),
    vendor: take(intake.vendor, c.vendor),
    golive: take(intake.golive, c.golive),
    more: {
      ...intake.more,
      ...(!intake.more["Integrations in play"] && c.systems?.length
        ? // Stored comma-separated, so a comma inside a name would split it.
          { "Integrations in play": c.systems.map((x) => x.replace(/,/g, ";")).join(", ") }
        : {}),
      ...(!intake.more["Systems being replaced"] && c.replacing?.length
        ? { "Systems being replaced": c.replacing.join(", ") }
        : {}),
      ...(!intake.more["Organisation type"]?.trim() && c.orgType?.trim()
        ? { "Organisation type": c.orgType.trim() }
        : {}),
      ...(!intake.more["Country"]?.trim() && c.country?.trim()
        ? { Country: c.country.trim() }
        : {}),
      ...(!intake.more["Why now"]?.trim() && c.whyNow?.trim()
        ? { "Why now": c.whyNow.trim() }
        : {}),
    },
  };
}

/** Forget the last read, and stop it if it is still going. */
export function resetOutline() {
  outlineStop.abort();
  outlineStop = new AbortController();
  outlinePromise = null;
}

onProjectReset(() => {
  resetOutline();
  stopMaps();
});

/** Things that happen while a map draws, for the "what we're finding" feed. */
export type Finding = {
  at: number;
  run: string;
  text: string;
  kind: "lane" | "step" | "pain" | "gap" | "done" | "error";
};

type Listener = (f: Finding) => void;
const findingListeners = new Set<Listener>();
export const onFinding = (l: Listener) => {
  findingListeners.add(l);
  return () => findingListeners.delete(l);
};
const emit = (f: Omit<Finding, "at">) => {
  for (const l of findingListeners) l({ ...f, at: Date.now() });
};

class EmptyMap extends Error {
  constructor() {
    super("No steps came back for this process. Try it again.");
  }
}

/** The fingerprint a map would have if it were drawn now, or null when the files aren't loaded. */
export function mapInputsNow(run: Pick<MapRun, "name" | "drawnAs">): string | null {
  const { s, text } = notes();
  if (!text.trim()) return null;
  return fingerprint("map", text, s.intake, run.drawnAs ?? run.name);
}

/** Earlier drawings plus the current one, newest first. */
function mapHistory(run: MapRun, note?: string): Version<PartialMap>[] {
  return pushMapSnapshot(run, note);
}

/**
 * Takes a source out of the project. The file leaves this tab, and from each
 * map goes every step whose sources all come from it, with the arrows to
 * those steps. The drawing before is kept in the map's Versions, and the
 * changed maps flow on: scope, plan and the rest then show "changed since"
 * with Regenerate. Returns how many maps changed.
 */
export function removeSource(name: string): number {
  const s = getSession();
  const wb = s.workbooks.find((w) => w.fileName === name);
  const names = new Set([name, ...(wb ? wb.sheets.map((sh) => sh.name) : [])]);
  const from = (ref: string) => ref.split("!")[0]?.trim() ?? "";
  let changed = 0;
  const runs = s.runs.map((r) => {
    if (r.status !== "done") return r;
    const steps = r.map.steps ?? [];
    const gone = new Set(
      steps
        .filter((st) => st?.sources?.length && st.sources.every((ref) => names.has(from(ref))))
        .map((st) => st.id),
    );
    if (!gone.size) return r;
    changed++;
    const map = {
      ...r.map,
      steps: steps
        .filter((st) => !gone.has(st.id))
        .map((st) => (st.next ? { ...st, next: st.next.filter((n) => !gone.has(n.to)) } : st)),
      ...(r.map.flows
        ? { flows: r.map.flows.filter((f) => !gone.has(f.from) && !gone.has(f.to)) }
        : {}),
    };
    return { ...r, history: mapHistory(r), map, madeAt: new Date().toISOString() };
  });
  setSession({
    runs,
    workbooks: s.workbooks.filter((w) => w.fileName !== name),
    removedSources: [
      ...(s.removedSources ?? []),
      { name, at: new Date().toISOString(), maps: changed },
    ],
  });
  logActivity(
    "source-removed",
    "Project",
    `Removed the source ${name}`,
    changed ? `${changed} map${changed === 1 ? "" : "s"} changed` : "No map changed",
  );
  return changed;
}

const mapCount = (names: string[]) => `${names.length} map${names.length === 1 ? "" : "s"}`;

/** One entry for a round of drawing, naming the maps that came out of it. */
function logDrawn(ids: string[], planned: number, again: boolean) {
  const names = getSession()
    .runs.filter((r) => ids.includes(r.id))
    .map((r) => r.name);
  if (!names.length) return;
  trackOwn("map");
  const rest = planned - names.length;
  const detail = [allNames(names), rest > 0 ? `${rest} of ${planned} did not finish` : ""];
  logActivity(
    again ? "maps-redrawn" : "maps-drawn",
    "Map",
    `${again ? "Redrew" : "Drew"} ${mapCount(names)}: ${listed(names)}`,
    detail.filter(Boolean).join("\n"),
  );
}

/**
 * Takes whole maps out of the project, and their processes out of the list
 * to draw. They are set aside rather than lost, so they can be put back.
 * movedTo names the project they went to, when they were split out.
 */
export function removeMaps(ids: string[], movedTo?: string) {
  const gone = new Set(ids);
  const s = getSession();
  const at = new Date().toISOString();
  setSession({
    runs: s.runs.filter((r) => !gone.has(r.id)),
    chosen: s.chosen.filter((id) => !gone.has(id)),
    outline: s.outline
      ? {
          ...s.outline,
          processes: s.outline.processes.filter((p) => !gone.has(p.id)),
          ...(s.outline.links
            ? { links: s.outline.links.filter((l) => !gone.has(l.from) && !gone.has(l.to)) }
            : {}),
        }
      : null,
    removedMaps: [
      ...(s.removedMaps ?? []),
      ...s.runs
        .filter((r) => gone.has(r.id))
        .map((run) => ({ run, at, ...(movedTo ? { movedTo } : {}) })),
    ],
  });
  const names = s.runs.filter((r) => gone.has(r.id)).map((r) => r.name);
  if (names.length)
    logActivity(
      "map-removed",
      "Map",
      movedTo
        ? `Moved ${mapCount(names)} to the project ${movedTo}: ${listed(names)}`
        : `Took ${mapCount(names)} out of the project: ${listed(names)}`,
      allNames(names),
    );
}

/** Puts a map that was taken out back into the project. */
export function putMapBack(id: string) {
  const s = getSession();
  const kept = s.removedMaps?.find((m) => m.run.id === id);
  if (!kept) return;
  const { run } = kept;
  setSession({
    runs: [...s.runs.filter((r) => r.id !== id), run],
    chosen: s.chosen.includes(id) ? s.chosen : [...s.chosen, id],
    outline:
      s.outline && !s.outline.processes.some((p) => p.id === id)
        ? {
            ...s.outline,
            processes: [
              ...s.outline.processes,
              {
                id,
                name: run.name,
                valueStream: run.map.valueStream ?? "",
                covers: run.covers,
                evidence: "",
                enough: true,
              },
            ],
          }
        : s.outline,
    removedMaps: (s.removedMaps ?? []).filter((m) => m.run.id !== id),
  });
  logActivity("map-restored", "Map", `Put the map ${run.name} back into the project`);
}

/** Puts an earlier drawing back, and keeps the current one in the history. */
export function restoreMap(id: string, index: number) {
  restoreMapVersion(id, index);
}

/**
 * The people, impacts, workshops and requirements behind a map that has just
 * been drawn. It is a second request because one that asks for everything is
 * refused. The map stands without them, so a failure here never loses it.
 */
async function layersFor(
  run: MapRun,
  map: PartialMap,
  text: string,
  files: string[],
  inputs: string,
  signal: AbortSignal,
): Promise<PartialMap> {
  try {
    const final = await streamJson(
      {
        mode: "layers",
        files,
        text,
        context: getSession().intake,
        process: { id: run.id, name: run.name, covers: run.covers },
        drawn: stepLines(map).slice(0, MOST.drawn),
        idempotencyKey: `layers:${run.id}:${inputs}`,
        ...(currentProjectId() ? { projectId: currentProjectId()! } : {}),
      },
      () => {},
      undefined,
      signal,
    );
    const { stakeholders, personas, impacts, workshops, requirements } = JSON.parse(
      final,
    ) as PartialMap;
    return { stakeholders, personas, impacts, workshops, requirements } as PartialMap;
  } catch (err) {
    if (!(err instanceof StoppedError))
      emit({
        run: run.name,
        kind: "error",
        text: `Couldn't list the people and requirements for “${run.name}”. The map is fine. Redraw it to try again.`,
      });
    return {};
  }
}

/** Draws one map. Returns whether a new drawing landed. */
async function drawOne(run: MapRun, text: string, files: string[], attempt = 0): Promise<boolean> {
  const signal = mapStop.signal;
  const here = sameProject();
  const s = getSession();
  // The run as it is now, not as it was queued, so its last drawing is kept.
  const before = s.runs.find((r) => r.id === run.id) ?? run;
  const history = attempt ? (before.history ?? []) : mapHistory(before);
  const inputs = fingerprint("map", text, s.intake, run.drawnAs ?? run.name);
  updateRun(run.id, { status: "drawing", map: {}, history });
  const seenLanes = new Set<string>();
  const seenSteps = new Set<string>();
  try {
    const final = await streamJson(
      {
        mode: "map",
        files,
        text,
        context: s.intake,
        process: { id: run.id, name: run.name, covers: run.covers },
        others: s.runs.filter((r) => r.id !== run.id).map((r) => r.name),
        // Same key on EmptyMap retry so app credits aren't taken twice.
        idempotencyKey: `map:${run.id}:${inputs}`,
        ...(currentProjectId() ? { projectId: currentProjectId()! } : {}),
      },
      (t) => {
        const map = here() ? parsePartialJson<PartialMap>(t) : null;
        if (!map) return;
        for (const lane of map.lanes ?? []) {
          if (lane?.name && lane.kind && !seenLanes.has(lane.id)) {
            seenLanes.add(lane.id);
            emit({
              run: run.name,
              kind: "lane",
              text: `Found a lane: ${lane.name}${lane.sub ? ` (${lane.sub})` : ""}`,
            });
          }
        }
        for (const step of map.steps ?? []) {
          if (!step || !Array.isArray(step.sources) || seenSteps.has(step.id)) continue;
          seenSteps.add(step.id);
          const src = step.sources[0] ? ` · ${step.sources[0]}` : "";
          if (step.kind === "gap")
            emit({
              run: run.name,
              kind: "gap",
              text: `“${step.title}” isn't in the notes, so it's marked as a gap, not guessed`,
            });
          else if (step.pain)
            emit({
              run: run.name,
              kind: "pain",
              text: `Pain point at “${step.title}”: ${step.pain}${src}`,
            });
          else emit({ run: run.name, kind: "step", text: `${step.title}${src}` });
        }
        updateRun(run.id, { map });
      },
      undefined,
      signal,
    );
    if (!here()) return false;
    const drawn = JSON.parse(final) as PartialMap;
    if (!drawn.steps?.length) throw new EmptyMap();
    updateRun(run.id, { map: drawn });
    Object.assign(drawn, await layersFor(run, drawn, text, files, inputs, signal));
    if (!here()) return false;
    // Keep gap edits the person made on the previous drawing when we can match
    // them (by id, sources or title). Unmatched edits remain in Versions.
    const previous = history[0]?.data;
    const map = mergeMapEdits(previous, drawn);
    const madeAt = new Date().toISOString();
    setSession((cur) => ({
      runs: cur.runs.map((r) => {
        if (r.id !== run.id) return r;
        const { error: _old, ...rest } = r;
        return { ...rest, status: "done", map, inputs, madeAt, history };
      }),
    }));
    emit({ run: run.name, kind: "done", text: `Finished “${run.name}”` });
    return true;
  } catch (err) {
    if (!here()) return false;
    // An empty map is never a result: draw it once more before giving up.
    if (err instanceof EmptyMap && attempt === 0 && !signal.aborted) {
      updateRun(run.id, { map: {} as PartialMap });
      return drawOne(run, text, files, 1);
    }
    const message =
      err instanceof StoppedError
        ? "Stopped. Draw it again when you're ready."
        : err instanceof Error
          ? err.message
          : "Something went wrong.";
    // A failed redraw puts the last good drawing back rather than losing it.
    const last = history[0];
    if (!attempt && last && (before.status === "done" || before.status === "queued")) {
      updateRun(run.id, {
        status: "done",
        map: last.data,
        madeAt: last.at,
        history: history.slice(1),
        error: `Couldn't redraw: ${message}`,
        ...(last.inputs ? { inputs: last.inputs } : {}),
      });
    } else updateRun(run.id, { status: "error", error: message });
    emit({ run: run.name, kind: "error", text: `Couldn't finish “${run.name}”: ${message}` });
    return false;
  }
}

/**
 * Maps the chosen processes, three at a time. A process that already has a
 * finished map keeps it: only new processes are drawn, so adding a file or
 * coming back to the page never redraws (and pays for) what's already there.
 * Maps the new files touch show as out of date, to regenerate when you choose.
 */
/** Maps a visitor who isn't signed in can draw: one process, taken end to end (see allowance.server.ts). */
export const SIGNED_OUT_MAPS = 1;

/** How many more maps a signed-out visitor can draw in this session. */
export function mapsLeftSignedOut(runs: MapRun[]): number {
  const used = runs.filter((r) => r.status === "done" || r.status === "drawing").length;
  return Math.max(0, SIGNED_OUT_MAPS - used);
}

export async function startMaps() {
  const { s, text, files } = notes();
  const procs = (s.outline?.processes ?? []).filter((p) => s.chosen.includes(p.id));
  const existing = s.runs;
  const find = (p: { id: string; name: string }) =>
    existing.find((r) => r.id === p.id) ?? existing.find((r) => norm(r.name) === norm(p.name));
  let fresh: MapRun[] = [];
  for (const p of procs) {
    const had = find(p);
    if (had && had.status === "done") continue;
    if (fresh.some((r) => r.id === p.id)) continue;
    fresh.push({ id: had?.id ?? p.id, name: p.name, covers: p.covers, status: "queued", map: {} });
  }
  // Signed out, only queue what the daily allowance covers. The rest stay
  // chosen but unmapped, and draw once the person signs in.
  // Someone on their own AI key pays for their own maps, so nothing is held back.
  if (getAuthState().status !== "signed-in" && !getOwnKey())
    fresh = fresh.slice(0, mapsLeftSignedOut(existing));
  if (!fresh.length) return;
  setSession({
    runs: [
      ...existing.map((r) => fresh.find((f) => f.id === r.id) ?? r),
      ...fresh.filter((f) => !existing.some((r) => r.id === f.id)),
    ],
    startedAt: s.startedAt ?? new Date().toISOString(),
  });
  const here = sameProject();
  const queue = [...fresh];
  const drawn: string[] = [];
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift())
      if (await drawOne(next, text, files)) drawn.push(next.id);
  };
  mapStop.signal.addEventListener("abort", () => stopQueued(queue.splice(0)));
  const planned = fresh.length;
  await Promise.all([worker(), worker(), worker()]);
  if (!here()) return;
  logDrawn(drawn, planned, false);
  const done = getSession().runs.filter(
    (r) => fresh.some((f) => f.id === r.id) && r.status === "done",
  ).length;
  if (done > 0) {
    void import("@/lib/notifications-ready").then(({ reportReady, withProjectContext }) => {
      const headline = done === 1 ? "Map ready" : `${done} maps ready`;
      const notice = withProjectContext(
        getSession(),
        headline,
        done < planned ? `${done} of ${planned} finished` : undefined,
      );
      reportReady("map_ready", notice.title, { ...notice, href: "/app/map" });
    });
  }
}

/** Redraws the given maps (those out of date, or ones the person picked), three at a time. */
export async function redrawMaps(ids: string[]) {
  const { s, text, files } = notes();
  if (!text.trim()) return;
  const queue = s.runs.filter((r) => ids.includes(r.id));
  // Set each current drawing aside first, so it's kept as a version.
  for (const r of queue) updateRun(r.id, { status: "queued", history: mapHistory(r) });
  const here = sameProject();
  const plannedIds = queue.map((r) => r.id);
  const drawn: string[] = [];
  mapStop.signal.addEventListener("abort", () => stopQueued(queue.splice(0)));
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift())
      if (await drawOne(next, text, files)) drawn.push(next.id);
  };
  await Promise.all([worker(), worker(), worker()]);
  if (!here()) return;
  logDrawn(drawn, plannedIds.length, true);
  const done = getSession().runs.filter(
    (r) => plannedIds.includes(r.id) && r.status === "done",
  ).length;
  if (done > 0) {
    void import("@/lib/notifications-ready").then(({ reportReady, withProjectContext }) => {
      const headline = done === 1 ? "Redrawn map ready" : `${done} redrawn maps ready`;
      const notice = withProjectContext(getSession(), headline);
      reportReady("map_ready", notice.title, { ...notice, href: "/app/map" });
    });
  }
}

let mapStop = new AbortController();

/** Stops every map being drawn, and the ones waiting their turn. */
export function stopMaps() {
  mapStop.abort();
  mapStop = new AbortController();
}

/** Maps still waiting when Stop was pressed: put the last drawing back, or mark them stopped. */
function stopQueued(runs: MapRun[]) {
  for (const r of runs) {
    const cur = getSession().runs.find((x) => x.id === r.id);
    const last = cur?.history?.[0];
    if (cur && last)
      updateRun(r.id, {
        status: "done",
        map: last.data,
        madeAt: last.at,
        history: cur.history!.slice(1),
        ...(last.inputs ? { inputs: last.inputs } : {}),
      });
    else updateRun(r.id, { status: "error", error: "Stopped. Draw it again when you're ready." });
  }
}

/** Retries one map that failed. */
export function retryMap(id: string) {
  const { s, text, files } = notes();
  const run = s.runs.find((r) => r.id === id);
  // Files aren't kept once the tab closes: without them there is nothing to draw from.
  if (!run || !text.trim()) return;
  const again = run.status === "done" || !!run.history?.length;
  void drawOne(run, text, files).then((ok) => {
    if (ok) logDrawn([id], 1, again);
  });
}

/** What we could tell about an organisation from its name. */
export type OrgGuess = {
  known: boolean;
  name?: string;
  industry?: string;
  size?: string;
  orgType?: string;
  country?: string;
  states?: string[];
  why?: string;
};

/** Asks for a first guess at industry, size, type and location from the organisation's name. */
export async function lookupOrg(organisation: string): Promise<OrgGuess> {
  const s = getSession();
  const res = await aiFetch("/api/import-map", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      mode: "org",
      files: s.workbooks.map((w) => w.fileName),
      text: "",
      context: { organisation },
    }),
  });
  if (!res.ok) return { known: false };
  return ((await res.json().catch(() => null)) as OrgGuess | null) ?? { known: false };
}
