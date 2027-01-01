/**
 * Two people changing one project at once.
 *
 * A project is saved as one document, so the second save would wipe out the
 * first. Instead the two are put together against the copy both started from:
 * what only one side changed is kept, and rows are matched by id. Where both
 * changed the very same thing the version being saved stays, and the place is
 * counted so the person can be told.
 */

type Json = unknown;
type Obj = Record<string, Json>;

const isObj = (v: Json): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);

/** The same content, whatever order the keys are in. Missing and undefined are the same. */
export function same(a: Json, b: Json): boolean {
  if (a === b) return true;
  if (Array.isArray(a))
    return Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (!isObj(a) || !isObj(b)) return false;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)]))
    if (!same(a[k], b[k])) return false;
  return true;
}

const idsOf = (v: Json): string[] | null => {
  if (!Array.isArray(v)) return null;
  const ids = v.map((x) => (isObj(x) && typeof x["id"] === "string" ? x["id"] : null));
  return ids.every((x) => x !== null) && new Set(ids).size === ids.length
    ? (ids as string[])
    : null;
};
const words = (v: Json): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === "string") && new Set(v).size === v.length;

/** Their order, with what only mine has put back after whatever it follows in mine. */
function weave(theirs: string[], mine: string[], keep: (k: string) => boolean): string[] {
  const out = theirs.filter(keep);
  mine.forEach((k, i) => {
    if (out.includes(k) || !keep(k)) return;
    let at = 0;
    for (let j = i - 1; j >= 0; j--) {
      const found = out.indexOf(mine[j]!);
      if (found >= 0) {
        at = found + 1;
        break;
      }
    }
    out.splice(at, 0, k);
  });
  return out;
}

export type Merged<T> = { data: T; clashes: string[] };

export function merge3<T>(base: unknown, mine: T, theirs: unknown): Merged<T> {
  const clashes: string[] = [];

  const go = (b: Json, m: Json, t: Json, path: string): Json => {
    if (same(m, t) || same(b, t)) return m;
    if (same(b, m)) return t;

    if (isObj(m) && isObj(t)) {
      const was = isObj(b) ? b : {};
      // Generated work is whole: two drafts are never stitched together.
      const made = (x: Obj) => (typeof x["madeAt"] === "string" ? x["madeAt"] : "");
      if (made(m) !== made(t)) {
        const mineNew = made(m) !== made(was);
        const theirsNew = made(t) !== made(was);
        if (mineNew && theirsNew) clashes.push(path);
        return mineNew && (!theirsNew || made(m) >= made(t)) ? m : t;
      }
      const out: Obj = {};
      for (const k of new Set([...Object.keys(t), ...Object.keys(m)])) {
        const v = go(was[k], m[k], t[k], path ? `${path}.${k}` : k);
        if (v !== undefined) out[k] = v;
      }
      return out;
    }

    const mi = idsOf(m);
    const ti = idsOf(t);
    if (mi && ti && mi.length + ti.length > 0) {
      const get = (v: Json) => new Map(((idsOf(v) ? v : []) as Obj[]).map((x) => [x["id"], x]));
      const [bm, mm, tm] = [get(b), get(m), get(t)];
      const rows = new Map<string, Json>();
      for (const id of new Set([...ti, ...mi])) {
        const [x, y, z] = [bm.get(id), mm.get(id), tm.get(id)];
        // Taken out by one side: gone, unless the other side changed it since.
        if (!y) {
          if (!x || !same(x, z)) rows.set(id, z);
        } else if (!z) {
          if (!x || !same(x, y)) rows.set(id, y);
        } else rows.set(id, go(x, y, z, `${path}[${id}]`));
      }
      return weave(ti, mi, (id) => rows.has(id)).map((id) => rows.get(id));
    }

    if (words(m) && words(t)) {
      const was = new Set(words(b) ? b : []);
      return weave(t, m, (k) => (was.has(k) ? m.includes(k) && t.includes(k) : true));
    }

    clashes.push(path);
    return m;
  };

  return { data: go(base, mine, theirs, "") as T, clashes };
}
