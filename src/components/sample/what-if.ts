import { sampleMaps } from "@/content/sample-project/maps";
import { benefits, plan, scope, STREAMS } from "@/content/sample-project/programme";
import { counts } from "@/lib/import/process-map";

/**
 * Three decisions the sample project could take, and what each one touches.
 * Counted from the sample itself, so every number here can be checked against
 * the project someone opens.
 */
export type Choice = "payroll" | "bank" | "sooner";
export type Tile = {
  step: string;
  value: string;
  unit: string;
  /** What changed against the plan as it stands, or null when nothing did. */
  change: string | null;
  tone: "good" | "bad" | "plain";
  why: string;
};

const INVOICES = 26_000;
const FORTNIGHTS = 26;
const GO_LIVE = 10;

function work(on: ReadonlySet<Choice>) {
  const later = on.has("payroll");
  const settled = on.has("bank");
  const sooner = on.has("sooner");

  const maps = sampleMaps.filter((m) => !later || m.valueStream !== STREAMS.H2R);
  const ids = new Set(maps.map((m) => m.id));
  const lines = scope.lines.filter((l) => ids.has(l.map));
  const tasks = plan.tasks.filter((t) => !later || t.project !== STREAMS.H2R);
  const high = plan.risks.filter(
    (r) => r.level === "high" && !(later && r.id === "R-01") && !(settled && r.id === "R-02"),
  ).length;
  const scans = benefits.benefits.find((b) => b.id === "B-01")!;
  const pays = benefits.benefits.find((b) => b.id === "B-04")!;

  return {
    maps: maps.length,
    open: maps.reduce((n, m) => n + counts(m).gaps, 0) - (settled ? 1 : 0),
    lines: lines.length,
    gaps: lines.filter((l) => l.fit === "gap").length - (settled ? 1 : 0),
    // Settling the check adds one test. Going sooner adds a second test crew's work, not tasks.
    tasks: tasks.length + (settled ? 1 : 0),
    // Sooner is a fixed date, before year-end, whatever is in the first release.
    month: sooner ? GO_LIVE - 3 : later ? GO_LIVE - 2 : GO_LIVE,
    // Going sooner leaves room for one side-by-side pay run, not two.
    high: high + (sooner ? 1 : 0) + (sooner && !later ? 1 : 0),
    fixes:
      Math.round((INVOICES * (scans.baselineValue! - scans.targetValue!)) / 100) +
      (later ? 0 : (pays.baselineValue! - pays.targetValue!) * FORTNIGHTS),
  };
}

const BASE = work(new Set());

export function whatIf(on: ReadonlySet<Choice>): Tile[] {
  const now = work(on);
  const later = on.has("payroll");
  const settled = on.has("bank");
  const sooner = on.has("sooner");
  const diff = (a: number, b: number, word: (n: number) => string) => {
    if (a === b) return null;
    const n = Math.abs(a - b);
    return `${n.toLocaleString("en-AU")} ${a < b ? "fewer" : "more"} ${word(n)}`.trim();
  };
  const many = (one: string, more: string) => (n: number) => (n === 1 ? one : more);
  const months = Math.abs(now.month - BASE.month);

  return [
    {
      step: "Map",
      value: String(now.open),
      unit: "open questions",
      change: diff(now.open, BASE.open, many("question", "questions")),
      tone: "good",
      why: later
        ? "The crew timesheet map waits, and its question waits with it."
        : settled
          ? "The gap on the supplier map closes."
          : "Things the notes don't say.",
    },
    {
      step: "Scope",
      value: String(now.lines),
      unit: `lines, ${now.gaps} ${now.gaps === 1 ? "gap" : "gaps"}`,
      change:
        diff(now.lines, BASE.lines, many("line", "lines")) ??
        diff(now.gaps, BASE.gaps, many("gap", "gaps")),
      tone: "good",
      why: later
        ? "Time and payroll lines move to phase two."
        : settled
          ? "Checking a supplier's account goes from a gap to a setting."
          : "What the new system has to do.",
    },
    {
      step: "Plan",
      value: `Month ${now.month}`,
      unit: `${now.tasks} tasks`,
      change: months
        ? `${months} months sooner`
        : diff(now.tasks, BASE.tasks, many("task", "tasks")),
      tone: months ? "good" : "plain",
      why: sooner
        ? "Finance testing now lands in the busy weeks before year-end."
        : later
          ? "No side-by-side pay runs to wait for."
          : settled
            ? "One more test: the first payment to a new supplier."
            : "Planned go-live.",
    },
    {
      step: "Deliver",
      value: String(now.high),
      unit: now.high === 1 ? "high risk" : "high risks",
      change: diff(now.high, BASE.high, many("high risk", "high risks")),
      tone: now.high > BASE.high ? "bad" : "good",
      why: sooner
        ? later
          ? "Year-end and testing need the same people."
          : "Only one pay period can be compared before cutover, not two."
        : later && settled
          ? "Both of the big ones are dealt with."
          : later
            ? "Overtime rules can't go wrong yet."
            : settled
              ? "Wrong bank details are caught before they are loaded."
              : "Overtime rules and supplier bank details.",
    },
    {
      step: "Benefit",
      value: now.fixes.toLocaleString("en-AU"),
      unit: "fewer fixes a year",
      change: diff(now.fixes, BASE.fixes, many("fix saved", "fixes saved")),
      tone: now.fixes < BASE.fixes ? "bad" : "good",
      why: later
        ? "Payroll keeps correcting about 14 pays a fortnight."
        : sooner
          ? `The first savings arrive in month ${now.month + 1}.`
          : "Invoices and pays nobody corrects, once each target is met.",
    },
  ];
}
