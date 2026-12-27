import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { formatAdminMoney, formatAdminWhen } from "@/lib/admin";
import type { AdminFeedItem } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/live")({
  head: () => ({
    meta: [{ title: "Live log — Admin — EZRP" }, { name: "robots", content: "noindex" }],
  }),
  component: LiveLogPage,
});

const TYPES: { id: string; label: string }[] = [
  { id: "", label: "All" },
  { id: "ai", label: "AI calls" },
  { id: "harvest", label: "Harvest" },
  { id: "review", label: "Review" },
  { id: "signup", label: "Sign-ups" },
  { id: "project", label: "Projects" },
  { id: "request", label: "Requests" },
];

const DOT: Record<string, string> = {
  ai: "bg-blue-500",
  harvest: "bg-amber-500",
  review: "bg-purple-500",
  signup: "bg-green-600",
  project: "bg-slate-500",
  request: "bg-rose-500",
  other: "bg-slate-400",
};

function LiveLogPage() {
  const [items, setItems] = useState<AdminFeedItem[]>([]);
  const [type, setType] = useState("");
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState<string | null>(null);
  const seen = useRef<Set<string>>(new Set());
  const [fresh, setFresh] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (paused) return;
    let stop = false;
    async function load() {
      if (document.hidden) return;
      try {
        const { getAdminLiveFeed } = await import("@/lib/admin.functions");
        const res = await getAdminLiveFeed({ data: { hours: 24 } });
        if (stop) return;
        const first = seen.current.size === 0;
        const added = new Set<string>();
        for (const it of res.items) {
          if (!seen.current.has(it.key)) {
            seen.current.add(it.key);
            if (!first) added.add(it.key);
          }
        }
        setFresh(added);
        setItems(res.items);
        setUpdated(res.now);
        setError(null);
      } catch (err) {
        if (!stop) setError(err instanceof Error ? err.message : "Couldn't load the log.");
      }
    }
    void load();
    const timer = window.setInterval(() => void load(), 5000);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, [paused]);

  const shown = type ? items.filter((i) => i.type === type) : items;

  return (
    <div className="space-y-3">
      <section className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="font-display text-xl font-medium">Live log</h2>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span
            className={`size-2 rounded-full ${paused ? "bg-slate-400" : "animate-pulse bg-green-500"}`}
          />
          {paused ? "Paused" : "Live, every 5 seconds"}
          {updated ? ` · updated ${formatAdminWhen(updated)}` : ""}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setType(t.id)}
              className={`rounded-full border px-3 py-1 text-xs ${
                type === t.id
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-white hover:bg-muted"
              }`}
            >
              {t.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="rounded-full border border-border bg-white px-3 py-1 text-xs hover:bg-muted"
          >
            {paused ? "Resume" : "Pause"}
          </button>
        </div>
      </section>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-white text-sm">
        {shown.length === 0 ? (
          <li className="px-3 py-4 text-muted-foreground">Nothing in the last 24 hours.</li>
        ) : (
          shown.map((it) => (
            <li
              key={it.key}
              className={`flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-3 py-2 ${
                fresh.has(it.key) ? "bg-amber-50" : ""
              }`}
            >
              <span
                className={`size-2 shrink-0 translate-y-[-1px] rounded-full ${DOT[it.type] ?? DOT["other"]}`}
              />
              <span className="w-36 shrink-0 text-xs tabular-nums text-muted-foreground">
                {formatAdminWhen(it.at)}
              </span>
              <span className="min-w-0 flex-1 break-words">
                <span className="font-medium">{it.title}</span>
                {it.detail ? <span className="text-muted-foreground"> · {it.detail}</span> : null}
              </span>
              {it.who ? <span className="text-xs text-muted-foreground">{it.who}</span> : null}
              {it.costUsd != null ? (
                <span className="text-xs tabular-nums">{formatAdminMoney(it.costUsd)}</span>
              ) : null}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
