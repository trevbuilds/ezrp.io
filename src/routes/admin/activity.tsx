import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { AdminGate, AdminNav, AdminNote } from "@/components/AdminFrame";
import { SiteShell } from "@/components/SiteShell";
import { formatWhen, type ActivityItem } from "@/lib/admin";

type ActivitySearch = { user?: string | undefined };

export const Route = createFileRoute("/admin/activity")({
  validateSearch: (search: Record<string, unknown>): ActivitySearch => {
    const user = search["user"];
    return { user: typeof user === "string" && user ? user : undefined };
  },
  head: () => ({
    meta: [{ title: "Admin — activity" }, { name: "robots", content: "noindex" }],
  }),
  component: ActivityPage,
});

type Person = { id: string; email: string | null; name: string | null };

function ActivityPage() {
  const { user: userId } = Route.useSearch();
  return (
    <SiteShell>
      <div className="mx-auto max-w-[960px] px-5 py-8 md:px-12">
        <AdminNav />
        <p className="label-xs mt-6">Admin</p>
        <h1 className="mt-2 font-display text-3xl font-medium md:text-4xl">Activity</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Newest first: sign-ins, projects, scopes, AI runs, credit grants and requests for more
          usage.
        </p>
        <AdminGate>
          <ActivityBody userId={userId} />
        </AdminGate>
      </div>
    </SiteShell>
  );
}

function ActivityBody({ userId }: { userId: string | undefined }) {
  const navigate = useNavigate();
  const [items, setItems] = useState<ActivityItem[] | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [logReady, setLogReady] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setItems(null);
    setError(null);
    import("@/lib/admin.functions")
      .then(({ adminListActivity }) => adminListActivity({ data: userId ? { userId } : {} }))
      .then((result) => {
        if (!live) return;
        setItems(result.items);
        setPeople(result.people);
        setLogReady(result.logReady);
      })
      .catch((err: unknown) => {
        if (live) setError(err instanceof Error ? err.message : "Couldn't load activity.");
      });
    return () => {
      live = false;
    };
  }, [userId]);

  const byId = new Map(people.map((person) => [person.id, person]));

  return (
    <div className="mt-6">
      <label className="block w-full sm:w-80">
        <span className="mb-1 block text-sm font-medium">Person</span>
        <select
          value={userId ?? ""}
          onChange={(event) => {
            const next = event.target.value;
            void navigate({
              to: "/admin/activity",
              search: next ? { user: next } : {},
            });
          }}
          className="h-11 w-full rounded-[7px] border border-input bg-white px-3 text-sm"
        >
          <option value="">Everyone</option>
          {people
            .slice()
            .sort((a, b) => (a.email ?? "").localeCompare(b.email ?? ""))
            .map((person) => (
              <option key={person.id} value={person.id}>
                {person.email ?? person.name ?? person.id}
              </option>
            ))}
        </select>
      </label>
      {!logReady && (
        <AdminNote>
          Sign-ins and later edits are logged once the admin migration is applied. AI runs, credits,
          usage requests and current projects are already shown.
        </AdminNote>
      )}
      {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
      {!error && !items && <p className="mt-4 text-sm text-muted-foreground">Loading…</p>}
      {items && items.length === 0 && (
        <p className="mt-4 text-sm text-muted-foreground">Nothing recorded yet.</p>
      )}
      {items && items.length > 0 && (
        <ol className="mt-4 space-y-2">
          {items.map((item) => {
            const person = byId.get(item.userId);
            const label = person?.email ?? person?.name ?? "Unknown user";
            return (
              <li key={item.id} className="rounded-xl border border-border bg-white px-4 py-3">
                <p className="text-sm">{item.summary}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  <Link
                    to="/admin/users/$userId"
                    params={{ userId: item.userId }}
                    className="min-h-11 py-2 font-medium text-foreground underline-offset-2 hover:underline"
                  >
                    {label}
                  </Link>
                  <span>{formatWhen(item.at)}</span>
                </p>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
