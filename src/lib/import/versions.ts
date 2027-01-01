import { logActivity, trackOwn, type ActivityArea } from "./activity";
import { parsePartialJson } from "./partial-json";
import { StoppedError, streamJson, TooLongError } from "./run";
import { onProjectReset, sameProject } from "./project-epoch";
import { getSession, isReadOnly, refuseChange, type Intake, type Session } from "./session";

/**
 * Generated work is made once and kept. Each output remembers a fingerprint
 * of what it was made from (the maps, scope, answers it was given), so a page
 * can tell when that has changed and offer to regenerate, rather than
 * redrawing on every visit and spending AI credits. Regenerating keeps the
 * versions before it, so nothing is lost.
 */

export type Version<T> = {
  at: string;
  data: T;
  inputs?: string;
  /** Plain facts about what it was made from, so versions can say what changed. */
  basis?: string[];
  /** Short label for in-place edits ("Closed gap", "Updated pain"), when set. */
  note?: string;
};

/**
 * What any output stands on, as short facts a person can read: the maps, the
 * answers and the earlier steps. Two versions' lists differ where their inputs did.
 */
export function basisOf(s: Session): string[] {
  const out: string[] = [];
  for (const r of s.runs)
    if (r.status === "done")
      out.push(`Map: ${r.map.name ?? r.name} (${(r.map.steps ?? []).length} steps)`);
  const i = s.intake;
  const add = (k: string, v: string | undefined) => v?.trim() && out.push(`${k}: ${v.trim()}`);
  add("Organisation", i.organisation);
  add("Your role", i.role);
  add("Industry", i.industry);
  add("Size", i.size);
  add("Heading to", i.vendor);
  add("Go-live", i.golive);
  for (const k of Object.keys(i.more ?? {}).sort()) add(k, i.more[k]);
  const lines = s.scope.data?.lines?.length;
  if (lines) out.push(`Scope: ${lines} lines`);
  const g = s.gotchas.data?.gotchas?.filter((x) => !s.leftOut.includes(x.id)).length;
  if (g) out.push(`Gotchas carried: ${g}`);
  const ints = s.connects.data?.integrations?.length;
  if (ints) out.push(`Integrations: ${ints}`);
  const decided = Object.keys(s.decisionChoice ?? {}).length;
  if (decided) out.push(`Design decisions made: ${decided}`);
  const futures = Object.values(s.futures ?? {}).filter((p) => p.data).length;
  if (futures) out.push(`Future state maps: ${futures}`);
  for (const [k, v] of Object.entries(s.constraints ?? {})) add(`Constraint (${k})`, v);
  return out;
}

/** What differs between two bases, newest second, as short phrases. */
export function basisDiff(before: string[] | undefined, after: string[] | undefined): string[] {
  if (!before || !after) return [];
  // A map is known by its name; every other fact by its label, so a new value reads as a change.
  const key = (x: string) =>
    x.startsWith("Map: ") ? x.replace(/\s*\([^)]*\)$/, "") : x.slice(0, x.indexOf(":"));
  const b = new Map(before.map((x) => [key(x), x]));
  const a = new Map(after.map((x) => [key(x), x]));
  const out: string[] = [];
  for (const [k, x] of a) {
    const was = b.get(k);
    if (!was) out.push(`Added ${x}`);
    else if (was !== x) out.push(`${was} → ${x.slice(x.indexOf(":") + 1).trim()}`);
  }
  for (const [k, x] of b) if (!a.has(k)) out.push(`Removed ${x}`);
  return out;
}

/** How many earlier versions each output keeps. */
export const KEEP = 5;

/** A short, stable fingerprint of a string (cyrb53). Not for security. */
export function hash(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** What an output was made from: the mode, the text sent and the intake answers. */
export function fingerprint(mode: string, text: string, intake: Intake, extra = ""): string {
  const { role, organisation, industry, size, vendor, golive, more } = intake;
  const keys = Object.keys(more ?? {}).sort();
  const answers = keys.map((k) => `${k}=${more[k]}`).join("\n");
  return hash(
    [mode, extra, role, organisation, industry, size, vendor, golive, answers, text].join("\u0001"),
  );
}

/** Anything that has a current value, when it was made, from what, and versions before it. */
export type Kept<T> = {
  data: T | null;
  status: "idle" | "working" | "done" | "error";
  error?: string;
  /** Fingerprint of the inputs the current data was made from. */
  inputs?: string;
  /** When the current data was made (ISO). */
  madeAt?: string;
  /** Earlier versions, newest first. */
  history?: Version<T>[];
  /** What the current data was made from, as plain facts. */
  basis?: string[];
  /** While working: when it started (ISO) and what it is doing. */
  startedAt?: string;
  stage?: Stage;
  /** While working: the latest of what the AI says it is thinking through. */
  thoughts?: string;
  /** Stopped by the person before anything was made: don't start again by itself. */
  stopped?: boolean;
  /** The answer ran out of room and was cut off; what came through is kept. */
  cut?: string;
};

/** Where a generation is: request sent, AI thinking, or writing the answer. */
export type Stage = "sending" | "thinking" | "writing";

// ---------------------------------------------------------------- stop

const running = new Map<string, AbortController>();
let epoch = 0;

/** Changes whenever everything is stopped, so a chain of steps can tell it should give up. */
export const stopEpoch = () => epoch;

/** Stop one step that is generating (by mode, and stream for blueprints or map id for future state maps). */
export function stopGenerating(mode: string, stream = "") {
  running.get(`${mode}:${stream}`)?.abort();
}

/** Stop every step that is generating, and any chain waiting to start the next one. */
export function stopAll() {
  epoch++;
  for (const c of running.values()) c.abort();
}

onProjectReset(stopAll);

/**
 * Work that isn't a kept output but that Stop must still end. Starting it
 * again ends the one before. Call end() when it is over.
 */
export function startJob(key: string): { signal: AbortSignal; end: () => void } {
  const k = `${key}:`;
  running.get(k)?.abort();
  const ctl = new AbortController();
  running.set(k, ctl);
  return {
    signal: ctl.signal,
    end: () => {
      if (running.get(k) === ctl) running.delete(k);
    },
  };
}

function toVersion<T>(p: Kept<T>, data: T): Version<T> {
  return {
    at: p.madeAt ?? new Date().toISOString(),
    data,
    ...(p.inputs ? { inputs: p.inputs } : {}),
    ...(p.basis ? { basis: p.basis } : {}),
  };
}

/** The history after the current version is set aside. */
export function withCurrent<T>(p: Kept<T> | undefined, keep = KEEP): Version<T>[] {
  const old = p?.history ?? [];
  if (!p?.data || p.status !== "done") return old;
  return [toVersion(p, p.data), ...old].slice(0, keep);
}

/** True when the data exists and was made from something other than what it would be made from now. */
export function isStale(p: Kept<unknown> | undefined, now: string): boolean {
  return !!p?.data && p.status === "done" && !!p.inputs && p.inputs !== now;
}

/** Make a version from the history current, and put the current one into the history. */
export function restoreVersion<T>(p: Kept<T>, index: number): Kept<T> {
  const pick = p.history?.[index];
  if (!pick) return p;
  const rest = (p.history ?? []).filter((_, i) => i !== index);
  const history =
    p.data && p.status === "done" ? [toVersion(p, p.data), ...rest].slice(0, KEEP) : rest;
  const { error: _e, inputs: _i, basis: _b, cut: _c, ...rest2 } = p;
  return {
    ...rest2,
    data: pick.data,
    status: "done",
    madeAt: pick.at,
    ...(pick.inputs ? { inputs: pick.inputs } : {}),
    ...(pick.basis ? { basis: pick.basis } : {}),
    history,
  };
}

type Mode =
  | "scope"
  | "gotchas"
  | "plan"
  | "connects"
  | "registers"
  | "tests"
  | "blueprint"
  | "future"
  | "paper"
  | "benefits"
  | "lessons";

/** What each output is called in the activity log, and the step it belongs to. */
const LOGGED: Record<Mode, { area: ActivityArea; what: string }> = {
  scope: { area: "Scope", what: "the scope" },
  gotchas: { area: "Scope", what: "the vendor gotchas" },
  connects: { area: "Scope", what: "the systems and integrations" },
  registers: { area: "Scope", what: "the data and report registers" },
  tests: { area: "Plan", what: "the test scenarios" },
  blueprint: { area: "Scope", what: "the service blueprint" },
  future: { area: "Scope", what: "the future state map" },
  paper: { area: "Plan", what: "" },
  plan: { area: "Plan", what: "the plan" },
  benefits: { area: "Benefit", what: "the benefits register" },
  lessons: { area: "Benefit", what: "the lessons for the Library" },
};

/** Records what became of one output. Called only once it has been written. */
export function logOutput(
  kind: "generated" | "regenerated" | "version-restored" | "stopped",
  mode: Mode,
  stream = "",
  detail?: string,
) {
  const { area, what } = LOGGED[mode];
  const verb = {
    generated: "Generated",
    regenerated: "Regenerated",
    "version-restored": "Restored an earlier version of",
    stopped: "Stopped generating",
  }[kind];
  if (kind === "generated" && (mode === "scope" || mode === "plan")) trackOwn(mode);
  // A document is named by itself: "Generated the cutover and support plan".
  const named = mode === "paper" ? stream : `${what}${stream ? ` for ${stream}` : ""}`;
  logActivity(kind, area, `${verb} ${named}`, detail);
}

/** The tab each design step's work opens on. */
const DESIGN_TAB: Partial<Record<Mode, string>> = {
  connects: "ctx",
  blueprint: "bp",
  future: "fs",
  registers: "dm",
};

/**
 * Runs one AI step and keeps what came before. If it fails, the previous
 * version stays on screen with the error beside it. Stopping puts the
 * previous version back, or leaves it not started (and not restarted) if
 * there wasn't one. Resolves to true only when a new version was written.
 */
export async function generate<T, R = T>(opts: {
  mode: Mode;
  /** What it is made from. Its fingerprint tells later whether that has changed. */
  text: string;
  /** What is sent, when that is tidier than `text`. Changing it never marks work out of date. */
  send?: string;
  stream?: string;
  /** What the log calls it, when `stream` is an id rather than a name. */
  label?: string;
  /** The process it is about, for steps that work on one at a time. */
  process?: { id: string; name: string; covers: string };
  get: () => Kept<T> | undefined;
  set: (p: Kept<T>) => void;
  parse?: (raw: R) => T;
}): Promise<boolean> {
  if (isReadOnly()) {
    refuseChange();
    return false;
  }
  const s = getSession();
  // Nothing is written once this tab has moved to another project.
  const here = sameProject();
  const set = (p: Kept<T>) => {
    if (here()) opts.set(p);
  };
  const prev = opts.get();
  const history = withCurrent(prev);
  const inputs = fingerprint(opts.mode, opts.text, s.intake, opts.stream ?? "");
  const parse = opts.parse ?? ((r: R) => r as unknown as T);
  const key = `${opts.mode}:${opts.stream ?? ""}`;
  running.get(key)?.abort();
  const ctl = new AbortController();
  running.set(key, ctl);
  const startedAt = new Date().toISOString();
  let stage: Stage = "sending";
  let data: T | null = null;
  let thoughts = "";
  const show = () =>
    set({
      data,
      status: "working",
      history,
      startedAt,
      stage,
      ...(thoughts ? { thoughts } : {}),
    });
  show();
  const finished = (p: Kept<T>) => {
    set({ ...p, inputs, basis: basisOf(s), madeAt: new Date().toISOString(), history });
    if (here())
      logOutput(
        history.length ? "regenerated" : "generated",
        opts.mode,
        opts.label ?? opts.stream,
        p.cut ? "The answer ran out of room, so only the part that came through was kept." : "",
      );
  };
  const draftLabel =
    opts.mode === "scope"
      ? "scope"
      : opts.mode === "gotchas"
        ? "gotchas"
        : opts.mode === "plan"
          ? "plan"
          : opts.mode === "connects"
            ? "integrations"
            : opts.mode === "blueprint"
              ? "blueprint"
              : opts.mode === "future"
                ? "future state map"
                : opts.mode === "registers"
                  ? "data and report registers"
                  : opts.mode === "tests"
                    ? "test scenarios"
                    : opts.mode === "paper"
                      ? (opts.label ?? "document").replace(/^the /, "")
                      : opts.mode === "benefits"
                        ? "benefits"
                        : opts.mode === "lessons"
                          ? "lessons"
                          : "draft";
  const draftHref =
    opts.mode === "scope"
      ? "/app/scope"
      : opts.mode === "gotchas"
        ? "/app/gotchas"
        : opts.mode === "plan"
          ? "/app/plan"
          : opts.mode === "benefits"
            ? "/app/benefit?view=plan"
            : DESIGN_TAB[opts.mode]
              ? `/app/design?tab=${DESIGN_TAB[opts.mode]}`
              : opts.mode === "tests"
                ? "/app/tests"
                : opts.mode === "paper" && opts.stream
                  ? `/app/${opts.stream}`
                  : "/app/map";
  try {
    const final = await streamJson(
      {
        mode: opts.mode,
        files: s.workbooks.map((w) => w.fileName),
        text: opts.send ?? opts.text,
        context: s.intake,
        ...(opts.stream ? { stream: opts.stream } : {}),
        ...(opts.process ? { process: opts.process } : {}),
      },
      (t) => {
        stage = "writing";
        const partial = parsePartialJson<R>(t);
        if (partial) data = parse(partial);
        show();
      },
      (text) => {
        // Keep the tail: enough to read what it is on now, without growing for ever.
        if (text) thoughts = (thoughts + text).slice(-1500);
        if (stage === "writing" && !text) return;
        if (stage === "sending") stage = "thinking";
        show();
      },
      ctl.signal,
    );
    if (!here()) return false;
    finished({ data: parse(JSON.parse(final) as R), status: "done" });
    void import("@/lib/notifications-ready").then(({ reportReady, withProjectContext }) => {
      const label = draftLabel.charAt(0).toUpperCase() + draftLabel.slice(1);
      const notice = withProjectContext(s, `${label} draft ready`);
      reportReady("draft_ready", notice.title, { ...notice, href: draftHref });
    });
    return true;
  } catch (err) {
    if (err instanceof StoppedError) {
      // Replaced by a newer run of the same step: that one owns the state now.
      if (running.get(key) !== ctl) return false;
      set(
        prev?.data && prev.status === "done"
          ? (() => {
              const { error: _e, ...rest } = prev;
              return rest;
            })()
          : { data: null, status: "idle", stopped: true, history },
      );
      if (here()) logOutput("stopped", opts.mode, opts.label ?? opts.stream);
      return false;
    }
    // Ran out of room: keep what came through rather than throw it away.
    if (err instanceof TooLongError && here()) {
      const partial = parsePartialJson<R>(err.text);
      if (partial) {
        finished({ data: parse(partial), status: "done", cut: err.message });
        void import("@/lib/notifications-ready").then(({ reportReady, withProjectContext }) => {
          const label = draftLabel.charAt(0).toUpperCase() + draftLabel.slice(1);
          const notice = withProjectContext(
            s,
            `${label} draft ready`,
            "Part of the draft came through before the length limit",
          );
          reportReady("draft_ready", notice.title, { ...notice, href: draftHref });
        });
        return true;
      }
    }
    const error = err instanceof Error ? err.message : "Something went wrong.";
    set(
      prev?.data && prev.status === "done"
        ? { ...prev, error }
        : { data: null, status: "error", error, history },
    );
    return false;
  } finally {
    if (running.get(key) === ctl) running.delete(key);
  }
}
