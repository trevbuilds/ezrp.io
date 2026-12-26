import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { LessonBody, Sources, Tag } from "@/components/FieldLessons";
import { SignInButton } from "@/components/SignInButton";
import { SiteShell } from "@/components/SiteShell";
import { Button } from "@/components/ui/button";
import { guideBySlug, guides } from "@/content/guides";
import { useAuth } from "@/lib/auth";
import { useIsReviewer } from "@/lib/library/accepted";
import { kindLabel } from "@/lib/library/lessons";
import type { ReviewRow } from "@/lib/library/lessons.functions";
import { InfoTip } from "@/components/InfoTip";

/**
 * The review queue: only the Library's reviewer can open it. Every lesson a
 * project sends arrives here with its filter results, a proposed home and its
 * sources. Nothing reaches the Library until it is accepted here.
 */
export const Route = createFileRoute("/library/review")({
  head: () => ({
    meta: [{ title: "Review queue — Library" }, { name: "robots", content: "noindex" }],
  }),
  component: ReviewPage,
});

type Status = ReviewRow["status"];
const TABS: { id: Status; label: string }[] = [
  { id: "pending", label: "Waiting" },
  { id: "accepted", label: "Accepted" },
  { id: "rejected", label: "Rejected" },
];

function ReviewPage() {
  const auth = useAuth();
  const reviewer = useIsReviewer();
  return (
    <SiteShell>
      <div className="mx-auto max-w-[1344px] px-5 py-8 md:px-12">
        <p className="label-xs">Library · user-data learning</p>
        <h1 className="mt-2 font-display text-3xl font-medium md:text-4xl">
          Review queue
          <InfoTip label="About the review queue" className="ml-2 -translate-y-1">
            Opt-in lessons from programmes (&ldquo;help us learn from my data&rdquo;), already
            generalised, de-identified, checked against published sources and compared with the
            Library. Accept, edit or reject each one. Nothing appears in the Library until you
            accept it. Separate from the{" "}
            <Link
              to="/admin/harvest"
              className="font-medium text-primary underline-offset-2 hover:underline"
            >
              public web harvest
            </Link>{" "}
            queue — this path never includes work without the person&rsquo;s consent.
          </InfoTip>
        </h1>
        {auth.status === "loading" ? null : auth.status !== "signed-in" ? (
          <div className="mt-8 rounded-xl border border-border bg-white p-6">
            <p className="text-sm">Sign in as the Library&rsquo;s reviewer to open the queue.</p>
            <div className="mt-3">
              <SignInButton />
            </div>
          </div>
        ) : !reviewer ? (
          <p className="mt-8 rounded-xl border border-border bg-white p-6 text-sm">
            Only the Library&rsquo;s reviewer can open this page.
          </p>
        ) : (
          <Queue />
        )}
      </div>
    </SiteShell>
  );
}

function Queue() {
  const [status, setStatus] = useState<Status>("pending");
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [counts, setCounts] = useState<Record<Status, number>>({
    pending: 0,
    accepted: 0,
    rejected: 0,
  });
  const [sel, setSel] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (st: Status) => {
    setLoading(true);
    setError(null);
    try {
      const { listForReview } = await import("@/lib/library/lessons.functions");
      const res = await listForReview({ data: { status: st } });
      setRows(res.rows);
      setCounts(res.counts);
      setSel((cur) => (res.rows.some((r) => r.id === cur) ? cur : (res.rows[0]?.id ?? null)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load the queue.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(status);
  }, [status, load]);

  const row = rows.find((r) => r.id === sel);

  return (
    <div className="mt-6 grid overflow-hidden rounded-xl border border-border bg-white lg:grid-cols-[320px_minmax(0,1fr)]">
      <aside className="min-w-0 border-b border-border bg-muted lg:border-b-0 lg:border-r">
        <div className="flex flex-wrap gap-1.5 border-b border-border p-3">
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
              {t.label} <span className="font-mono text-[11px] opacity-70">{counts[t.id]}</span>
            </button>
          ))}
        </div>
        {loading && <p className="p-4 text-sm text-muted-foreground">Loading…</p>}
        {error && <p className="p-4 text-sm text-destructive">{error}</p>}
        {!loading && !rows.length && (
          <p className="p-4 text-sm text-muted-foreground">
            {status === "pending"
              ? "Nothing waiting. New lessons arrive as projects share them."
              : "None yet."}
          </p>
        )}
        <ul className="max-h-[70vh] overflow-y-auto">
          {rows.map((r) => (
            <li key={r.id}>
              <button
                onClick={() => setSel(r.id)}
                className={`block w-full border-b border-border px-4 py-3 text-left ${
                  r.id === sel ? "bg-white shadow-[inset_3px_0_0_oklch(0.57_0.17_40)]" : ""
                }`}
              >
                <b className="block text-sm font-semibold leading-snug">{r.title}</b>
                <span className="mt-1.5 flex flex-wrap gap-1.5">
                  <Tag tone={r.sightings > 1 ? "orange" : "plain"}>
                    {r.sightings} project{r.sightings === 1 ? "" : "s"}
                  </Tag>
                  <Tag tone={r.kind === "new_topic" ? "warn" : "info"}>
                    {r.au_only ? "AU · " : ""}
                    {kindLabel[r.kind]}
                  </Tag>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>
      <div className="min-w-0 p-5 md:p-7">
        {row ? <Detail key={row.id} row={row} onDone={() => void load(status)} /> : null}
      </div>
    </div>
  );
}

function Detail({ row, onDone }: { row: ReviewRow; onDone: () => void }) {
  const [title, setTitle] = useState(row.title);
  const [body, setBody] = useState(row.body);
  const [target, setTarget] = useState(row.target_slug ?? "");
  const [editing, setEditing] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const guide = target ? guideBySlug.get(target) : undefined;
  const newness = row.checks?.newness ?? 100;

  const act = async (action: "accept" | "reject" | "reopen" | "save") => {
    setBusy(true);
    setError(null);
    try {
      const { reviewLesson } = await import("@/lib/library/lessons.functions");
      await reviewLesson({
        data: {
          id: row.id,
          action,
          title,
          body,
          target: target || null,
          ...(action === "reject" ? { reason } : {}),
        },
      });
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save that.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="label-xs">
        {kindLabel[row.kind]}
        {guide ? ` · ${guide.topic}` : row.stream ? ` · ${row.stream}` : ""}
      </p>
      {editing ? (
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="mt-2 w-full rounded border border-input px-3 py-2 font-display text-xl"
        />
      ) : (
        <h2 className="mt-2 font-display text-2xl font-medium leading-tight">{title}</h2>
      )}

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        <Check ok title="De-identified">
          No names, systems, places or amounts found.
        </Check>
        <Check ok={row.sources.length > 0} title="Best practice">
          {row.checks?.published || `${row.sources.length} published source(s).`}
        </Check>
        <Check ok={newness >= 40} title="New">
          {row.nearest ? `${newness}% not already in the guide.` : "No close match in the Library."}
        </Check>
        <Check ok={row.sightings > 1} warnOnly title="Recurs">
          Seen in {row.sightings} project{row.sightings === 1 ? "" : "s"}.
        </Check>
      </div>

      <div className="mt-4 rounded-lg border border-border p-4">
        <label className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
          Goes into:
          <select
            value={target}
            onChange={(e) => {
              setTarget(e.target.value);
              setEditing(true);
            }}
            className="max-w-full rounded border border-input bg-white px-2 py-1 font-sans text-xs text-foreground"
          >
            <option value="">No guide yet (shows under New in the Library)</option>
            {guides.map((g) => (
              <option key={g.slug} value={g.slug}>
                {g.topic}
              </option>
            ))}
          </select>
        </label>
        {editing ? (
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={8}
            className="mt-3 w-full rounded border border-input p-3 text-sm"
          />
        ) : (
          <LessonBody body={body} className="mt-3 text-foreground" />
        )}
      </div>

      {row.sources.length > 0 && (
        <div className="mt-4">
          <p className="label-xs">Sources</p>
          <Sources sources={row.sources} />
          {row.checks?.basis && (
            <p className="mt-1 text-xs text-muted-foreground">
              Suggested basis: {row.checks.basis}
            </p>
          )}
        </div>
      )}

      {row.nearest && (
        <p className="mt-4 border-l-[3px] border-border pl-3 text-xs text-muted-foreground">
          Nearest existing text: &ldquo;{row.nearest}&rdquo;
        </p>
      )}

      {row.status === "rejected" && row.reject_reason && (
        <p className="mt-4 text-sm text-muted-foreground">Rejected: {row.reject_reason}</p>
      )}

      {rejecting && (
        <div className="mt-4">
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why? (helps tune the filter)"
            className="w-full rounded border border-input px-3 py-2 text-sm"
          />
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        {row.status !== "accepted" && !rejecting && (
          <Button
            size="sm"
            disabled={busy}
            onClick={() => void act("accept")}
            className="bg-[oklch(0.57_0.17_40)] text-white hover:bg-[oklch(0.52_0.17_40)]"
          >
            {editing ? "Save and accept" : "Accept"}
          </Button>
        )}
        {row.status === "accepted" && editing && (
          <Button size="sm" disabled={busy} onClick={() => void act("save")}>
            Save changes
          </Button>
        )}
        {!editing && (
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            Edit
          </Button>
        )}
        {row.status !== "rejected" &&
          (rejecting ? (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => void act("reject")}
              >
                Reject
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setRejecting(false)}>
                Cancel
              </Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setRejecting(true)}>
              Reject…
            </Button>
          ))}
        {row.status !== "pending" && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void act("reopen")}>
            Move back to waiting
          </Button>
        )}
        {row.status === "accepted" && guide && (
          <Link
            to="/guides/$slug"
            params={{ slug: guide.slug }}
            className="self-center text-sm font-semibold text-primary hover:underline"
          >
            See it in the guide →
          </Link>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
    </div>
  );
}

function Check({
  ok,
  warnOnly = false,
  title,
  children,
}: {
  ok: boolean;
  warnOnly?: boolean;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border px-3 py-2.5 text-xs">
      <b className="flex items-center gap-1.5 text-[13px]">
        <span
          className={
            ok
              ? "text-[oklch(0.55_0.12_155)]"
              : warnOnly
                ? "text-muted-foreground"
                : "text-[oklch(0.5_0.12_70)]"
          }
        >
          {ok ? "✓" : warnOnly ? "·" : "!"}
        </span>
        {title}
      </b>
      <p className="mt-0.5 text-muted-foreground">{children}</p>
    </div>
  );
}
