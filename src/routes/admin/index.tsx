import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { AdminGate, AdminNav, AdminNote } from "@/components/AdminFrame";
import { SiteShell } from "@/components/SiteShell";
import { formatWhen, matchesUserQuery, providersLabel, type AdminUser } from "@/lib/admin";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [{ title: "Admin — users" }, { name: "robots", content: "noindex" }],
  }),
  component: UsersPage,
});

function UsersPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-[1100px] px-5 py-8 md:px-12">
        <AdminNav />
        <p className="label-xs mt-6">Admin</p>
        <h1 className="mt-2 font-display text-3xl font-medium md:text-4xl">Users</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Everyone who has signed in. Active means they were seen in the last 15 minutes. Counts are
          projects, scopes, AI runs and requests for more usage.
        </p>
        <AdminGate>
          <UsersBody />
        </AdminGate>
      </div>
    </SiteShell>
  );
}

function UsersBody() {
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [presenceReady, setPresenceReady] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let live = true;
    import("@/lib/admin.functions")
      .then(({ adminListUsers }) => adminListUsers())
      .then((result) => {
        if (!live) return;
        setUsers(result.users);
        setPresenceReady(result.presenceReady);
      })
      .catch((err: unknown) => {
        if (live) setError(err instanceof Error ? err.message : "Couldn't load users.");
      });
    return () => {
      live = false;
    };
  }, []);

  if (error) return <p className="mt-6 text-sm text-destructive">{error}</p>;
  if (!users) return <p className="mt-6 text-sm text-muted-foreground">Loading…</p>;

  const shown = users.filter((user) => matchesUserQuery(user, query));
  const active = users.filter((user) => user.activeRecently).length;

  return (
    <div className="mt-6">
      {!presenceReady && (
        <AdminNote>
          Last seen starts once the admin migration is applied. Until then, Active means they signed
          in during the last 15 minutes.
        </AdminNote>
      )}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {users.length} {users.length === 1 ? "user" : "users"}
          {active > 0 ? `, ${active} active` : ""}
        </p>
        <label className="block w-full sm:w-72">
          <span className="sr-only">Search users</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search email or name"
            className="h-11 w-full rounded-[7px] border border-input bg-white px-3 text-sm"
          />
        </label>
      </div>
      {shown.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          {users.length === 0 ? "No one has signed in yet." : "No users match that search."}
        </p>
      ) : (
        <>
          <ul className="mt-4 space-y-3 md:hidden">
            {shown.map((user) => (
              <li key={user.id}>
                <UserCard user={user} />
              </li>
            ))}
          </ul>
          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">User</th>
                  <th className="py-2 pr-3 font-medium">Signed up</th>
                  <th className="py-2 pr-3 font-medium">Last sign-in</th>
                  <th className="py-2 pr-3 font-medium">Method</th>
                  <th className="py-2 pr-3 font-medium">Seen</th>
                  <th className="py-2 pr-3 text-right font-medium">Projects</th>
                  <th className="py-2 pr-3 text-right font-medium">AI</th>
                  <th className="py-2 text-right font-medium">Requests</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((user) => (
                  <tr key={user.id} className="border-b border-border align-top">
                    <td className="py-3 pr-3">
                      <UserIdentity user={user} />
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">{formatWhen(user.signedUpAt)}</td>
                    <td className="py-3 pr-3 whitespace-nowrap">{formatWhen(user.lastSignInAt)}</td>
                    <td className="py-3 pr-3">{providersLabel(user.providers)}</td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <Seen user={user} />
                    </td>
                    <td className="py-3 pr-3 text-right tabular-nums">{user.counts.projects}</td>
                    <td className="py-3 pr-3 text-right tabular-nums">{user.counts.aiRuns}</td>
                    <td className="py-3 text-right tabular-nums">{user.counts.usageRequests}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function UserIdentity({ user }: { user: AdminUser }) {
  return (
    <Link
      to="/admin/users/$userId"
      params={{ userId: user.id }}
      className="block min-h-11 py-1 font-semibold underline-offset-2 hover:underline"
    >
      {user.email ?? "No email"}
      {user.name && (
        <span className="mt-0.5 block text-xs font-normal text-muted-foreground">{user.name}</span>
      )}
      {user.deletionRequestedAt && (
        <span className="mt-1 inline-flex rounded-full bg-[#fdecea] px-2 py-0.5 text-xs font-medium text-[#7a1f1f]">
          Deletion requested
        </span>
      )}
    </Link>
  );
}

function Seen({ user }: { user: AdminUser }) {
  if (user.activeRecently) {
    return (
      <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-950">
        Active
      </span>
    );
  }
  return <span>{formatWhen(user.lastSeenAt ?? user.lastSignInAt)}</span>;
}

function UserCard({ user }: { user: AdminUser }) {
  return (
    <Link
      to="/admin/users/$userId"
      params={{ userId: user.id }}
      className="block rounded-xl border border-border bg-white p-4"
    >
      <span className="flex items-start justify-between gap-3">
        <span>
          <span className="block text-sm font-semibold">{user.email ?? "No email"}</span>
          {user.name && (
            <span className="mt-0.5 block text-xs text-muted-foreground">{user.name}</span>
          )}
        </span>
        <Seen user={user} />
      </span>
      <span className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span>Signed up {formatWhen(user.signedUpAt)}</span>
        <span>Last sign-in {formatWhen(user.lastSignInAt)}</span>
        <span>{providersLabel(user.providers)}</span>
        <span>
          {user.counts.projects} projects · {user.counts.aiRuns} AI · {user.counts.usageRequests}{" "}
          requests
        </span>
      </span>
      {user.deletionRequestedAt && (
        <span className="mt-2 inline-flex rounded-full bg-[#fdecea] px-2 py-0.5 text-xs font-medium text-[#7a1f1f]">
          Deletion requested
        </span>
      )}
    </Link>
  );
}
