import { parsePartialJson } from "./partial-json";
import { streamJson } from "./run";
import { getSession, type Intake } from "./session";

/**
 * Generated work is made once and kept. Each output remembers a fingerprint
 * of what it was made from (the maps, scope, answers it was given), so a page
 * can tell when that has changed and offer to regenerate, rather than
 * redrawing on every visit and spending AI credits. Regenerating keeps the
 * versions before it, so nothing is lost.
 */

export type Version<T> = { at: string; data: T; inputs?: string };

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
};

function toVersion<T>(p: Kept<T>, data: T): Version<T> {
  return {
    at: p.madeAt ?? new Date().toISOString(),
    data,
    ...(p.inputs ? { inputs: p.inputs } : {}),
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
  const { error: _e, inputs: _i, ...rest2 } = p;
  return {
    ...rest2,
    data: pick.data,
    status: "done",
    madeAt: pick.at,
    ...(pick.inputs ? { inputs: pick.inputs } : {}),
    history,
  };
}

/**
 * Runs one AI step and keeps what came before. If it fails, the previous
 * version stays on screen with the error beside it.
 */
export async function generate<T, R = T>(opts: {
  mode: "scope" | "gotchas" | "plan" | "connects" | "blueprint" | "benefits";
  text: string;
  stream?: string;
  get: () => Kept<T> | undefined;
  set: (p: Kept<T>) => void;
  parse?: (raw: R) => T;
}): Promise<void> {
  const s = getSession();
  const prev = opts.get();
  const history = withCurrent(prev);
  const inputs = fingerprint(opts.mode, opts.text, s.intake, opts.stream ?? "");
  const parse = opts.parse ?? ((r: R) => r as unknown as T);
  opts.set({ data: null, status: "working", history });
  try {
    const final = await streamJson(
      {
        mode: opts.mode,
        files: s.workbooks.map((w) => w.fileName),
        text: opts.text,
        context: s.intake,
        ...(opts.stream ? { stream: opts.stream } : {}),
      },
      (t) => {
        const partial = parsePartialJson<R>(t);
        if (partial) opts.set({ data: parse(partial), status: "working", history });
      },
    );
    opts.set({
      data: parse(JSON.parse(final) as R),
      status: "done",
      inputs,
      madeAt: new Date().toISOString(),
      history,
    });
  } catch (err) {
    const error = err instanceof Error ? err.message : "Something went wrong.";
    opts.set(
      prev?.data && prev.status === "done"
        ? { ...prev, error }
        : { data: null, status: "error", error, history },
    );
  }
}
