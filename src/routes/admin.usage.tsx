import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";

import { AdminNav } from "@/components/AdminFrame";
import { SignInButton } from "@/components/SignInButton";
import { SiteShell } from "@/components/SiteShell";
import { useAuth } from "@/lib/auth";
import { useIsReviewer } from "@/lib/library/accepted";
import type { UsageRequestRow } from "@/lib/usage-requests.functions";

/**
 * Requests for more usage: only the owner can open it. Approving grants
 * credits, spent once that person's free week runs out. 13 credits is one
 * process end to end.
 */
export const Route = createFileRoute("/admin/usage")({
  head: () => ({
    meta: [{ title: "Usage requests" }, { name: "robots", content: "noindex" }],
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
  const auth = useAuth();
  const owner = useIsReviewer();
  return (
    <SiteShell>
      <div className="mx-auto max-w-[960px] px-5 py-8 md:px-12">
        <AdminNav />
        <p className="label-xs mt-6">Admin</p>
        <h1 className="mt-2 font-display text-3xl font-medium md:text-4xl">Usage requests</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          People who ran out and asked for more. Approving adds credits to their account: 13 is one
          process end to end. Credits only apply once their free week runs out.
        </p>
        {auth.status === "loading" ? null : auth.status !== "signed-in" ? (
          <div className="mt-8 rounded-xl border border-border bg-white p-6">
            <p className="text-sm">Sign in as the site owner to open this page.</p>
            <div className="mt-3">
              <SignInButton />
            </div>
          </div>
        ) : !owner ? (
          <p className="mt-8 rounded-xl border border-border bg-white p-6 text-sm">
            Only the site owner can open this page.
          </p>
        ) : (
          <Requests />
        )}
      </div>
    </SiteShell>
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
      <ul className="mt-4 space-y-3">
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
    <li className="rounded-xl border border-border bg-white p-4">
      <p className="text-sm font-semibold">{row.email ?? "Unknown email"}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {new Date(row.created_at).toLocaleString("en-AU")}
        {row.status !== "pending" &&
          ` · ${row.status}${row.credits ? `, ${row.credits} credits` : ""}`}
      </p>
      <p className="mt-2 whitespace-pre-wrap text-sm">{row.reason}</p>
      {row.status === "pending" && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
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
