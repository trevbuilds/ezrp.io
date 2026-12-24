/**
 * Keeps ids steady when a step is made again.
 *
 * Each draft numbers its items afresh (T-01, B-01 …), while everything a
 * person adds hangs off those ids: who owns a task, whether it is done, a
 * benefit's readings, a gotcha left out. Without this, regenerating put last
 * month's statuses on whichever new item happened to get the same number.
 * Here an item that is recognisably the same keeps its id, and a new item
 * never takes one that has been used before.
 */

type Item = { id: string };

const SMALL = new Set(
  "a an and are as at be by for from in into is it its of on or so that the their them they this to when who with".split(
    " ",
  ),
);

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** The words of a title that carry its meaning. */
export const titleWords = (s: string) => new Set(norm(s).split(" ").filter((w) => w && !SMALL.has(w)));

/** How alike two titles are, from 0 to 1, by the words they share. */
export function likeness(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let both = 0;
  for (const w of a) if (b.has(w)) both++;
  return both / (a.size + b.size - both);
}

/** Alike enough to be the same item reworded. */
const SAME = 0.6;

const CODE = /^([A-Za-z]+[-_]?)(\d+)$/;

function freshId(id: string, used: Set<string>): string {
  const m = CODE.exec(id);
  if (!m) {
    let n = 2;
    while (used.has(`${id}-${n}`)) n++;
    return `${id}-${n}`;
  }
  let top = 0;
  for (const u of used) {
    const k = CODE.exec(u);
    if (k && k[1] === m[1]) top = Math.max(top, Number(k[2]));
  }
  return `${m[1]}${String(top + 1).padStart(m[2]!.length, "0")}`;
}

/**
 * Returns a function that gives a new draft's items steady ids. It works on a
 * half-streamed draft too. `used` holds every id that anything is kept under,
 * so an unrelated new item never inherits it.
 */
export function steadyIds<T extends Item>(
  before: T[],
  used: Iterable<string>,
  title: (item: T) => string,
): (next: T[]) => { items: T[]; renamed: Map<string, string> } {
  const old = before
    .filter((x) => x?.id && title(x))
    .map((x) => ({ id: x.id, key: norm(title(x)), words: titleWords(title(x)) }));
  const kept = new Set([...used, ...old.map((x) => x.id)]);

  return (next) => {
    const items = next.map((x) => ({ x, to: "" }));
    const free = new Set(old);
    const take = (at: (typeof items)[number], from: (typeof old)[number]) => {
      at.to = from.id;
      free.delete(from);
    };
    // The same words first, preferring the same id when a title appears twice.
    for (const it of items) {
      if (!it.x?.id || !title(it.x)) continue;
      const key = norm(title(it.x));
      const same = [...free].filter((o) => o.key === key);
      const hit = same.find((o) => o.id === it.x.id) ?? same[0];
      if (hit) take(it, hit);
    }
    // Then the closest rewording, best pairs first.
    const pairs: { it: (typeof items)[number]; o: (typeof old)[number]; score: number }[] = [];
    for (const it of items) {
      if (it.to || !it.x?.id || !title(it.x)) continue;
      const w = titleWords(title(it.x));
      for (const o of free) {
        const score = likeness(w, o.words);
        if (score >= SAME) pairs.push({ it, o, score });
      }
    }
    pairs.sort((a, b) => b.score - a.score);
    for (const p of pairs) if (!p.it.to && free.has(p.o)) take(p.it, p.o);

    // What is left is new: its own id if nothing is kept under it, else the next one free.
    const now = new Set([...kept, ...items.map((i) => i.to).filter(Boolean)]);
    const renamed = new Map<string, string>();
    const out = items.map((it) => {
      if (!it.x?.id) return it.x;
      if (!it.to) {
        it.to = now.has(it.x.id) ? freshId(it.x.id, now) : it.x.id;
        now.add(it.to);
      }
      if (it.to === it.x.id) return it.x;
      renamed.set(it.x.id, it.to);
      return { ...it.x, id: it.to };
    });
    return { items: out, renamed };
  };
}

/**
 * Follows renamed ids through the rest of a draft: a field that is exactly an
 * id, and codes like "T-12" inside a sentence. Plain-word ids are only
 * followed where they are the whole field, so prose is never rewritten.
 */
export function followIds<T>(data: T, renamed: Map<string, string>): T {
  if (!renamed.size) return data;
  const codes = [...renamed.keys()].filter((id) => CODE.test(id));
  const inText = codes.length
    ? new RegExp(`(?<![\\w-])(?:${codes.join("|")})(?![\\w-])`, "g")
    : null;
  const walk = (v: unknown, key?: string): unknown => {
    if (typeof v === "string") {
      if (key === "id") return v;
      if (renamed.has(v)) return renamed.get(v);
      return inText ? v.replace(inText, (id) => renamed.get(id) ?? id) : v;
    }
    if (Array.isArray(v)) return v.map((x) => walk(x));
    if (v && typeof v === "object")
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, k)]));
    return v;
  };
  return walk(data) as T;
}
