import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { formatAdminMoney, formatAdminWhen } from "@/lib/admin";
import type { DomainPackId } from "@/content/packs";
import type { HarvestBudget, HarvestItemRow, HarvestSeedRow } from "@/lib/library/harvest";

export const Route = createFileRoute("/admin/harvest")({
  head: () => ({
    meta: [{ title: "Harvest — Admin — EZRP" }, { name: "robots", content: "noindex" }],
  }),
  component: HarvestAdminPage,
});

type QueueStatus = HarvestItemRow["status"];

const TABS: { id: QueueStatus; label: string }[] = [
  { id: "pending", label: "Waiting" },
  { id: "accepted", label: "Accepted" },
  { id: "rejected", label: "Rejected" },
];

function HarvestAdminPage() {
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
  const [packFilter, setPackFilter] = useState<DomainPackId | "all">("all");
  const [running, setRunning] = useState(false);
  const [runNote, setRunNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [usdToAud, setUsdToAud] = useState<number | null>(null);

  const [newPack, setNewPack] = useState<DomainPackId>("finance");
  const [newKind, setNewKind] = useState<"url" | "query">("url");
  const [newValue, setNewValue] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newFacet, setNewFacet] = useState<"au" | "global" | "">("global");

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
        const { getAdminOverviewTotals } = await import("@/lib/admin.functions");
        const totals = await getAdminOverviewTotals();
        if (live) setUsdToAud(totals.rates.usdToAud);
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
    try {
      const { runLibraryHarvest } = await import("@/lib/library/harvest.functions");
      // All packs / no limit: walk the full enabled seed list (weekly budget still gates).
      const summary = await runLibraryHarvest({
        data: {
          ...(packFilter === "all" ? {} : { pack: packFilter }),
          limit: 500,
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
          summary.skippedBudget ? "hit weekly budget" : null,
        ]
          .filter(Boolean)
          .join(" · "),
      );
      await loadQueue(status);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Harvest run failed.");
    } finally {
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

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;

  const seedsByPack = (["finance", "hcm", "ppm"] as const).map((pack) => ({
    pack,
    items: seeds.filter((s) => s.pack === pack),
  }));

  return (
    <div className="space-y-10">
      <section>
        <h2 className="font-display text-xl font-medium">Web harvest (public sources)</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Seed public vendor, government and standards pages per pack, fetch and cache them, cheaply
          classify into guide slots, then accept or reject into staging. Ops budget only — never
          user credits, and never user project data. Accepted rows carry{" "}
          <code className="text-xs">source: web</code> and a citation URL. Null wiki definitions are
          never auto-filled.
        </p>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Opt-in user-data learning (&ldquo;help us learn from my data&rdquo;) is a separate queue:{" "}
          <Link
            to="/library/review"
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            Library review
          </Link>
          .
        </p>
        {budget ? (
          <p className="mt-3 text-sm">
            Weekly ops budget:{" "}
            <span className="font-medium">
              {formatAdminMoney(budget.spentUsd, usdToAud)} /{" "}
              {formatAdminMoney(budget.capUsd, usdToAud)}
            </span>{" "}
            <span className="text-muted-foreground">
              ({formatAdminMoney(budget.remainingUsd, usdToAud)} left this week)
            </span>
          </p>
        ) : null}
        {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
        {runNote ? <p className="mt-3 text-sm text-muted-foreground">{runNote}</p> : null}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="text-xs text-muted-foreground" htmlFor="harvest-pack">
              Pack filter
            </label>
            <select
              id="harvest-pack"
              className="mt-1 block rounded-lg border border-border bg-white px-3 py-2 text-sm"
              value={packFilter}
              onChange={(e) => setPackFilter(e.target.value as DomainPackId | "all")}
            >
              <option value="all">All packs</option>
              <option value="finance">Finance</option>
              <option value="hcm">HCM</option>
              <option value="ppm">PPM</option>
            </select>
          </div>
          <Button type="button" onClick={() => void runHarvest()} disabled={running}>
            {running
              ? "Harvesting…"
              : packFilter === "all"
                ? "Run harvest (all packs)"
                : `Run harvest (${packFilter})`}
          </Button>
          <p className="basis-full text-xs text-muted-foreground">
            Walks every enabled seed for the filter (all packs when selected). Weekly A$ budget
            still stops the run when spent.
          </p>
        </div>
      </section>

      <section>
        <h3 className="font-display text-lg font-medium">Seed list (all packs)</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Full catalogue of URLs and search queries across Finance, HCM and PPM. AU facets stay
          scoped (payroll, STP, super, awards).
        </p>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          {seedsByPack.map(({ pack, items }) => (
            <div key={pack}>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {pack}
              </p>
              <ul className="mt-2 divide-y divide-border rounded-xl border border-border bg-white">
                {items.length === 0 ? (
                  <li className="px-4 py-3 text-sm text-muted-foreground">No seeds yet.</li>
                ) : (
                  items.map((s) => (
                    <li
                      key={s.id}
                      className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">{s.label}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {s.kind} · {s.facet ?? "unscoped"} · {s.value}
                        </p>
                      </div>
                      <label className="flex shrink-0 items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={s.enabled}
                          onChange={(e) => void toggleSeed(s.id, e.target.checked)}
                        />
                        Enabled
                      </label>
                    </li>
                  ))
                )}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-4 grid gap-2 rounded-xl border border-border bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
          <p className="sm:col-span-2 lg:col-span-4 text-sm font-medium">Add seed</p>
          <select
            className="rounded-lg border border-border px-3 py-2 text-sm"
            value={newPack}
            onChange={(e) => setNewPack(e.target.value as DomainPackId)}
          >
            <option value="finance">Finance</option>
            <option value="hcm">HCM</option>
            <option value="ppm">PPM</option>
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
                  ? "border-[oklch(0.19_0.055_265)] bg-[oklch(0.19_0.055_265)] text-white"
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
                      sel === r.id ? "bg-[oklch(0.97_0.01_265)]" : "hover:bg-muted/40"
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
                      <Button type="button" variant="outline" onClick={() => void review("reject")}>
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
    </div>
  );
}
