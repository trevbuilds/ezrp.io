/**
 * Benefit: what the programme is for, and whether it is landing. Each benefit
 * starts from a pain point or gap on a map, runs through a capability in
 * scope, and has a measure, a baseline, a target and an owner. Readings are
 * recorded month by month from go-live.
 */

import { digestMaps, digestSettled, fitLabel, gateDates, mapsForAi, type Phase } from "./phase2";
import type { Readme, SheetOut } from "@/lib/xlsx-write";
import { getSession, setSession, type Session } from "./session";
import { steadyIds } from "./stable-ids";
import { fingerprint, generate } from "./versions";

export type Benefit = {
  id: string;
  title: string;
  measure: string;
  /** "down" when a lower number is better (days to pay), "up" otherwise. */
  direction: "up" | "down";
  unit: string;
  baseline: string;
  baselineValue: number | null;
  baselineHow: string;
  target: string;
  targetValue: number | null;
  targetMonth: number;
  owner: string;
  map: string;
  steps: string[];
  pain: string;
  capability: string;
  capabilityRef: string;
  objective: string;
  howMeasured: string;
  /** Written by the person rather than traced from a map: kept when the register is made again. */
  own?: boolean;
};
export type Benefits = { objectives: string[]; benefits: Benefit[] };

/** As the model writes it: a number is always present, with a flag for whether it is known. */
type RawBenefits = { objectives?: string[]; benefits?: (Benefit & { baselineKnown?: boolean })[] };
function normalise(raw: RawBenefits): Benefits {
  return {
    objectives: raw.objectives ?? [],
    benefits: (raw.benefits ?? [])
      .filter((b) => b?.id && b.title)
      .map(({ baselineKnown, ...b }) => ({
        ...b,
        steps: b.steps ?? [],
        baselineValue: baselineKnown === false ? null : (b.baselineValue ?? null),
        targetValue: b.targetValue ?? null,
      })),
  };
}

export type Reading = { month: number; value: number };
export type BenefitTrack = {
  who?: string;
  baselineValue?: number | null;
  targetValue?: number | null;
  readings?: Reading[];
  /** A status set by hand, in place of the one worked out from the readings. */
  status?: BenefitStatus;
};

const str = { type: "string" } as const;
const num = { type: "number" } as const;
const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

export const benefitsJsonSchema = obj({
  objectives: { type: "array", items: str },
  benefits: {
    type: "array",
    items: obj({
      id: str,
      title: str,
      measure: str,
      direction: { type: "string", enum: ["up", "down"] },
      unit: str,
      baseline: str,
      baselineKnown: { type: "boolean" },
      baselineValue: num,
      baselineHow: str,
      target: str,
      targetValue: num,
      targetMonth: { type: "integer" },
      owner: str,
      map: str,
      steps: { type: "array", items: str },
      pain: str,
      capability: str,
      capabilityRef: str,
      objective: str,
      howMeasured: str,
    }),
  },
});

/** Works out the benefits register from the maps, the scope and the integrations. */
/** What the benefits register is made from, as sent to the AI. */
export function benefitsText(s: Session, maps = digestMaps): string {
  const scope = s.scope.data;
  const out = new Set(s.modulesOut ?? []);
  const lines = scope
    ? scope.lines
        .filter((l) => !out.has(l.module))
        .map(
          (l) =>
            `- [${l.id}] ${l.text} (${fitLabel[l.fit] ?? l.fit}; map "${l.map}" ${l.steps.join(", ")})`,
        )
        .join("\n")
    : "(not worked out yet)";
  const ints = (s.connects.data?.integrations ?? [])
    .filter((i) => i?.id)
    .map((i) => `- [${i.id}] ${i.what}`)
    .join("\n");
  return `${maps(s.runs)}\n\n# Scope lines\n${lines}${ints ? `\n\n# Integrations\n${ints}` : ""}${digestSettled(s)}`;
}

export const benefitsInputsNow = () => {
  const s = getSession();
  return fingerprint("benefits", benefitsText(s), s.intake);
};

/** A new register whose benefits keep the ids their owners and readings are recorded under. */
export function steadyBenefits(s: Session): (raw: RawBenefits) => Benefits {
  const prev = s.benefits.data?.benefits ?? [];
  const ids = steadyIds(
    prev,
    [
      ...(s.benefits.history ?? []).flatMap((v) => (v.data?.benefits ?? []).map((b) => b.id)),
      ...Object.keys(s.benefitTrack),
    ],
    (b) => b.title ?? "",
  );
  return (raw) => {
    const next = normalise(raw);
    const { items } = ids(next.benefits);
    const own = prev.filter((b) => b.own && !items.some((x) => x.id === b.id));
    return { ...next, benefits: [...items, ...own] };
  };
}

export function startBenefits() {
  return generate<Benefits, RawBenefits>({
    mode: "benefits",
    text: benefitsText(getSession()),
    send: benefitsText(getSession(), mapsForAi),
    get: () => getSession().benefits,
    set: (p) => setSession({ benefits: p }),
    parse: steadyBenefits(getSession()),
  });
}

export function setBenefitTrack(id: string, patch: BenefitTrack) {
  setSession((cur) => ({
    benefitTrack: { ...cur.benefitTrack, [id]: { ...cur.benefitTrack[id], ...patch } },
  }));
}

/** Sets a status by hand, or clears it (null) so it's worked out from the readings again. */
export function setBenefitStatus(id: string, status: BenefitStatus | null) {
  setSession((cur) => {
    const { status: _old, ...rest } = cur.benefitTrack[id] ?? {};
    return {
      benefitTrack: { ...cur.benefitTrack, [id]: status ? { ...rest, status } : rest },
    };
  });
}

export function addReading(id: string, r: Reading) {
  setSession((cur) => {
    const t = cur.benefitTrack[id] ?? {};
    const readings = [...(t.readings ?? []).filter((x) => x.month !== r.month), r].sort(
      (a, b) => a.month - b.month,
    );
    return { benefitTrack: { ...cur.benefitTrack, [id]: { ...t, readings } } };
  });
}

/** Adds a benefit the person writes themselves. */
export function addBenefit(): string {
  const cur = getSession().benefits.data;
  // The next number nothing is recorded under, so it never inherits old readings.
  const used = new Set([
    ...(cur?.benefits ?? []).map((x) => x.id),
    ...Object.keys(getSession().benefitTrack),
  ]);
  let n = (cur?.benefits.length ?? 0) + 1;
  while (used.has(`B-${String(n).padStart(2, "0")}`)) n++;
  const id = `B-${String(n).padStart(2, "0")}`;
  const b: Benefit = {
    id,
    title: "New benefit",
    measure: "What you will count",
    direction: "up",
    unit: "",
    baseline: "",
    baselineValue: null,
    baselineHow: "Measure it the old way before cutover.",
    target: "",
    targetValue: null,
    targetMonth: 6,
    owner: "",
    map: "",
    steps: [],
    pain: "",
    capability: "",
    capabilityRef: "",
    objective: "",
    howMeasured: "",
    own: true,
  };
  setSession((s) => ({
    benefits: {
      ...s.benefits,
      status: "done",
      data: {
        objectives: s.benefits.data?.objectives ?? [],
        benefits: [...(s.benefits.data?.benefits ?? []), b],
      },
    },
  }));
  return id;
}

export function editBenefit(id: string, patch: Partial<Benefit>) {
  setSession((s) =>
    s.benefits.data
      ? {
          benefits: {
            ...s.benefits,
            data: {
              ...s.benefits.data,
              benefits: s.benefits.data.benefits.map((b) => (b.id === id ? { ...b, ...patch } : b)),
            },
          },
        }
      : {},
  );
}

// ---------------------------------------------------------------- progress

/**
 * Go-live: the "Ready to cut over" gate date, counted from when the project
 * started, as Plan and Deliver do. Counted from today it moved a day every
 * day, so a project without a fixed date never reached it.
 */
export const goLive = (s: Pick<Session, "intake" | "startedAt" | "constraints">) =>
  gateDates(
    s.intake.golive,
    new Date(s.startedAt ?? Date.now()),
    s.constraints?.date,
    s.constraints?.blackout,
  )[3]!;

/** Whole months since go-live (negative before it). */
export function monthsSince(d: Date, now = new Date()): number {
  return (now.getFullYear() - d.getFullYear()) * 12 + now.getMonth() - d.getMonth();
}

export const baselineOf = (b: Benefit, t?: BenefitTrack) =>
  t?.baselineValue !== undefined ? t.baselineValue : b.baselineValue;
export const targetOf = (b: Benefit, t?: BenefitTrack) =>
  t?.targetValue !== undefined ? t.targetValue : b.targetValue;

/** The target in words, following the number once someone has changed it. */
export function targetText(b: Benefit, t?: BenefitTrack): string {
  const v = targetOf(b, t);
  if (v == null || v === b.targetValue) return b.target;
  return b.unit === "%" ? `${v}%` : `${v}${b.unit ? ` ${b.unit}` : ""}`;
}

/** Where the target line says this benefit should be in a given month. */
export function expected(b: Benefit, t: BenefitTrack | undefined, month: number): number | null {
  const base = baselineOf(b, t);
  const target = targetOf(b, t);
  if (base == null || target == null) return null;
  const by = Math.max(1, b.targetMonth || 6);
  const f = Math.min(1, Math.max(0, month / by));
  return base + (target - base) * f;
}

export const BENEFIT_STATUSES = [
  "Baseline needed",
  "Not started",
  "On track",
  "Behind",
  "Realised",
] as const;
export type BenefitStatus = (typeof BENEFIT_STATUSES)[number];

export function statusOfBenefit(b: Benefit, t?: BenefitTrack): BenefitStatus {
  return t?.status ?? derivedStatus(b, t);
}

/** The status the readings point to, before any hand override. */
export function derivedStatus(b: Benefit, t?: BenefitTrack): BenefitStatus {
  const base = baselineOf(b, t);
  const target = targetOf(b, t);
  if (base == null) return "Baseline needed";
  const last = t?.readings?.at(-1);
  if (!last || target == null) return "Not started";
  const better = (x: number, y: number) => (b.direction === "down" ? x <= y : x >= y);
  if (better(last.value, target)) return "Realised";
  const exp = expected(b, t, last.month);
  // Within a tenth of the distance still to cover counts as on track.
  const slack = Math.abs(target - base) * 0.1;
  if (exp == null) return "On track";
  return better(last.value, b.direction === "down" ? exp + slack : exp - slack)
    ? "On track"
    : "Behind";
}

/** The register as a workbook. */
export function benefitSheets(data: Benefits, track: Record<string, BenefitTrack>): SheetOut[] {
  const bs = data.benefits;
  const maxMonth = Math.max(
    0,
    ...bs.flatMap((b) => (track[b.id]?.readings ?? []).map((r) => r.month)),
  );
  const months = Array.from({ length: maxMonth + 1 }, (_, i) => i);
  return [
    {
      name: "Benefits register",
      about: "Every benefit with its measure, baseline, target, owner and status",
      columns: [
        ["Benefit", "The improvement the business expects, in plain words."],
        ["Measure", "What you count to show the benefit is real."],
        ["Baseline", "Today's value. Measure it before go-live or the benefit can't be proven."],
        ["Target", "The value you aim to reach, by the month after go-live shown in By month."],
        [
          "Owner (role)",
          "The business role accountable for realising it. Who is the named person.",
        ],
        [
          "Status",
          "Baseline needed, Not started, On track, Behind or Realised, worked out from your readings.",
        ],
        ["Comes from", "The map and step numbers whose pain point or gap the benefit fixes."],
        ["Capability", "The new capability that makes the benefit possible."],
      ],
      widths: [7, 36, 36, 14, 14, 10, 24, 20, 16, 22, 30, 36, 24, 40],
      rows: [
        [
          "ID",
          "Benefit",
          "Measure",
          "Baseline",
          "Target",
          "By month",
          "Owner (role)",
          "Who",
          "Status",
          "Comes from",
          "Capability",
          "Objective",
          "How it's measured",
          "How to get the baseline",
        ],
        ...bs.map((b) => {
          const t = track[b.id];
          return [
            b.id,
            b.title,
            b.measure,
            baselineOf(b, t) ?? b.baseline,
            targetOf(b, t) ?? b.target,
            b.targetMonth,
            b.owner,
            t?.who ?? "",
            statusOfBenefit(b, t),
            `${b.map} ${b.steps.join(", ")}`.trim(),
            `${b.capabilityRef} ${b.capability}`.trim(),
            b.objective,
            b.howMeasured,
            b.baselineHow,
          ];
        }),
      ] as (string | number)[][],
    },
    {
      name: "Readings",
      about: "Measured values month by month from go-live",
      widths: [7, 36, ...months.map(() => 10)],
      rows: [
        ["ID", "Benefit", ...months.map((m) => (m === 0 ? "Go-live" : `Month ${m}`))],
        ...bs.map((b) => {
          const rs = track[b.id]?.readings ?? [];
          return [b.id, b.title, ...months.map((m) => rs.find((r) => r.month === m)?.value ?? "")];
        }),
      ] as (string | number)[][],
    },
  ];
}

/** README cover for the benefits register workbook. */
export function benefitReadme(
  data: Benefits,
  track: Record<string, BenefitTrack>,
  project: string,
): Readme {
  const bs = data.benefits;
  const st = bs.map((b) => statusOfBenefit(b, track[b.id]));
  const count = (x: string) => st.filter((v) => v === x).length;
  return {
    title: "Benefits register",
    project,
    summary:
      "The benefits your ERP programme has to deliver, each traced to a pain point or gap on your current-state maps, with a measure, a baseline, a target and an owner. Readings track each measure month by month from go-live until the benefit is business as usual.",
    stats: [
      ["Benefits", bs.length],
      ["With an owner named", bs.filter((b) => track[b.id]?.who?.trim()).length],
      ["Baseline needed", count("Baseline needed")],
      ["On track or realised", count("On track") + count("Realised")],
      ["Behind", count("Behind")],
    ],
    howTo: [
      "Name a person for every benefit owner role. A benefit with no owner is rarely realised.",
      'Measure every baseline before go-live, using the method in "How to get the baseline".',
      "Agree each target and its month with the owner and the sponsor.",
      "After go-live, record a reading each month in ezrp and export again for the benefits review.",
      "Close a benefit once it has held at target for three months and is part of normal reporting.",
    ],
    notes: [
      "Targets are suggestions from typical results, not promises. Set your own with the owner.",
      "Step references point to your current-state maps, which hold the evidence for each benefit.",
    ],
  };
}
