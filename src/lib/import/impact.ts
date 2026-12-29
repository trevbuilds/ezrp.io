/**
 * What new material changes: one AI step that reads a file or page against the
 * project as it is saved now, and lists what it affects with a quote for each.
 *
 * It runs when someone presses Assess, or for up to three items after a check
 * of a place where they turned automatic assessment on. The answer is made
 * once and saved. Nothing on the maps, scope or plan changes: each impact waits
 * for a person to raise it, note it or dismiss it.
 */
import { useSyncExternalStore } from "react";

import type { Listed } from "@/lib/connect/watch-map";
import type { MicrosoftFile } from "@/lib/connect/microsoft-map";

import { logActivity, whoNow } from "./activity";
import { raiseChange, type ChangeArea, type Priority } from "./change";
import {
  MATERIAL_CHARS,
  SAVED_CHARS,
  type FoundImpact,
  type ImpactArea,
  type ImpactReply,
  type Relevance,
  type Saved,
} from "./impact-spec";
import { IDLE, impactRun, setRun } from "./impact-run";
import { isOpenQuestion } from "./map-edits";
import {
  cleanPlan,
  decisionKey,
  dispositionLabel,
  fitLabel,
  GATES,
  gotchaLabel,
  isRiskOpen,
  statusOf,
  stepNumbers,
} from "./phase2";
import { asPains, asQuestions } from "./process-map";
import { onProjectReset, sameProject } from "./project-epoch";
import { StoppedError, streamJson } from "./run";
import { emptyIntake, getSession, type Session } from "./session";
import { keepNote } from "./step-chat";
import { harvest } from "./unknowns";
import { startJob } from "./versions";
import {
  findItem,
  itemKey,
  placeKind,
  updateItem,
  updateWatch,
  watchOf,
  whyUnreadable,
  type WatchedItem,
  type WatchedPlace,
} from "./watch";
import { readWorkbook, sheetsToText, type PickedSheet, type Workbook } from "./workbook";

export type ImpactState = "open" | "raised" | "noted" | "dismissed";
export type KeptImpact = FoundImpact & {
  id: string;
  state: ImpactState;
  /** When it was last acted on, and by whom. */
  at?: string;
  by?: string;
  /** The change request raised from it. */
  cr?: string;
};

export type Assessment = {
  id: string;
  at: string;
  by: string;
  source: {
    placeId?: string;
    /** The item in that place. */
    itemId?: string;
    provider: "microsoft" | "confluence" | "file";
    name: string;
    url: string;
    modifiedAt: string;
    author: string;
    version: string;
  };
  relevance: Relevance;
  why: string;
  summary: string;
  impacts: KeptImpact[];
  /** Only the first part of the material was read. */
  cut?: boolean;
  /** Only part of the saved project was compared. */
  savedCut?: boolean;
  /** Impacts thrown away because the quote, the map or the step wasn't really there. */
  dropped: number;
};

// ---------------------------------------------------------------- the saved project as text

const cut = (s: string | undefined | null, n: number) => {
  const t = (s ?? "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
};

/** Adds lines until its share is used up. `cut` says whether anything was left out. */
function shelf(most: number) {
  const lines: string[] = [];
  let used = 0;
  let over = false;
  return {
    add(line: string): boolean {
      if (over || used + line.length + 1 > most) {
        over = true;
        return false;
      }
      lines.push(line);
      used += line.length + 1;
      return true;
    },
    text: () => lines.join("\n"),
    cut: () => over,
  };
}

/** The share of the text each part may use. Together they stay under SAVED_CHARS. */
const SHARE = {
  maps: 90_000,
  scope: 20_000,
  design: 14_000,
  gotchas: 9_000,
  plan: 12_000,
  benefit: 4_000,
};

function mapText(s: Session, detail: number): Saved & { cut: boolean } {
  const out = shelf(SHARE.maps);
  const maps: Saved["maps"] = [];
  for (const r of s.runs) {
    if (r.status !== "done") continue;
    const m = r.map;
    if (!out.add(`Map [${r.id}] ${m.name ?? r.name} (value stream: ${m.valueStream || "not set"})`))
      break;
    const steps: string[] = [];
    maps.push({ id: r.id, steps });
    const roles = new Map((m.lanes ?? []).map((l) => [l.id, l.name]));
    if (roles.size) out.add(`  Roles and lanes: ${cut([...roles.values()].join(", "), 600)}`);
    const nums = stepNumbers(m);
    for (const st of m.steps ?? []) {
      if (!st?.id || !st.title) continue;
      const n = nums.get(st.id);
      const parts = [
        `  - [${st.id}] ${st.kind === "gap" ? (st.closed ? "Closed gap" : "Open gap") : "Step"}${n ? ` ${n}` : ""}: ${cut(st.title, 160)}`,
        roles.get(st.lane) && `role: ${roles.get(st.lane)}`,
        cut(st.tag, 80) && `note: ${cut(st.tag, 80)}`,
        detail && cut(st.detail, detail),
        st.pain && `PAIN: ${cut(st.pain, detail || 80)}`,
      ];
      if (out.add(parts.filter(Boolean).join("; "))) steps.push(st.id);
    }
    for (const p of asPains(m.whereItGoesWrong)) out.add(`  Pain point: ${cut(p.title, 200)}`);
    for (const q of asQuestions(m.openQuestions))
      if (isOpenQuestion(q)) out.add(`  Open question: ${cut(q.text, 240)}`);
  }
  return { text: out.text(), maps, cut: out.cut() };
}

/** Everything saved that new material could affect, with real ids, and which ids went in. */
export function savedState(s: Session): Saved & { cut: boolean } {
  // Long step details go first when a project is too big to send whole.
  let maps = mapText(s, 280);
  for (const detail of [90, 0]) if (maps.cut) maps = mapText(s, detail);
  const mapName = new Map(s.runs.map((r) => [r.id, r.map.name ?? r.name]));
  const at = (map: string | undefined, steps: string[] | undefined) =>
    map && mapName.has(map)
      ? ` (${mapName.get(map)}${steps?.length ? `, ${steps.join(", ")}` : ""})`
      : "";
  const parts: string[] = [];
  let over = maps.cut;
  const part = (title: string, most: number, lines: (string | false | undefined)[]) => {
    const kept = shelf(most);
    for (const l of lines) if (l) kept.add(`- ${l}`);
    over ||= kept.cut();
    if (kept.text()) parts.push(`# ${title}\n${kept.text()}`);
  };

  const i = s.intake;
  part("Project", 2_000, [
    i.organisation && `Organisation: ${cut(i.organisation, 200)}`,
    i.vendor && `Heading to: ${cut(i.vendor, 200)}`,
    (s.constraints?.date || i.golive) && `Go-live: ${cut(s.constraints?.date || i.golive, 100)}`,
  ]);
  if (maps.text) parts.push(`# Current-state maps\n${maps.text}`);

  const scope = s.scope.data;
  const out = new Set(s.modulesOut ?? []);
  const names = new Map((scope?.modules ?? []).map((m) => [m.id, m.name]));
  part("Scope", SHARE.scope, [
    ...(scope?.modules ?? []).map(
      (m) => `Module ${m.name}: ${out.has(m.id) ? "OUT of scope" : "in scope"}. ${cut(m.why, 160)}`,
    ),
    ...(scope?.outside ?? []).map(
      (o) =>
        `${o.name}: ${o.kind === "stays" ? "outside the ERP, stays as it is" : "NOT DECIDED"}. ${cut(o.note, 160)}`,
    ),
    ...(scope?.lines ?? []).map(
      (l) =>
        `[${l.id}] ${names.get(l.module) ?? l.module}: ${cut(l.text, 200)}; ${fitLabel[l.fit] ?? l.fit}${
          l.actions ? `; action: ${cut(l.actions, 120)}` : ""
        }${at(l.map, l.steps)}`,
    ),
  ]);

  const c = s.connects.data;
  const system = new Map((c?.systems ?? []).map((x) => [x.id, x.name]));
  const named = (id: string) => system.get(id) ?? (id === "erp" ? "ERP" : id);
  part("Design: systems, integrations and decisions", SHARE.design, [
    ...Object.values(s.blueprints).flatMap((b) =>
      (b.data?.decisions ?? []).map((d) => {
        const chosen = s.decisionChoice?.[decisionKey(b.data!.stream, d)];
        const said = chosen
          ? chosen.status === "alternative"
            ? `DECIDED: ${cut(chosen.note, 200)}`
            : `DECIDED: ${cut(d.recommendation, 200)}`
          : `not decided, recommended: ${cut(d.recommendation, 200)}`;
        return `Decision, ${b.data!.stream}, ${d.stage}: ${cut(d.question, 200)}; ${said}`;
      }),
    ),
    ...(c?.systems ?? []).map(
      (x) =>
        `System ${x.name} (${cut(x.role, 100)}): ${dispositionLabel[x.disposition] ?? x.disposition}`,
    ),
    ...(c?.integrations ?? []).map(
      (x) =>
        `[${x.id}] Integration ${named(x.from)} to ${named(x.to)}: ${cut(x.what, 160)}; ${
          x.agreed ? "agreed" : "not agreed"
        }${x.decision ? `; to decide: ${cut(x.decision, 140)}` : ""}${at(x.map, x.steps)}`,
    ),
  ]);

  part(
    "Gotchas",
    SHARE.gotchas,
    (s.gotchas.data?.gotchas ?? []).map(
      (g) =>
        g?.id &&
        `[${g.id}] ${gotchaLabel[g.kind] ?? g.kind}: ${cut(g.title, 160)}. ${cut(g.ask, 160)}${
          s.leftOut.includes(g.id) ? " (left out of the plan)" : ""
        }${at(g.map, g.steps)}`,
    ),
  );

  const plan = cleanPlan(s.plan.data);
  // Decisions and tests first: they are what new material most often moves.
  const tasks = [...(plan?.tasks ?? [])].sort(
    (a, b) => Number(a.kind === "task") - Number(b.kind === "task"),
  );
  part("Plan", SHARE.plan, [
    ...(plan ? GATES.map((g, n) => `Gate ${n + 1}: ${g}`) : []),
    ...(plan?.risks ?? [])
      .filter((r) => isRiskOpen(s.tracker, r.id))
      .map((r) => `[${r.id}] Open risk (${r.level}): ${cut(r.title, 160)}`),
    ...tasks.map(
      (t) =>
        `[${t.id}] Gate ${t.gate} ${t.kind}: ${cut(t.title, 140)}; owner: ${cut(t.owner, 60)}; ${statusOf(s.tracker, t.id)}`,
    ),
  ]);

  part(
    "Benefits",
    SHARE.benefit,
    (s.benefits.data?.benefits ?? []).map(
      (b) =>
        b?.id &&
        `[${b.id}] ${cut(b.title, 140)}; measure: ${cut(b.measure, 100)}; from ${cut(b.baseline, 60)} to ${cut(b.target, 60)}`,
    ),
  );
  return { text: parts.join("\n\n").slice(0, SAVED_CHARS), maps: maps.maps, cut: over };
}

/** There are finished maps to compare new material with. */
export const canAssess = (s: Session) => s.runs.some((r) => r.status === "done");

// ---------------------------------------------------------------- the run

/** Which run owns the state. A newer one, or none, takes over silently. */
let turn = 0;

/** One thing to assess, and how its text is reached. */
type Target = {
  key: string;
  name: string;
  read: (signal: AbortSignal) => Promise<{ sheets: PickedSheet[]; source: Assessment["source"] }>;
};
let queue: Target[] = [];

onProjectReset(() => {
  turn++;
  queue = [];
  setOffered(null);
  if (impactRun() !== IDLE) setRun(IDLE);
});

/** Gives up waiting as soon as Stop is pressed, whatever the work underneath does. */
function orStop<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const stop = () => reject(new StoppedError());
    if (signal.aborted) return stop();
    signal.addEventListener("abort", stop, { once: true });
    work.then(resolve, reject).finally(() => signal.removeEventListener("abort", stop));
  });
}

const sheetsOf = (w: Workbook): PickedSheet[] =>
  w.sheets.filter((x) => x.rows.length).map((sheet) => ({ file: w.fileName, sheet }));

/** The file arrived but its words couldn't be got out of it. */
class Unreadable extends Error {}

export type Readers = {
  /** One Microsoft 365 file, as if it had been dropped on the page. */
  file: (connectionId: string, item: MicrosoftFile) => Promise<File>;
  page: (
    connectionId: string,
    pageId: string,
  ) => Promise<{ listed: Listed; sheet: PickedSheet["sheet"] }>;
};
/** Loaded when needed, so a project that watches nothing never fetches them. */
const fromTools: Readers = {
  file: async (id, item) => (await import("@/lib/connect/microsoft-files")).bringIn(id, item),
  page: async (connectionId, pageId) =>
    (await import("@/lib/connect/connect.functions")).confluencePageText({
      data: { connectionId, pageId },
    }),
};

function itemTarget(place: WatchedPlace, item: WatchedItem, readers: Readers): Target {
  const from = (x: Listed): Assessment["source"] => ({
    placeId: place.id,
    itemId: item.id,
    provider: place.provider,
    name: x.name,
    url: x.url,
    modifiedAt: x.modified,
    author: x.author,
    version: x.version,
  });
  return {
    key: itemKey(item),
    name: item.name,
    read: async (signal) => {
      if (place.provider === "confluence") {
        const { listed, sheet } = await orStop(readers.page(place.connectionId, item.id), signal);
        if (!sheet.rows.length) throw new Unreadable("This page has no words on it.");
        return { sheets: [{ file: listed.name, sheet }], source: from(listed) };
      }
      const slash = item.id.indexOf("/");
      const file = await orStop(
        readers.file(place.connectionId, {
          driveId: item.id.slice(0, slash),
          id: item.id.slice(slash + 1),
          name: item.name,
          size: item.size,
          modified: item.modified,
          mime: item.mime,
          tooBig: false,
        }),
        signal,
      );
      let book: Workbook;
      try {
        book = await orStop(readWorkbook(file, { signal }), signal);
      } catch (error) {
        if (signal.aborted) throw new StoppedError();
        throw new Unreadable(error instanceof Error ? error.message : "It couldn't be read.");
      }
      const sheets = sheetsOf(book);
      if (!sheets.length) throw new Unreadable("There are no words in this file.");
      return { sheets, source: from(item) };
    },
  };
}

/**
 * Assesses items from watched places, one at a time. Pressing Assess on another
 * while one is running puts it in the queue. Never throws.
 */
export function assessItems(keys: string[], readers: Readers = fromTools): Promise<void> {
  const s = getSession();
  const targets = keys.flatMap((key) => {
    const item = findItem(s, key);
    const place = watchOf(s).places.find((p) => p.id === item?.placeId);
    return item && place && !item.gone && !whyUnreadable(place.provider, item)
      ? [itemTarget(place, item, readers)]
      : [];
  });
  return start(targets);
}
export const fileKey = (name: string) => `file|${name}`;

/** Assesses files someone added by hand, already read when they were dropped. */
export function assessFiles(books: Workbook[]): Promise<void> {
  return start(
    books.map((w) => ({
      key: fileKey(w.fileName),
      name: w.fileName,
      read: async () => ({
        sheets: sheetsOf(w),
        source: {
          provider: "file" as const,
          name: w.fileName,
          url: "",
          modifiedAt: "",
          author: "",
          version: "",
        },
      }),
    })),
  );
}

let going: Promise<void> = Promise.resolve();
function start(targets: Target[]): Promise<void> {
  const fresh = targets.filter((t) => !impactRun().keys.includes(t.key));
  if (!fresh.length || !canAssess(getSession())) return Promise.resolve();
  queue.push(...fresh);
  const problems = Object.fromEntries(
    Object.entries(impactRun().problems).filter(([k]) => !fresh.some((t) => t.key === k)),
  );
  const keys = [...impactRun().keys, ...fresh.map((t) => t.key)];
  setRun({ ...impactRun(), problems, keys });
  if (!impactRun().working) going = work();
  return going;
}

async function work(): Promise<void> {
  const here = sameProject();
  const mine = ++turn;
  const job = startJob("impact");
  const owns = () => here() && mine === turn;
  const say = (text: string) => owns() && setRun({ ...impactRun(), working: true, text });
  setRun({ ...impactRun(), working: true, startedAt: new Date().toISOString(), text: "" });
  let now: Target | undefined;
  try {
    while ((now = queue.shift())) {
      const target = now;
      const left = queue.length ? ` ${queue.length} more to go.` : "";
      try {
        say(`Reading ${target.name}.${left}`);
        const { sheets, source } = await target.read(job.signal);
        if (!owns()) return;
        say(`Comparing ${target.name} with your saved work.${left}`);
        await assessOne(target, sheets, source, job.signal, owns);
        if (!owns()) return;
      } catch (error) {
        if (!owns()) return;
        if (error instanceof StoppedError || job.signal.aborted) throw new StoppedError();
        const why = error instanceof Error ? error.message : "Something went wrong.";
        if (error instanceof Unreadable)
          updateItem(target.key, { state: "unreadable", reason: why });
        // The next one would most likely fail the same way, and cost the same.
        else queue = [];
        setRun({
          ...impactRun(),
          keys: error instanceof Unreadable ? impactRun().keys : [],
          problems: { ...impactRun().problems, [target.key]: why },
        });
      }
      setRun({ ...impactRun(), keys: impactRun().keys.filter((k) => k !== target.key) });
    }
    if (owns()) setRun({ ...IDLE, problems: impactRun().problems });
  } catch {
    if (!owns()) return;
    queue = [];
    setRun({ ...IDLE, problems: impactRun().problems });
    logActivity(
      "stopped",
      "Change control",
      `Stopped assessing ${now?.name ?? "new material"}. Nothing was saved from it`,
    );
  } finally {
    job.end();
  }
}

/** Sends one piece of material, then saves what came back. Nothing is saved if it fails or is stopped. */
async function assessOne(
  target: Target,
  sheets: PickedSheet[],
  source: Assessment["source"],
  signal: AbortSignal,
  owns: () => boolean,
): Promise<void> {
  const { cut: savedCut, ...saved } = savedState(getSession());
  const { text, truncated } = sheetsToText(sheets, MATERIAL_CHARS);
  const raw = await streamJson(
    {
      mode: "impact",
      files: [source.name.slice(0, 300)],
      text,
      // The saved project carries what is needed; the intake notes are left behind.
      context: emptyIntake,
      impact: {
        name: source.name.slice(0, 300),
        date: source.modifiedAt.slice(0, 40),
        author: source.author.slice(0, 200),
        saved,
      },
    },
    () => {},
    undefined,
    signal,
  );
  if (!owns()) return;
  const reply = JSON.parse(raw) as ImpactReply;
  const assessment: Assessment = {
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    by: whoNow(),
    source,
    relevance: reply.relevance,
    why: reply.why,
    summary: reply.summary,
    impacts: reply.impacts.map((i) => ({ ...i, id: crypto.randomUUID(), state: "open" })),
    ...(truncated ? { cut: true } : {}),
    ...(savedCut ? { savedCut: true } : {}),
    dropped: reply.dropped,
  };
  updateWatch((w) => ({
    assessments: [assessment, ...w.assessments],
    items: w.items.map((i) => {
      if (itemKey(i) !== target.key) return i;
      const { reason: _r, before: _b, ...rest } = i;
      return {
        ...rest,
        state: "assessed",
        assessmentId: assessment.id,
        // A page can have moved on since it was listed. This is the version that was read.
        version: source.version,
        modified: source.modifiedAt,
      };
    }),
  }));
  const n = assessment.impacts.length;
  logActivity(
    "impact-assessed",
    "Change control",
    `Assessed ${source.name}: ${n ? `${n} impact${n === 1 ? "" : "s"} on the saved work` : "no impact on the saved work"}`,
  );
  // It may also answer something the project doesn't know yet. It reports its own problems.
  void harvest(sheets).catch(() => 0);
}

// ---------------------------------------------------------------- offering it for a dropped file

let offered: Workbook[] | null = null;
const offerListeners = new Set<() => void>();
const setOffered = (next: Workbook[] | null) => {
  offered = next;
  offerListeners.forEach((l) => l());
};
/** Remembers files just added to a mapped project, so the next page can offer to assess them. */
export function offerFiles(books: Workbook[]) {
  setOffered(books.length && canAssess(getSession()) ? books : null);
}
export const useOffered = () =>
  useSyncExternalStore(
    (l) => {
      offerListeners.add(l);
      return () => offerListeners.delete(l);
    },
    () => offered,
    () => null,
  );

// ---------------------------------------------------------------- what a person does with one

const find = (assessmentId: string, impactId: string) => {
  const a = watchOf(getSession()).assessments.find((x) => x.id === assessmentId);
  const i = a?.impacts.find((x) => x.id === impactId);
  return a && i ? { a, i } : null;
};

function mark(assessmentId: string, impactId: string, state: ImpactState, cr?: string) {
  updateWatch((w) => ({
    assessments: w.assessments.map((a) =>
      a.id !== assessmentId
        ? a
        : {
            ...a,
            impacts: a.impacts.map((i) =>
              i.id === impactId
                ? { ...i, state, at: new Date().toISOString(), by: whoNow(), ...(cr ? { cr } : {}) }
                : i,
            ),
          },
    ),
  }));
}

export const areaName: Record<ImpactArea, string> = {
  map: "Maps",
  scope: "Scope",
  design: "Design",
  gotchas: "Gotchas",
  plan: "Plan",
  benefit: "Benefits",
};

/** Change control baselines the scope and the plan. Everything else is agreed through the scope. */
const CHANGE_AREA = (area: ImpactArea): ChangeArea => (area === "plan" ? "plan" : "scope");
const PRIORITY: Record<FoundImpact["size"], Priority> = {
  small: "Low",
  medium: "Medium",
  large: "High",
};

const quoted = (i: FoundImpact) =>
  `"${i.evidence.quote}"${i.evidence.where ? ` (${i.evidence.where})` : ""}`;

/**
 * Raises a draft change request from an impact and returns its id. The cost,
 * effort and risk of the change stay blank, because the material doesn't say.
 */
export function raiseImpact(assessmentId: string, impactId: string): string | null {
  const x = find(assessmentId, impactId);
  if (!x || x.i.state === "raised") return null;
  const { a, i } = x;
  const id = raiseChange({
    title: cut(i.target.label ? `${i.target.label}: ${i.suggestion || i.what}` : i.what, 140),
    areas: [CHANGE_AREA(i.area)],
    reason: "Business need",
    priority: PRIORITY[i.size],
    description: [
      i.what,
      i.suggestion && `Suggested by AI: ${i.suggestion}`,
      `Affects: ${areaName[i.area]}${i.target.label ? `, ${i.target.label}` : ""}`,
      `From ${a.source.name}: ${quoted(i)}`,
      a.source.url,
    ]
      .filter(Boolean)
      .join("\n"),
    raisedBy: whoNow(),
    items: [],
    impact: { cost: "", effort: "", benefits: "", risk: "", ifNot: "" },
    submit: false,
  });
  mark(assessmentId, impactId, "raised", id);
  return id;
}

/** Adds a dated note to the step it affects, where the notes typed in that step's chat go. */
export function noteImpact(assessmentId: string, impactId: string) {
  const x = find(assessmentId, impactId);
  if (!x || x.i.state === "noted") return;
  const { a, i } = x;
  const day = new Date().toLocaleDateString("en-AU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  keepNote(i.area, `${day}, from ${a.source.name}: ${i.what} ${quoted(i)}`);
  mark(assessmentId, impactId, "noted");
  logActivity(
    "impact-noted",
    "Change control",
    `Noted an impact on ${areaName[i.area].toLowerCase()} from ${a.source.name}`,
    i.what,
  );
}

export function dismissImpact(assessmentId: string, impactId: string) {
  const x = find(assessmentId, impactId);
  if (x?.i.state !== "open") return;
  mark(assessmentId, impactId, "dismissed");
  logActivity(
    "impact-dismissed",
    "Change control",
    `Dismissed an impact from ${x.a.source.name}`,
    x.i.what,
  );
}

export function restoreImpact(assessmentId: string, impactId: string) {
  const x = find(assessmentId, impactId);
  if (x?.i.state !== "dismissed") return;
  mark(assessmentId, impactId, "open");
  logActivity(
    "impact-restored",
    "Change control",
    `Brought back an impact from ${x.a.source.name}`,
    x.i.what,
  );
}

/** True when the item has changed since this assessment of it was made. */
export function isOutdated(s: Pick<Session, "watch">, a: Assessment): boolean {
  const { placeId, itemId, version, modifiedAt } = a.source;
  if (!placeId || !itemId) return false;
  const item = findItem(s, itemKey({ placeId, id: itemId }));
  return !!item && (item.version !== version || item.modified !== modifiedAt);
}

/** Where an assessment's material came from, for a page or a file. */
export function sourceName(s: Pick<Session, "watch">, a: Assessment): string {
  const place = watchOf(s).places.find((p) => p.id === a.source.placeId);
  return place ? `${placeKind(place)} ${place.label}` : "Added by hand";
}
