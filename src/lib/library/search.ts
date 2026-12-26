/**
 * Library search, shared by the guides page, the library chat and the
 * reference the Map and Scope steps read. Pure: it scores documents it is
 * given and knows nothing about where they came from.
 *
 * Every word is weighed by how rare it is and by where it was found: a guide's
 * name counts for more than its abbreviations, which count for more than a
 * passing mention in the body. A misspelt or half-typed word still finds its
 * guide, at a discount.
 */

export type SearchSection = { heading: string; text: string };

export type SearchDoc = {
  slug: string;
  topic: string;
  aliases: string[];
  definition: string;
  workflow: string[];
  /** Body text by heading. Empty when only the taxonomy is at hand. */
  sections: SearchSection[];
};

export type SearchHit = {
  slug: string;
  score: number;
  /** The heading the best passage sits under, when the match is in the body. */
  heading: string | null;
  /** A short passage around the match, or null when the name says it all. */
  snippet: string | null;
};

const STOP = new Set(
  "a an and are as at be by can do does for from how i if in into is it its me my of on or our so that the their them then there this to too up us we what when where which who why will with you your take takes long get gets getting need needs want keep keeps".split(
    " ",
  ),
);

/** Enough stemming to join plurals and verb forms, not so much that words merge. */
export function stem(word: string): string {
  if (word.length <= 3 || /\d/.test(word)) return word;
  let w = word;
  if (w.endsWith("ies") && w.length > 4) w = `${w.slice(0, -3)}y`;
  else if (/(ss|sh|ch|x)es$/.test(w)) w = w.slice(0, -2);
  else if (w.endsWith("s") && !/(ss|us|is)$/.test(w)) w = w.slice(0, -1);
  if (w.length > 5 && w.endsWith("ing")) w = w.slice(0, -3);
  else if (w.length > 5 && w.endsWith("ed")) w = w.slice(0, -2);
  // "invoice", "invoicing" and "invoiced" meet at "invoic".
  if (w.length > 4 && w.endsWith("e")) w = w.slice(0, -1);
  return w.replace(/([b-df-hj-np-tv-z])\1$/, "$1");
}

export const tokens = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/organiz/g, "organis")
    .replace(/liz(e|ation|ing)/g, "lis$1")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map(stem);

const norm = (text: string) => ` ${tokens(text).join(" ")} `;

type Prepared = {
  doc: SearchDoc;
  topic: Set<string>;
  alias: Set<string>;
  aliasPhrases: string[];
  topicPhrase: string;
  definition: Set<string>;
  workflow: Set<string>;
  headings: Set<string>;
  body: Map<string, number>;
  all: Set<string>;
};

export type SearchIndex = { docs: Prepared[]; df: Map<string, number>; vocabulary: string[] };

export function buildIndex(docs: SearchDoc[]): SearchIndex {
  const df = new Map<string, number>();
  const prepared = docs.map((doc): Prepared => {
    const body = new Map<string, number>();
    for (const s of doc.sections)
      for (const t of tokens(s.text)) body.set(t, (body.get(t) ?? 0) + 1);
    const p: Prepared = {
      doc,
      topic: new Set(tokens(doc.topic)),
      alias: new Set(doc.aliases.flatMap(tokens)),
      aliasPhrases: doc.aliases.map(norm),
      topicPhrase: norm(doc.topic),
      definition: new Set(tokens(doc.definition)),
      workflow: new Set(doc.workflow.flatMap(tokens)),
      headings: new Set(doc.sections.flatMap((s) => tokens(s.heading))),
      body,
      all: new Set(),
    };
    for (const set of [p.topic, p.alias, p.definition, p.workflow, p.headings, body.keys()])
      for (const t of set) p.all.add(t);
    for (const t of p.all) df.set(t, (df.get(t) ?? 0) + 1);
    return p;
  });
  return { docs: prepared, df, vocabulary: [...df.keys()] };
}

/** One edit apart: a dropped, added, swapped or wrong letter. */
function oneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const ra = a.slice(i);
  const rb = b.slice(i);
  if (ra.slice(1) === rb.slice(1) || ra === rb.slice(1) || ra.slice(1) === rb) return true;
  return ra.length > 1 && ra[0] === rb[1] && ra[1] === rb[0] && ra.slice(2) === rb.slice(2);
}

/** The words in the library a typed word could mean, each with a discount. */
function expand(index: SearchIndex, term: string, last: boolean): Map<string, number> {
  const out = new Map<string, number>();
  if (index.df.has(term)) out.set(term, 1);
  // The last word may be half typed.
  if (last && term.length >= 2)
    for (const w of index.vocabulary)
      if (w !== term && w.startsWith(term)) out.set(w, term.length >= 4 ? 0.7 : 0.45);
  if (!out.size && term.length >= 5)
    for (const w of index.vocabulary) if (oneEdit(term, w)) out.set(w, 0.6);
  return out;
}

function snippetFor(doc: SearchDoc, terms: Set<string>): Pick<SearchHit, "heading" | "snippet"> {
  let best = { score: 0, heading: "", text: "" };
  for (const s of doc.sections)
    for (const sentence of s.text.split(/(?<=[.!?])\s+|\n+/)) {
      const found = new Set(tokens(sentence).filter((t) => terms.has(t)));
      // Of two sentences that hold the same words, the shorter reads better.
      const score = found.size - Math.min(sentence.length, 400) / 2000;
      if (found.size && score > best.score) best = { score, heading: s.heading, text: sentence };
    }
  if (!best.text) return { heading: null, snippet: null };
  const text = best.text.length > 180 ? `${best.text.slice(0, 177).trimEnd()}…` : best.text;
  return { heading: best.heading || null, snippet: text };
}

export function search(index: SearchIndex, query: string, limit = 40): SearchHit[] {
  const typed = tokens(query);
  if (!typed.length) return [];
  const phrase = ` ${typed.join(" ")} `;
  const ending = /[a-z0-9]$/i.test(query);
  const n = index.docs.length;
  const expanded = typed.map((t, i) => expand(index, t, ending && i === typed.length - 1));

  const hits: { p: Prepared; base: number; score: number; found: Set<string> }[] = [];
  for (const p of index.docs) {
    let score = 0;
    let matched = 0;
    const found = new Set<string>();
    for (const options of expanded) {
      let best = 0;
      for (const [word, discount] of options) {
        if (!p.all.has(word)) continue;
        found.add(word);
        const idf = Math.log(1 + n / (index.df.get(word) ?? 1));
        const count = p.body.get(word) ?? 0;
        const field =
          (p.topic.has(word) ? 9 : 0) +
          (p.alias.has(word) ? 6 : 0) +
          (p.workflow.has(word) ? 2.5 : 0) +
          (p.definition.has(word) ? 2.5 : 0) +
          (p.headings.has(word) ? 1.5 : 0) +
          (count ? 1 + Math.log(count) : 0);
        best = Math.max(best, field * idf * discount);
      }
      if (best) matched += 1;
      score += best;
    }
    if (!matched) continue;
    // Every word should count: a guide that has all of them beats one that has a few.
    score *= (matched / typed.length) ** 2;
    const base = score;
    if (p.topicPhrase === phrase) score += 120;
    else if (p.aliasPhrases.includes(phrase)) score += 90;
    else if (typed.length > 1 && p.topicPhrase.includes(phrase)) score += 40;
    else if (typed.length > 1 && p.aliasPhrases.some((a) => a.includes(phrase))) score += 30;
    // "month end takes too long" names the month end, whatever else it says.
    else if (p.aliasPhrases.some((a) => a.trim().includes(" ") && phrase.includes(a))) score += 25;
    hits.push({ p, base, score, found });
  }
  // A long tail of passing mentions is noise under a strong first result.
  const floor = Math.max(0, ...hits.map((h) => h.base)) * 0.08;
  return hits
    .filter((h) => h.base >= floor)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((h) => ({ slug: h.p.doc.slug, score: h.score, ...snippetFor(h.p.doc, h.found) }));
}

/**
 * Which guides a long text is about, by the names it uses for them rather than
 * by every word it shares with them.
 */
export function guidesNamedIn(index: SearchIndex, text: string): { slug: string; score: number }[] {
  const haystack = ` ${tokens(text).join(" ")} `;
  const count = (phrase: string) => {
    let from = 0;
    let c = 0;
    // Neighbouring matches share the space between them.
    while ((from = haystack.indexOf(phrase, from)) >= 0) {
      c += 1;
      from += phrase.length - 1;
    }
    return c;
  };
  return index.docs
    .map((p) => {
      let score = 0;
      for (const phrase of new Set([p.topicPhrase, ...p.aliasPhrases])) {
        const c = count(phrase);
        if (!c) continue;
        const words = phrase.trim().split(" ").length;
        score += Math.log(1 + c) * (words > 1 ? 3 : 1.5) * (phrase === p.topicPhrase ? 1.3 : 1);
      }
      for (const step of p.doc.workflow) if (count(norm(step))) score += 1;
      return { slug: p.doc.slug, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
}
