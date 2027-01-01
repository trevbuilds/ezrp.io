/**
 * The working copy of each document described in paper-spec.ts: making it
 * with the AI, editing its rows by hand, and keeping what people wrote when
 * it is made again.
 */
import { logActivity } from "./activity";
import {
  cleanPlan,
  digestConnects,
  digestConstraints,
  digestMaps,
  digestRegisters,
  digestScope,
  digestSettled,
  GATES,
  mapsForAi,
  type Phase,
} from "./phase2";
import { PAPERS, type Field, type PaperKey, type Table } from "./paper-spec";
import { asAssumptions, openQuestionsOn } from "./process-map";
import { getSession, setSession, type Session } from "./session";
import { followIds, steadyIds } from "./stable-ids";
import { fingerprint, generate, logOutput, restoreVersion } from "./versions";

export type Agreed = { by: string; at: string };
export type Row = {
  id: string;
  map?: string;
  steps?: string[];
  /** Added by a person, so making the document again keeps it. */
  own?: boolean;
  /** Taken out, kept so it can be put back. */
  gone?: boolean;
  agreed?: Agreed;
  /** What a row brought in from the maps stands for, so it comes in once. */
  ref?: string;
} & { [field: string]: unknown };
export type PaperData = Record<string, Row[]>;
export type Papers = Partial<Record<PaperKey, Phase<PaperData>>>;

const IDLE: Phase<PaperData> = { data: null, status: "idle" };
export const paperOf = (s: Session, key: PaperKey): Phase<PaperData> => s.papers?.[key] ?? IDLE;

/** A field as text, whatever the row holds. */
export function val(row: Row, key: string): string {
  const v = row[key];
  return typeof v === "string" ? v : Array.isArray(v) ? v.join("\n") : v == null ? "" : String(v);
}
export const many = (row: Row, key: string): string[] => {
  const v = row[key];
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
};

/** The rows of a table that are in, in order. */
export const rowsOf = (data: PaperData | null | undefined, table: string): Row[] =>
  (data?.[table] ?? []).filter((r) => r?.id && !r.gone);
export const goneRows = (data: PaperData | null | undefined, table: string): Row[] =>
  (data?.[table] ?? []).filter((r) => r?.id && r.gone);

/** A field as a reader sees it: the option's label, or the names of the rows it points at. */
export function shown(key: PaperKey, data: PaperData | null, f: Field, row: Row): string {
  if (f.kind === "pick") return f.options?.find(([v]) => v === row[f.key])?.[1] ?? "";
  if (f.kind === "refs") {
    const t = PAPERS[key].tables.find((x) => x.key === f.of)!;
    const names = new Map(rowsOf(data, t.key).map((r) => [r.id, val(r, t.title)]));
    return many(row, f.key)
      .flatMap((id) => (names.has(id) ? [`${id} ${names.get(id)}`] : []))
      .join("\n");
  }
  return val(row, f.key);
}

// ---------------------------------------------------------------- what each is made from

const scopeText = (s: Session) =>
  `# Scope\n${s.scope.data ? digestScope(s.scope.data, s.modulesOut) : "(not worked out yet)"}`;
const connectsText = (s: Session) =>
  s.connects.data ? `# Integrations and system decisions\n${digestConnects(s.connects.data)}` : "";
const registersText = (s: Session) =>
  s.registers?.data ? `# Data to move and reports\n${digestRegisters(s.registers.data)}` : "";

export function paperText(s: Session, key: PaperKey, maps = digestMaps): string {
  const parts = [maps(s.runs), scopeText(s)];
  if (key === "config" || key === "cutover") parts.push(connectsText(s), registersText(s));
  if (key === "people" || key === "cutover")
    parts.push(
      `# Gates\n${GATES.map((g, i) => `${i + 1} ${g}`).join("\n")}`,
      digestConstraints(s.constraints)
        ? `# Constraints to respect\n${digestConstraints(s.constraints)}`
        : "",
    );
  if (key === "cutover") {
    const tests = (s.tests.data?.scenarios ?? []).filter((t) => t?.id && t.title);
    const tasks = (cleanPlan(s.plan.data)?.tasks ?? []).filter((t) => t.gate >= 4);
    const lines = s.brief?.cutover ?? [];
    parts.push(
      tests.length
        ? `# Test scenarios\n${tests.map((t) => `- ${t.id} ${t.title} (${t.priority})`).join("\n")}`
        : "",
      tasks.length
        ? `# Cutover and support tasks in the plan\n${tasks.map((t) => `- ${t.id} ${t.title} (${t.owner})`).join("\n")}`
        : "",
      lines.length
        ? `# Cutover lines they already wrote\n${lines.map((l) => `- ${l.text}`).join("\n")}`
        : "",
    );
  }
  return `${parts.filter(Boolean).join("\n\n")}${digestSettled(s)}`;
}

export function paperInputsNow(key: PaperKey): string {
  const s = getSession();
  return fingerprint("paper", paperText(s, key), s.intake, key);
}

/**
 * A new draft with what people did kept: rows they agreed or added stay word
 * for word, rows they took out stay out, and anything only a person fills in
 * (owners by name, dates, decisions, states) stays with its row.
 */
export function steadyPaper(
  key: PaperKey,
  before: Phase<PaperData> | undefined,
): (raw: PaperData) => PaperData {
  const spec = PAPERS[key];
  const prev = before?.data ?? {};
  const past = [prev, ...(before?.history ?? []).map((v) => v.data ?? {})];
  const steady = new Map(
    spec.tables.map((t) => [
      t.key,
      steadyIds<Row>(
        prev[t.key] ?? [],
        past.flatMap((d) => (d[t.key] ?? []).flatMap((r) => (r?.id ? [r.id] : []))),
        (r) => val(r, t.title),
      ),
    ]),
  );
  return (raw) => {
    const renamed = new Map<string, string>();
    const next: PaperData = {};
    for (const t of spec.tables) {
      const got = steady.get(t.key)!((raw[t.key] ?? []).filter((r) => r?.id));
      for (const [a, b] of got.renamed) renamed.set(a, b);
      next[t.key] = got.items;
    }
    const followed = followIds(next, renamed);
    return Object.fromEntries(
      spec.tables.map((t) => {
        const was = new Map((prev[t.key] ?? []).map((r) => [r.id, r]));
        const keep = (r: Row) => !!(r.own || r.agreed || r.gone);
        const mine = t.fields.filter((f) => !f.ask).map((f) => f.key);
        const now = (followed[t.key] ?? []).map((r) => {
          const old = was.get(r.id);
          if (!old) return r;
          if (keep(old)) return old;
          return {
            ...r,
            ...Object.fromEntries(mine.filter((k) => old[k] != null).map((k) => [k, old[k]])),
          };
        });
        const ids = new Set(now.map((r) => r.id));
        return [
          t.key,
          [...now, ...(prev[t.key] ?? []).filter((r) => !ids.has(r.id) && (keep(r) || !t.ask))],
        ];
      }),
    );
  };
}

const put = (key: PaperKey, p: Phase<PaperData>) =>
  setSession((cur) => ({ papers: { ...cur.papers, [key]: p } }));

export function startPaper(key: PaperKey): Promise<boolean> {
  const s = getSession();
  if (!PAPERS[key].task) return Promise.resolve(false);
  return generate<PaperData>({
    mode: "paper",
    stream: key,
    label: PAPERS[key].what,
    text: paperText(s, key),
    send: paperText(s, key, mapsForAi),
    get: () => getSession().papers?.[key],
    set: (p) => put(key, p),
    parse: steadyPaper(key, s.papers?.[key]),
  });
}

export function restorePaper(key: PaperKey, index: number) {
  const p = getSession().papers?.[key];
  const picked = p?.history?.[index];
  if (!p || !picked) return;
  put(key, restoreVersion(p, index));
  logOutput(
    "version-restored",
    "paper",
    PAPERS[key].what,
    `The version made on ${new Date(picked.at).toLocaleString("en-AU")}`,
  );
}

export function stampPaper(key: PaperKey, now: string) {
  const p = getSession().papers?.[key];
  if (p?.data && p.status === "done" && !p.inputs) put(key, { ...p, inputs: now });
}

// ---------------------------------------------------------------- editing by hand

function change(key: PaperKey, table: string, f: (rows: Row[], all: PaperData) => Row[]) {
  setSession((cur) => {
    const p = cur.papers?.[key] ?? IDLE;
    const data = p.data ?? {};
    return {
      papers: {
        ...cur.papers,
        [key]: {
          ...p,
          status: p.status === "working" ? p.status : "done",
          data: { ...data, [table]: f(data[table] ?? [], data) },
        },
      },
    };
  });
}

const AREA = { Scope: "Scope", Plan: "Plan", Deliver: "Deliver" } as const;
const nameIn = (t: Table, r: Row) => val(r, t.title) || r.id;
const specOf = (key: PaperKey, table: string) => PAPERS[key].tables.find((t) => t.key === table)!;
const note = (key: PaperKey, text: string) =>
  logActivity("row-edited", AREA[PAPERS[key].eyebrow], text);

/** Changes a row. An agreement is to the words, so changing what the AI drafts reopens it. */
export function setRow(key: PaperKey, table: string, id: string, patch: Partial<Row>) {
  const spec = specOf(key, table);
  const words = new Set(spec.fields.filter((f) => f.ask).map((f) => f.key));
  const reopens = Object.keys(patch).some((k) => words.has(k));
  change(key, table, (rows) =>
    rows.map((r) => {
      if (r.id !== id) return r;
      if (!reopens || !r.agreed) return { ...r, ...patch };
      const { agreed: _was, ...rest } = r;
      return { ...rest, id: r.id, ...patch };
    }),
  );
}

export function addRow(key: PaperKey, table: string, row: Partial<Row> = {}): string {
  const spec = specOf(key, table);
  const p = paperOf(getSession(), key);
  const used = [p.data, ...(p.history ?? []).map((v) => v.data)].flatMap((d) =>
    (d?.[table] ?? []).map((r) => r.id),
  );
  const top = Math.max(0, ...used.map((x) => Number(x.slice(spec.prefix.length)) || 0));
  const id = `${spec.prefix}${String(top + 1).padStart(2, "0")}`;
  change(key, table, (rows) => [...rows, { ...row, id, own: true }]);
  return id;
}

export function takeOut(key: PaperKey, table: string, id: string) {
  const spec = specOf(key, table);
  const row = paperOf(getSession(), key).data?.[table]?.find((r) => r.id === id);
  if (!row) return;
  setRow(key, table, id, { gone: true });
  note(key, `Took out ${spec.one}: ${nameIn(spec, row)}`);
}
export const putBack = (key: PaperKey, table: string, id: string) =>
  setRow(key, table, id, { gone: false });

/** Records who agreed these rows as they stand. */
export function agreeRows(key: PaperKey, table: string, ids: string[], by: string) {
  const at = new Date().toISOString();
  const pick = new Set(ids);
  change(key, table, (rows) =>
    rows.map((r) => (pick.has(r.id) ? { ...r, agreed: { by, at } } : r)),
  );
  note(
    key,
    `${by} agreed ${ids.length} row${ids.length === 1 ? "" : "s"} in ${specOf(key, table).name.toLowerCase()}`,
  );
}
export function unagree(key: PaperKey, table: string, id: string) {
  change(key, table, (rows) =>
    rows.map((r) => {
      if (r.id !== id) return r;
      const { agreed: _was, ...rest } = r;
      return { ...rest, id: r.id };
    }),
  );
}

// ---------------------------------------------------------------- what the rows say together

export type Clash = {
  conflict: Row;
  /** The role that holds both duties on its own, or the person who holds both across roles. */
  who: string;
  kind: "role" | "person";
  roles: string[];
};

/** Who would hold two duties that should be apart, by role and by named person. */
export function clashes(data: PaperData | null | undefined): Clash[] {
  const roles = rowsOf(data, "roles");
  const people = new Map<string, { name: string; roles: Row[] }>();
  for (const r of roles)
    for (const name of many(r, "people")
      .map((x) => x.trim())
      .filter(Boolean)) {
      const k = name.toLowerCase();
      const at = people.get(k) ?? { name, roles: [] };
      at.roles.push(r);
      people.set(k, at);
    }
  const out: Clash[] = [];
  for (const conflict of rowsOf(data, "conflicts")) {
    const [a, b] = many(conflict, "pair");
    if (!a || !b || a === b) continue;
    const both = (held: string[]) => held.includes(a) && held.includes(b);
    for (const r of roles)
      if (both(many(r, "duties")))
        out.push({ conflict, who: val(r, "name"), kind: "role", roles: [val(r, "name")] });
    for (const p of people.values())
      if (
        p.roles.length > 1 &&
        !p.roles.some((r) => both(many(r, "duties"))) &&
        both(p.roles.flatMap((r) => many(r, "duties")))
      )
        out.push({
          conflict,
          who: p.name,
          kind: "person",
          roles: p.roles.map((r) => val(r, "name")),
        });
  }
  return out;
}

export type GoCall = { total: number; met: number; waived: number; stoppers: Row[]; open: Row[] };

/** Where the go or no-go stands: what would stop it, and what nobody has checked. */
export function goCall(data: PaperData | null | undefined): GoCall {
  const rows = rowsOf(data, "criteria");
  const state = (r: Row) => val(r, "state") || "open";
  return {
    total: rows.length,
    met: rows.filter((r) => state(r) === "met").length,
    waived: rows.filter((r) => state(r) === "waived").length,
    stoppers: rows.filter((r) => state(r) === "not-met" && val(r, "weight") !== "waive"),
    open: rows.filter((r) => state(r) === "open"),
  };
}

/** Questions and assumptions on the maps that aren't in the log yet. */
export function fromMaps(s: Session): { table: "assumptions" | "questions"; row: Partial<Row> }[] {
  const data = paperOf(s, "issues").data;
  const have = new Set(
    Object.values(data ?? {}).flatMap((rows) => rows.flatMap((r) => (r.ref ? [r.ref] : []))),
  );
  const done = s.runs.filter((r) => r.status === "done");
  return [
    ...done.flatMap((r) =>
      asAssumptions(r.map.assumptions).map((a) => ({
        table: "assumptions" as const,
        row: { ref: `a:${r.id}:${a.text}`, what: a.text, map: r.id, steps: [], state: "open" },
      })),
    ),
    ...openQuestionsOn(done).map((q) => ({
      table: "questions" as const,
      row: { ref: `q:${q.mapId}:${q.text}`, what: q.text, map: q.mapId, steps: [], state: "open" },
    })),
  ].filter((x) => !have.has(x.row.ref));
}

export function bringInFromMaps(): number {
  const found = fromMaps(getSession());
  for (const x of found) addRow("issues", x.table, x.row);
  if (found.length)
    note("issues", `Brought ${found.length} questions and assumptions in from the maps`);
  return found.length;
}
