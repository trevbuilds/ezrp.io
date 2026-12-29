import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { HarvestWebSearch } from "@/components/HarvestWebSearch";
import { Button } from "@/components/ui/button";
import { formatAdminMoney, formatAdminWhen } from "@/lib/admin";
import { harvestPacks, type HarvestPackId } from "@/content/packs";
import { collectContext, followedPages } from "@/lib/library/harvest";
import type { HarvestProgress } from "@/lib/library/harvest.functions";
import type {
  HarvestBudget,
  HarvestItemRow,
  HarvestSeedRow,
  HarvestVersionRow,
} from "@/lib/library/harvest";
import { InfoTip } from "@/components/InfoTip";

export const Route = createFileRoute("/admin/harvest")({
  head: () => ({
    meta: [{ title: "Harvest — Admin — EZRP" }, { name: "robots", content: "noindex" }],
  }),
  validateSearch: (search: Record<string, unknown>): { s?: string } =>
    typeof search["s"] === "string" ? { s: search["s"] } : {},
  component: HarvestAdminPage,
});

type QueueStatus = HarvestItemRow["status"];

const TABS: { id: QueueStatus; label: string }[] = [
  { id: "pending", label: "Waiting" },
  { id: "accepted", label: "Accepted" },
  { id: "rejected", label: "Rejected" },
];

function HarvestAdminPage() {
  const { s: sectionParam } = Route.useSearch();
  const sec = sectionParam ?? "queue";
  const [seeds, setSeeds] = useState<HarvestSeedRow[]>([]);
  const [budget, setBudget] = useState<HarvestBudget | null>(null);
  const [status, setStatus] = useState<QueueStatus>("pending");
  const [rows, setRows] = useState<HarvestItemRow[]>([]);
  const [counts, setCounts] = useState<Record<QueueStatus, number>>({
    pending: 0,
    accepted: 0,
    rejected: 0,
  });
  const [sel, setSel] = useState<string | null>(null);
  const [packFilter, setPackFilter] = useState<HarvestPackId | "all">("all");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<HarvestProgress | null>(null);
  const [runNote, setRunNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [newPack, setNewPack] = useState<HarvestPackId>("finance");
  const [newKind, setNewKind] = useState<"url" | "query">("url");
  const [newValue, setNewValue] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newFacet, setNewFacet] = useState<"au" | "global" | "">("global");
  const [openPacks, setOpenPacks] = useState<Record<string, boolean>>({});
  const [historySeedId, setHistorySeedId] = useState<string | null>(null);
  const [historyVersions, setHistoryVersions] = useState<HarvestVersionRow[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [viewVersionId, setViewVersionId] = useState<string | null>(null);

  const loadSeeds = useCallback(async () => {
    const { listHarvestSeeds } = await import("@/lib/library/harvest.functions");
    const res = await listHarvestSeeds();
    setSeeds(res.seeds);
    setBudget(res.budget);
  }, []);

  const loadQueue = useCallback(async (st: QueueStatus) => {
    const { listHarvestQueue } = await import("@/lib/library/harvest.functions");
    const res = await listHarvestQueue({ data: { status: st } });
    setRows(res.rows);
    setCounts(res.counts);
    setBudget(res.budget);
    setSel((cur) => (res.rows.some((r) => r.id === cur) ? cur : (res.rows[0]?.id ?? null)));
  }, []);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        await Promise.all([loadSeeds(), loadQueue(status)]);
      } catch (err) {
        if (live) setError(err instanceof Error ? err.message : "Couldn't load harvest.");
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [loadSeeds, loadQueue, status]);

  const selected = rows.find((r) => r.id === sel) ?? null;

  async function toggleSeed(id: string, enabled: boolean) {
    setError(null);
    try {
      const { setHarvestSeedEnabled } = await import("@/lib/library/harvest.functions");
      const res = await setHarvestSeedEnabled({ data: { id, enabled } });
      setSeeds(res.seeds);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't update seed.");
    }
  }

  async function addSeed() {
    setError(null);
    try {
      const { addHarvestSeed } = await import("@/lib/library/harvest.functions");
      const res = await addHarvestSeed({
        data: {
          pack: newPack,
          kind: newKind,
          value: newValue,
          label: newLabel,
          facet: newFacet === "" ? null : newFacet,
        },
      });
      setSeeds(res.seeds);
      setNewValue("");
      setNewLabel("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't add seed.");
    }
  }

  async function runHarvest() {
    setRunning(true);
    setRunNote(null);
    setError(null);
    setProgress(null);
    const runId = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    let polling = true;
    const tick = async () => {
      try {
        const { getHarvestProgress } = await import("@/lib/library/harvest.functions");
        const p = await getHarvestProgress({ data: { runId } });
        if (polling) setProgress(p);
      } catch {
        /* keep the last reading */
      }
    };
    const timer = window.setInterval(() => void tick(), 1500);
    try {
      const { runLibraryHarvest } = await import("@/lib/library/harvest.functions");
      // All packs / high limit: walk the full enabled seed list (weekly budget still gates).
      const summary = await runLibraryHarvest({
        data: {
          ...(packFilter === "all" ? {} : { pack: packFilter }),
          limit: 500,
          runId,
        },
      });
      setBudget(summary.budget);
      setRunNote(
        [
          `Fetched ${summary.fetched}`,
          `cached ${summary.cached}`,
          `paywalled ${summary.paywalled}`,
          `errors ${summary.errors}`,
          `classified ${summary.classified}`,
          `queued ${summary.queued}`,
          summary.updated ? `updated ${summary.updated}` : null,
          summary.skippedBudget ? "hit weekly budget" : null,
        ]
          .filter(Boolean)
          .join(" · "),
      );
      await Promise.all([loadSeeds(), loadQueue(status)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Harvest run failed.");
    } finally {
      polling = false;
      window.clearInterval(timer);
      await tick();
      setRunning(false);
    }
  }

  async function review(action: "accept" | "reject" | "reopen") {
    if (!selected) return;
    setError(null);
    try {
      const { reviewHarvestItem } = await import("@/lib/library/harvest.functions");
      await reviewHarvestItem({
        data: {
          id: selected.id,
          action,
          reason: action === "reject" ? "Rejected by admin" : undefined,
        },
      });
      await loadQueue(status);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't update item.");
    }
  }

  async function openSeedHistory(seedId: string) {
    if (historySeedId === seedId) {
      setHistorySeedId(null);
      setHistoryVersions([]);
      setViewVersionId(null);
      return;
    }
    setHistorySeedId(seedId);
    setViewVersionId(null);
    setHistoryLoading(true);
    setError(null);
    try {
      const { listHarvestSeedHistory } = await import("@/lib/library/harvest.functions");
      const res = await listHarvestSeedHistory({ data: { seedId } });
      setHistoryVersions(res.versions);
      setViewVersionId(res.versions[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load harvest history.");
      setHistorySeedId(null);
      setHistoryVersions([]);
    } finally {
      setHistoryLoading(false);
    }
  }

  function togglePack(packId: string) {
    setOpenPacks((prev) => ({ ...prev, [packId]: !prev[packId] }));
  }

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;

  const seedsByPack = harvestPacks.map((pack) => ({
    pack,
    items: seeds.filter((s) => s.pack === pack.id),
  }));
  const viewingVersion = historyVersions.find((v) => v.id === viewVersionId) ?? null;

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="font-display text-xl font-medium">
          Web harvest
          <InfoTip label="How this works" className="ml-1.5">
            Public vendor, government and standards pages only. Citations are staged for review and
            null wiki definitions are never filled. Never user project data; opt-in learning is the{" "}
            <Link
              to="/library/review"
              className="font-medium text-primary underline-offset-2 hover:underline"
            >
              Library review
            </Link>{" "}
            queue. Run walks every enabled seed for the filter; the weekly budget stops it when
            spent.
          </InfoTip>
        </h2>
        {budget ? (
          <p className="text-sm">
            <span className="font-medium">
              {formatAdminMoney(budget.spentUsd)} / {formatAdminMoney(budget.capUsd)}
            </span>{" "}
            <span className="text-muted-foreground">
              this week ({formatAdminMoney(budget.remainingUsd)} left)
            </span>
          </p>
        ) : null}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="harvest-pack">
            Pack
          </label>
          <select
            id="harvest-pack"
            className="min-w-[10rem] rounded-lg border border-border bg-white px-3 py-2 text-sm text-foreground"
            value={packFilter}
            onChange={(e) => setPackFilter(e.target.value as HarvestPackId | "all")}
          >
            <option value="all">All packs</option>
            {harvestPacks.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <Button type="button" onClick={() => void runHarvest()} disabled={running}>
            {running
              ? "Harvesting…"
              : packFilter === "all"
                ? "Run harvest (all packs)"
                : `Run harvest (${packFilter})`}
          </Button>
        </div>

        {error ? <p className="basis-full text-sm text-destructive">{error}</p> : null}
        {runNote ? <p className="basis-full text-sm text-muted-foreground">{runNote}</p> : null}
        {running || progress ? <RunProgress p={progress} running={running} /> : null}
      </section>

      {sec === "search" && (
        <HarvestWebSearch
          defaultPack={packFilter}
          onBudget={setBudget}
          onAdded={() => loadQueue(status)}
        />
      )}

      {sec === "seeds" && (
        <section>
          <h3 className="font-display text-lg font-medium">Seed list (all packs)</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Full catalogue across packs. Expand a pack to manage seeds; open a seed to view
            harvested versions. AU facets stay scoped (payroll, STP, super, awards).
          </p>
          <div className="mt-3 space-y-2">
            {seedsByPack.map(({ pack, items }) => {
              const open = openPacks[pack.id] ?? false;
              const harvested = items.filter((s) => s.version_count > 0).length;
              return (
                <div
                  key={pack.id}
                  className="overflow-hidden rounded-xl border border-border bg-white"
                >
                  <button
                    type="button"
                    onClick={() => togglePack(pack.id)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/30"
                    aria-expanded={open}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <ChevronDown
                        className={`size-4 shrink-0 text-muted-foreground transition-transform ${
                          open ? "rotate-0" : "-rotate-90"
                        }`}
                        aria-hidden
                      />
                      <span className="text-sm font-semibold">{pack.label}</span>
                      <span className="text-xs text-muted-foreground">
                        {items.length} seed{items.length === 1 ? "" : "s"}
                        {harvested ? ` · ${harvested} harvested` : ""}
                      </span>
                    </span>
                  </button>
                  {open ? (
                    <ul className="divide-y divide-border border-t border-border">
                      {items.length === 0 ? (
                        <li className="px-4 py-3 text-sm text-muted-foreground">No seeds yet.</li>
                      ) : (
                        items.map((s) => (
                          <li key={s.id} className="px-4 py-3">
                            <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
                              <div className="min-w-0 space-y-1">
                                <p className="text-sm font-semibold">{s.label}</p>
                                <p className="text-xs text-muted-foreground">
                                  {s.kind} · {s.facet ?? "unscoped"}
                                  {s.version_count > 0
                                    ? ` · ${s.version_count} version${s.version_count === 1 ? "" : "s"}${s.latest_changed ? " · updated" : ""}`
                                    : " · not harvested"}
                                  {s.last_fetched_at
                                    ? ` · ${formatAdminWhen(s.last_fetched_at)}`
                                    : ""}
                                </p>
                                <SeedValueLink seed={s} />
                              </div>
                              <div className="flex shrink-0 flex-wrap items-center gap-3">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => void openSeedHistory(s.id)}
                                >
                                  {historySeedId === s.id ? "Hide content" : "View content"}
                                </Button>
                                <label className="flex items-center gap-2 text-sm">
                                  <input
                                    type="checkbox"
                                    checked={s.enabled}
                                    onChange={(e) => void toggleSeed(s.id, e.target.checked)}
                                  />
                                  Enabled
                                </label>
                              </div>
                            </div>
                            {historySeedId === s.id ? (
                              <div className="mt-3 rounded-lg border border-border bg-muted/20 p-3">
                                {historyLoading ? (
                                  <p className="text-sm text-muted-foreground">Loading history…</p>
                                ) : historyVersions.length === 0 ? (
                                  <p className="text-sm text-muted-foreground">
                                    No harvest versions yet. Run harvest with this seed enabled.
                                  </p>
                                ) : (
                                  <div className="grid gap-3 lg:grid-cols-[minmax(200px,260px)_minmax(0,1fr)]">
                                    <ul className="max-h-72 space-y-1 overflow-y-auto">
                                      {historyVersions.map((v) => (
                                        <li key={v.id}>
                                          <button
                                            type="button"
                                            onClick={() => setViewVersionId(v.id)}
                                            className={`w-full rounded-lg px-3 py-2 text-left text-sm ${
                                              viewVersionId === v.id
                                                ? "bg-[oklch(0.97_0.006_165)] ring-1 ring-border"
                                                : "hover:bg-white"
                                            }`}
                                          >
                                            <span className="font-medium">
                                              v{v.version}
                                              {v.changed
                                                ? " · update"
                                                : v.version === 1
                                                  ? " · first"
                                                  : ""}
                                            </span>
                                            <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                                              {v.status} · {formatAdminWhen(v.fetched_at)}
                                            </span>
                                          </button>
                                        </li>
                                      ))}
                                    </ul>
                                    <div className="min-w-0">
                                      {!viewingVersion ? (
                                        <p className="text-sm text-muted-foreground">
                                          Select a version.
                                        </p>
                                      ) : (
                                        <div className="space-y-3">
                                          <div>
                                            <p className="label-xs">Captured page</p>
                                            <a
                                              href={viewingVersion.url}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="mt-1 block break-all text-sm font-medium text-primary underline-offset-2 hover:underline"
                                            >
                                              {viewingVersion.title || viewingVersion.url}
                                            </a>
                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                              {viewingVersion.status}
                                              {viewingVersion.http_status
                                                ? ` · HTTP ${viewingVersion.http_status}`
                                                : ""}
                                              {viewingVersion.changed
                                                ? " · content changed vs prior version"
                                                : ""}
                                            </p>
                                          </div>
                                          {viewingVersion.error ? (
                                            <p className="text-sm text-destructive">
                                              {viewingVersion.error}
                                            </p>
                                          ) : null}
                                          {viewingVersion.raw_text ? (
                                            <div>
                                              {followedPages(viewingVersion.raw_text).length ? (
                                                <details className="mb-2" open>
                                                  <summary className="cursor-pointer text-xs text-muted-foreground">
                                                    {followedPages(viewingVersion.raw_text).length}{" "}
                                                    pages followed from this page
                                                  </summary>
                                                  <ul className="mt-1 space-y-0.5 text-xs">
                                                    {followedPages(viewingVersion.raw_text).map(
                                                      (f) => (
                                                        <li key={f.url} className="break-all">
                                                          <a
                                                            href={f.url}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="text-primary underline-offset-2 hover:underline"
                                                          >
                                                            {f.title || f.url}
                                                          </a>
                                                        </li>
                                                      ),
                                                    )}
                                                  </ul>
                                                </details>
                                              ) : null}
                                              <p className="label-xs">Collected context</p>
                                              <ul className="mt-1 max-h-96 list-disc space-y-1.5 overflow-auto rounded-lg border border-border bg-white py-3 pl-7 pr-3 text-sm leading-relaxed">
                                                {collectContext(viewingVersion.raw_text).map(
                                                  (pt, i) => (
                                                    <li key={i}>{pt}</li>
                                                  ),
                                                )}
                                              </ul>
                                              <details className="mt-2">
                                                <summary className="cursor-pointer text-xs text-muted-foreground">
                                                  Show raw page text
                                                </summary>
                                                <pre className="mt-1 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-white p-3 text-xs leading-relaxed text-muted-foreground">
                                                  {viewingVersion.raw_text}
                                                </pre>
                                              </details>
                                            </div>
                                          ) : (
                                            <p className="text-sm text-muted-foreground">
                                              No text stored for this version.
                                            </p>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            ) : null}
                          </li>
                        ))
                      )}
                    </ul>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="mt-4 grid gap-2 rounded-xl border border-border bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
            <p className="sm:col-span-2 lg:col-span-4 text-sm font-medium">Add seed</p>
            <select
              className="rounded-lg border border-border px-3 py-2 text-sm"
              value={newPack}
              onChange={(e) => setNewPack(e.target.value as HarvestPackId)}
              aria-label="Pack"
            >
              {harvestPacks.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <select
              className="rounded-lg border border-border px-3 py-2 text-sm"
              value={newKind}
              onChange={(e) => setNewKind(e.target.value as "url" | "query")}
            >
              <option value="url">URL</option>
              <option value="query">Query</option>
            </select>
            <input
              className="rounded-lg border border-border px-3 py-2 text-sm lg:col-span-2"
              placeholder="Label"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
            />
            <input
              className="rounded-lg border border-border px-3 py-2 text-sm sm:col-span-2 lg:col-span-2"
              placeholder={newKind === "url" ? "https://…" : "Search query"}
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
            />
            <select
              className="rounded-lg border border-border px-3 py-2 text-sm"
              value={newFacet}
              onChange={(e) => setNewFacet(e.target.value as "au" | "global" | "")}
            >
              <option value="global">Global</option>
              <option value="au">AU facet</option>
              <option value="">Unscoped</option>
            </select>
            <Button type="button" variant="outline" onClick={() => void addSeed()}>
              Add seed
            </Button>
          </div>
        </section>
      )}

      {sec === "queue" && (
        <section>
          <h3 className="font-display text-lg font-medium">Review queue</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Accept stages the citation for later promotion. Reject drops it. Nothing writes into{" "}
            <code className="text-xs">guides.ts</code> from here.
          </p>
          <div className="mt-3 flex gap-1.5">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setStatus(t.id)}
                className={`rounded-full border px-3 py-1.5 text-sm font-medium ${
                  status === t.id
                    ? "border-[oklch(0.19_0.03_165)] bg-[oklch(0.19_0.03_165)] text-white"
                    : "border-border bg-white"
                }`}
              >
                {t.label} ({counts[t.id] ?? 0})
              </button>
            ))}
          </div>

          <div className="mt-4 grid overflow-hidden rounded-xl border border-border bg-white lg:grid-cols-[minmax(280px,360px)_minmax(0,1fr)]">
            <ul className="max-h-[520px] divide-y divide-border overflow-y-auto border-b border-border lg:border-b-0 lg:border-r">
              {rows.length === 0 ? (
                <li className="px-4 py-6 text-sm text-muted-foreground">Nothing in this tab.</li>
              ) : (
                rows.map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => setSel(r.id)}
                      className={`w-full px-4 py-3 text-left ${
                        sel === r.id ? "bg-[oklch(0.97_0.006_165)]" : "hover:bg-muted/40"
                      }`}
                    >
                      <p className="text-sm font-semibold">{r.proposed_topic || "Untitled"}</p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {r.pack}
                        {r.proposed_slug ? ` · ${r.proposed_slug}` : " · no slot"}
                        {r.wiki_def_null ? " · null wiki def" : ""}
                      </p>
                    </button>
                  </li>
                ))
              )}
            </ul>

            <div className="min-h-[280px] p-5">
              {!selected ? (
                <p className="text-sm text-muted-foreground">Select an item to review.</p>
              ) : (
                <div className="space-y-4">
                  <div>
                    <p className="label-xs">Proposed slot</p>
                    <h4 className="mt-1 font-display text-2xl font-medium">
                      {selected.proposed_topic}
                    </h4>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {selected.proposed_slug ?? "No guide slug"}
                      {" · "}
                      pack {selected.pack}
                      {" · "}
                      {formatAdminWhen(selected.classified_at)}
                    </p>
                  </div>
                  {selected.wiki_def_null ? (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
                      Target guide has a null wiki definition. Accept stages the citation only — it
                      will not invent or fill that definition.
                    </p>
                  ) : null}
                  <div>
                    <p className="label-xs">Citation</p>
                    <a
                      href={selected.citation_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 block text-sm font-medium text-primary underline-offset-2 hover:underline"
                    >
                      {selected.citation_title || selected.citation_url}
                    </a>
                    <p className="mt-0.5 break-all text-xs text-muted-foreground">
                      {selected.citation_url}
                    </p>
                  </div>
                  {selected.proposed_intro ? (
                    <div>
                      <p className="label-xs">Proposed intro</p>
                      <p className="mt-1 text-sm">{selected.proposed_intro}</p>
                    </div>
                  ) : null}
                  {selected.proposed_body ? (
                    <div>
                      <p className="label-xs">Excerpt</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                        {selected.proposed_body}
                      </p>
                    </div>
                  ) : null}
                  {selected.classifier_note ? (
                    <div>
                      <p className="label-xs">Classifier note</p>
                      {selected.classifier_note.startsWith("[AI knowledge") ? (
                        <span className="mt-1 inline-block rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                          Includes AI knowledge · date-sensitive · verify against the cited page
                        </span>
                      ) : null}
                      <p className="mt-1 text-sm">{selected.classifier_note}</p>
                    </div>
                  ) : null}
                  {selected.reject_reason ? (
                    <p className="text-sm text-destructive">{selected.reject_reason}</p>
                  ) : null}
                  <div className="flex flex-wrap gap-2 pt-2">
                    {status === "pending" ? (
                      <>
                        <Button type="button" onClick={() => void review("accept")}>
                          Accept to staging
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => void review("reject")}
                        >
                          Reject
                        </Button>
                      </>
                    ) : (
                      <Button type="button" variant="outline" onClick={() => void review("reopen")}>
                        Reopen
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

/** Make seed URLs open the source; queries open a public web search for inspection. */
function SeedValueLink({ seed }: { seed: HarvestSeedRow }) {
  if (seed.kind === "url") {
    return (
      <a
        href={seed.value}
        target="_blank"
        rel="noreferrer"
        className="block break-all text-xs font-medium text-primary underline-offset-2 hover:underline"
      >
        {seed.value}
      </a>
    );
  }
  const href = `https://duckduckgo.com/?q=${encodeURIComponent(seed.value)}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="block break-all text-xs font-medium text-primary underline-offset-2 hover:underline"
      title="Open web search for this query"
    >
      {seed.value}
    </a>
  );
}

function RunProgress({ p, running }: { p: HarvestProgress | null; running: boolean }) {
  const total = p?.total ?? null;
  const pct = total ? Math.min(100, Math.round(((p?.done ?? 0) / total) * 100)) : null;
  const stage = !p?.started
    ? "Starting…"
    : p.finished
      ? "Finished"
      : total == null
        ? p.resolving
          ? `Finding pages: ${p.resolving}`
          : "Finding pages…"
        : `Fetching page ${Math.min(p.done + 1, total)} of ${total}`;
  return (
    <div className="basis-full rounded-xl border border-border bg-white p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
        <span className="font-medium">
          {stage}
          {running && !p?.finished ? "…" : ""}
        </span>
        <span className="text-xs text-muted-foreground">
          {p?.seeds != null ? `${p.seeds} seeds · ` : ""}
          {total != null ? `${p?.done ?? 0}/${total} pages · ` : ""}
          {p?.spent != null && p.cap != null
            ? `${formatAdminMoney(p.spent)} of ${formatAdminMoney(p.cap)} this week`
            : ""}
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full bg-primary transition-all ${pct == null && running ? "w-1/4 animate-pulse" : ""}`}
          style={pct != null ? { width: `${pct}%` } : undefined}
        />
      </div>
      {p?.recent.length ? (
        <ul className="mt-2 max-h-40 space-y-0.5 overflow-auto text-xs text-muted-foreground">
          {p.recent.map((r, i) => (
            <li key={i} className="break-all">
              <span className="tabular-nums">{formatAdminWhen(r.at)}</span> · {r.message}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
