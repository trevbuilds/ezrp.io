/**
 * The Library that learns. A project's finished maps, scope, gotchas,
 * blueprints, integrations and benefits are read once for lessons: general
 * patterns any organisation could use. Each lesson then has to pass five
 * filters before it reaches the Library:
 *
 *   1. Generalise   the AI writes it as a pattern, and drops what only fits this client
 *   2. De-identify  checked in the browser (and again on the server) against every
 *                   name the project holds: organisation, systems, files, people
 *   3. Published    a recognised published source must back it (checked on the server
 *                   with a web search limited to recognised bodies; no source, no entry)
 *   4. New          compared with the guide it would join and with lessons already held
 *   5. Reviewer     waits in the review queue until the Library's reviewer accepts it
 *
 * This file is shared by the browser and the server: no secrets, no Supabase.
 */

import { guides } from "@/content/guides";
import { getSession, setSession, type Session } from "@/lib/import/session";
import { digestMaps, type Phase } from "@/lib/import/phase2";
import { fingerprint, generate } from "@/lib/import/versions";

export const LESSON_KINDS = ["addition", "new_topic", "gotcha"] as const;
export type LessonKind = (typeof LESSON_KINDS)[number];
export const kindLabel: Record<LessonKind, string> = {
  addition: "Add to a guide",
  new_topic: "New topic",
  gotcha: "Gotcha",
};

export type Lesson = {
  id: string;
  title: string;
  /** Markdown: a short paragraph, optionally followed by "- " bullets. */
  body: string;
  kind: LessonKind;
  /** The guide it belongs in, or "" for a new topic with no obvious home. */
  target: string;
  stream: string;
  /** True when it only holds in Australia (STP, super, ABA files, awards). */
  au: boolean;
  /** The published framework or body that should back it, as the AI sees it. */
  basis: string;
  /** Where in the project it came from, in generic words ("Payables map"). */
  from: string;
};
export type Dropped = { title: string; why: string };
export type Lessons = { lessons: Lesson[]; dropped: Dropped[] };

/** What the server says happened to each lesson sent. */
export type Outcome =
  | "queued"
  | "seen again"
  | "already in the Library"
  | "no published source"
  | "not de-identified"
  | "not best practice";

export type SharedRecord = { at: string; outcomes: { title: string; outcome: Outcome }[] };

// ---------------------------------------------------------------- schema

const str = { type: "string" } as const;
const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

export const lessonsJsonSchema = obj({
  lessons: {
    type: "array",
    items: obj({
      id: str,
      title: str,
      body: str,
      kind: { type: "string", enum: [...LESSON_KINDS] },
      target: str,
      stream: str,
      au: { type: "boolean" },
      basis: str,
      from: str,
    }),
  },
  dropped: { type: "array", items: obj({ title: str, why: str }) },
});

// ---------------------------------------------------------------- what the AI reads

/** The Library's guides, so a lesson can name the one it belongs in. */
export function catalogue(): string {
  return guides
    .map((g) => `- ${g.slug}: ${g.topic}${g.definition ? ` (${g.definition.slice(0, 110)})` : ""}`)
    .join("\n");
}

/** Everything the project worked out, as the AI reads it for lessons. */
export function lessonsText(s: Session): string {
  const parts: string[] = [`# Current-state maps\n${digestMaps(s.runs)}`];
  const scope = s.scope.data;
  if (scope?.lines?.length)
    parts.push(
      `# Scope lines\n${scope.lines
        .filter((l) => l?.text)
        .map((l) => `- [${l.fit}] ${l.text}${l.todo ? ` (to do: ${l.todo})` : ""}`)
        .join("\n")}`,
    );
  const gotchas = s.gotchas.data?.gotchas ?? [];
  if (gotchas.length)
    parts.push(
      `# Vendor gotchas (${s.gotchas.data?.vendor || "any vendor"})\n${gotchas
        .filter((g) => g?.title)
        .map((g) => `- ${g.title}: ${g.body} Ask: ${g.ask}`)
        .join("\n")}`,
    );
  const decisions = Object.values(s.blueprints ?? {}).flatMap((b) =>
    (b.data?.decisions ?? []).map((d) => ({ stream: b.data?.stream ?? "", ...d })),
  );
  if (decisions.length)
    parts.push(
      `# Future-state design decisions\n${decisions
        .filter((d) => d?.question)
        .map((d) => `- (${d.stream}) ${d.question} Recommended: ${d.recommendation}. Why: ${d.why}`)
        .join("\n")}`,
    );
  const ints = s.connects.data?.integrations ?? [];
  if (ints.length)
    parts.push(
      `# Integrations\n${ints
        .filter((i) => i?.what)
        .map((i) => `- ${i.what}: today ${i.today}; pattern ${i.pattern}; ${i.disposition}`)
        .join("\n")}`,
    );
  const risks = s.plan.data?.risks ?? [];
  if (risks.length)
    parts.push(
      `# Plan risks\n${risks
        .filter((r) => r?.title)
        .map((r) => `- ${r.title}${r.mitigation ? ` Mitigation: ${r.mitigation}` : ""}`)
        .join("\n")}`,
    );
  const benefits = s.benefits.data?.benefits ?? [];
  if (benefits.length)
    parts.push(
      `# Benefits\n${benefits
        .filter((b) => b?.title)
        .map((b) => `- ${b.title}: measured by ${b.measure}`)
        .join("\n")}`,
    );
  parts.push(`# The Library's guides (slug: topic)\n${catalogue()}`);
  return parts.join("\n\n");
}

export const lessonsInputsNow = () => {
  const s = getSession();
  return fingerprint("lessons", lessonsText(s), s.intake);
};

/** Has the project got far enough to teach anything? */
export const readyForLessons = (s: Session) =>
  s.runs.some((r) => r.status === "done") && !!s.scope.data;

function normalise(raw: Partial<Lessons>): Lessons {
  return {
    lessons: (raw.lessons ?? [])
      .filter((l) => l?.id && l.title && l.body)
      .map((l) => ({ ...l, target: guides.some((g) => g.slug === l.target) ? l.target : "" })),
    dropped: (raw.dropped ?? []).filter((d) => d?.title),
  };
}

export function startLessons() {
  return generate<Lessons, Partial<Lessons>>({
    mode: "lessons",
    text: lessonsText(getSession()),
    get: () => getSession().lessons,
    set: (p) => setSession({ lessons: p as Phase<Lessons> }),
    parse: normalise,
  });
}

// ---------------------------------------------------------------- de-identify

const ROLE_WORDS =
  /\b(team|officer|manager|lead|clerk|controller|accountant|analyst|director|head|approver|supplier|vendor|customer|bank|payroll|finance|procurement|admin|owner|staff|employee|board|committee|services|desk|unit|group|branch)\b/i;

/**
 * Every name in the project that would identify the client: the organisation,
 * the project, its systems as named in the files, file names, and anything on
 * a map that reads like a person's name. The target vendor is left out on
 * purpose: "in Workday, …" is general knowledge, not the client's.
 */
export function identifyingTerms(s: Session): string[] {
  const out = new Set<string>();
  const add = (t: string | undefined) => {
    const v = (t ?? "").replace(/\s*\(.*\)\s*$/, "").trim();
    if (v.length >= 3 && v.toLowerCase() !== s.intake.vendor.trim().toLowerCase()) out.add(v);
  };
  add(s.intake.organisation);
  add(s.outline?.title);
  add(s.project?.name);
  add(s.project?.sponsor);
  const company = (s.outline as { company?: { organisation?: string; systems?: string[] } } | null)
    ?.company;
  add(company?.organisation);
  for (const sys of company?.systems ?? []) add(sys);
  for (const n of s.connects.data?.systems ?? []) if (n.side === "in") add(n.name);
  for (const w of s.workbooks) add(w.fileName.replace(/\.[^.]+$/, ""));
  // A lane like "Dana Smith" is a person, where "AP team" is a role.
  for (const r of s.runs)
    for (const l of r.map.lanes ?? [])
      if (
        l?.name &&
        /^[A-Z][a-z]+(?: [A-Z][a-z'-]+){1,2}$/.test(l.name) &&
        !ROLE_WORDS.test(l.name)
      )
        add(l.name);
  // The organisation's distinctive words count on their own too ("Northbank" in "Northbank Water").
  for (const t of [...out])
    for (const w of t.split(/\s+/))
      if (w.length >= 5 && /^[A-Z]/.test(w) && !ROLE_WORDS.test(w) && !COMMON.has(w.toLowerCase()))
        out.add(w);
  return [...out].sort((a, b) => b.length - a.length);
}

const COMMON = new Set(
  "water council health university college group limited services australia australian national state city shire department finance system systems project programme program renewal transformation people payroll notes interviews workshop".split(
    " ",
  ),
);

const PATTERNS: { re: RegExp; as: string; what: string }[] = [
  { re: /[\w.+-]+@[\w-]+\.[\w.]+/g, as: "an email address", what: "email address" },
  { re: /\bhttps?:\/\/\S+/g, as: "a link", what: "link" },
  { re: /(?:\+?61|\b0)[2-478](?:[ -]?\d){8}\b/g, as: "a phone number", what: "phone number" },
  { re: /\bABN\s*\d[\d ]{9,13}\b/gi, as: "an ABN", what: "ABN" },
  {
    re: /\$\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:k|m|bn|million|billion)\b)?/gi,
    as: "an amount",
    what: "dollar amount",
  },
];

const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Replaces identifying terms and patterns; says what it found. */
export function deidentify(text: string, terms: string[]): { text: string; hits: string[] } {
  let out = text;
  const hits: string[] = [];
  for (const t of terms) {
    const re = new RegExp(`\\b${esc(t)}(?:'s)?\\b`, "gi");
    if (re.test(out)) {
      hits.push(t);
      out = out.replace(re, placeholder(t));
    }
  }
  for (const p of PATTERNS) {
    if (p.re.test(out)) {
      hits.push(p.what);
      out = out.replace(p.re, p.as);
    }
    p.re.lastIndex = 0;
  }
  return { text: out, hits };
}

const placeholder = (t: string) =>
  /\b(system|portal|app|tool|software|platform)\b/i.test(t) ? "the existing system" : "[removed]";

/** What remains identifying after de-identification (should be nothing). */
export function leftovers(text: string, terms: string[]): string[] {
  const found = terms.filter((t) => new RegExp(`\\b${esc(t)}\\b`, "i").test(text));
  for (const p of PATTERNS) {
    if (p.re.test(text)) found.push(p.what);
    p.re.lastIndex = 0;
  }
  return found;
}

// ---------------------------------------------------------------- overlap

const STOP = new Set(
  "a an the and or of to in on for by with is are be as at it its this that from into than then when where which who what how not no can should must will may".split(
    " ",
  ),
);
const words = (t: string) =>
  t
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));

/** Share of a's content words that also appear in b (0 to 1). */
export function overlap(a: string, b: string): number {
  const wa = new Set(words(a));
  if (!wa.size) return 0;
  const wb = new Set(words(b));
  let n = 0;
  for (const w of wa) if (wb.has(w)) n++;
  return n / wa.size;
}

/** The passage of `doc` closest to `text`, and how much of `text` it already says. */
export function nearestPassage(text: string, doc: string): { passage: string; score: number } {
  const passages = doc
    .split(/\n{2,}|(?<=[.!?])\s+(?=[A-Z])/)
    .map((p) =>
      p
        .replace(/```\w*/g, "")
        .replace(/\s*::\s*/g, ": ")
        .replace(/^[#>\-*\s]+/, "")
        .trim(),
    )
    .filter((p) => p.length > 30 && !p.startsWith("---"));
  let best = { passage: "", score: 0 };
  for (let i = 0; i < passages.length; i++) {
    // A pair of neighbouring sentences can say together what one lesson says.
    const window = `${passages[i]} ${passages[i + 1] ?? ""}`;
    const score = overlap(text, window);
    if (score > best.score) best = { passage: passages[i]!, score };
  }
  return best;
}
