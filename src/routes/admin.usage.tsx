import { Link, createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";

import type { UsageRequestRow } from "@/lib/usage-requests.functions";

/**
 * Requests for more usage: only the owner can open it. Approving grants
 * credits, spent once that person's free week runs out. 13 credits is one
 * process end to end. Shell and gate live in the /admin layout.
 */
export const Route = createFileRoute("/admin/usage")({
  head: () => ({
    meta: [{ title: "Usage requests — Admin — EZRP" }, { name: "robots", content: "noindex" }],
  }),
  component: UsagePage,
});

type Status = UsageRequestRow["status"];
const TABS: { id: Status; label: string }[] = [
  { id: "pending", label: "Waiting" },
  { id: "approved", label: "Approved" },
  { id: "declined", label: "Declined" },
];

function UsagePage() {
  return (
    <div>
      <h2 className="font-display text-xl font-medium">Usage requests</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        People who ran out and asked for more. Approving adds credits to their account: 13 is one
        process end to end. Credits only apply once their free week runs out.
      </p>
      <Requests />
    </div>
  );
}

function Requests() {
  const [status, setStatus] = useState<Status>("pending");
  const [rows, setRows] = useState<UsageRequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (st: Status) => {
    setLoading(true);
    setError(null);
    try {
      const { listUsageRequests } = await import("@/lib/usage-requests.functions");
      setRows((await listUsageRequests({ data: { status: st } })).rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(status);
  }, [status, load]);

  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setStatus(t.id)}
            className={`rounded-full border px-3 py-1.5 text-sm font-medium ${
              status === t.id
                ? "border-[oklch(0.19_0.055_265)] bg-[oklch(0.19_0.055_265)] text-white"
                : "border-border bg-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {loading && <p className="mt-4 text-sm text-muted-foreground">Loading…</p>}
      {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
      {!loading && !rows.length && (
        <p className="mt-4 text-sm text-muted-foreground">
          {status === "pending" ? "Nothing waiting." : "None yet."}
        </p>
      )}
      <ul className="mt-3 grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((r) => (
          <RequestCard key={r.id} row={r} onDone={() => load(status)} />
        ))}
      </ul>
    </div>
  );
}

function RequestCard({ row, onDone }: { row: UsageRequestRow; onDone: () => void }) {
  const [credits, setCredits] = useState(26);
  const [busy, setBusy] = useState(false);
  const decide = async (approve: boolean) => {
    setBusy(true);
    try {
      const { decideUsageRequest } = await import("@/lib/usage-requests.functions");
      await decideUsageRequest({ data: { id: row.id, approve, credits } });
      onDone();
    } finally {
      setBusy(false);
    }
  };
  return (
    <li className="rounded-xl border border-border bg-white p-3.5">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <p className="text-sm font-semibold">{row.email ?? "Unknown email"}</p>
        <Link
          to="/admin/users/$userId"
          params={{ userId: row.user_id }}
          className="shrink-0 text-xs font-medium text-primary underline-offset-2 hover:underline"
        >
          Open user
        </Link>
      </div>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {new Date(row.created_at).toLocaleString("en-AU")}
        {row.status !== "pending" &&
          ` · ${row.status}${row.credits ? `, ${row.credits} credits` : ""}`}
      </p>
      <p className="mt-1.5 whitespace-pre-wrap text-sm">{row.reason}</p>
      {row.status === "pending" && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <label className="text-sm" htmlFor={`credits-${row.id}`}>
            Credits
          </label>
          <input
            id={`credits-${row.id}`}
            type="number"
            min={1}
            max={1000}
            value={credits}
            onChange={(e) => setCredits(Math.max(1, Math.min(1000, Number(e.target.value) || 1)))}
            className="w-20 rounded-[7px] border border-input px-2 py-1.5 text-sm"
          />
          <button
            disabled={busy}
            onClick={() => decide(true)}
            className="rounded-[7px] bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            Approve
          </button>
          <button
            disabled={busy}
            onClick={() => decide(false)}
            className="rounded-[7px] border border-border px-3 py-1.5 text-sm font-semibold disabled:opacity-60"
          >
            Decline
          </button>
        </div>
      )}
    </li>
  );
}
