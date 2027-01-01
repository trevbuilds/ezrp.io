import { Link, createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";

import { guideBySlug } from "@/content/guides";
import { formatAdminWhen } from "@/lib/admin";
import type { FeedbackRow } from "@/lib/library/feedback.functions";

export const Route = createFileRoute("/admin/feedback")({
  head: () => ({
    meta: [{ title: "Guide feedback — Admin — EZRP" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminFeedbackPage,
});

const TABS = [
  { id: "new", label: "New" },
  { id: "done", label: "Done" },
  { id: "dismissed", label: "Dismissed" },
] as const;

const KIND: Record<FeedbackRow["kind"], string> = {
  helpful: "Helpful",
  not_helpful: "Not helpful",
  comment: "Feedback",
  suggestion: "Suggested edit",
};

function AdminFeedbackPage() {
  const [status, setStatus] = useState<(typeof TABS)[number]["id"]>("new");
  const [rows, setRows] = useState<FeedbackRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { listGuideFeedback } = await import("@/lib/library/feedback.functions");
      setRows((await listGuideFeedback({ data: { status } })).rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load feedback.");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  const move = async (id: string, to: FeedbackRow["status"]) => {
    const { setGuideFeedbackStatus } = await import("@/lib/library/feedback.functions");
    await setGuideFeedbackStatus({ data: { id, status: to } });
    setRows((r) => r.filter((x) => x.id !== id));
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-medium">Guide feedback</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Votes, feedback and suggested edits sent from the Library guide pages.
        </p>
      </div>
      <div className="flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setStatus(t.id)}
            aria-pressed={status === t.id}
            className={`rounded border px-3 py-1.5 text-sm font-semibold ${
              status === t.id ? "border-primary bg-primary/5" : "border-border"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {error && <p className="text-sm text-[oklch(0.45_0.17_27)]">{error}</p>}
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing here.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.id} className="rounded-lg border border-border bg-white p-4 text-sm">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-semibold">{KIND[r.kind]}</span>
                <Link
                  to="/guides/$slug"
                  params={{ slug: r.slug }}
                  className="text-primary hover:underline"
                >
                  {guideBySlug.get(r.slug)?.topic ?? r.slug}
                </Link>
                {r.section && <span className="text-muted-foreground">· {r.section}</span>}
                <span className="text-xs text-muted-foreground">{formatAdminWhen(r.created_at)}</span>
              </div>
              {r.body && <p className="mt-2 whitespace-pre-wrap">{r.body}</p>}
              {r.contact && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Reply to{" "}
                  <a className="underline" href={`mailto:${r.contact}`}>
                    {r.contact}
                  </a>
                </p>
              )}
              {status === "new" ? (
                <div className="mt-3 flex gap-3">
                  <button
                    type="button"
                    onClick={() => void move(r.id, "done")}
                    className="font-semibold text-primary hover:underline"
                  >
                    Mark done
                  </button>
                  <button
                    type="button"
                    onClick={() => void move(r.id, "dismissed")}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    Dismiss
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void move(r.id, "new")}
                  className="mt-3 text-muted-foreground hover:text-foreground"
                >
                  Reopen
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
