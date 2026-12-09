import { ExternalLink, Search } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { harvestPacks, type HarvestPackId } from "@/content/packs";
import type { HarvestBudget } from "@/lib/library/harvest";
import { InfoTip } from "@/components/InfoTip";

type Result = {
  url: string;
  title: string;
  summary: string;
  host: string;
  onList: boolean;
};

/**
 * Ad-hoc web search for the harvest page. Search shows results only; picked results
 * go to the review queue behind a "Do it" confirm, never straight into the Library.
 */
export function HarvestWebSearch({
  defaultPack,
  onBudget,
  onAdded,
}: {
  defaultPack: HarvestPackId | "all";
  onBudget: (b: HarvestBudget) => void;
  onAdded: () => void | Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [pack, setPack] = useState<HarvestPackId | "auto">(
    defaultPack === "all" ? "auto" : defaultPack,
  );
  const [results, setResults] = useState<Result[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [searching, setSearching] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [adding, setAdding] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function search() {
    if (query.trim().length < 3) return;
    setSearching(true);
    setError(null);
    setNote(null);
    setConfirming(false);
    try {
      const { searchHarvestWeb } = await import("@/lib/library/harvest.functions");
      const res = await searchHarvestWeb({ data: { query } });
      setResults(res.results);
      setPicked(new Set());
      onBudget(res.budget);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setSearching(false);
    }
  }

  async function add() {
    setAdding(true);
    setError(null);
    try {
      const { addHarvestWebResults } = await import("@/lib/library/harvest.functions");
      const res = await addHarvestWebResults({ data: { pack, query, urls: [...picked] } });
      onBudget(res.budget);
      setNote(
        [
          res.queued ? `${res.queued} added to the review queue` : null,
          res.deduped ? `${res.deduped} already in the queue` : null,
          res.paywalled ? `${res.paywalled} skipped (paywalled)` : null,
          res.failed.length ? `Couldn't add: ${res.failed.join("; ")}` : null,
        ]
          .filter(Boolean)
          .join(" · ") || "Nothing added.",
      );
      setPicked(new Set());
      setConfirming(false);
      await onAdded();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't add those.");
    } finally {
      setAdding(false);
    }
  }

  function toggle(url: string) {
    setConfirming(false);
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(url)) next.delete(url);
      else next.add(url);
      return next;
    });
  }

  return (
    <section className="rounded-xl border border-border bg-white p-4">
      <h3 className="font-display text-lg font-medium">
        Search the web
        <InfoTip label="About web search" className="ml-1.5">
          Look something up, tick the pages worth keeping, then add them to the review queue.
          Nothing reaches the Library until you accept it there. Each search uses the weekly AI
          budget.
        </InfoTip>
      </h3>
      <form
        className="mt-3 flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          void search();
        }}
      >
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. Single Touch Payroll phase 2 employer obligations"
          className="min-w-0 flex-1 rounded-lg border border-border bg-white px-3 py-2 text-sm"
          aria-label="Web search query"
          maxLength={300}
        />
        <Button type="submit" disabled={searching || query.trim().length < 3}>
          <Search className="mr-1.5 size-4" aria-hidden />
          {searching ? "Searching…" : "Search"}
        </Button>
      </form>

      {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
      {note ? <p className="mt-3 text-sm text-muted-foreground">{note}</p> : null}

      {results ? (
        results.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            No usable results. Try different words.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            <ul className="space-y-2">
              {results.map((r) => (
                <li key={r.url}>
                  <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 hover:bg-muted/30">
                    <input
                      type="checkbox"
                      className="mt-1 size-4 shrink-0"
                      checked={picked.has(r.url)}
                      onChange={() => toggle(r.url)}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-medium">{r.title}</span>
                      {r.summary ? (
                        <span className="mt-0.5 block text-sm text-muted-foreground">
                          {r.summary}
                        </span>
                      ) : null}
                      <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <span className="break-all">{r.host}</span>
                        {r.onList ? (
                          <span className="rounded bg-muted px-1.5 py-0.5">Trusted publisher</span>
                        ) : (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-900">
                            Not on publisher list
                          </span>
                        )}
                        <a
                          href={r.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                          onClick={(e) => e.stopPropagation()}
                        >
                          Open <ExternalLink className="size-3" aria-hidden />
                        </a>
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-end gap-2">
              <label className="text-xs text-muted-foreground" htmlFor="websearch-pack">
                Add to pack
                <select
                  id="websearch-pack"
                  className="mt-1 block min-w-[12rem] rounded-lg border border-border bg-white px-3 py-2 text-sm text-foreground"
                  value={pack}
                  onChange={(e) => setPack(e.target.value as HarvestPackId | "auto")}
                >
                  <option value="auto">Pick for me (from the topic)</option>
                  {harvestPacks.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
              {confirming ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm">
                    Add {picked.size} {picked.size === 1 ? "page" : "pages"} to the review queue?
                  </span>
                  <Button type="button" onClick={() => void add()} disabled={adding}>
                    {adding ? "Adding…" : "Do it"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setConfirming(false)}
                    disabled={adding}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  disabled={picked.size === 0}
                  onClick={() => setConfirming(true)}
                >
                  Add selected{picked.size ? ` (${picked.size})` : ""}
                </Button>
              )}
            </div>
          </div>
        )
      ) : null}
    </section>
  );
}
