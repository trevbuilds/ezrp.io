/**
 * Whether a recognised publisher's own page backs each vendor gotcha.
 *
 * The gotchas are written by the AI from general knowledge, so the `source`
 * and `search` on each one are only a suggestion of where to look. This runs
 * the real check: a web search on the server, limited to recognised
 * publishers, whose answer can only hold links that search returned.
 *
 * Results sit on the project under the gotcha's id and a fingerprint of its
 * words, so a gotcha that is reworded or made again reads as not checked, and
 * going back to an earlier version finds the checks made for it.
 *
 * It runs once, as the second half of making the gotchas, or when someone
 * presses Check sources. Never on page load. Whether it is running is held
 * here and not on the project, so a reload can't leave it stuck.
 */
import { useSyncExternalStore } from "react";

import { listed, logActivity } from "./activity";
import type { Gotcha } from "./phase2";
import { onProjectReset, sameProject } from "./project-epoch";
import { StoppedError, streamJson } from "./run";
import { emptyIntake, getSession, setSession, type Session } from "./session";
import { hash, startJob } from "./versions";

export type SourceCheck = {
  /** found: the page says it. partly: it covers the topic only. none: nothing returned supports it. */
  status: "found" | "partly" | "none";
  /** Only links the search returned, from a recognised publisher. Best first, at most two. */
  sources: { url: string; title: string; publisher: string }[];
  /** One line on what the first page says, written by the AI. */
  note: string;
  /** When it was checked (ISO). */
  checkedAt: string;
};

/** What the server is sent and sends back for each gotcha. */
export type ToCheck = {
  id: string;
  title: string;
  body: string;
  ask: string;
  source: string;
  search: string;
};
export type CheckedSource = SourceCheck & { id: string };

/** The most gotchas one call takes (see SourcesBody in routes/api/import-map.ts). */
export const CHECK_BATCH = 12;

type Worded = Pick<Gotcha, "id" | "title" | "body" | "ask">;

/** The gotcha and its exact words: change a word and the check no longer applies. */
export const gotchaKey = (g: Worded) => `${g.id}:${hash(JSON.stringify([g.title, g.body, g.ask]))}`;

export const sourceCheckOf = (s: Pick<Session, "gotchaSources">, g: Worded) =>
  s.gotchaSources?.[gotchaKey(g)];

const real = (list: (Gotcha | null)[] | undefined) =>
  (list ?? []).filter((g): g is Gotcha => !!g?.id && !!g.title);

/** The project's gotchas with no check for what they say now. */
export const uncheckedGotchas = (s: Session) =>
  real(s.gotchas.data?.gotchas).filter((g) => !sourceCheckOf(s, g));

/** One phrase for the AI steps that read the gotchas, so none takes a suggestion for a source. */
export function sourceLine(c: SourceCheck | undefined): string {
  if (!c) return "source not checked";
  if (c.status === "none") return "no published source found";
  const urls = c.sources.map((x) => x.url).join(" ");
  return c.status === "found"
    ? `published source found: ${urls}`
    : `related page only, not this exact point: ${urls}`;
}

// ---------------------------------------------------------------- the run

export type SourceRun = {
  working: boolean;
  startedAt?: string;
  total: number;
  done: number;
  error?: string;
};
const IDLE: SourceRun = { working: false, total: 0, done: 0 };
let run: SourceRun = IDLE;
/** Which check owns the state. A newer one, or none, takes over silently. */
let turn = 0;
const listeners = new Set<() => void>();
function setRun(next: SourceRun) {
  run = next;
  listeners.forEach((l) => l());
}
export const sourceRun = () => run;
export const useSourceRun = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    sourceRun,
    () => IDLE,
  );

/** Let go of a check under way: the gotchas it was for are being made again. */
export function dropSourceCheck() {
  turn++;
  startJob("gotcha-sources").end();
  if (run !== IDLE) setRun(IDLE);
}
onProjectReset(dropSourceCheck);

/** The checks worth keeping: those for a gotcha some version or scenario still holds. */
function stillHeld(cur: Session, checks: Record<string, SourceCheck>) {
  const keys = new Set(
    [cur.gotchas, ...(cur.scenarios ?? []).map((x) => x.gotchas)].flatMap((p) =>
      [p?.data, ...(p?.history ?? []).map((v) => v.data)].flatMap((d) =>
        real(d?.gotchas).map(gotchaKey),
      ),
    ),
  );
  return Object.fromEntries(Object.entries(checks).filter(([k]) => keys.has(k)));
}

const many = (n: number) => `${n} gotcha${n === 1 ? "" : "s"}`;

function logChecked(results: SourceCheck[], missed: number) {
  const n = (status: SourceCheck["status"]) => results.filter((r) => r.status === status).length;
  const parts = [
    `${n("found")} found`,
    ...(n("partly") ? [`${n("partly")} with a related page only`] : []),
    ...(n("none") ? [`${n("none")} with none`] : []),
  ];
  logActivity(
    "sources-checked",
    "Scope",
    `Checked sources for ${many(results.length)}: ${parts.length > 2 ? listed(parts) : parts.join(", ")}`,
    missed ? `${many(missed)} came back without an answer, so still not checked.` : undefined,
  );
}

/**
 * Checks every gotcha that has no current result. Stopping or failing leaves
 * the gotchas as they are; what wasn't reached still reads as not checked.
 * Never throws, so making the plan goes on without it.
 */
export async function checkGotchaSources(): Promise<void> {
  const s = getSession();
  const todo = uncheckedGotchas(s);
  if (!todo.length) return;
  const here = sameProject();
  const mine = ++turn;
  const job = startJob("gotcha-sources");
  const results: SourceCheck[] = [];
  setRun({
    working: true,
    startedAt: new Date().toISOString(),
    total: todo.length,
    done: 0,
  });
  const cut = (v: string | undefined, most: number) => (v ?? "").slice(0, most);
  try {
    for (let i = 0; i < todo.length; i += CHECK_BATCH) {
      const batch = todo.slice(i, i + CHECK_BATCH);
      const raw = await streamJson(
        {
          mode: "gotcha-sources",
          files: [],
          text: "",
          // Only the system they are heading to: nothing else about them is needed.
          context: { ...emptyIntake, vendor: s.gotchas.data?.vendor || s.intake.vendor },
          gotchas: batch.map((g, k) => ({
            id: String(k),
            title: cut(g.title, 300),
            body: cut(g.body, 2000),
            ask: cut(g.ask, 1000),
            source: cut(g.source, 300),
            search: cut(g.search, 300),
          })),
        },
        () => {},
        undefined,
        job.signal,
      );
      if (!here() || mine !== turn) return;
      const got: Record<string, SourceCheck> = {};
      for (const { id, ...check } of (JSON.parse(raw) as { results: CheckedSource[] }).results) {
        const g = batch[Number(id)];
        if (g) got[gotchaKey(g)] = check;
      }
      results.push(...Object.values(got));
      setSession((cur) => ({
        gotchaSources: stillHeld(cur, { ...cur.gotchaSources, ...got }),
      }));
      setRun({ ...run, done: Math.min(todo.length, i + batch.length) });
    }
    setRun(IDLE);
    if (results.length) logChecked(results, todo.length - results.length);
  } catch (err) {
    if (!here() || mine !== turn) return;
    if (err instanceof StoppedError) {
      setRun(IDLE);
      logActivity("stopped", "Scope", "Stopped checking sources for the vendor gotchas");
      return;
    }
    const error = err instanceof Error ? err.message : "Something went wrong.";
    setRun({ ...IDLE, error });
  } finally {
    job.end();
  }
}
