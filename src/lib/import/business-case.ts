/**
 * The business case: what the programme costs, what it gives back in dollars,
 * and when it pays for itself. People enter every amount. Nothing here is
 * estimated for them, and a total says how many amounts are still missing.
 */
import { logActivity } from "./activity";
import { resourceTotals } from "./scenarios";
import { setSession, type Session } from "./session";

export type CaseLine = {
  id: string;
  side: "cost" | "benefit";
  name: string;
  /** Paid or gained once, before go-live for a cost. */
  once?: number | null;
  /** Every year after go-live. */
  yearly?: number | null;
  /** Benefits: the first year it shows, 1 being the first after go-live. */
  from?: number | null;
  /** Benefits: how much of it to count, in percent. Unset counts all of it. */
  sure?: number | null;
  /** Benefits: whether it takes money out of a budget, or only frees time. */
  cash?: boolean;
  /** Where the amount comes from: a quote, a contract, payroll. */
  source?: string;
  /** The benefit in the register it puts a value on. */
  benefit?: string;
  gone?: boolean;
};
export type BizCase = {
  lines?: CaseLine[];
  /** Years counted after go-live. */
  years?: number;
  /** Allowance on one-off costs, in percent. */
  contingency?: number | null;
  /** To bring later years back to today's money, in percent. */
  discount?: number | null;
  recommendation?: string;
};

const COSTS: [string, string][] = [
  ["licence", "Licences or subscription"],
  ["partner", "Implementation partner"],
  ["internal", "Your own people and backfill"],
  ["integration", "Integrations and extensions"],
  ["data", "Data cleansing and migration"],
  ["training", "Training and change"],
  ["support", "Support and running costs"],
  ["old", "Running the old system until it is switched off"],
];
const SAVED = "stops";

/** The usual lines and one for each benefit in the register, with what people entered on them. */
export function caseLines(s: Session): CaseLine[] {
  const mine = new Map((s.bizCase?.lines ?? []).map((l) => [l.id, l]));
  const usual: CaseLine[] = [
    ...COSTS.map(([id, name]): CaseLine => ({ id, side: "cost", name })),
    { id: SAVED, side: "benefit", name: "Old licences and contracts that stop", cash: true },
    ...(s.benefits.data?.benefits ?? [])
      .filter((b) => b?.id && b.title)
      .map((b): CaseLine => ({
        id: `benefit:${b.id}`,
        side: "benefit",
        name: b.title,
        benefit: b.id,
      })),
  ];
  const ids = new Set(usual.map((l) => l.id));
  return [
    ...usual.map((l) => ({ ...l, ...mine.get(l.id) })),
    ...[...mine.values()].filter((l) => !ids.has(l.id)),
  ];
}

/** The cost of the team in the plan's resource lines, offered for the internal line. */
export const teamCost = (s: Session) => resourceTotals(s.resources).cost;

export const yearsOf = (s: Session) => Math.min(15, Math.max(1, s.bizCase?.years ?? 5));
const has = (n: number | null | undefined): n is number =>
  typeof n === "number" && Number.isFinite(n);
export const valued = (l: CaseLine) => has(l.once) || has(l.yearly);

export type CaseYear = {
  year: number;
  cost: number;
  benefit: number;
  net: number;
  running: number;
};
export type CaseSums = {
  years: CaseYear[];
  cost: number;
  benefit: number;
  /** Benefits that come out of a budget. */
  cash: number;
  net: number;
  /** In today's money. Missing until someone sets the rate. */
  npv: number | null;
  /** Years after go-live until it has paid for itself. Null when it doesn't within the period. */
  payback: number | null;
  contingency: number;
  missing: CaseLine[];
};

/** Year 0 is everything before go-live. */
export function caseSums(s: Session): CaseSums {
  const lines = caseLines(s).filter((l) => !l.gone);
  const span = yearsOf(s);
  const costs = lines.filter((l) => l.side === "cost");
  const gains = lines.filter((l) => l.side === "benefit");
  const once = costs.reduce((n, l) => n + (l.once ?? 0), 0);
  const contingency = (once * (s.bizCase?.contingency ?? 0)) / 100;
  const gain = (l: CaseLine, year: number) => {
    const from = Math.max(1, l.from ?? 1);
    const raw = (year === from ? (l.once ?? 0) : 0) + (year >= from ? (l.yearly ?? 0) : 0);
    return (raw * (l.sure ?? 100)) / 100;
  };
  let running = 0;
  const years = Array.from({ length: span + 1 }, (_, year): CaseYear => {
    const cost = year === 0 ? once + contingency : costs.reduce((n, l) => n + (l.yearly ?? 0), 0);
    const benefit = year === 0 ? 0 : gains.reduce((n, l) => n + gain(l, year), 0);
    running += benefit - cost;
    return { year, cost, benefit, net: benefit - cost, running };
  });
  const sum = (f: (y: CaseYear) => number) => years.reduce((n, y) => n + f(y), 0);
  const rate = s.bizCase?.discount;
  const at = years.findIndex((y, i) => i > 0 && y.running >= 0);
  const before = at > 0 ? years[at - 1]!.running : 0;
  return {
    years,
    cost: sum((y) => y.cost),
    benefit: sum((y) => y.benefit),
    cash: years.reduce(
      (n, y) =>
        n + (y.year ? gains.filter((l) => l.cash).reduce((m, l) => m + gain(l, y.year), 0) : 0),
      0,
    ),
    net: sum((y) => y.net),
    npv: has(rate) ? years.reduce((n, y) => n + y.net / (1 + rate / 100) ** y.year, 0) : null,
    payback:
      at > 0 && sum((y) => y.cost) > 0
        ? at - 1 + (years[at]!.net > 0 ? Math.min(1, -before / years[at]!.net) : 0)
        : null,
    contingency,
    missing: lines.filter((l) => !valued(l)),
  };
}

const write = (f: (c: BizCase) => BizCase) =>
  setSession((cur) => ({ bizCase: f(cur.bizCase ?? {}) }));

export const setCase = (patch: Partial<BizCase>) => write((c) => ({ ...c, ...patch }));

export function setCaseLine(line: CaseLine, patch: Partial<CaseLine>) {
  write((c) => {
    const lines = c.lines ?? [];
    const next = { ...line, ...patch };
    return {
      ...c,
      lines: lines.some((l) => l.id === line.id)
        ? lines.map((l) => (l.id === line.id ? next : l))
        : [...lines, next],
    };
  });
}

export function addCaseLine(side: CaseLine["side"]) {
  write((c) => ({
    ...c,
    lines: [...(c.lines ?? []), { id: `own:${crypto.randomUUID()}`, side, name: "" }],
  }));
}

export function takeOutLine(line: CaseLine) {
  setCaseLine(line, { gone: true });
  logActivity("row-edited", "Plan", `Took out of the business case: ${line.name || "a line"}`);
}

/** At least one amount has been entered, so there is something to hand over. */
export const caseBookReady = (s: Session) => caseLines(s).some((l) => !l.gone && valued(l));
