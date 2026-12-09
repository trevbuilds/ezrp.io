import { Link, createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type ReactNode } from "react";

import {
  formatAdminMoney,
  formatAdminTokens,
  formatAdminWhen,
} from "@/lib/admin";
import type {
  AdminClaudeCost,
  AdminProjectArtifact,
  AdminUserDetail,
} from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/users/$userId")({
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
  const [projectJson, setProjectJson] = useState<string | null>(null);
  const [projectBusy, setProjectBusy] = useState(false);
  const [projectError, setProjectError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { getAdminUserDetail } = await import("@/lib/admin.functions");
      setDetail(await getAdminUserDetail({ data: { userId } }));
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
      setProjectJson(null);
      setProjectError(null);
      return;
    }
    setOpenProjectId(project.id);
    setProjectJson(null);
    setProjectError(null);
    setProjectBusy(true);
    try {
      const { getAdminSavedProject } = await import("@/lib/admin.functions");
      const row = await getAdminSavedProject({
        data: { userId, projectId: project.id },
      });
      try {
        setProjectJson(JSON.stringify(JSON.parse(row.dataJson), null, 2));
      } catch {
        setProjectJson(row.dataJson);
      }
    } catch (err) {
      setProjectError(err instanceof Error ? err.message : "Couldn't load project data.");
    } finally {
      setProjectBusy(false);
    }
  };

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!detail) return <p className="text-sm text-muted-foreground">No user found.</p>;

  const {
    user,
    balance,
    ledger,
    usageEvents,
    claudeSpend,
    claudeUsdTotal,
    rates,
    scopes,
    projects,
    requests,
    usageDaily,
  } = detail;
  const creditSpend = ledger
    .filter((r) => r.charged > 0)
    .reduce((sum, r) => sum + r.charged, 0);
  const creditGrants = ledger
    .filter((r) => r.kind === "grant" || r.charged < 0)
    .reduce((sum, r) => sum + Math.abs(r.charged || r.cost), 0);
  const aud = rates.usdToAud;

  return (
    <div className="space-y-8">
      <div>
        <Link
          to="/admin/users"
          className="text-sm font-medium text-primary underline-offset-2 hover:underline"
        >
          ← All users
        </Link>
        <h2 className="mt-3 font-display text-xl font-medium">{user.email ?? "No email"}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {user.displayName || "No display name"}
          {user.providers.length ? ` · ${user.providers.join(", ")}` : ""}
        </p>
        <p className="mt-2 font-mono text-[11px] text-muted-foreground">{user.id}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Joined" value={formatAdminWhen(user.createdAt)} />
          <Stat label="Last sign-in" value={formatAdminWhen(user.lastSignInAt)} />
          <Stat
            label="Plan / credits"
            value={
              balance
                ? `${balance.plan} · ${balance.balance}`
                : user.plan
                  ? `${user.plan} · ${user.credits ?? 0}`
                  : "—"
            }
          />
          <Stat
            label="Claude API spend"
            value={formatAdminMoney(claudeUsdTotal, aud)}
            note={`${claudeSpend.length} billed call${claudeSpend.length === 1 ? "" : "s"}`}
          />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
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

      <Section
        title="Saved projects"
        count={projects.length}
        empty="No saved projects."
      >
        <ul className="space-y-3">
          {projects.map((p) => (
            <li key={p.id} className="rounded-xl border border-border bg-white p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    {p.name || p.organisation || "Untitled project"}
                    {p.archived ? " · archived" : ""}
                    {p.deletedAt ? " · deleted" : ""}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Updated {formatAdminWhen(p.updatedAt)} · Created{" "}
                    {formatAdminWhen(p.createdAt)}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {[p.organisation, p.industry, p.vendor, p.role, p.phase]
                      .filter(Boolean)
                      .join(" · ") || "No intake details yet"}
                  </p>
                  {p.description ? (
                    <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
                  ) : null}
                  <p className="mt-2 text-xs text-muted-foreground">
                    Outline {p.outlineStatus ?? "—"} · Maps {p.mapsDone}/{p.mapCount} · Scope{" "}
                    {p.scopeStatus ?? "—"} · Gotchas {p.gotchasStatus ?? "—"} · Plan{" "}
                    {p.planStatus ?? "—"} · Connects {p.connectsStatus ?? "—"} · Benefits{" "}
                    {p.benefitsStatus ?? "—"}
                    {p.blueprintCount ? ` · ${p.blueprintCount} blueprint` : ""}
                    {p.hasLessons ? " · lessons" : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void toggleProject(p)}
                  className="shrink-0 rounded-[7px] border border-border px-3 py-1.5 text-sm font-semibold"
                >
                  {openProjectId === p.id ? "Hide data" : "View data"}
                </button>
              </div>
              {openProjectId === p.id && (
                <div className="mt-3">
                  {projectBusy && (
                    <p className="text-sm text-muted-foreground">Loading project JSON…</p>
                  )}
                  {projectError && <p className="text-sm text-destructive">{projectError}</p>}
                  {projectJson && (
                    <pre className="max-h-[28rem] overflow-auto rounded-lg bg-[oklch(0.97_0.01_250)] p-3 text-[11px] leading-relaxed">
                      {projectJson}
                    </pre>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Saved scopes" count={scopes.length} empty="No saved scopes.">
        <ul className="space-y-3">
          {scopes.map((s) => (
            <li key={s.id} className="rounded-xl border border-border bg-white p-4">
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

      <Section
        title="Claude API spend"
        count={claudeSpend.length}
        empty="No Claude dollar spend recorded for this person yet."
        note={`Total ${formatAdminMoney(claudeUsdTotal, aud)} · older rows without tokens use recorded milli-$`}
      >
        <ul className="divide-y divide-border rounded-xl border border-border bg-white">
          {claudeSpend.map((e) => (
            <li
              key={e.id}
              className="flex flex-col gap-0.5 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold">{e.label}</p>
                <p className="text-xs text-muted-foreground">
                  {e.kind} · {formatAdminMoney(e.claude.usd, aud)}
                  {e.claude.source === "tokens" ? " · tokens × rates" : " · recorded $"}
                </p>
                <ClaudeTokenLine claude={e.claude} />
              </div>
              <time className="shrink-0 text-xs text-muted-foreground" dateTime={e.at}>
                {formatAdminWhen(e.at)}
              </time>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        title="Usage events (app credits)"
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
              className="flex flex-col gap-0.5 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold">{e.label}</p>
                <p className="text-xs text-muted-foreground">
                  {e.kind}
                  {e.cost ? ` · ${e.cost} credit` : ""}
                  {e.claude ? ` · ${formatAdminMoney(e.claude.usd, aud)}` : ""}
                </p>
                {e.claude ? <ClaudeTokenLine claude={e.claude} /> : null}
              </div>
              <time className="shrink-0 text-xs text-muted-foreground" dateTime={e.at}>
                {formatAdminWhen(e.at)}
              </time>
            </li>
          ))}
        </ul>
      </Section>

      <section className="rounded-xl border border-border bg-white p-4">
        <h3 className="font-display text-lg font-medium">Claude rate table</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          USD per million tokens. Configure with{" "}
          {rates.envKeys.map((k, i) => (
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
              {rates.models.map((m) => (
                <tr key={m.model} className="border-b border-border/60">
                  <td className="py-1.5 pr-3 font-mono text-[11px]">{m.model}</td>
                  <td className="py-1.5 pr-3">{m.inputUsdPerMTok}</td>
                  <td className="py-1.5 pr-3">{m.cacheWriteUsdPerMTok}</td>
                  <td className="py-1.5 pr-3">{m.cacheReadUsdPerMTok}</td>
                  <td className="py-1.5 pr-3">{m.outputUsdPerMTok}</td>
                  <td className="py-1.5">US${m.webSearchUsd.toFixed(2)} / call</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Section title="Credit ledger" count={ledger.length} empty="No credit ledger rows.">
        <ul className="divide-y divide-border rounded-xl border border-border bg-white">
          {ledger.map((row) => (
            <li
              key={row.id}
              className="flex flex-col gap-0.5 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between"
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

      <Section title="Usage requests" count={requests.length} empty="No usage requests.">
        <ul className="space-y-3">
          {requests.map((r) => (
            <li key={r.id} className="rounded-xl border border-border bg-white p-4">
              <p className="text-sm font-semibold capitalize">{r.status}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {formatAdminWhen(r.createdAt)}
                {r.decidedAt ? ` · Decided ${formatAdminWhen(r.decidedAt)}` : ""}
                {r.credits != null ? ` · ${r.credits} credits` : ""}
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm">{r.reason}</p>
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
              <li
                key={d.day}
                className="flex items-center justify-between px-4 py-2.5 text-sm"
              >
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

function ClaudeTokenLine({ claude }: { claude: AdminClaudeCost }) {
  if (claude.inputTokens == null && claude.outputTokens == null) return null;
  return (
    <p className="text-[11px] text-muted-foreground">
      {formatAdminTokens(claude.inputTokens)} in · {formatAdminTokens(claude.outputTokens)} out
      {claude.model ? ` · ${claude.model}` : ""}
    </p>
  );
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
    <div className="rounded-xl border border-border bg-white px-4 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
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
        <h3 className="font-display text-lg font-medium">{title}</h3>
        <p className="text-xs text-muted-foreground">
          {count} item{count === 1 ? "" : "s"}
          {note ? ` · ${note}` : ""}
        </p>
      </div>
      <div className="mt-3">
        {count === 0 ? <p className="text-sm text-muted-foreground">{empty}</p> : children}
      </div>
    </section>
  );
}
