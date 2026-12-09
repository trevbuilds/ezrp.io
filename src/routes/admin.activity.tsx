import { Link, createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";

import { formatAdminMoney, formatAdminTokens, formatAdminWhen } from "@/lib/admin";
import type { AdminActivityRow } from "@/lib/admin.functions";

const KINDS = [
  { id: "", label: "All" },
  { id: "sign_in", label: "Sign-in" },
  { id: "map", label: "Map" },
  { id: "outline", label: "Outline" },
  { id: "scope", label: "Scope" },
  { id: "plan", label: "Plan" },
  { id: "gotchas", label: "Gotchas" },
  { id: "chat", label: "Chat" },
  { id: "read-file", label: "Files" },
] as const;

export const Route = createFileRoute("/admin/activity")({
  head: () => ({
    meta: [{ title: "Activity — Admin — EZRP" }, { name: "robots", content: "noindex" }],
  }),
  validateSearch: (
    search: Record<string, unknown>,
  ): { user?: string; kind?: string; q?: string } => {
    const out: { user?: string; kind?: string; q?: string } = {};
    if (typeof search["user"] === "string" && search["user"]) out.user = search["user"];
    if (typeof search["kind"] === "string" && search["kind"]) out.kind = search["kind"];
    if (typeof search["q"] === "string" && search["q"]) out.q = search["q"];
    return out;
  },
  component: AdminActivityPage,
});

function AdminActivityPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [rows, setRows] = useState<AdminActivityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [qDraft, setQDraft] = useState(search.q ?? "");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { listAdminActivity } = await import("@/lib/admin.functions");
      // sign_in / saved work are synthetic; AI kinds hit usage_events.
      const kind =
        search.kind && search.kind !== "sign_in" ? search.kind : undefined;
      const res = await listAdminActivity({
        data: {
          userId: search.user || undefined,
          kind,
          q: search.q || undefined,
          limit: 250,
        },
      });
      let next = res.rows;
      if (search.kind === "sign_in") next = next.filter((r) => r.source === "sign-in");
      setRows(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load activity.");
    } finally {
      setLoading(false);
    }
  }, [search.user, search.kind, search.q]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setQDraft(search.q ?? "");
  }, [search.q]);

  const setFilters = (patch: Partial<{ user?: string; kind?: string; q?: string }>) => {
    const nextUser = "user" in patch ? patch.user || undefined : search.user;
    const nextKind = "kind" in patch ? patch.kind || undefined : search.kind;
    const nextQ = "q" in patch ? patch.q || undefined : search.q;
    void navigate({
      search: {
        ...(nextUser ? { user: nextUser } : {}),
        ...(nextKind ? { kind: nextKind } : {}),
        ...(nextQ ? { q: nextQ } : {}),
      },
      replace: true,
    });
  };

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-medium">Activity</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Generations, app-attributed Claude API dollars (not full org Console
            spend), saved work, and last sign-in. Filter by person or kind.
          </p>
        </div>
        <form
          className="flex w-full gap-2 sm:w-auto"
          onSubmit={(e) => {
            e.preventDefault();
            setFilters({ q: qDraft.trim() });
          }}
        >
          <label className="block min-w-0 flex-1 sm:w-64">
            <span className="sr-only">Search activity</span>
            <input
              type="search"
              value={qDraft}
              onChange={(e) => setQDraft(e.target.value)}
              placeholder="Search email, label…"
              className="w-full rounded-[7px] border border-input bg-white px-3 py-2 text-sm"
            />
          </label>
          <button
            type="submit"
            className="rounded-[7px] border border-border bg-white px-3 py-2 text-sm font-semibold"
          >
            Search
          </button>
        </form>
      </div>

      {search.user && (
        <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">Filtered to one user.</span>
          <Link
            to="/admin/users/$userId"
            params={{ userId: search.user }}
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            Open their detail
          </Link>
          <Link
            to="/admin/activity"
            search={{
              ...(search.kind ? { kind: search.kind } : {}),
              ...(search.q ? { q: search.q } : {}),
            }}
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            Clear person filter
          </Link>
        </p>
      )}

      <div className="mt-4 -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {KINDS.map((k) => (
          <button
            key={k.id || "all"}
            type="button"
            onClick={() => setFilters({ kind: k.id })}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium ${
              (search.kind ?? "") === k.id
                ? "border-[oklch(0.19_0.055_265)] bg-[oklch(0.19_0.055_265)] text-white"
                : "border-border bg-white"
            }`}
          >
            {k.label}
          </button>
        ))}
      </div>

      {loading && <p className="mt-4 text-sm text-muted-foreground">Loading…</p>}
      {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
      {!loading && !rows.length && !error && (
        <p className="mt-4 text-sm text-muted-foreground">Nothing matches these filters.</p>
      )}

      <ul className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((row) => (
          <li key={row.id} className="rounded-xl border border-border bg-white px-3.5 py-2.5">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold">{row.label}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {row.email ?? row.displayName ?? "Unknown"}
                  {row.detail ? ` · ${row.detail}` : ""}
                  {row.cost != null && row.cost > 0 ? ` · ${row.cost} credit` : ""}
                  {row.claude ? ` · ${formatAdminMoney(row.claude.usd, null)}` : ""}
                </p>
                {row.claude && (row.claude.inputTokens != null || row.claude.outputTokens != null) && (
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {formatAdminTokens(row.claude.inputTokens)} in ·{" "}
                    {formatAdminTokens(row.claude.outputTokens)} out
                    {row.claude.model ? ` · ${row.claude.model}` : ""}
                    {row.claude.source === "recorded" ? " · from recorded $" : " · tokens × rates"}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <time className="text-xs text-muted-foreground" dateTime={row.at}>
                  {formatAdminWhen(row.at)}
                </time>
                {row.userId && row.artefact?.projectId && (
                  <Link
                    to="/admin/users/$userId/projects/$projectId"
                    params={{ userId: row.userId, projectId: row.artefact.projectId }}
                    search={row.artefact.processId ? { map: row.artefact.processId } : {}}
                    className="text-xs font-medium text-primary underline-offset-2 hover:underline"
                  >
                    Open map
                  </Link>
                )}
                {row.userId && (
                  <>
                    <Link
                      to="/admin/users/$userId"
                      params={{ userId: row.userId }}
                      className="text-xs font-medium text-primary underline-offset-2 hover:underline"
                    >
                      Profile
                    </Link>
                    <Link
                      to="/admin/activity"
                      search={{ user: row.userId }}
                      className="text-xs font-medium text-primary underline-offset-2 hover:underline"
                    >
                      Their feed
                    </Link>
                  </>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
