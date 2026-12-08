import { useMemo, useState } from "react";

import { counts, type Outline } from "@/lib/import/process-map";
import type { MapRun } from "@/lib/import/session";

/**
 * The high-level map: every process the notes cover, one card per value
 * stream, laid out to fit the page at a readable size. It is there from the
 * moment the notes are read, and each process fills in as its map is drawn.
 * Hand-offs aren't drawn as wires (they tangle fast); pick a process and the
 * ones it receives from and sends to light up, with what passes between them.
 */

type Props = {
  outline: Outline;
  runs: MapRun[];
  active?: string | null;
  onOpen?: (id: string) => void;
};

export function ProcessOverview({ outline, runs, active, onOpen }: Props) {
  const { streams, links, byId } = useMemo(() => {
    const all = (outline.processes ?? []).filter((p) => p?.id && p.name);
    const procs = withinStreamOrder(all, outline.links ?? []);
    const byId = new Map(procs.map((p) => [p.id, p]));
    const links = (outline.links ?? []).filter(
      (l) => l && byId.has(l.from) && byId.has(l.to) && l.from !== l.to,
    );
    const streamOf = (id: string) => byId.get(id)!.valueStream || "Other";
    const firstSeen = [...new Set(procs.map((p) => p.valueStream || "Other"))];
    const order = bestOrder(
      firstSeen,
      links.map((l) => [streamOf(l.from), streamOf(l.to)]),
    );
    const streams = order.map((v) => ({
      name: v,
      procs: procs.filter((p) => (p.valueStream || "Other") === v),
    }));
    return { streams, links, byId };
  }, [outline]);

  const runById = new Map(runs.map((r) => [r.id, r]));
  const [hover, setHover] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const focus = hover ?? pinned ?? null;
  const inbound = focus ? links.filter((l) => l.to === focus) : [];
  const outbound = focus ? links.filter((l) => l.from === focus) : [];
  const from = new Set(inbound.map((l) => l.from));
  const to = new Set(outbound.map((l) => l.to));
  const degree = new Map<string, number>();
  for (const l of links) {
    degree.set(l.from, (degree.get(l.from) ?? 0) + 1);
    degree.set(l.to, (degree.get(l.to) ?? 0) + 1);
  }
  const nameOf = (id: string) => byId.get(id)?.name ?? id;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-start gap-3">
        {streams.map((v) => {
          const mapped = v.procs.filter((p) => runById.get(p.id)?.status === "done").length;
          // Big streams take more width and lay their processes out in columns,
          // so the overview spreads across a wide screen instead of growing tall.
          const span = Math.min(3, Math.max(1, Math.ceil(v.procs.length / 4)));
          return (
            <section
              key={v.name}
              style={{ flex: `${span} 1 ${span * 15}rem` }}
              className="min-w-0 rounded-lg border border-[#d9e4f5] bg-[#f5f8fd] p-2"
            >
              <header className="flex items-baseline justify-between gap-2 px-1 pb-1.5">
                <h4 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#33415c]">
                  {v.name}
                </h4>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {mapped} of {v.procs.length} mapped
                </span>
              </header>
              <ul className="[column-gap:0.25rem] [column-width:14rem]">
                {v.procs.map((p) => {
                  const run = runById.get(p.id);
                  const status = run?.status ?? "none";
                  const c =
                    run && (status === "done" || status === "drawing") ? counts(run.map) : null;
                  const sub = c
                    ? `${plural(c.steps, "step")} · ${plural(c.pains, "pain")} · ${plural(c.gaps, "gap")}`
                    : status === "queued"
                      ? "Waiting its turn"
                      : status === "error"
                        ? "Didn't finish"
                        : p.enough
                          ? "Not mapped yet"
                          : "Only mentioned in passing";
                  const isFocus = focus === p.id;
                  const rel = from.has(p.id)
                    ? "sends to it"
                    : to.has(p.id)
                      ? "receives from it"
                      : "";
                  const dim = !!focus && !isFocus && !rel;
                  const dot =
                    status === "done"
                      ? "bg-[#2dc75c]"
                      : status === "drawing"
                        ? "animate-pulse bg-primary"
                        : "border border-[#b0b0b0] bg-white";
                  return (
                    <li key={p.id} className="mb-1 break-inside-avoid">
                      <button
                        type="button"
                        onMouseEnter={() => setHover(p.id)}
                        onMouseLeave={() => setHover((h) => (h === p.id ? null : h))}
                        onFocus={() => setHover(p.id)}
                        onBlur={() => setHover((h) => (h === p.id ? null : h))}
                        onClick={() => {
                          setPinned((x) => (x === p.id ? null : p.id));
                          if (run && onOpen) onOpen(p.id);
                        }}
                        className={`flex w-full items-start gap-2 rounded-md border bg-white px-2 py-1.5 text-left transition ${
                          isFocus || (!focus && active === p.id)
                            ? "border-primary ring-1 ring-primary"
                            : rel
                              ? "border-primary/60"
                              : "border-[#e3e8f0] hover:border-[#b9c6db]"
                        } ${dim ? "opacity-40" : ""} ${run ? "" : "border-dashed"}`}
                      >
                        <span
                          className={`mt-1.5 size-2 shrink-0 rounded-full ${dot}`}
                          aria-hidden
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13px] font-semibold leading-snug text-[#1a1a1a]">
                            {p.name}
                          </span>
                          <span className="block text-[11.5px] text-muted-foreground">
                            {rel ? (
                              <b className="font-semibold text-primary">
                                {rel === "sends to it" ? "Sends to it" : "Receives from it"}
                              </b>
                            ) : (
                              sub
                            )}
                          </span>
                        </span>
                        {(degree.get(p.id) ?? 0) > 0 && (
                          <span
                            className="mt-0.5 shrink-0 rounded-full bg-[#eef2f8] px-1.5 text-[10.5px] text-[#5b6478]"
                            title="Hand-offs to and from other processes"
                          >
                            ⇄ {degree.get(p.id)}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      <div
        className="mt-1 rounded-lg border border-border bg-card px-4 py-3 text-sm"
        aria-live="polite"
      >
        {!focus ? (
          <p className="text-muted-foreground">
            Point at or tap a process to see what it receives and what it hands on.
            {links.length
              ? ` ${plural(links.length, "hand-off")} across ${plural(streams.length, "value stream")}.`
              : ""}
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <p className="font-semibold sm:col-span-2">{nameOf(focus)}</p>
            <HandOffs
              title="Receives"
              items={inbound.map((l) => [l.label, nameOf(l.from), "from"])}
            />
            <HandOffs title="Hands on" items={outbound.map((l) => [l.label, nameOf(l.to), "to"])} />
          </div>
        )}
      </div>
    </div>
  );
}

function HandOffs({ title, items }: { title: string; items: [string, string, string][] }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
      {items.length === 0 ? (
        <p className="mt-1 text-muted-foreground">Nothing from the other processes.</p>
      ) : (
        <ul className="mt-1 space-y-1">
          {items.map(([what, who, dir], i) => (
            <li key={i}>
              {what || "A hand-off"} <span className="text-muted-foreground">{dir}</span> {who}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Orders processes so that, inside each value stream, senders come before receivers. */
function withinStreamOrder<P extends { id: string; valueStream?: string | undefined }>(
  procs: P[],
  links: { from: string; to: string }[],
): P[] {
  const stream = (p: P) => p.valueStream || "Other";
  const byId = new Map(procs.map((p) => [p.id, p]));
  const out: P[] = [];
  for (const s of [...new Set(procs.map(stream))]) {
    const members = procs.filter((p) => stream(p) === s);
    const inner = links.filter(
      (l) =>
        byId.has(l.from) &&
        byId.has(l.to) &&
        l.from !== l.to &&
        stream(byId.get(l.from)!) === s &&
        stream(byId.get(l.to)!) === s,
    );
    let rest = [...members];
    while (rest.length) {
      // Next: the first process none of the remaining ones hands work to
      // (or, in a loop, simply the first remaining).
      const next =
        rest.find((p) => !inner.some((l) => l.to === p.id && rest.some((r) => r.id === l.from))) ??
        rest[0]!;
      out.push(next);
      rest = rest.filter((p) => p.id !== next.id);
    }
  }
  return out;
}

/**
 * The left-to-right order of the value streams that sends the most
 * hand-offs forward, so few arrows have to run back. Brute force: there are
 * rarely more than six streams.
 */
function bestOrder(streams: string[], edges: [string, string][]): string[] {
  if (streams.length > 7 || !edges.length) return streams;
  let best = streams;
  let bestCost = Infinity;
  const permute = (rest: string[], acc: string[]) => {
    if (!rest.length) {
      const pos = new Map(acc.map((s, i) => [s, i]));
      let cost = 0;
      for (const [a, b] of edges) {
        const d = pos.get(b)! - pos.get(a)!;
        cost += d < 0 ? 10 + -d : d;
      }
      if (cost < bestCost) {
        bestCost = cost;
        best = acc;
      }
      return;
    }
    for (let i = 0; i < rest.length; i++)
      permute([...rest.slice(0, i), ...rest.slice(i + 1)], [...acc, rest[i]!]);
  };
  permute(streams, []);
  return best;
}

/** Roles that turn up in more than one map: where the processes share people. */
export function sharedRoles(runs: MapRun[]): { name: string; maps: string[] }[] {
  const seen = new Map<string, { name: string; maps: Set<string> }>();
  for (const r of runs) {
    for (const lane of r.map.lanes ?? []) {
      if (!lane?.name) continue;
      const key = lane.name.trim().toLowerCase();
      const entry = seen.get(key) ?? { name: lane.name.trim(), maps: new Set<string>() };
      entry.maps.add(r.name);
      seen.set(key, entry);
    }
  }
  return [...seen.values()]
    .filter((e) => e.maps.size > 1)
    .map((e) => ({ name: e.name, maps: [...e.maps] }))
    .sort((a, b) => b.maps.length - a.maps.length);
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
