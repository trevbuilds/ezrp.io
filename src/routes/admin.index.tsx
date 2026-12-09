import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { formatAdminMoney, formatAdminRateAud, formatAdminWhen } from "@/lib/admin";
import type {
  AdminActivityRow,
  AdminOverviewTotals,
  AdminUserRow,
} from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [{ title: "Admin — EZRP" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminOverview,
});

function AdminOverview() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [userTotal, setUserTotal] = useState(0);
  const [activity, setActivity] = useState<AdminActivityRow[]>([]);
  const [totals, setTotals] = useState<AdminOverviewTotals | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const { listAdminUsers, listAdminActivity, getAdminOverviewTotals } = await import(
          "@/lib/admin.functions"
        );
        const [u, a, t] = await Promise.all([
          listAdminUsers({ data: { limit: 8 } }),
          listAdminActivity({ data: { limit: 10 } }),
          getAdminOverviewTotals(),
        ]);
        if (!live) return;
        setUsers(u.rows);
        setUserTotal(u.total);
        setActivity(a.rows);
        setTotals(t);
      } catch (err) {
        if (live) setError(err instanceof Error ? err.message : "Couldn't load admin data.");
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (error) return <p className="text-sm text-destructive">{error}</p>;

  const signedInWeek = users.filter((u) => {
    if (!u.lastSignInAt) return false;
    return Date.now() - new Date(u.lastSignInAt).getTime() < 7 * 24 * 3600_000;
  }).length;
  const aud = totals?.rates.usdToAud ?? null;

  return (
    <div className="space-y-5">
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Accounts" value={String(userTotal)} note="Signed-up people on the site" />
        <Stat
          label="Claude spend (all)"
          value={formatAdminMoney(totals?.claudeUsdTotal ?? 0, aud)}
          note="API cost in A$, not app credits"
        />
        <Stat
          label="Last 24 hours"
          value={formatAdminMoney(totals?.claudeUsd24h ?? 0, aud)}
          note={`7 days ${formatAdminMoney(totals?.claudeUsd7d ?? 0, aud)}`}
        />
        <Stat
          label="Recent sign-ins"
          value={String(signedInWeek)}
          note="Among the latest eight accounts"
        />
      </div>

      {totals && (
        <section className="rounded-xl border border-border bg-white p-3.5">
          <h2 className="font-display text-lg font-medium">Claude rate table</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            A$ per million tokens (list USD × FX). Override with{" "}
            {totals.rates.envKeys.map((k, i) => (
              <span key={k}>
                {i ? ", " : ""}
                <code className="text-[11px]">{k}</code>
              </span>
            ))}
            .
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-xs">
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
                  <tr key={m.model} className="border-b border-border/60">
                    <td className="py-1.5 pr-3 font-mono text-[11px]">{m.model}</td>
                    <td className="py-1.5 pr-3">
                      {formatAdminRateAud(m.inputUsdPerMTok, aud)}
                    </td>
                    <td className="py-1.5 pr-3">
                      {formatAdminRateAud(m.cacheWriteUsdPerMTok, aud)}
                    </td>
                    <td className="py-1.5 pr-3">
                      {formatAdminRateAud(m.cacheReadUsdPerMTok, aud)}
                    </td>
                    <td className="py-1.5 pr-3">
                      {formatAdminRateAud(m.outputUsdPerMTok, aud)}
                    </td>
                    <td className="py-1.5">
                      {formatAdminRateAud(m.webSearchUsd, aud, " / call")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            FX: ADMIN_USD_TO_AUD = {aud ?? totals.rates.usdToAud} A$ per US$
          </p>
        </section>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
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
              <li
                key={u.id}
                className="flex flex-col gap-1 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <Link
                    to="/admin/users/$userId"
                    params={{ userId: u.id }}
                    className="truncate text-sm font-semibold text-foreground underline-offset-2 hover:underline"
                  >
                    {u.email ?? "No email"}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">
                    {u.displayName || "No display name"}
                    {u.eventCount ? ` · ${u.eventCount} AI events` : ""}
                    {u.claudeUsd > 0 ? ` · ${formatAdminMoney(u.claudeUsd, aud)}` : ""}
                  </p>
                </div>
                <p className="shrink-0 text-xs text-muted-foreground">
                  Last sign-in {formatAdminWhen(u.lastSignInAt)}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-lg font-medium">Latest activity</h2>
            <Link
              to="/admin/activity"
              className="text-sm font-medium text-primary underline-offset-2 hover:underline"
            >
              Full feed
            </Link>
          </div>
          <ul className="mt-2 divide-y divide-border rounded-xl border border-border bg-white">
            {activity.length === 0 && (
              <li className="px-3.5 py-4 text-sm text-muted-foreground">Nothing recorded yet.</li>
            )}
            {activity.map((row) => (
              <li key={row.id} className="px-3.5 py-2.5">
                <p className="text-sm font-semibold">{row.label}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {row.email ?? row.displayName ?? "Unknown"}
                  {" · "}
                  {formatAdminWhen(row.at)}
                  {row.detail ? ` · ${row.detail}` : ""}
                  {row.claude
                    ? ` · ${formatAdminMoney(row.claude.usd, aud)}`
                    : row.source === "usage" && row.cost != null
                      ? ` · ${row.cost} credit`
                      : ""}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-xl border border-border bg-white px-3.5 py-2.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-display text-2xl font-medium">{value}</p>
      <p className="mt-0.5 text-[12px] text-muted-foreground">{note}</p>
    </div>
  );
}
