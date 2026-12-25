/**
 * Library search as you type. Names, everyday words and definitions are
 * matched in the browser at once; the full text of every guide is read on the
 * server a moment later and replaces that first answer. If the server can't be
 * reached, the first answer stands.
 */
import { useEffect, useMemo, useState } from "react";

import { guides } from "@/content/guides";
import { docFor } from "@/lib/library/corpus";
import { buildIndex, search, type SearchHit, type SearchIndex } from "@/lib/library/search";

export type LibraryHit = Pick<SearchHit, "slug" | "heading" | "snippet">;

let local: SearchIndex | null = null;
const localIndex = () => (local ??= buildIndex(guides.map((g) => docFor(g, null))));

export function useLibrarySearch(query: string): { hits: LibraryHit[]; searching: boolean } {
  const q = query.trim();
  const [full, setFull] = useState<{ q: string; hits: LibraryHit[] } | null>(null);

  useEffect(() => {
    if (q.length < 2) return;
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/library-find?q=${encodeURIComponent(q)}`, {
          signal: stop.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { hits: LibraryHit[] };
        setFull({ q, hits: data.hits });
      } catch {
        /* the names-only answer stays */
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [q]);

  const quick = useMemo<LibraryHit[]>(
    () => (q ? search(localIndex(), q).map((h) => ({ ...h, heading: null, snippet: null })) : []),
    [q],
  );
  const ready = full?.q === q;
  return { hits: ready ? full.hits : quick, searching: q.length >= 2 && !ready };
}
