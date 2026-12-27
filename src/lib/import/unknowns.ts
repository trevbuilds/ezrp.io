/**
 * What the project doesn't know yet, and answers picked up as context arrives.
 *
 * The unknowns are the maps' open questions and gaps, plus the facts a
 * selection pack needs. When a file is added, by hand or from a connected
 * place, `harvest` reads only what is new and looks for answers. An answer is
 * kept only if its quote is really in the file, and nothing changes on a map
 * or in the pack until a person confirms it.
 */

import { useSyncExternalStore } from "react";

import { PACK_FACTS } from "@/content/selection";
import { getOwnKey } from "@/lib/allowance";
import { getAuthState } from "@/lib/auth";

import { logActivity } from "./activity";
import { fillGap, isOpenGap, isOpenQuestion, updateQuestion } from "./map-edits";
import { stepNumbers } from "./phase2";
import { asQuestions, questionKey } from "./process-map";
import { onProjectReset, sameProject } from "./project-epoch";
import { StoppedError, streamJson } from "./run";
import { projectWords } from "./selection";
import { getSession, pickedSheets, setSession, type Session } from "./session";
import { hash } from "./versions";
import { sheetsToText, type PickedSheet } from "./workbook";

export type FoundAnswer = {
  /** found: waiting for a person. confirmed: used. rejected: still unknown, don't offer this again. */
  status: "found" | "confirmed" | "rejected";
  answer: string;
  /** For a gap: the answer worded as a step. */
  step?: string;
  /** Where it was found. Absent when a person typed it. */
  file?: string;
  ref?: string;
  quote?: string;
  at: string;
};

export type Unknown = {
  id: string;
  kind: "fact" | "question" | "gap";
  ask: string;
  /** The process it belongs to, or "Selection pack". */
  where: string;
  runId?: string;
  stepId?: string;
};

/** Everything still not known, answered-but-unconfirmed ones included. */
export function unknowns(s: Session): Unknown[] {
  const out: Unknown[] = [];
  const words = projectWords(s);
  for (const f of PACK_FACTS)
    if ((!f.when || f.when.test(words)) && s.answers?.[`fact:${f.id}`]?.status !== "confirmed")
      out.push({ id: `fact:${f.id}`, kind: "fact", ask: f.ask, where: "Selection pack" });
  for (const r of s.runs) {
    if (r.status !== "done") continue;
    const where = r.map.name ?? r.name;
    for (const q of asQuestions(r.map.openQuestions))
      if (isOpenQuestion(q) && !q.answer?.trim())
        out.push({
          id: `q:${r.id}:${questionKey(q)}`,
          kind: "question",
          ask: q.text,
          where,
          runId: r.id,
        });
    const nums = stepNumbers(r.map);
    for (const st of r.map.steps ?? [])
      if (st && isOpenGap(st))
        out.push({
          id: `gap:${r.id}:${st.id}`,
          kind: "gap",
          ask: [st.title, st.detail].filter(Boolean).join(": "),
          where: [where, nums.get(st.id)].filter(Boolean).join(", "),
          runId: r.id,
          stepId: st.id,
        });
  }
  return out;
}

export type WithAnswer = Unknown & { found: FoundAnswer };

export function waiting(s: Session): WithAnswer[] {
  return unknowns(s).flatMap((u) => {
    const a = s.answers?.[u.id];
    return a?.status === "found" ? [{ ...u, found: a }] : [];
  });
}

export const stillOpen = (s: Session) =>
  unknowns(s).filter((u) => s.answers?.[u.id]?.status !== "found");

/** A confirmed fact, or "" while it isn't known. */
export const factOf = (s: Session, id: string) => {
  const a = s.answers?.[`fact:${id}`];
  return a?.status === "confirmed" ? a.answer : "";
};

const setAnswer = (id: string, a: FoundAnswer) =>
  setSession((s) => ({ answers: { ...s.answers, [id]: a } }));

/**
 * A person agrees with an answer, or types their own. It goes where the
 * unknown came from: the map's question, the map's gap, or the pack.
 */
export function confirmAnswer(id: string, text: string) {
  const answer = text.trim();
  const s = getSession();
  const u = unknowns(s).find((x) => x.id === id);
  if (!u || !answer) return;
  const was = s.answers?.[id];
  const found = was?.status === "found" ? was : undefined;
  const source = found?.file ? `From ${found.ref ?? found.file}: "${found.quote}"` : "";
  if (u.kind === "question") {
    const qs = asQuestions(s.runs.find((r) => r.id === u.runId)?.map.openQuestions);
    const i = qs.findIndex((q) => questionKey(q) === id.slice(`q:${u.runId}:`.length));
    if (i < 0) return;
    updateQuestion(u.runId!, i, {
      text: qs[i]!.text,
      answer,
      notes: [qs[i]!.notes, source].filter(Boolean).join("\n"),
      status: "answered",
    });
  } else if (u.kind === "gap") {
    const st = s.runs.find((r) => r.id === u.runId)?.map.steps?.find((x) => x.id === u.stepId);
    if (!st) return;
    fillGap(u.runId!, u.stepId!, {
      title: found?.step || st.title,
      detail: answer,
      ...(found?.ref ? { sources: [...new Set([...(st.sources ?? []), found.ref])] } : {}),
    });
  }
  setAnswer(id, {
    ...(found ?? {}),
    status: "confirmed",
    answer,
    at: new Date().toISOString(),
  });
  logActivity(
    "details-changed",
    u.kind === "fact" ? "Scope" : "Map",
    `Confirmed an answer: ${u.ask}`,
  );
}

/** Not the answer: the unknown stays open and later files can still answer it. */
export function rejectAnswer(id: string) {
  const a = getSession().answers?.[id];
  if (a) setAnswer(id, { ...a, status: "rejected" });
}

// ---------------------------------------------------------------- harvest

const mark = (p: PickedSheet) =>
  hash(`${p.file}\u0001${p.sheet.name}\u0001${p.sheet.rows.join("\n")}`);

/** Sheets nobody has checked against the unknowns. */
export function unread(s: Session, sheets = pickedSheets(s)): PickedSheet[] {
  const read = new Set(s.harvested ?? []);
  return sheets.filter((p) => !read.has(mark(p)));
}

type Hit = { id: string; answer: string; step: string; quote: string; ref: string };

const plain = (x: string) =>
  x
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** The file a quote really comes from, or null when none of them says it. */
function fileSaying(quote: string, sheets: PickedSheet[]): string | null {
  // Spreadsheet lines carry cell references the file's own rows don't have.
  const want = plain(quote.replace(/\b[A-Z]{1,3}\d+:\s/g, " "));
  if (want.length < 3) return null;
  return (
    sheets.find((p) => p.sheet.rows.some((r) => plain(r.join(" ")).includes(want)))?.file ?? null
  );
}

const PER_READ = 120_000;

/** Groups sheets so each read fits. A single sheet over the limit goes alone. */
function batches(sheets: PickedSheet[]): PickedSheet[][] {
  const out: PickedSheet[][] = [];
  let size = Infinity;
  for (const p of sheets) {
    const n = sheetsToText([p], Infinity).text.length;
    if (size + n > PER_READ) {
      out.push([]);
      size = 0;
    }
    out[out.length - 1]!.push(p);
    size += n;
  }
  return out;
}

export type HarvestState = {
  status: "idle" | "reading" | "done" | "error";
  /** Files being read, or just read. */
  files: string[];
  found: number;
  /** Part of a file was too long to read. */
  cut?: boolean;
  error?: string;
};

const IDLE: HarvestState = { status: "idle", files: [], found: 0 };
let state = IDLE;
const listeners = new Set<() => void>();
const show = (next: HarvestState) => {
  state = next;
  listeners.forEach((l) => l());
};

export const useHarvest = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => IDLE,
  );

let stop = new AbortController();
let queue: Promise<unknown> = Promise.resolve();
onProjectReset(() => {
  stop.abort();
  stop = new AbortController();
  show(IDLE);
});

export const canHarvest = () => getAuthState().status === "signed-in" || !!getOwnKey();

/**
 * Checks new material against what isn't known. Call it with the sheets that
 * have just arrived; ones already checked are skipped, so calling twice costs
 * nothing. Resolves with how many answers were found.
 */
export function harvest(sheets: PickedSheet[]): Promise<number> {
  const here = sameProject();
  const job = queue.then(() => (here() ? read(sheets, here) : 0));
  queue = job.catch(() => 0);
  return job;
}

async function read(sheets: PickedSheet[], here: () => boolean): Promise<number> {
  const fresh = unread(getSession(), sheets);
  if (!fresh.length || !canHarvest() || !getSession().runs.some((r) => r.status === "done"))
    return 0;
  const files = [...new Set(fresh.map((p) => p.file))];
  const { signal } = stop;
  let found = 0;
  let cut = false;
  show({ status: "reading", files, found });
  try {
    for (const batch of batches(fresh)) {
      const s = getSession();
      const open = stillOpen(s).slice(0, 300);
      if (!open.length) break;
      const { text, truncated } = sheetsToText(batch, PER_READ);
      cut ||= truncated;
      const raw = await streamJson(
        {
          mode: "unknowns",
          files: [...new Set(batch.map((p) => p.file))],
          text,
          context: s.intake,
          drawn: open
            .map((u, i) => `U${i + 1} [${u.kind}; ${u.where}] ${u.ask.slice(0, 180)}`)
            .join("\n"),
        },
        () => {},
        undefined,
        signal,
      );
      if (!here()) return 0;
      const at = new Date().toISOString();
      const got: Record<string, FoundAnswer> = {};
      for (const h of (JSON.parse(raw) as { answers: Hit[] }).answers) {
        const u = open[Number(/^U(\d+)$/.exec(h.id)?.[1]) - 1];
        const file = fileSaying(h.quote, batch);
        if (!u || !h.answer.trim() || !file || got[u.id]) continue;
        const was = getSession().answers?.[u.id];
        if (was?.status === "rejected" && plain(was.answer) === plain(h.answer)) continue;
        got[u.id] = {
          status: "found",
          answer: h.answer.trim(),
          ...(h.step.trim() ? { step: h.step.trim() } : {}),
          file,
          ref: h.ref.trim() || file,
          quote: h.quote.trim(),
          at,
        };
      }
      // Someone may have answered one by hand while the file was being read.
      const now = new Set(stillOpen(getSession()).map((u) => u.id));
      const keep = Object.entries(got).filter(([id]) => now.has(id));
      found += keep.length;
      setSession((cur) => ({
        answers: { ...cur.answers, ...Object.fromEntries(keep) },
        harvested: [...(cur.harvested ?? []), ...batch.map(mark)].slice(-1000),
      }));
      show({ status: "reading", files, found });
    }
    show({ status: "done", files, found, ...(cut ? { cut } : {}) });
  } catch (err) {
    if (!here() || err instanceof StoppedError) return found;
    show({
      status: "error",
      files,
      found,
      error: err instanceof Error ? err.message : "Couldn't check the new files.",
    });
  }
  return found;
}
