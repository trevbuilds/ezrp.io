/**
 * Completes the requirements register: full wording, acceptance criteria and a
 * suggested priority for every line, drafted from the steps behind it. The
 * drafts are marked as such until a person has checked them.
 */

import { useSyncExternalStore } from "react";

import { SAMPLE_NAME } from "@/content/sample-project/name";
import { getOwnKey } from "@/lib/allowance";
import { getAuthState } from "@/lib/auth";

import { logActivity } from "./activity";
import { parsePartialJson } from "./partial-json";
import { sameProject } from "./project-epoch";
import { StoppedError, streamJson, TooLongError } from "./run";
import { detailKey, included, requirements, type Detail, type Requirement } from "./selection";
import { emptyIntake, getSession, setSession, type Session } from "./session";
import { startJob } from "./versions";

export type CriteriaRun = { working: boolean; startedAt?: string; text: string; error?: string };

const IDLE: CriteriaRun = { working: false, text: "" };
let run = IDLE;
const listeners = new Set<() => void>();
const show = (next: CriteriaRun) => {
  run = next;
  listeners.forEach((l) => l());
};
export const criteriaRun = () => run;
export const useCriteriaRun = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    criteriaRun,
    () => IDLE,
  );

/** One credit each. */
const PER_CALL = 40;

/** Requirements going to suppliers that nobody has written criteria for. */
export const incomplete = (list: Requirement[]) =>
  included(list).filter((r) => r.state === "missing");

export const creditsFor = (n: number) => Math.ceil(n / PER_CALL);

export const canDraft = () => getAuthState().status === "signed-in" || !!getOwnKey();

const WORDS = "zero one two three four five six seven eight nine ten eleven twelve".split(" ");
const FIGURE = /\d[\d,]*(?:\.\d+)?/g;
const figure = (x: string) => x.replace(/,/g, "");

/**
 * Marks any figure the project doesn't state, so a made-up target can't pass
 * as an agreed one: "within 5 days" becomes "within [5, to agree] days".
 */
export function flagFigures(line: string, source: string): string {
  const spelled = source
    .toLowerCase()
    .replace(/[a-z]+/g, (w) => (WORDS.includes(w) ? ` ${WORDS.indexOf(w)} ` : w));
  const said = new Set((spelled.match(FIGURE) ?? []).map(figure));
  return line
    .split(/(\[[^\]]*\])/)
    .map((part) =>
      part.startsWith("[")
        ? part
        : part.replace(FIGURE, (n) => (said.has(figure(n)) ? n : `[${n}, to agree]`)),
    )
    .join("");
}

const item = (r: Requirement, i: number) =>
  [
    `Q${i + 1} [${r.area}] ${r.text.replace(/\s+/g, " ").slice(0, 1000)}`,
    ...r.work.slice(0, 12).map((w) => `- ${w.replace(/\s+/g, " ").slice(0, 400)}`),
  ].join("\n");

type Raw = { items?: ({ id: string; statement: string } & Omit<Detail, "statement" | "draft">)[] };

/** Drafts every requirement still missing its criteria. */
export async function draftCriteria(): Promise<void> {
  const todo = incomplete(requirements(getSession()));
  if (run.working || !todo.length || !canDraft()) return;
  const here = sameProject();
  const job = startJob("criteria");
  const startedAt = new Date().toISOString();
  let made = 0;
  setSession((s) => ({ selection: { ...s.selection, draftStopped: false } }));
  try {
    for (let i = 0; i < todo.length; i += PER_CALL) {
      const batch = todo.slice(i, i + PER_CALL);
      show({
        working: true,
        startedAt,
        text: `Writing acceptance criteria, ${Math.min(i + PER_CALL, todo.length)} of ${todo.length}`,
      });
      const { organisation, industry, size, more } = getSession().intake;
      let raw: Raw;
      try {
        raw = JSON.parse(
          await streamJson(
            {
              mode: "criteria",
              files: [],
              text: batch.map(item).join("\n\n"),
              // Only what a supplier will be told anyway: no budget, limits or notes.
              context: {
                ...emptyIntake,
                organisation,
                industry,
                size,
                more: Object.fromEntries(
                  ["Country", "States and territories"].flatMap((k) =>
                    more?.[k] ? [[k, more[k]]] : [],
                  ),
                ),
              },
            },
            () => {},
            undefined,
            job.signal,
          ),
        ) as Raw;
      } catch (err) {
        if (!(err instanceof TooLongError)) throw err;
        raw = parsePartialJson<Raw>(err.text) ?? {};
      }
      if (!here()) return;
      const got: Record<string, Detail> = {};
      for (const x of raw.items ?? []) {
        const r = batch[Number(/^Q(\d+)$/.exec(x?.id ?? "")?.[1]) - 1];
        const accept = (x?.accept ?? []).filter((a) => typeof a === "string" && a.trim());
        if (!r || !x.statement?.trim() || !accept.length) continue;
        const source = [r.text, ...r.work].join("\n");
        got[detailKey(r)] = {
          statement: flagFigures(x.statement.trim(), source),
          accept: accept.map((a) => flagFigures(a.trim(), source)),
          ...(x.priority ? { priority: x.priority } : {}),
          ...(x.why?.trim() ? { why: x.why.trim() } : {}),
          draft: true,
        };
      }
      made += Object.keys(got).length;
      setSession((s) => ({
        // Anything a person wrote while this ran stays.
        selection: { ...s.selection, details: { ...got, ...s.selection?.details } },
      }));
    }
    logActivity("generated", "Scope", `Wrote acceptance criteria for ${made} requirements`);
    show(
      made < todo.length
        ? { ...IDLE, error: `${todo.length - made} didn't come back. Try those again.` }
        : IDLE,
    );
  } catch (err) {
    if (!here()) return;
    if (err instanceof StoppedError) {
      setSession((s) => ({ selection: { ...s.selection, draftStopped: true } }));
      show(IDLE);
    } else
      show({
        ...IDLE,
        error: err instanceof Error ? err.message : "Couldn't write the criteria. Try again.",
      });
  } finally {
    // Leaving the project ends the run, and the next project must be able to start one.
    if (run.working) show(IDLE);
    job.end();
  }
}

const tried = new Set<string>();

/** On opening the page: drafts by itself when that costs one credit, once. */
export function draftOnOpen(s: Session = getSession()) {
  const todo = incomplete(requirements(s));
  const key = todo.map(detailKey).join();
  if (
    !todo.length ||
    creditsFor(todo.length) > 1 ||
    s.selection?.draftStopped ||
    s.project?.name === SAMPLE_NAME ||
    s.scope.status !== "done" ||
    !canDraft() ||
    tried.has(key)
  )
    return;
  tried.add(key);
  void draftCriteria();
}
