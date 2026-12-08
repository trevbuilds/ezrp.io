import { parsePartialJson } from "./partial-json";
import type { Company, Outline, PartialMap } from "./process-map";
import {
  getSession,
  pickedSheets,
  setSession,
  updateRun,
  type Intake,
  type MapRun,
} from "./session";
import { sheetsToText } from "./workbook";

/**
 * Drives the mapping calls from the browser: one quick outline, then one map
 * per chosen process, three at a time, each streaming so the swimlane draws
 * in step by step.
 */

type Req = {
  mode: "outline" | "map" | "scope" | "gotchas" | "plan" | "connects" | "blueprint" | "benefits";
  files: string[];
  text: string;
  context: Intake;
  process?: { id: string; name: string; covers: string };
  stream?: string;
};

/** Posts to the mapping endpoint and calls onText with the JSON so far, as it grows. */
export async function streamJson(
  req: Req,
  onText: (text: string) => void,
  onThinking?: () => void,
): Promise<string> {
  const res = await fetch("/api/import-map", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(req),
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
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let text = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    let cut: number;
    while ((cut = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, cut).trim();
      buffer = buffer.slice(cut + 1);
      if (!line) continue;
      const msg = JSON.parse(line) as { type: string; text?: string; message?: string };
      if (msg.type === "delta") {
        text += msg.text ?? "";
        onText(text);
      } else if (msg.type === "thinking") onThinking?.();
      else if (msg.type === "error") throw new Error(msg.message ?? "Something went wrong.");
    }
  }
  return text;
}

function notes() {
  const s = getSession();
  const picked = pickedSheets(s);
  const { text, truncated } = sheetsToText(picked);
  return { s, text, truncated, files: s.workbooks.map((w) => w.fileName) };
}

let outlinePromise: Promise<void> | null = null;

/** Reads which processes the notes cover. Safe to call more than once. */
export function startOutline(): Promise<void> {
  if (outlinePromise) return outlinePromise;
  const { s, text, files } = notes();
  if (!text.trim()) return Promise.resolve();
  setSession({ outlineStatus: "reading", outline: null, outlineError: undefined });
  let filled = false;
  outlinePromise = streamJson({ mode: "outline", files, text, context: s.intake }, (t) => {
    const partial = parsePartialJson<Outline>(t);
    if (partial?.processes) setSession({ outline: partial });
    // The company block comes first: once its last field has started, the rest
    // are whole, so the intake can fill in while the processes are still read.
    const c = partial?.company;
    if (c && c.evidence !== undefined && !filled) {
      filled = true;
      setSession((cur) => ({ intake: fillFromFiles(cur.intake, c) }));
    }
  })
    .then((t) => {
      const outline = JSON.parse(t) as Outline;
      // Everything the notes cover is drawn by default: thin ones come back
      // with their gaps marked rather than being left off.
      const all = outline.processes.filter((p) => p?.id);
      setSession((cur) => ({
        outline,
        outlineStatus: "done",
        chosen: cur.chosen.length ? cur.chosen : all.map((p) => p.id),
        intake: fillFromFiles(cur.intake, outline.company),
      }));
    })
    .catch((err: unknown) => {
      outlinePromise = null;
      setSession({
        outlineStatus: "error",
        outlineError: err instanceof Error ? err.message : "Couldn't read the notes.",
      });
    });
  return outlinePromise;
}

/** Company details the files state, put into any intake answer still empty. */
function fillFromFiles(intake: Intake, c: Company | undefined): Intake {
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
  };
}

export function resetOutline() {
  outlinePromise = null;
}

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

async function drawOne(run: MapRun, text: string, files: string[], attempt = 0): Promise<void> {
  const s = getSession();
  updateRun(run.id, { status: "drawing", map: {} });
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
      },
      (t) => {
        const map = parsePartialJson<PartialMap>(t);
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
    );
    const map = JSON.parse(final) as PartialMap;
    if (!map.steps?.length) throw new EmptyMap();
    updateRun(run.id, { status: "done", map });
    emit({ run: run.name, kind: "done", text: `Finished “${run.name}”` });
  } catch (err) {
    // An empty map is never a result: draw it once more before giving up.
    if (err instanceof EmptyMap && attempt === 0) {
      updateRun(run.id, { map: {} as PartialMap });
      return drawOne(run, text, files, 1);
    }
    const message = err instanceof Error ? err.message : "Something went wrong.";
    updateRun(run.id, { status: "error", error: message });
    emit({ run: run.name, kind: "error", text: `Couldn't finish “${run.name}”: ${message}` });
  }
}

/** Maps every chosen process, three at a time. */
export async function startMaps() {
  const { s, text, files } = notes();
  const procs = (s.outline?.processes ?? []).filter((p) => s.chosen.includes(p.id));
  const runs: MapRun[] = procs.map((p) => ({
    id: p.id,
    name: p.name,
    covers: p.covers,
    status: "queued",
    map: {},
  }));
  setSession({ runs, startedAt: new Date().toISOString() });
  const queue = [...runs];
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await drawOne(next, text, files);
  };
  await Promise.all([worker(), worker(), worker()]);
}

/** Retries one map that failed. */
export function retryMap(id: string) {
  const { s, text, files } = notes();
  const run = s.runs.find((r) => r.id === id);
  if (run) void drawOne(run, text, files);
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
  const res = await fetch("/api/import-map", {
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
