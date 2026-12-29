import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { ACTIVE_WITHIN_DAYS, type FunnelRow, type Guest } from "@/lib/funnel-report";

export const Route = createFileRoute("/admin/funnel")({
  head: () => ({
    meta: [{ title: "Funnel — Admin — EZRP" }, { name: "robots", content: "noindex" }],
  }),
  component: FunnelPage,
});

const COLUMNS: { key: Exclude<keyof FunnelRow, "label">; label: string }[] = [
  { key: "visit", label: "Visitors" },
  { key: "sample", label: "Opened sample" },
  { key: "notes", label: "Own notes" },
  { key: "map", label: "Map drawn" },
  { key: "signin", label: "Signed in" },
  { key: "scope", label: "Scope" },
  { key: "plan", label: "Plan" },
  { key: "export", label: "Took a file" },
  { key: "wall", label: "Hit a limit" },
  { key: "pack", label: "Pack clicks" },
  { key: "activated", label: "Activated" },
];

const RANGES = [7, 30, 90] as const;

function Table({ title, first, rows }: { title: string; first: string; rows: FunnelRow[] }) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-white">
      <h3 className="px-3 pt-3 text-sm font-semibold">{title}</h3>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[52rem] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th className="px-3 py-1.5 font-medium">{first}</th>
              {COLUMNS.map((c) => (
                <th key={c.key} className="px-2 py-1.5 text-right font-medium">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => (
              <tr key={r.label}>
                <td className="px-3 py-1.5">{r.label}</td>
                {COLUMNS.map((c) => (
                  <td key={c.key} className="px-2 py-1.5 text-right tabular-nums">
                    {r[c.key]}
                    {c.key !== "visit" && r.visit >= 20 && (
                      <span className="ml-1 text-xs text-muted-foreground">
                        {Math.round((r[c.key] / r.visit) * 100)}%
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short" });

function Guests({ guests }: { guests: { total: number; tried: number; list: Guest[] } }) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-white">
      <h3 className="px-3 pt-3 text-sm font-semibold">Guests who never signed in</h3>
      <p className="px-3 pt-1 text-sm text-muted-foreground">
        {guests.total} browsers, {guests.tried} of them tried the tool (opened the sample, added
        notes, drew a map or went further). Latest first, up to {guests.list.length} shown.
      </p>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[64rem] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              {[
                "Last seen",
                "Source",
                "Landed on",
                "Browser",
                "Address",
                "Country",
                "Language",
                "Time zone",
                "Screen",
                "Got as far as",
                "Browser id",
              ].map((h) => (
                <th key={h} className="px-2 py-1.5 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {guests.list.map((g) => (
              <tr key={g.id} className={g.tried ? "" : "text-muted-foreground"}>
                <td className="whitespace-nowrap px-2 py-1.5">{when(g.last)}</td>
                <td className="px-2 py-1.5">{g.source}</td>
                <td className="px-2 py-1.5">{g.landing || "–"}</td>
                <td className="whitespace-nowrap px-2 py-1.5">{g.browser}</td>
                <td className="px-2 py-1.5 font-mono text-xs">{g.ip || "–"}</td>
                <td className="px-2 py-1.5">{g.country || "–"}</td>
                <td className="px-2 py-1.5">{g.lang || "–"}</td>
                <td className="px-2 py-1.5">{g.tz || "–"}</td>
                <td className="px-2 py-1.5">{g.screen || "–"}</td>
                <td className="px-2 py-1.5">
                  {g.steps.filter((x) => x !== "visit").join(", ") || "visit only"}
                </td>
                <td className="px-2 py-1.5 font-mono text-xs">{g.id.slice(0, 8)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function FunnelPage() {
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const q = useQuery({
    queryKey: ["admin-funnel", days],
    queryFn: async () => {
      const { getFunnel } = await import("@/lib/funnel.functions");
      return getFunnel({ data: { days } });
    },
  });
  const r = q.data;
  return (
    <div className="space-y-3">
      <section className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="font-display text-xl font-medium">Funnel</h2>
        <div className="flex gap-1.5">
          {RANGES.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={d === days}
              onClick={() => setDays(d)}
              className={`rounded-full border px-3 py-1 text-xs ${
                d === days
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-white hover:bg-muted"
              }`}
            >
              {d} days
            </button>
          ))}
        </div>
      </section>
      <p className="max-w-3xl text-sm text-muted-foreground">
        People, not clicks. Activated means signed in with a map and a scope of their own within{" "}
        {ACTIVE_WITHIN_DAYS} days of their first visit. Your own browsers are left out once you have
        signed in on them. Everyone else counts, including browsers that ask not to be tracked
        (those show blank details below). Percentages appear from 20 visitors.
      </p>
      {q.isPending && <p className="text-sm text-muted-foreground">Loading…</p>}
      {q.isError && <p className="text-sm text-destructive">Couldn’t load the funnel.</p>}
      {r && r.total.visit === 0 && (
        <p className="rounded-xl border border-border bg-white p-4 text-sm text-muted-foreground">
          No visitors recorded in this period yet.
        </p>
      )}
      {r && !r.complete && (
        <p className="text-sm text-destructive">
          There is more than this page can count at once. Pick a shorter period.
        </p>
      )}
      {r && r.total.visit > 0 && (
        <>
          <Table title="By week of first visit" first="Week from" rows={[r.total, ...r.weeks]} />
          <Table title="By where they came from" first="Source" rows={r.sources} />
          <Guests guests={r.guests} />
          {r.walls.length > 0 && (
            <section className="rounded-xl border border-border bg-white p-3 text-sm">
              <h3 className="font-semibold">Limits people ran into</h3>
              <ul className="mt-1.5 space-y-1">
                {r.walls.map((w) => (
                  <li key={w.code}>
                    {w.code.replaceAll("_", " ")}: {w.people}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
