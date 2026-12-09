import { Link, createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { AdminProjectViewer } from "@/components/AdminProjectViewer";
import { formatAdminWhen } from "@/lib/admin";
import type {
  AdminProjectArtifact,
  AdminUserDetail,
} from "@/lib/admin.functions";
import type { Session } from "@/lib/import/session";

export const Route = createFileRoute("/admin/users/$userId/")({
  head: () => ({
    meta: [{ title: "User — Admin — EZRP" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminUserDetailPage,
});

function AdminUserDetailPage() {
  const { userId } = Route.useParams();
  const [detail, setDetail] = useState<AdminUserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openProjectId, setOpenProjectId] = useState<string | null>(null);
  const [projectData, setProjectData] = useState<Partial<Session> | null>(null);
  const [projectBusy, setProjectBusy] = useState(false);
  const [projectError, setProjectError] = useState<string | null>(null);

  const [grantCredits, setGrantCredits] = useState(26);
  const [bypass, setBypass] = useState(false);
  const [grantBusy, setGrantBusy] = useState(false);
  const [grantMsg, setGrantMsg] = useState<string | null>(null);
  const [grantErr, setGrantErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { getAdminUserDetail } = await import("@/lib/admin.functions");
      const next = await getAdminUserDetail({ data: { userId } });
      setDetail(next);
      const plan = next.balance?.plan ?? next.user.plan ?? "free";
      setBypass(plan !== "free" && plan !== "owner");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load this user.");
      setDetail(null);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleProject = async (project: AdminProjectArtifact) => {
    if (openProjectId === project.id) {
      setOpenProjectId(null);
      setProjectData(null);
      setProjectError(null);
      return;
    }
    setOpenProjectId(project.id);
    setProjectData(null);
    setProjectError(null);
    setProjectBusy(true);
    try {
      const { getAdminSavedProject } = await import("@/lib/admin.functions");
      const row = await getAdminSavedProject({
        data: { userId, projectId: project.id },
      });
      try {
        const parsed = JSON.parse(row.dataJson) as Partial<Session>;
        setProjectData(parsed && typeof parsed === "object" ? parsed : {});
      } catch {
        setProjectError("Project data wasn't valid JSON.");
      }
    } catch (err) {
      setProjectError(err instanceof Error ? err.message : "Couldn't load project data.");
    } finally {
      setProjectBusy(false);
    }
  };

  const applyGrant = async (mode: "credits" | "bypass" | "both") => {
    if (!detail) return;
    setGrantBusy(true);
    setGrantMsg(null);
    setGrantErr(null);
    try {
      const { grantAdminUsage } = await import("@/lib/admin.functions");
      const credits = mode === "bypass" ? 0 : grantCredits;
      const allowanceBypass =
        mode === "credits" ? undefined : bypass;
      const result = await grantAdminUsage({
        data: {
          userId,
          ...(credits > 0 ? { credits } : {}),
          ...(allowanceBypass !== undefined ? { allowanceBypass } : {}),
        },
      });
      setGrantMsg(
        [
          credits > 0 ? `Granted ${credits} credits.` : null,
          allowanceBypass === true
            ? "Weekly allowance bypass is on."
            : allowanceBypass === false
              ? "Weekly allowance bypass is off."
              : null,
          `Balance ${result.balance} · plan ${result.plan}.`,
        ]
          .filter(Boolean)
          .join(" "),
      );
      await load();
    } catch (err) {
      setGrantErr(err instanceof Error ? err.message : "Couldn't update usage.");
    } finally {
      setGrantBusy(false);
    }
  };

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!detail) return <p className="text-sm text-muted-foreground">No user found.</p>;

  const { user, balance, ledger, usageEvents, scopes, projects, requests, usageDaily } = detail;
  const creditSpend = ledger
    .filter((r) => r.charged > 0)
    .reduce((sum, r) => sum + r.charged, 0);
  const creditGrants = ledger
    .filter((r) => r.kind === "grant" || r.charged < 0)
    .reduce((sum, r) => sum + Math.abs(r.charged || r.cost), 0);
  const plan = balance?.plan ?? user.plan ?? "free";
  const isOwnerPlan = plan === "owner";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,420px)] xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,440px)] lg:items-start">
        <div>
          <Link
            to="/admin/users"
            className="text-sm font-medium text-primary underline-offset-2 hover:underline"
          >
            ← All users
          </Link>
          <h2 className="mt-2 font-display text-xl font-medium">{user.email ?? "No email"}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {user.displayName || "No display name"}
            {user.providers.length ? ` · ${user.providers.join(", ")}` : ""}
          </p>
          <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">{user.id}</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Joined" value={formatAdminWhen(user.createdAt)} />
            <Stat label="Last sign-in" value={formatAdminWhen(user.lastSignInAt)} />
            <Stat
              label="Plan / credits"
              value={
                balance
                  ? `${formatPlan(balance.plan)} · ${balance.balance}`
                  : user.plan
                    ? `${formatPlan(user.plan)} · ${user.credits ?? 0}`
                    : "—"
              }
            />
            <Stat
              label="AI events"
              value={String(usageEvents.length)}
              {...(usageEvents.length >= 500 ? { note: "Latest 500 shown" } : {})}
            />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Email confirmed {formatAdminWhen(user.emailConfirmedAt)}
            {user.phone ? ` · Phone ${user.phone}` : ""}
            {user.bannedUntil ? ` · Banned until ${formatAdminWhen(user.bannedUntil)}` : ""}
            {" · "}
            <Link
              to="/admin/activity"
              search={{ user: user.id }}
              className="font-medium text-primary underline-offset-2 hover:underline"
            >
              Activity feed
            </Link>
          </p>
        </div>

        <section className="rounded-xl border border-border bg-white p-3.5">
          <h3 className="font-display text-base font-medium">Grant credits / Allow usage</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Top up credits without a usage request. Optionally bypass the weekly free allowance so
            they can keep generating (hourly burst cap still applies). 13 credits is one process end
            to end.
          </p>
          {isOwnerPlan ? (
            <p className="mt-2.5 text-sm text-muted-foreground">
              This account is on the owner plan — unlimited already; grants are not needed.
            </p>
          ) : (
            <div className="mt-3 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-sm" htmlFor="admin-grant-credits">
                  Credits
                </label>
                <input
                  id="admin-grant-credits"
                  type="number"
                  min={1}
                  max={1000}
                  value={grantCredits}
                  onChange={(e) =>
                    setGrantCredits(Math.max(1, Math.min(1000, Number(e.target.value) || 1)))
                  }
                  className="w-24 rounded-[7px] border border-input px-2 py-1.5 text-sm"
                />
                <button
                  type="button"
                  disabled={grantBusy}
                  onClick={() => void applyGrant("credits")}
                  className="rounded-[7px] bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
                >
                  Grant credits
                </button>
              </div>
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={bypass}
                  onChange={(e) => setBypass(e.target.checked)}
                />
                <span>
                  Bypass weekly free allowance
                  <span className="block text-xs text-muted-foreground">
                    Sets plan to “allowed” (or back to free when unticked). Does not change an owner
                    plan.
                  </span>
                </span>
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={grantBusy}
                  onClick={() => void applyGrant("bypass")}
                  className="rounded-[7px] border border-border px-3 py-1.5 text-sm font-semibold disabled:opacity-60"
                >
                  {bypass ? "Allow usage" : "Remove allowance bypass"}
                </button>
                <button
                  type="button"
                  disabled={grantBusy}
                  onClick={() => void applyGrant("both")}
                  className="rounded-[7px] border border-border px-3 py-1.5 text-sm font-semibold disabled:opacity-60"
                >
                  Grant credits and apply bypass
                </button>
              </div>
            </div>
          )}
          {grantMsg ? <p className="mt-2.5 text-sm text-muted-foreground">{grantMsg}</p> : null}
          {grantErr ? <p className="mt-2.5 text-sm text-destructive">{grantErr}</p> : null}
        </section>
      </div>

      <Section title="Saved projects" count={projects.length} empty="No saved projects.">
        <ul className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => (
            <li
              key={p.id}
              className={`rounded-xl border border-border bg-white p-3.5 ${
                openProjectId === p.id ? "md:col-span-2 xl:col-span-3" : ""
              }`}
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    {p.name || p.organisation || "Untitled project"}
                    {p.archived ? " · archived" : ""}
                    {p.deletedAt ? " · deleted" : ""}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Updated {formatAdminWhen(p.updatedAt)} · Created {formatAdminWhen(p.createdAt)}
                  </p>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {[p.organisation, p.industry, p.vendor, p.role, p.phase]
                      .filter(Boolean)
                      .join(" · ") || "No intake details yet"}
                  </p>
                  {p.description ? (
                    <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
                  ) : null}
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Outline {p.outlineStatus ?? "—"} · Maps {p.mapsDone}/{p.mapCount} · Scope{" "}
                    {p.scopeStatus ?? "—"} · Gotchas {p.gotchasStatus ?? "—"} · Plan{" "}
                    {p.planStatus ?? "—"} · Connects {p.connectsStatus ?? "—"} · Benefits{" "}
                    {p.benefitsStatus ?? "—"}
                    {p.blueprintCount ? ` · ${p.blueprintCount} blueprint` : ""}
                    {p.hasLessons ? " · lessons" : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Link
                    to="/admin/users/$userId/projects/$projectId"
                    params={{ userId, projectId: p.id }}
                    className="rounded-[7px] bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground"
                  >
                    Open project
                  </Link>
                  <button
                    type="button"
                    onClick={() => void toggleProject(p)}
                    className="rounded-[7px] border border-border px-3 py-1.5 text-sm font-semibold"
                  >
                    {openProjectId === p.id ? "Hide preview" : "Quick preview"}
                  </button>
                </div>
              </div>
              {openProjectId === p.id && (
                <div className="mt-2.5 border-t border-border pt-2.5">
                  {projectBusy && (
                    <p className="text-sm text-muted-foreground">Loading project…</p>
                  )}
                  {projectError && <p className="text-sm text-destructive">{projectError}</p>}
                  {projectData && (
                    <AdminProjectViewer data={projectData} name={p.name} />
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Saved scopes" count={scopes.length} empty="No saved scopes.">
        <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {scopes.map((s) => (
            <li key={s.id} className="rounded-xl border border-border bg-white p-3.5">
              <p className="text-sm font-semibold">{s.name || "Unnamed scope"}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Updated {formatAdminWhen(s.updatedAt)} · {s.picks.length} pick
                {s.picks.length === 1 ? "" : "s"}
              </p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {s.pickTitles.map((title, i) => (
                  <li
                    key={`${s.id}-${s.picks[i]}`}
                    className="rounded-md border border-border bg-[oklch(0.98_0.005_250)] px-2 py-0.5 text-[11px]"
                    title={s.picks[i]}
                  >
                    {title}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section
          title="Usage events"
          count={usageEvents.length}
          empty="No AI usage events."
          {...(creditSpend
            ? {
                note: `${creditSpend} credits charged on the ledger · ${creditGrants} granted`,
              }
            : {})}
        >
          <ul className="divide-y divide-border rounded-xl border border-border bg-white">
            {usageEvents.map((e) => (
              <li
                key={e.id}
                className="flex flex-col gap-0.5 px-3.5 py-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{e.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {e.kind}
                    {e.cost ? ` · ${e.cost} credit` : ""}
                  </p>
                </div>
                <time className="shrink-0 text-xs text-muted-foreground" dateTime={e.at}>
                  {formatAdminWhen(e.at)}
                </time>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Credit ledger" count={ledger.length} empty="No credit ledger rows.">
          <ul className="divide-y divide-border rounded-xl border border-border bg-white">
            {ledger.map((row) => (
              <li
                key={row.id}
                className="flex flex-col gap-0.5 px-3.5 py-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{row.kind}</p>
                  <p className="text-xs text-muted-foreground">
                    Cost {row.cost} · Charged {row.charged}
                    {row.balanceAfter != null ? ` · Balance after ${row.balanceAfter}` : ""}
                  </p>
                </div>
                <time className="shrink-0 text-xs text-muted-foreground" dateTime={row.createdAt}>
                  {formatAdminWhen(row.createdAt)}
                </time>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <Section title="Usage requests" count={requests.length} empty="No usage requests.">
        <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {requests.map((r) => (
            <li key={r.id} className="rounded-xl border border-border bg-white p-3.5">
              <p className="text-sm font-semibold capitalize">{r.status}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {formatAdminWhen(r.createdAt)}
                {r.decidedAt ? ` · Decided ${formatAdminWhen(r.decidedAt)}` : ""}
                {r.credits != null ? ` · ${r.credits} credits` : ""}
              </p>
              <p className="mt-1.5 whitespace-pre-wrap text-sm">{r.reason}</p>
            </li>
          ))}
        </ul>
      </Section>

      {usageDaily.length > 0 && (
        <Section
          title="Legacy daily usage"
          count={usageDaily.length}
          empty="None."
          note="Older daily counters; newer spend lives in usage events."
        >
          <ul className="divide-y divide-border rounded-xl border border-border bg-white">
            {usageDaily.map((d) => (
              <li key={d.day} className="flex items-center justify-between px-3.5 py-2 text-sm">
                <span>{d.day}</span>
                <span className="text-muted-foreground">{d.used} used</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}

function formatPlan(plan: string): string {
  if (plan === "allowed") return "allowed (bypass)";
  return plan;
}

function Stat({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-white px-3 py-2.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-semibold">{value}</p>
      {note ? <p className="mt-0.5 text-[11px] text-muted-foreground">{note}</p> : null}
    </div>
  );
}

function Section({
  title,
  count,
  empty,
  note,
  children,
}: {
  title: string;
  count: number;
  empty: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-base font-medium">{title}</h3>
        <p className="text-xs text-muted-foreground">
          {count} item{count === 1 ? "" : "s"}
          {note ? ` · ${note}` : ""}
        </p>
      </div>
      <div className="mt-2">
        {count === 0 ? <p className="text-sm text-muted-foreground">{empty}</p> : children}
      </div>
    </section>
  );
}
