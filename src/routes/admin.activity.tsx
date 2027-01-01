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
  { id: "org", label: "Org" },
  { id: "connects", label: "Connects" },
  { id: "registers", label: "Data and reports" },
  { id: "tests", label: "Test scenarios" },
  { id: "blueprint", label: "Blueprint" },
  { id: "future", label: "Future state map" },
  { id: "paper", label: "Programme document" },
  { id: "benefits", label: "Benefits" },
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
      const kind = search.kind && search.kind !== "sign_in" ? search.kind : undefined;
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

  const setFilters = useCallback(
    (patch: { user?: string | null; kind?: string | null; q?: string | null }) => {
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
    },
    [navigate, search.user, search.kind, search.q],
  );

  // Live search: debounce URL updates so typing filters without a Submit click.
  useEffect(() => {
    const trimmed = qDraft.trim();
    const current = search.q ?? "";
    if (trimmed === current) return;
    const t = window.setTimeout(() => {
      setFilters({ q: trimmed || null });
    }, 280);
    return () => window.clearTimeout(t);
  }, [qDraft, search.q, setFilters]);

  const person = (row: AdminActivityRow) =>
    row.email ?? row.displayName ?? (row.userId ? row.userId.slice(0, 8) : "Unknown");

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-medium">Activity</h2>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Generations, app-attributed Claude spend, saved work, and sign-ins. Search by person,
            kind, or free text.
          </p>
        </div>
        <label className="block w-full sm:w-80">
          <span className="sr-only">Search activity</span>
          <input
            type="search"
            value={qDraft}
            onChange={(e) => setQDraft(e.target.value)}
            placeholder="Person, kind, or text…"
            className="w-full rounded-[7px] border border-input bg-white px-3 py-2 text-sm"
            autoComplete="off"
          />
        </label>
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
          <button
            type="button"
            onClick={() => setFilters({ user: null })}
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            Clear person filter
          </button>
        </p>
      )}

      <div
        role="tablist"
        aria-label="Activity kind"
        className="mt-4 flex gap-0 overflow-x-auto border-b border-border"
      >
        {KINDS.map((k) => {
          const active = (search.kind ?? "") === k.id;
          return (
            <button
              key={k.id || "all"}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilters({ kind: k.id || null })}
              className={`shrink-0 border-b-2 px-3 py-2 text-sm transition-colors ${
                active
                  ? "border-[oklch(0.19_0.03_165)] font-semibold text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {k.label}
            </button>
          );
        })}
      </div>

      {!loading && !error && (
        <p className="mt-3 text-xs text-muted-foreground">
          {rows.length} event{rows.length === 1 ? "" : "s"}
          {search.q ? ` matching “${search.q}”` : ""}
          {search.kind ? ` · ${KINDS.find((k) => k.id === search.kind)?.label ?? search.kind}` : ""}
        </p>
      )}

      {loading && <p className="mt-4 text-sm text-muted-foreground">Loading…</p>}
      {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
      {!loading && !rows.length && !error && (
        <p className="mt-4 text-sm text-muted-foreground">Nothing matches these filters.</p>
      )}

      {!loading && rows.length > 0 && (
        <div className="mt-2 overflow-x-auto rounded-xl border border-border bg-white">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="whitespace-nowrap px-3.5 py-2.5 font-medium">When</th>
                <th className="px-3.5 py-2.5 font-medium">Person</th>
                <th className="px-3.5 py-2.5 font-medium">Action</th>
                <th className="px-3.5 py-2.5 font-medium">Kind</th>
                <th className="px-3.5 py-2.5 font-medium">Detail</th>
                <th className="px-3.5 py-2.5 font-medium">Spend</th>
                <th className="px-3.5 py-2.5 font-medium">
                  <span className="sr-only">Links</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-border/70 last:border-b-0 hover:bg-[oklch(0.985_0.002_165)]"
                >
                  <td className="whitespace-nowrap px-3.5 py-2 align-top text-xs text-muted-foreground">
                    <time dateTime={row.at}>{formatAdminWhen(row.at)}</time>
                  </td>
                  <td className="max-w-[12rem] px-3.5 py-2 align-top">
                    {row.userId ? (
                      <Link
                        to="/admin/users/$userId"
                        params={{ userId: row.userId }}
                        className="block truncate font-medium underline-offset-2 hover:underline"
                        title={person(row)}
                      >
                        {person(row)}
                      </Link>
                    ) : (
                      <span className="block truncate text-muted-foreground">{person(row)}</span>
                    )}
                    {row.displayName && row.email && row.displayName !== row.email ? (
                      <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                        {row.displayName}
                      </span>
                    ) : null}
                  </td>
                  <td className="max-w-[16rem] px-3.5 py-2 align-top">
                    <span className="font-medium leading-snug">{row.label}</span>
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2 align-top font-mono text-[11px] text-muted-foreground">
                    {row.kind}
                  </td>
                  <td className="max-w-[14rem] px-3.5 py-2 align-top text-xs text-muted-foreground">
                    <span className="line-clamp-2">
                      {row.detail ?? (row.artefact?.projectName ? row.artefact.projectName : "—")}
                    </span>
                    {row.claude &&
                      (row.claude.inputTokens != null || row.claude.outputTokens != null) && (
                        <span className="mt-0.5 block text-[11px]">
                          {formatAdminTokens(row.claude.inputTokens)} in ·{" "}
                          {formatAdminTokens(row.claude.outputTokens)} out
                          {row.claude.model ? ` · ${row.claude.model}` : ""}
                        </span>
                      )}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2 align-top text-xs text-muted-foreground">
                    {row.claude ? (
                      <span
                        title={row.claude.source === "recorded" ? "Recorded $" : "Tokens × rates"}
                      >
                        {formatAdminMoney(row.claude.usd, null)}
                      </span>
                    ) : row.cost != null && row.cost > 0 ? (
                      <span>{row.cost} credit</span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2 align-top text-xs">
                    <div className="flex flex-col items-start gap-1">
                      {row.userId && row.artefact?.projectId && (
                        <Link
                          to="/admin/users/$userId/projects/$projectId"
                          params={{ userId: row.userId, projectId: row.artefact.projectId }}
                          search={row.artefact.processId ? { map: row.artefact.processId } : {}}
                          className="font-medium text-primary underline-offset-2 hover:underline"
                        >
                          Open map
                        </Link>
                      )}
                      {row.userId && (
                        <Link
                          to="/admin/activity"
                          search={{
                            user: row.userId,
                            ...(search.kind ? { kind: search.kind } : {}),
                            ...(search.q ? { q: search.q } : {}),
                          }}
                          className="font-medium text-primary underline-offset-2 hover:underline"
                        >
                          Their feed
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
