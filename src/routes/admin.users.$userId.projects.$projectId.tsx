import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { AdminProjectViewer } from "@/components/AdminProjectViewer";
import { formatAdminWhen } from "@/lib/admin";
import type { Session } from "@/lib/import/session";

export const Route = createFileRoute("/admin/users/$userId/projects/$projectId")({
  head: () => ({
    meta: [
      { title: "Project — Admin — EZRP" },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { map?: string } => {
    const map = typeof search["map"] === "string" && search["map"] ? search["map"] : undefined;
    return map ? { map } : {};
  },
  component: AdminProjectPage,
});

function AdminProjectPage() {
  const { userId, projectId } = Route.useParams();
  const { map: focusMapId } = Route.useSearch();
  const [name, setName] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [data, setData] = useState<Partial<Session> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const { getAdminSavedProject } = await import("@/lib/admin.functions");
        const row = await getAdminSavedProject({ data: { userId, projectId } });
        if (!live) return;
        setName(row.name);
        setUpdatedAt(row.updatedAt);
        try {
          const parsed = JSON.parse(row.dataJson) as Partial<Session>;
          setData(parsed && typeof parsed === "object" ? parsed : {});
        } catch {
          setError("Project data wasn't valid JSON.");
          setData(null);
        }
      } catch (err) {
        if (!live) return;
        setError(err instanceof Error ? err.message : "Couldn't load this project.");
        setData(null);
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [userId, projectId]);

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/admin/users/$userId"
          params={{ userId }}
          className="text-sm font-medium text-primary underline-offset-2 hover:underline"
        >
          ← Back to user
        </Link>
        <p className="mt-3 text-xs text-muted-foreground">
          Read-only project
          {updatedAt ? ` · Updated ${formatAdminWhen(updatedAt)}` : ""}
        </p>
      </div>
      {loading && <p className="text-sm text-muted-foreground">Loading project…</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
      {data && (
        <AdminProjectViewer data={data} name={name} focusMapId={focusMapId ?? null} />
      )}
    </div>
  );
}
