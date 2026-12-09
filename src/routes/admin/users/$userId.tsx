import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { AdminGate, AdminNav } from "@/components/AdminFrame";
import { SiteShell } from "@/components/SiteShell";
import { formatWhen, providersLabel, type ActivityItem, type AdminUser } from "@/lib/admin";

export const Route = createFileRoute("/admin/users/$userId")({
  head: () => ({
    meta: [{ title: "Admin — user" }, { name: "robots", content: "noindex" }],
  }),
  component: UserPage,
});

function UserPage() {
  const { userId } = Route.useParams();
  return (
    <SiteShell>
      <div className="mx-auto max-w-[960px] px-5 py-8 md:px-12">
        <AdminNav />
        <p className="label-xs mt-6">Admin</p>
        <AdminGate>
          <UserBody userId={userId} />
        </AdminGate>
      </div>
    </SiteShell>
  );
}

function UserBody({ userId }: { userId: string }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    import("@/lib/admin.functions")
      .then(({ adminGetUser }) => adminGetUser({ data: { userId } }))
      .then((result) => {
        if (!live) return;
        setUser(result.user);
        setItems(result.items);
      })
      .catch((err: unknown) => {
        if (live) setError(err instanceof Error ? err.message : "Couldn't load that user.");
      });
    return () => {
      live = false;
    };
  }, [userId]);

  if (error) return <p className="mt-6 text-sm text-destructive">{error}</p>;
  if (!user) return <p className="mt-6 text-sm text-muted-foreground">Loading…</p>;

  const stats = [
    ["Projects", String(user.counts.projects)],
    ["Scopes", String(user.counts.scopes)],
    ["AI runs", String(user.counts.aiRuns)],
    ["Usage requests", String(user.counts.usageRequests)],
    ["Credits", String(user.counts.credits)],
  ] as const;

  return (
    <div className="mt-4">
      <p className="text-sm">
        <Link to="/admin" className="text-muted-foreground underline-offset-2 hover:underline">
          All users
        </Link>
      </p>
      <h1 className="mt-2 break-words font-display text-3xl font-medium md:text-4xl">
        {user.email ?? "No email"}
      </h1>
      {user.name && <p className="mt-1 text-sm text-muted-foreground">{user.name}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {user.activeRecently && (
          <span className="inline-flex min-h-8 items-center rounded-full bg-emerald-100 px-2.5 text-xs font-medium text-emerald-950">
            Active
          </span>
        )}
        {user.deletionRequestedAt && (
          <span className="inline-flex min-h-8 items-center rounded-full bg-[#fdecea] px-2.5 text-xs font-medium text-[#7a1f1f]">
            Deletion requested {formatWhen(user.deletionRequestedAt)}
          </span>
        )}
      </div>
      <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Fact label="Signed up" value={formatWhen(user.signedUpAt)} />
        <Fact label="Last sign-in" value={formatWhen(user.lastSignInAt)} />
        <Fact
          label="Last seen"
          value={user.lastSeenAt ? formatWhen(user.lastSeenAt) : "Not recorded yet"}
        />
        <Fact label="Sign-in method" value={providersLabel(user.providers)} />
      </dl>
      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map(([label, value]) => (
          <li key={label} className="rounded-xl border border-border bg-white px-3 py-3">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
          </li>
        ))}
      </ul>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-medium">What they did</h2>
        <Link
          to="/admin/activity"
          search={{ user: user.id }}
          className="inline-flex min-h-11 items-center text-sm font-medium underline-offset-2 hover:underline"
        >
          Open in the activity feed
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Nothing recorded yet.</p>
      ) : (
        <ol className="mt-3 space-y-2">
          {items.map((item) => (
            <li key={item.id} className="rounded-xl border border-border bg-white px-4 py-3">
              <p className="text-sm">{item.summary}</p>
              <p className="mt-1 text-xs text-muted-foreground">{formatWhen(item.at)}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-white px-4 py-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium">{value}</dd>
    </div>
  );
}
