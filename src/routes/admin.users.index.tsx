import { Link, createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";

import { formatAdminMoney, formatAdminWhen } from "@/lib/admin";
import type { AdminUserRow } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/users/")({
  head: () => ({
    meta: [{ title: "Users — Admin — EZRP" }, { name: "robots", content: "noindex" }],
  }),
  validateSearch: (search: Record<string, unknown>): { q?: string } => {
    const q = typeof search["q"] === "string" && search["q"] ? search["q"] : undefined;
    return q ? { q } : {};
  },
  component: AdminUsersPage,
});

function AdminUsersPage() {
  const { q: initialQ } = Route.useSearch();
  const [q, setQ] = useState(initialQ ?? "");
  const [rows, setRows] = useState<AdminUserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (query: string) => {
    setLoading(true);
    setError(null);
    try {
      const { listAdminUsers } = await import("@/lib/admin.functions");
      const res = await listAdminUsers({ data: { q: query || undefined, limit: 300 } });
      setRows(res.rows);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(q);
  }, [q, load]);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-medium">Users</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Everyone with an account. Filter by email or name; open one person to see everything they
            have saved and done.
          </p>
        </div>
        <label className="block w-full sm:w-72">
          <span className="sr-only">Search users</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search email or name"
            className="w-full rounded-[7px] border border-input bg-white px-3 py-2 text-sm"
          />
        </label>
      </div>

      {loading && <p className="mt-4 text-sm text-muted-foreground">Loading…</p>}
      {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
      {!loading && !error && (
        <p className="mt-3 text-xs text-muted-foreground">
          {total} account{total === 1 ? "" : "s"}
          {q ? ` matching “${q}”` : ""}
        </p>
      )}

      <ul className="mt-3 grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
        {!loading &&
          rows.map((u) => (
            <li key={u.id} className="rounded-xl border border-border bg-white p-3.5">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{u.email ?? "No email"}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {u.displayName || "No display name"}
                    {u.providers.length ? ` · ${u.providers.join(", ")}` : ""}
                    {u.plan ? ` · ${u.plan}` : ""}
                    {typeof u.credits === "number" ? ` · ${u.credits} credits` : ""}
                  </p>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Joined {formatAdminWhen(u.createdAt)} · Last sign-in{" "}
                    {formatAdminWhen(u.lastSignInAt)} · {u.eventCount} AI event
                    {u.eventCount === 1 ? "" : "s"}
                    {u.claudeUsd > 0 ? ` · Claude ${formatAdminMoney(u.claudeUsd, null)}` : ""}
                  </p>
                </div>
                <Link
                  to="/admin/users/$userId"
                  params={{ userId: u.id }}
                  className="shrink-0 rounded-[7px] border border-border px-3 py-1.5 text-sm font-semibold"
                >
                  Open
                </Link>
              </div>
            </li>
          ))}
      </ul>
      {!loading && !rows.length && !error && (
        <p className="mt-4 text-sm text-muted-foreground">No users match.</p>
      )}
    </div>
  );
}
