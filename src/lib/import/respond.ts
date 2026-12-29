/**
 * Answering a buyer's request, for a vendor, partner or consultant.
 *
 * Two piles of files, kept apart: the request, and the responder's own
 * material. The request is read into a list of every item to answer. Drafts
 * come only from the responder's material, and one is kept only if a quote
 * behind it is really in those files. Prices and attachments are never
 * drafted, and nothing counts as answered until a person approves it.
 *
 * A response is a project of its own. It never reads a mapped project's
 * notes, maps or scope, so a consultant's client work can't reach a bid.
 */

import { useSyncExternalStore } from "react";

import { logActivity } from "./activity";
import { parsePartialJson } from "./partial-json";
import { onProjectReset, sameProject } from "./project-epoch";
import { StoppedError, streamJson, TooLongError } from "./run";
import { getSession, setSession, type Session } from "./session";
import { hash, startJob } from "./versions";
import { sheetsToText, type PickedSheet, type Workbook } from "./workbook";

export type AskKind = "answer" | "document" | "price";

export type Backing = { file: string; at: string; quote: string };

export type Ask = {
  id: string;
  /** The buyer's own number, when it has one. */
  ref: string;
  section: string;
  text: string;
  kind: AskKind;
  must: boolean;
  /** Replies the buyer allows. */
  options: string[];
  limit: string;
  /** Where it is in the request. */
  at: string;
  file: string;
  /** The wording couldn't be matched to the file, so it needs a look. */
  check?: boolean;
  /** open: not tried. drafted: waiting for a person. missing: needs a person's input. approved: done. */
  status: "open" | "drafted" | "missing" | "approved";
  reply: string;
  answer: string;
  backing: Backing[];
  /** What a person still has to supply or check. */
  need: string;
};

export type About = {
  buyer: string;
  title: string;
  due: string;
  questionsDue: string;
  contact: string;
  submit: string;
};

export type ResponseWork = {
  about: About;
  rules: { text: string; at: string }[];
  asks: Ask[];
  /** Marks of the request parts already read. */
  read: string[];
};

/** The files behind a response. Kept in the tab, never saved to the account. */
export type ResponseFiles = { request: Workbook[]; own: Workbook[] };

const NO_ABOUT: About = {
  buyer: "",
  title: "",
  due: "",
  questionsDue: "",
  contact: "",
  submit: "",
};
export const NO_FILES: ResponseFiles = { request: [], own: [] };

/** This tab holds a client's project, which a response must stay out of. */
export const isClientProject = (s: Session) =>
  s.outline !== null || s.runs.length > 0 || s.workbooks.length > 0;

export type Pile = keyof ResponseFiles;

export function addFiles(pile: Pile, books: Workbook[]) {
  if (isClientProject(getSession())) return;
  setSession((s) => {
    const files = s.responseFiles ?? NO_FILES;
    const names = new Set(books.map((b) => b.fileName));
    return {
      responseFiles: {
        ...files,
        [pile]: [...files[pile].filter((b) => !names.has(b.fileName)), ...books],
      },
    };
  });
}

export const removeFile = (pile: Pile, name: string) =>
  setSession((s) => {
    const files = s.responseFiles ?? NO_FILES;
    return {
      responseFiles: { ...files, [pile]: files[pile].filter((b) => b.fileName !== name) },
    };
  });

const picked = (books: Workbook[]): PickedSheet[] =>
  books.flatMap((b) =>
    b.sheets.filter((x) => x.rows.length).map((sheet) => ({ file: b.fileName, sheet })),
  );

// ---------------------------------------------------------------- checking against the files

const plain = (x: string) =>
  x
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Finds which file really says something. */
function finder(sheets: PickedSheet[]) {
  const files = new Map<string, string>();
  for (const p of sheets)
    files.set(
      p.file,
      `${files.get(p.file) ?? " "}${p.sheet.rows.map((r) => plain(r.join(" "))).join(" ")} `,
    );
  return (words: string): string | null => {
    // A quoted spreadsheet line can carry cell references the rows don't have.
    const want = plain(words.replace(/\b[A-Z]{1,3}\d+:\s/g, " "));
    if (!want) return null;
    for (const [file, all] of files) if (all.includes(` ${want} `)) return file;
    return null;
  };
}

/** Too few words to prove an answer came from the files. */
const MIN_QUOTE = 3;

// ---------------------------------------------------------------- what is running

export type RespondRun = {
  working: "" | "reading" | "drafting";
  startedAt?: string;
  /** How far, in plain words. */
  text: string;
  error?: string;
  /** Part of the files didn't fit or an answer was cut off. */
  cut?: string;
};
const IDLE: RespondRun = { working: "", text: "" };
let run = IDLE;
const listeners = new Set<() => void>();
const show = (next: RespondRun) => {
  run = next;
  listeners.forEach((l) => l());
};
export const respondRun = () => run;
export const useRespondRun = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    respondRun,
    () => IDLE,
  );
onProjectReset(() => show(IDLE));

const failure = (err: unknown) =>
  err instanceof Error ? err.message : "Something went wrong. Try again.";

// ---------------------------------------------------------------- reading the request

const PER_READ = 80_000;

/**
 * The request in parts that fit one read. A long document is split by row
 * rather than trimmed, because a trimmed request is a missed question. Blank
 * rows stand in for the ones before, so references stay right.
 */
export function parts(sheets: PickedSheet[], max = PER_READ): PickedSheet[][] {
  const out: PickedSheet[][] = [];
  let room = 0;
  const put = (p: PickedSheet, size: number) => {
    if (size > room) {
      out.push([]);
      room = max;
    }
    out[out.length - 1]!.push(p);
    room -= size;
  };
  for (const p of sheets) {
    const { rows } = p.sheet;
    // The reference and separators around each cell, on the safe side.
    const cost = (r: string[]) => r.reduce((n, c) => n + c.length + 12, 20);
    let from = 0;
    let size = 200;
    rows.forEach((r, i) => {
      if (size + cost(r) > max && i > from) {
        put(slice(p, from, i), size);
        from = i;
        size = 200;
      }
      size += cost(r);
    });
    put(from ? slice(p, from, rows.length) : p, size);
  }
  return out;
}

const slice = (p: PickedSheet, from: number, to: number): PickedSheet => ({
  ...p,
  sheet: { ...p.sheet, rows: p.sheet.rows.map((r, i) => (i >= from && i < to ? r : [])) },
});

const mark = (part: PickedSheet[]) =>
  hash(part.map((p) => `${p.file}\u0001${p.sheet.name}\u0001${p.sheet.rows.join("\n")}`).join());

export const unreadParts = (s: Session) => {
  const read = new Set(s.response?.read ?? []);
  return parts(picked(s.responseFiles?.request ?? [])).filter((p) => !read.has(mark(p)));
};

type RawAsk = Pick<Ask, "ref" | "section" | "text" | "kind" | "must" | "options" | "limit" | "at">;
type RawRead = { about: About; rules: { text: string; at: string }[]; asks: RawAsk[] };

const NEED: Record<Exclude<AskKind, "answer">, string> = {
  price: "Prices are yours to set. We never draft them.",
  document: "Attach or complete this document yourself.",
};

const idOf = (a: { ref: string; section: string; text: string }) =>
  hash(`${plain(a.ref)}\u0001${plain(a.section)}\u0001${plain(a.text)}`);

/** Adds what one part of the request holds to the list, keeping answers already given. */
function merge(work: ResponseWork | undefined, raw: Partial<RawRead>, part: PickedSheet[]) {
  const find = finder(part);
  const was = work ?? { about: NO_ABOUT, rules: [], asks: [], read: [] };
  const about = { ...was.about };
  for (const k of Object.keys(NO_ABOUT) as (keyof About)[]) {
    const v = raw.about?.[k]?.trim();
    if (v && !about[k] && find(v)) about[k] = v;
  }
  const have = new Set(was.asks.map((a) => a.id));
  const asks = [...was.asks];
  for (const a of raw.asks ?? []) {
    const text = a?.text?.trim();
    if (!text) continue;
    const base = { ref: a.ref?.trim() ?? "", section: a.section?.trim() ?? "", text };
    const id = idOf(base);
    if (have.has(id)) continue;
    have.add(id);
    const file = find(text);
    const kind = a.kind === "price" || a.kind === "document" ? a.kind : "answer";
    asks.push({
      ...base,
      id,
      kind,
      must: a.must === true,
      options: [...new Set((a.options ?? []).map((o) => o.trim()).filter(Boolean))],
      limit: a.limit?.trim() ?? "",
      at: a.at?.trim() ?? "",
      file: file ?? part[0]!.file,
      ...(file ? {} : { check: true }),
      status: kind === "answer" ? "open" : "missing",
      reply: "",
      answer: "",
      backing: [],
      need: kind === "answer" ? "" : NEED[kind],
    });
  }
  const known = new Set(was.rules.map((r) => plain(r.text)));
  const rules = [
    ...was.rules,
    ...(raw.rules ?? []).filter((r) => r?.text?.trim() && !known.has(plain(r.text))),
  ];
  return { about, rules, asks, read: was.read };
}

/** Lists every item in the request files not read yet. */
export async function readRequest(): Promise<void> {
  const start = getSession();
  const todo = unreadParts(start);
  if (run.working || !todo.length || isClientProject(start)) return;
  const here = sameProject();
  const job = startJob("rfx");
  const startedAt = new Date().toISOString();
  let cut = "";
  try {
    for (const [i, part] of todo.entries()) {
      show({
        working: "reading",
        startedAt,
        text: `Reading the request${todo.length > 1 ? `, part ${i + 1} of ${todo.length}` : ""}`,
      });
      const { text, truncated } = sheetsToText(part, 380_000);
      let raw: Partial<RawRead>;
      let whole = !truncated;
      try {
        raw = JSON.parse(await ask("rfx-read", part, text, "", job.signal)) as RawRead;
      } catch (err) {
        if (!(err instanceof TooLongError)) throw err;
        raw = parsePartialJson<RawRead>(err.text) ?? {};
        whole = false;
      }
      if (!here()) return;
      if (!whole)
        cut =
          "Part of the request was too long to finish. Check its last sections against the list.";
      setSession((s) => {
        const next = merge(s.response, raw, part);
        return { response: { ...next, read: [...next.read, mark(part)] } };
      });
    }
    const n = getSession().response?.asks.length ?? 0;
    logActivity(
      "generated",
      "Project",
      `Read the request: ${n} item${n === 1 ? "" : "s"} to answer`,
    );
    show({ ...IDLE, ...(cut ? { cut } : {}) });
  } catch (err) {
    if (here()) show(err instanceof StoppedError ? IDLE : { ...IDLE, error: failure(err) });
  } finally {
    job.end();
  }
}

const ask = (
  mode: "rfx-read" | "rfx-answer",
  sheets: PickedSheet[],
  text: string,
  drawn: string,
  signal: AbortSignal,
) =>
  streamJson(
    {
      mode,
      files: [...new Set(sheets.map((p) => p.file))],
      text,
      context: getSession().intake,
      ...(drawn ? { drawn } : {}),
    },
    () => {},
    undefined,
    signal,
  );

// ---------------------------------------------------------------- drafting

const PER_DRAFT = 20;
const OWN_MAX = 300_000;

/** Items a draft could help with: nothing typed, and not a price or an attachment. */
export const draftable = (s: Session) =>
  (s.response?.asks ?? []).filter(
    (a) =>
      a.kind === "answer" && (a.status === "open" || a.status === "missing") && !a.answer.trim(),
  );

type RawAnswer = {
  id: string;
  answer: string;
  reply: string;
  quotes: { quote: string; at: string }[];
  need: string;
};

const line = (a: Ask, i: number) =>
  [
    `A${i + 1}${a.ref ? ` [${a.ref}]` : ""}${a.section ? ` (${a.section.slice(0, 120)})` : ""} ${a.text.replace(/\s+/g, " ").slice(0, 2000)}`,
    a.options.length ? `Allowed replies: ${a.options.join(" | ").slice(0, 400)}` : "",
    a.limit ? `Limit: ${a.limit.slice(0, 100)}` : "",
  ]
    .filter(Boolean)
    .join("\n");

/** Drafts what isn't answered yet, from the responder's own files only. */
export async function draftAnswers(): Promise<void> {
  const start = getSession();
  const own = picked(start.responseFiles?.own ?? []);
  const todo = draftable(start);
  if (run.working || !own.length || !todo.length || isClientProject(start)) return;
  const here = sameProject();
  const job = startJob("rfx");
  const startedAt = new Date().toISOString();
  const { text, truncated } = sheetsToText(own, OWN_MAX);
  const find = finder(own);
  let drafted = 0;
  try {
    for (let i = 0; i < todo.length; i += PER_DRAFT) {
      const batch = todo.slice(i, i + PER_DRAFT);
      show({
        working: "drafting",
        startedAt,
        text: `Drafting ${Math.min(i + PER_DRAFT, todo.length)} of ${todo.length}`,
      });
      let raw: { answers?: RawAnswer[] };
      try {
        raw = JSON.parse(
          await ask("rfx-answer", own, text, batch.map(line).join("\n\n"), job.signal),
        ) as { answers: RawAnswer[] };
      } catch (err) {
        if (!(err instanceof TooLongError)) throw err;
        raw = parsePartialJson<{ answers: RawAnswer[] }>(err.text) ?? {};
      }
      if (!here()) return;
      const got = new Map<string, Partial<Ask>>();
      for (const r of raw.answers ?? []) {
        const a = batch[Number(/^A(\d+)$/.exec(r?.id ?? "")?.[1]) - 1];
        if (!a) continue;
        const patch = checked(a, r, find);
        got.set(a.id, patch);
        if (patch.status === "drafted") drafted++;
      }
      setSession((s) =>
        s.response
          ? {
              response: {
                ...s.response,
                asks: s.response.asks.map((a) => {
                  const patch = got.get(a.id);
                  // Someone may have answered it while this was running.
                  return patch && !a.answer.trim() && a.status !== "approved"
                    ? { ...a, ...patch }
                    : a;
                }),
              },
            }
          : {},
      );
    }
    logActivity("generated", "Project", `Drafted ${drafted} of ${todo.length} answers`);
    show({
      ...IDLE,
      ...(truncated
        ? {
            cut: "Your material was too long to use in full. Remove files this request doesn't need.",
          }
        : {}),
    });
  } catch (err) {
    if (here()) show(err instanceof StoppedError ? IDLE : { ...IDLE, error: failure(err) });
  } finally {
    job.end();
  }
}

/** Keeps a draft only when at least one quote behind it is really in the files. */
function checked(a: Ask, r: RawAnswer, find: (w: string) => string | null): Partial<Ask> {
  const backing: Backing[] = [];
  let lost = 0;
  for (const q of r.quotes ?? []) {
    const file = plain(q?.quote ?? "").split(" ").length >= MIN_QUOTE ? find(q.quote) : null;
    if (file) backing.push({ file, at: q.at?.trim() ?? "", quote: q.quote.trim() });
    else lost++;
  }
  const answer = r.answer?.trim() ?? "";
  const need = r.need?.trim() ?? "";
  if (!answer || !backing.length)
    return {
      status: "missing",
      reply: "",
      answer: "",
      backing: [],
      need: need || "Your files don't cover this.",
    };
  return {
    status: "drafted",
    reply: a.options.find((o) => plain(o) === plain(r.reply ?? "")) ?? "",
    answer,
    backing,
    need: [
      need,
      lost ? "One of its sources couldn't be found in your files, so check every fact." : "",
    ]
      .filter(Boolean)
      .join(" "),
  };
}

// ---------------------------------------------------------------- a person's part

const change = (id: string, f: (a: Ask) => Ask) =>
  setSession((s) =>
    s.response
      ? { response: { ...s.response, asks: s.response.asks.map((a) => (a.id === id ? f(a) : a)) } }
      : {},
  );

/** An edit always goes back to waiting for approval. */
export const editAnswer = (id: string, patch: { answer?: string; reply?: string }) =>
  change(id, (a) => {
    const next = { ...a, ...patch };
    const some = !!(next.answer.trim() || next.reply);
    return { ...next, status: some ? "drafted" : a.kind === "answer" ? "open" : "missing" };
  });

/** Ready to approve: something is written, and one of the buyer's replies is picked when it gave any. */
export const canApprove = (a: Ask) =>
  a.options.length ? !!a.reply : a.kind === "document" || !!a.answer.trim();

export const approve = (id: string) =>
  change(id, (a) => (canApprove(a) ? { ...a, status: "approved" } : a));

export const reopen = (id: string) => change(id, (a) => ({ ...a, status: "drafted" }));

export const removeAsk = (id: string) =>
  setSession((s) =>
    s.response
      ? { response: { ...s.response, asks: s.response.asks.filter((a) => a.id !== id) } }
      : {},
  );

/** For an item the read missed. */
export function addAsk(ref: string, text: string) {
  const t = text.trim();
  if (!t) return;
  setSession((s) => {
    const work = s.response ?? { about: NO_ABOUT, rules: [], asks: [], read: [] };
    const base = { ref: ref.trim(), section: "", text: t };
    const id = idOf(base);
    if (work.asks.some((a) => a.id === id)) return {};
    return {
      response: {
        ...work,
        asks: [
          ...work.asks,
          {
            ...base,
            id,
            kind: "answer",
            must: false,
            options: [],
            limit: "",
            at: "Added by you",
            file: "",
            status: "open",
            reply: "",
            answer: "",
            backing: [],
            need: "",
          },
        ],
      },
    };
  });
}

export const setAbout = (k: keyof About, v: string) =>
  setSession((s) =>
    s.response ? { response: { ...s.response, about: { ...s.response.about, [k]: v } } } : {},
  );
