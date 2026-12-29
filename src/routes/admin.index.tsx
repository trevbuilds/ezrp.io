import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { formatAdminMoney, formatAdminWhen } from "@/lib/admin";
import type { AdminLiveActivity, AdminOverviewTotals, AdminUserRow } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [{ title: "Admin — EZRP" }, { name: "robots", content: "noindex" }],
  }),
  validateSearch: (search: Record<string, unknown>): { s?: string } =>
    typeof search["s"] === "string" ? { s: search["s"] } : {},
  component: AdminOverview,
});

function AdminOverview() {
  const { s } = Route.useSearch();
  const sec = s ?? "live";
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [userTotal, setUserTotal] = useState(0);
  const [live, setLive] = useState<AdminLiveActivity | null>(null);
  const [totals, setTotals] = useState<AdminOverviewTotals | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [backfilling, setBackfilling] = useState(false);
  const [backfillNote, setBackfillNote] = useState<string | null>(null);

  async function reload() {
    const { listAdminUsers, getAdminOverviewTotals, getAdminLiveActivity } =
      await import("@/lib/admin.functions");
    const [u, t, l] = await Promise.all([
      listAdminUsers({ data: { limit: 8 } }),
      getAdminOverviewTotals(),
      getAdminLiveActivity(),
    ]);
    setUsers(u.rows);
    setUserTotal(u.total);
    setTotals(t);
    setLive(l);
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { listAdminUsers, getAdminOverviewTotals, getAdminLiveActivity } =
          await import("@/lib/admin.functions");
        const [u, t, l] = await Promise.all([
          listAdminUsers({ data: { limit: 8 } }),
          getAdminOverviewTotals(),
          getAdminLiveActivity(),
        ]);
        if (!active) return;
        setUsers(u.rows);
        setUserTotal(u.total);
        setTotals(t);
        setLive(l);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Couldn't load admin data.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function onBackfillMissing() {
    if (backfilling) return;
    setBackfilling(true);
    setBackfillNote(null);
    try {
      const { backfillMissingAdminSpend } = await import("@/lib/admin.functions");
      const result = await backfillMissingAdminSpend({ data: { dryRun: false } });
      const parts: string[] = [];
      if (result.inserted > 0) {
        parts.push(
          `Backfilled ${result.inserted} spend row${result.inserted === 1 ? "" : "s"} (${result.anthropic === "used" ? "Anthropic usage" : "artefact/kind estimates"})`,
        );
      }
      if (result.upgraded > 0) {
        parts.push(
          `upgraded ${result.upgraded} undersized estimate${result.upgraded === 1 ? "" : "s"}`,
        );
      }
      setBackfillNote(
        parts.length
          ? `${parts.join("; ")}.`
          : result.unmatched === 0 && result.unmatchedArtefacts === 0
            ? "Nothing missing — credits and saved artefacts already have $ rows."
            : "No rows written.",
      );
      await reload();
    } catch (err) {
      setBackfillNote(err instanceof Error ? err.message : "Backfill failed.");
    } finally {
      setBackfilling(false);
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (error) return <p className="text-sm text-destructive">{error}</p>;

  const signedInWeek = users.filter((u) => {
    if (!u.lastSignInAt) return false;
    return Date.now() - new Date(u.lastSignInAt).getTime() < 7 * 24 * 3600_000;
  }).length;
  const aud = totals?.rates.usdToAud;

  return (
    <div className="space-y-5">
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Accounts"
          value={String(userTotal)}
          note={`${signedInWeek} signed in this week`}
        />
        <Stat
          label="API spend (all)"
          value={formatAdminMoney(totals?.claudeUsdTotal ?? 0, aud)}
          note={`Ops ${formatAdminMoney(totals?.claudeUsdSite ?? 0, aud)} · app-attributed`}
        />
        <Stat
          label="Last 24 hours"
          value={formatAdminMoney(totals?.claudeUsd24h ?? 0, aud)}
          note={`7 days ${formatAdminMoney(totals?.claudeUsd7d ?? 0, aud)}`}
        />
        <Stat
          label="Missing $"
          value={String((totals?.unmatchedCreditCalls ?? 0) + (totals?.unmatchedArtefacts ?? 0))}
          note={
            totals
              ? `${totals.unmatchedCreditCalls} credits · ${totals.unmatchedArtefacts} artefacts · ${totals.aiSpendCalls} $ rows`
              : "Full history"
          }
        />
      </div>

      {(totals?.unmatchedCreditCalls ?? 0) + (totals?.unmatchedArtefacts ?? 0) > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-white px-3.5 py-3 text-sm">
          <p className="min-w-0 flex-1 text-muted-foreground">
            Credits or saved artefacts (owner maps/phases) with no Claude $ row — spend was often
            dropped when logged after the stream closed, and owner plan skips credit events so
            credit-only matching missed them. Backfill attributes estimated (or Anthropic) spend.
          </p>
          <button
            type="button"
            disabled={backfilling}
            onClick={() => void onBackfillMissing()}
            className="shrink-0 rounded-lg bg-foreground px-3 py-1.5 text-sm font-medium text-background disabled:opacity-60"
          >
            {backfilling ? "Backfilling…" : "Backfill Missing $"}
          </button>
        </div>
      )}
      {backfillNote && <p className="text-sm text-muted-foreground">{backfillNote}</p>}

      {sec === "live" && (
        <section>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-lg font-medium">Live</h2>
            <Link
              to="/admin/activity"
              className="text-sm font-medium text-primary underline-offset-2 hover:underline"
            >
              Full feed
            </Link>
          </div>
          <ul className="mt-2 divide-y divide-border rounded-xl border border-border bg-white">
            {(live?.items.length ?? 0) === 0 && (
              <li className="px-3.5 py-4 text-sm text-muted-foreground">
                Nothing running in the last 45 minutes.
              </li>
            )}
            {live?.items.map((row) => (
              <li
                key={row.id}
                className="flex flex-col gap-0.5 px-3.5 py-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{row.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.kind}
                    {row.detail ? ` · ${row.detail}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <time className="text-xs text-muted-foreground" dateTime={row.at}>
                    {formatAdminWhen(row.at)}
                  </time>
                  {row.href?.startsWith("/admin/users/") && row.userId ? (
                    <Link
                      to="/admin/users/$userId"
                      params={{ userId: row.userId }}
                      className="text-xs font-medium text-primary underline-offset-2 hover:underline"
                    >
                      Open
                    </Link>
                  ) : row.href === "/admin/harvest" ? (
                    <Link
                      to="/admin/harvest"
                      className="text-xs font-medium text-primary underline-offset-2 hover:underline"
                    >
                      Queue
                    </Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid items-start gap-5">
        {sec === "rates" && totals && (
          <section className="rounded-xl border border-border bg-white p-3.5">
            <h2 className="font-display text-lg font-medium">Claude rate table</h2>
            <p className="mt-1 text-xs leading-snug text-muted-foreground">
              App-attributed spend only (ezrp.io calls that logged tokens). Anthropic Console can be
              higher — Cursor, Lovable and Claude Code on the same org key are outside this ledger.
              A$ per million tokens (USD list × {aud}). Override with{" "}
              {totals.rates.envKeys.map((k, i) => (
                <span key={k}>
                  {i ? ", " : ""}
                  <code className="text-[11px]">{k}</code>
                </span>
              ))}
              .
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[28rem] text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="py-1.5 pr-3 font-medium">Model</th>
                    <th className="py-1.5 pr-3 font-medium">Input</th>
                    <th className="py-1.5 pr-3 font-medium">Cache write</th>
                    <th className="py-1.5 pr-3 font-medium">Cache read</th>
                    <th className="py-1.5 pr-3 font-medium">Output</th>
                    <th className="py-1.5 font-medium">Web search</th>
                  </tr>
                </thead>
                <tbody>
                  {totals.rates.models.map((m) => (
                    <tr key={m.model} className="border-b border-border/60 last:border-b-0">
                      <td className="py-1.5 pr-3 font-mono text-[11px]">{m.model}</td>
                      <td className="py-1.5 pr-3">{(m.inputUsdPerMTok * (aud ?? 1)).toFixed(2)}</td>
                      <td className="py-1.5 pr-3">
                        {(m.cacheWriteUsdPerMTok * (aud ?? 1)).toFixed(2)}
                      </td>
                      <td className="py-1.5 pr-3">
                        {(m.cacheReadUsdPerMTok * (aud ?? 1)).toFixed(2)}
                      </td>
                      <td className="py-1.5 pr-3">
                        {(m.outputUsdPerMTok * (aud ?? 1)).toFixed(2)}
                      </td>
                      <td className="py-1.5">
                        A${(m.webSearchUsd * (aud ?? 1)).toFixed(2)} / call
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {sec === "users" && (
          <section>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-lg font-medium">Recent users</h2>
              <Link
                to="/admin/users"
                className="text-sm font-medium text-primary underline-offset-2 hover:underline"
              >
                All users
              </Link>
            </div>
            <ul className="mt-2 divide-y divide-border rounded-xl border border-border bg-white">
              {users.length === 0 && (
                <li className="px-3.5 py-4 text-sm text-muted-foreground">No accounts yet.</li>
              )}
              {users.map((u) => (
                <li key={u.id} className="flex flex-col gap-0.5 px-3.5 py-2.5">
                  <Link
                    to="/admin/users/$userId"
                    params={{ userId: u.id }}
                    className="truncate text-sm font-semibold text-foreground underline-offset-2 hover:underline"
                  >
                    {u.email ?? "No email"}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">
                    {formatAdminWhen(u.lastSignInAt)}
                    {u.claudeUsd > 0 ? ` · ${formatAdminMoney(u.claudeUsd, aud)}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="flex h-full flex-col rounded-xl border border-border bg-white px-3.5 py-2.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-display text-2xl font-medium leading-tight">{value}</p>
      <p className="mt-auto pt-0.5 text-[12px] text-muted-foreground">{note}</p>
    </div>
  );
}
