/**
 * Turns the raw visitor steps (src/lib/funnel.ts) into the table on
 * /admin/funnel. Pure, so the counting can be tested without a database.
 */
import type { FunnelStep } from "@/lib/funnel";

export type FunnelEvent = {
  subject: string;
  kind: string;
  at: string;
  meta: { detail?: string; user_id?: string } | null;
};

export type FunnelRow = Record<FunnelStep | "activated", number> & { label: string };

export type FunnelReport = {
  total: FunnelRow;
  weeks: FunnelRow[];
  sources: FunnelRow[];
  /** Which limits people ran into, most common first. */
  walls: { code: string; people: number }[];
};

const DAY = 24 * 3600_000;
/** Signed in with a map and a scope this soon after first being seen. */
export const ACTIVE_WITHIN_DAYS = 7;

type Person = { first: number; source: string; steps: Map<FunnelStep, number>; walls: Set<string> };

const empty = (label: string): FunnelRow => ({
  label,
  visit: 0,
  sample: 0,
  notes: 0,
  map: 0,
  signin: 0,
  scope: 0,
  plan: 0,
  export: 0,
  wall: 0,
  pack: 0,
  activated: 0,
});

/** The Monday of that week, UTC, as YYYY-MM-DD. */
function weekOf(at: number): string {
  const d = new Date(at);
  const back = (d.getUTCDay() + 6) % 7;
  return new Date(at - back * DAY).toISOString().slice(0, 10);
}

function isActive(p: Person): boolean {
  const by = p.first + ACTIVE_WITHIN_DAYS * DAY;
  return (["map", "signin", "scope"] as const).every((s) => (p.steps.get(s) ?? Infinity) <= by);
}

function add(row: FunnelRow, p: Person) {
  // Everyone counts as a visitor, even when the visit itself didn't get through.
  row.visit++;
  for (const step of p.steps.keys()) if (step !== "visit") row[step]++;
  if (isActive(p)) row.activated++;
}

/**
 * Counts people, not clicks. Browsers signed in to the same account are one
 * person. `leaveOut` holds the account ids of the people who run the site.
 */
export function funnelReport(events: FunnelEvent[], leaveOut: Set<string>): FunnelReport {
  const accountOf = new Map<string, string>();
  const ours = new Set<string>();
  for (const e of events) {
    const user = e.meta?.user_id;
    if (!user) continue;
    if (leaveOut.has(user)) ours.add(e.subject);
    if (!accountOf.has(e.subject)) accountOf.set(e.subject, user);
  }
  const people = new Map<string, Person>();
  for (const e of [...events].sort((a, b) => a.at.localeCompare(b.at))) {
    if (ours.has(e.subject)) continue;
    const key = accountOf.get(e.subject) ?? e.subject;
    const at = new Date(e.at).getTime();
    const step = e.kind.slice(3) as FunnelStep;
    let p = people.get(key);
    if (!p) people.set(key, (p = { first: at, source: "", steps: new Map(), walls: new Set() }));
    if (!p.steps.has(step)) p.steps.set(step, at);
    if (step === "visit" && !p.source) p.source = e.meta?.detail || "direct";
    if (step === "wall" && e.meta?.detail) p.walls.add(e.meta.detail);
  }

  const total = empty("Everyone");
  const weeks = new Map<string, FunnelRow>();
  const sources = new Map<string, FunnelRow>();
  const walls = new Map<string, number>();
  const row = (m: Map<string, FunnelRow>, label: string) => {
    const had = m.get(label) ?? empty(label);
    m.set(label, had);
    return had;
  };
  for (const p of people.values()) {
    add(total, p);
    add(row(weeks, weekOf(p.first)), p);
    add(row(sources, p.source || "unknown"), p);
    for (const w of p.walls) walls.set(w, (walls.get(w) ?? 0) + 1);
  }
  return {
    total,
    weeks: [...weeks.values()].sort((a, b) => b.label.localeCompare(a.label)),
    sources: [...sources.values()].sort((a, b) => b.visit - a.visit),
    walls: [...walls].map(([code, n]) => ({ code, people: n })).sort((a, b) => b.people - a.people),
  };
}
