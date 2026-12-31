import { z } from "zod";

import { allCountries, allIndustries, allOrgTypes, allSizes } from "@/content/context";

import { VENDORS } from "./guesses";
import { GOLIVE, ROLES } from "./intake-options";

/**
 * What the model returns when it reads a client's notes. Two shapes:
 *
 * - The outline: which processes the notes cover, fast, so the person can pick
 *   what to draw while the files are still being read.
 * - One current-state map per process, modelled on the maps Trev draws by hand
 *   for clients in Miro: vertical lanes per actor, numbered steps with a
 *   one-line detail, who or what does each step, pain points, decisions and
 *   gaps (what the notes don't say), plus the narrative around the diagram.
 *
 * Every step cites the cells it came from, so a reviewer can check it.
 */

// ---------------------------------------------------------------- outline

/** What the files say about the organisation itself, to pre-fill the intake. */
export const CompanySchema = z.object({
  organisation: z.string(),
  role: z.string(),
  industry: z.string(),
  size: z.string(),
  vendor: z.string(),
  golive: z.string(),
  /** Private, listed, government and so on, when the sources say. */
  orgType: z.string().optional(),
  /** The country they operate in, when the sources say. */
  country: z.string().optional(),
  /** Why the programme is happening now, in the sources' words. */
  whyNow: z.string().optional(),
  /** Systems and tools the sources name as in use today. */
  systems: z.array(z.string()).optional(),
  /** Of those, the ones the sources say the new ERP replaces. */
  replacing: z.array(z.string()).optional(),
  constraints: z.array(z.string()).optional(),
  evidence: z.string(),
});
export type Company = z.infer<typeof CompanySchema>;

/** Whether the sources are about work an ERP runs, so off-topic files get a fair warning. */
const FitSchema = z.object({
  erp: z.enum(["yes", "partly", "no"]),
  about: z.string(),
  why: z.string(),
});
export type ErpFit = z.infer<typeof FitSchema>;

export const OutlineSchema = z.object({
  fit: FitSchema.optional(),
  title: z.string(),
  company: CompanySchema.optional(),
  processes: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      valueStream: z.string(),
      covers: z.string(),
      evidence: z.string(),
      enough: z.boolean(),
    }),
  ),
  /** How the processes hand off to each other, for the overview map. */
  links: z.array(z.object({ from: z.string(), to: z.string(), label: z.string() })).optional(),
});
export type Outline = z.infer<typeof OutlineSchema>;
export type OutlineProcess = Outline["processes"][number];

// ---------------------------------------------------------------- one map

const LaneKind = z.enum(["role", "team", "system", "external"]);
const StepKind = z.enum(["start", "task", "decision", "wait", "end", "gap"]);
const DoneBy = z.enum(["person", "system", ""]);
const Severity = z.enum(["high", "medium", "low", ""]);

export const MapSchema = z.object({
  id: z.string(),
  name: z.string(),
  valueStream: z.string(),
  whatThisIs: z.string(),
  howItDiffers: z.string(),
  lanes: z.array(z.object({ id: z.string(), name: z.string(), sub: z.string(), kind: LaneKind })),
  steps: z.array(
    z.object({
      id: z.string(),
      lane: z.string(),
      kind: StepKind,
      title: z.string(),
      detail: z.string(),
      doneBy: DoneBy,
      tag: z.string(),
      pain: z.string(),
      severity: Severity,
      /**
       * How an existing pain will be addressed in the future state
       * (strategies / options). Person-authored; not produced by the model.
       */
      strategies: z.string().optional(),
      /**
       * How an existing note (or the step overall) will be addressed /
       * resolved in the future state. Person-authored.
       */
      resolution: z.string().optional(),
      /** Where the work goes next. On the step, so arrows draw as each step arrives. */
      next: z.array(z.object({ to: z.string(), label: z.string() })).optional(),
      sources: z.array(z.string()),
      /**
       * Person edited this step on the map. Not produced by the model; kept
       * so a redraw can re-apply the change.
       */
      edited: z.boolean().optional(),
      /** Put there in the map editor, so a redraw carries it over. */
      added: z.boolean().optional(),
      /** Title before the first edit, used to match after a redraw renumbers ids. */
      wasTitle: z.string().optional(),
      /** This task used to be a gap the person filled during validation. */
      filledFromGap: z.boolean().optional(),
      /**
       * Gap marked validated — not needed. Stays on the diagram (solid), but
       * leaves the open “Gaps to validate” count.
       */
      closed: z.boolean().optional(),
      /** Future state maps only: how the step compares with today. */
      change: z.enum(["same", "changed", "new"]).optional(),
      /** Future state maps only: the numbers of today's steps it takes over from. */
      today: z.array(z.string()).optional(),
    }),
  ),
  /** Maps saved before arrows moved onto the steps. */
  flows: z.array(z.object({ from: z.string(), to: z.string(), label: z.string() })).optional(),
  howItWorksToday: z.array(z.object({ stepId: z.string(), text: z.string() })),
  whereItGoesWrong: z.array(
    z.object({
      title: z.string(),
      text: z.string(),
      /** Options or strategies recorded while validating the pain. */
      strategies: z.string().optional(),
      notes: z.string().optional(),
      /** Validated / closed — no longer an open pain to work. */
      closed: z.boolean().optional(),
      edited: z.boolean().optional(),
    }),
  ),
  changeImpact: z.string(),
  whoIsInvolved: z.array(z.object({ role: z.string(), where: z.string(), does: z.string() })),
  systems: z.array(z.string()),
  records: z.array(z.string()),
  notCovered: z.string(),
  /**
   * AI still emits plain strings; after a person edits one we keep an object.
   * Readers should go through `asQuestions`.
   */
  openQuestions: z.array(
    z.union([
      z.string(),
      z.object({
        text: z.string(),
        answer: z.string().optional(),
        notes: z.string().optional(),
        status: z.enum(["open", "addressed", "answered"]).optional(),
        edited: z.boolean().optional(),
      }),
    ]),
  ),
  /**
   * Assumed facts the map rests on. Optional: older drawings and the AI schema
   * may omit it; the UI always offers an empty section to fill.
   */
  assumptions: z
    .array(
      z.object({
        text: z.string(),
        strategies: z.string().optional(),
        notes: z.string().optional(),
        status: z.enum(["assumed", "confirmed", "challenged"]).optional(),
        edited: z.boolean().optional(),
      }),
    )
    .optional(),
  /**
   * BA elicitation layers beyond the process swimlanes. Optional on maps drawn
   * before stakeholders / personas / change / workshops / requirements were
   * first-class; UI falls back to whoIsInvolved and changeImpact when absent.
   */
  stakeholders: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        area: z.string(),
        raci: z.enum(["R", "A", "C", "I", ""]),
        impact: Severity,
        does: z.string(),
        note: z.string(),
        sources: z.array(z.string()),
      }),
    )
    .optional(),
  personas: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        role: z.string(),
        represents: z.string(),
        today: z.string(),
        needs: z.string(),
        change: z.string(),
        attitude: z.enum(["champion", "neutral", "resistant", ""]),
        sources: z.array(z.string()),
      }),
    )
    .optional(),
  impacts: z
    .array(
      z.object({
        id: z.string(),
        who: z.string(),
        area: z.string(),
        severity: Severity,
        today: z.string(),
        tomorrow: z.string(),
        training: z.string(),
        readiness: z.string(),
        sources: z.array(z.string()),
      }),
    )
    .optional(),
  workshops: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        purpose: z.string(),
        phase: z.enum(["initiation", "planning", "elicitation", "validation", ""]),
        attendees: z.string(),
        outputs: z.string(),
        sources: z.array(z.string()),
      }),
    )
    .optional(),
  requirements: z
    .array(
      z.object({
        id: z.string(),
        text: z.string(),
        kind: z.enum(["functional", "nonfunctional", "constraint", ""]),
        status: z.enum(["draft", "assumed", "confirmed", ""]),
        from: z.string(),
        sources: z.array(z.string()),
      }),
    )
    .optional(),
});
export type ProcessMap = z.infer<typeof MapSchema>;
export type Flow = { from: string; to: string; label: string };
export type Step = ProcessMap["steps"][number];
export type Lane = ProcessMap["lanes"][number];
export type MapPain = ProcessMap["whereItGoesWrong"][number];
export type MapQuestion = Exclude<ProcessMap["openQuestions"][number], string>;
export type MapAssumption = NonNullable<ProcessMap["assumptions"]>[number];
export type MapStakeholder = NonNullable<ProcessMap["stakeholders"]>[number];
export type MapPersona = NonNullable<ProcessMap["personas"]>[number];
export type MapImpact = NonNullable<ProcessMap["impacts"]>[number];
export type MapWorkshop = NonNullable<ProcessMap["workshops"]>[number];
export type MapRequirement = NonNullable<ProcessMap["requirements"]>[number];

/** A map as it streams in: any field may be missing yet. */
export type PartialMap = Partial<ProcessMap>;

const normKey = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** Coerce AI strings and edited objects into one shape. */
export function asQuestions(raw: ProcessMap["openQuestions"] | undefined | null): MapQuestion[] {
  return (raw ?? [])
    .map((q): MapQuestion | null => {
      if (typeof q === "string") {
        const text = q.trim();
        return text ? { text } : null;
      }
      if (q && typeof q.text === "string" && q.text.trim()) return { ...q, text: q.text.trim() };
      return null;
    })
    .filter((q): q is MapQuestion => !!q);
}

/** What the maps still ask and nobody has answered, once each, with the map it is on. */
export function openQuestionsOn(
  maps: { id: string; name: string; map: PartialMap }[],
): { text: string; mapId: string; mapName: string }[] {
  const seen = new Set<string>();
  return maps.flatMap(({ id, name, map }) =>
    asQuestions(map.openQuestions)
      .filter((q) => !q.answer?.trim() && (q.status ?? "open") === "open")
      .filter((q) => !seen.has(normKey(q.text)) && seen.add(normKey(q.text)))
      .map((q) => ({ text: q.text, mapId: id, mapName: map.name ?? name })),
  );
}

export function asPains(raw: ProcessMap["whereItGoesWrong"] | undefined | null): MapPain[] {
  return (raw ?? []).filter(
    (p): p is MapPain => !!p && typeof p.title === "string" && !!p.title.trim(),
  );
}

export function asAssumptions(raw: ProcessMap["assumptions"] | undefined | null): MapAssumption[] {
  return (raw ?? []).filter(
    (a): a is MapAssumption => !!a && typeof a.text === "string" && !!a.text.trim(),
  );
}

/** Prefer structured stakeholders; else lift whoIsInvolved into the same shape. */
export function asStakeholders(map: PartialMap | null | undefined): MapStakeholder[] {
  const structured = (map?.stakeholders ?? []).filter(
    (s): s is MapStakeholder => !!s && typeof s.name === "string" && !!s.name.trim(),
  );
  if (structured.length) return structured;
  return (map?.whoIsInvolved ?? [])
    .filter((w) => w && typeof w.role === "string" && w.role.trim())
    .map((w, i) => ({
      id: `who-${i + 1}`,
      name: w.role.trim(),
      area: w.where?.trim() ?? "",
      raci: "" as const,
      impact: "" as const,
      does: w.does?.trim() ?? "",
      note: "",
      sources: [],
    }));
}

export function asPersonas(map: PartialMap | null | undefined): MapPersona[] {
  return (map?.personas ?? []).filter(
    (p): p is MapPersona => !!p && typeof p.name === "string" && !!p.name.trim(),
  );
}

export function asImpacts(map: PartialMap | null | undefined): MapImpact[] {
  const structured = (map?.impacts ?? []).filter(
    (x): x is MapImpact => !!x && typeof x.who === "string" && !!x.who.trim(),
  );
  if (structured.length) return structured;
  const summary = map?.changeImpact?.trim();
  if (!summary) return [];
  return [
    {
      id: "impact-summary",
      who: "People in this process",
      area: "",
      severity: "",
      today: "",
      tomorrow: summary,
      training: "",
      readiness: "",
      sources: [],
    },
  ];
}

export function asWorkshops(map: PartialMap | null | undefined): MapWorkshop[] {
  return (map?.workshops ?? []).filter(
    (w): w is MapWorkshop => !!w && typeof w.name === "string" && !!w.name.trim(),
  );
}

export function asRequirements(map: PartialMap | null | undefined): MapRequirement[] {
  return (map?.requirements ?? []).filter(
    (r): r is MapRequirement => !!r && typeof r.text === "string" && !!r.text.trim(),
  );
}

export function questionKey(q: MapQuestion | string) {
  return normKey(typeof q === "string" ? q : q.text);
}

export function painKey(p: Pick<MapPain, "title">) {
  return normKey(p.title);
}

export function assumptionKey(a: Pick<MapAssumption, "text">) {
  return normKey(a.text);
}

// ---------------------------------------------------------------- JSON Schema for the API

const str = { type: "string" } as const;
const strs = { type: "array", items: str } as const;
const en = (values: readonly string[]) => ({ type: "string", enum: [...values] });
const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const arr = (items: unknown) => ({ type: "array", items });

export const outlineJsonSchema = obj({
  fit: obj({ erp: en(["yes", "partly", "no"]), about: str, why: str }),
  title: str,
  company: obj({
    organisation: str,
    role: en([...ROLES.filter((r) => r !== "Something else"), ""]),
    industry: en([...allIndustries, ""]),
    size: en([...allSizes, ""]),
    vendor: en([...VENDORS, "Another system", ""]),
    golive: en([...GOLIVE.filter((g) => g !== "Not set yet"), ""]),
    orgType: en([...allOrgTypes, ""]),
    country: en([...allCountries, ""]),
    whyNow: str,
    systems: arr(str),
    replacing: arr(str),
    constraints: arr(str),
    evidence: str,
  }),
  processes: arr(
    obj({
      id: str,
      name: str,
      valueStream: str,
      covers: str,
      evidence: str,
      enough: { type: "boolean" },
    }),
  ),
  links: arr(obj({ from: str, to: str, label: str })),
});

// Field order matters: the map streams in this order, so the diagram (lanes,
// then steps, each carrying its outgoing arrows) arrives first and the
// narrative after it.
export const mapJsonSchema = obj({
  id: str,
  name: str,
  valueStream: str,
  whatThisIs: str,
  howItDiffers: str,
  lanes: arr(obj({ id: str, name: str, sub: str, kind: en(LaneKind.options) })),
  steps: arr(
    obj({
      id: str,
      lane: str,
      kind: en(StepKind.options),
      title: str,
      detail: str,
      doneBy: en(DoneBy.options),
      tag: str,
      pain: str,
      severity: en(Severity.options),
      next: arr(obj({ to: str, label: str })),
      sources: strs,
    }),
  ),
  howItWorksToday: arr(obj({ stepId: str, text: str })),
  whereItGoesWrong: arr(obj({ title: str, text: str })),
  changeImpact: str,
  whoIsInvolved: arr(obj({ role: str, where: str, does: str })),
  systems: strs,
  records: strs,
  notCovered: str,
  openQuestions: strs,
});

/**
 * The people and change side of a map, asked for on its own once the map is
 * drawn. The AI service refuses an answer format this big in one piece: with
 * these five lists inside mapJsonSchema every map failed with error 400.
 */
export const layersJsonSchema = obj({
  stakeholders: arr(
    obj({
      id: str,
      name: str,
      area: str,
      raci: en(["R", "A", "C", "I", ""]),
      impact: en(Severity.options),
      does: str,
      note: str,
      sources: strs,
    }),
  ),
  personas: arr(
    obj({
      id: str,
      name: str,
      role: str,
      represents: str,
      today: str,
      needs: str,
      change: str,
      attitude: en(["champion", "neutral", "resistant", ""]),
      sources: strs,
    }),
  ),
  impacts: arr(
    obj({
      id: str,
      who: str,
      area: str,
      severity: en(Severity.options),
      today: str,
      tomorrow: str,
      training: str,
      readiness: str,
      sources: strs,
    }),
  ),
  workshops: arr(
    obj({
      id: str,
      name: str,
      purpose: str,
      phase: en(["initiation", "planning", "elicitation", "validation", ""]),
      attendees: str,
      outputs: str,
      sources: strs,
    }),
  ),
  requirements: arr(
    obj({
      id: str,
      text: str,
      kind: en(["functional", "nonfunctional", "constraint", ""]),
      status: en(["draft", "assumed", "confirmed", ""]),
      from: str,
      sources: strs,
    }),
  ),
});

// ---------------------------------------------------------------- tidy-up

/**
 * Makes a (possibly half-streamed) map safe to draw: keeps only complete
 * steps, gives stray steps a lane, drops flows to steps that don't exist yet,
 * and removes empty lanes.
 */
export function drawable(map: PartialMap): {
  lanes: Lane[];
  steps: Step[];
  flows: Flow[];
} {
  const steps = (map.steps ?? []).filter(
    (s): s is Step =>
      // sources is the last field, so its presence means the step has streamed in whole.
      !!s && typeof s.id === "string" && typeof s.lane === "string" && Array.isArray(s.sources),
  );
  const lanes = [...(map.lanes ?? [])].filter(
    (l): l is Lane => !!l && typeof l.id === "string" && !!l.name,
  );
  const laneIds = new Set(lanes.map((l) => l.id));
  for (const s of steps) {
    if (!laneIds.has(s.lane)) {
      lanes.push({ id: s.lane, name: s.lane || "Unassigned", sub: "", kind: "role" });
      laneIds.add(s.lane);
    }
  }
  const ids = new Set(steps.map((s) => s.id));
  const seen = new Set<string>();
  const all: Flow[] = [
    ...(map.flows ?? []),
    ...steps.flatMap((s) =>
      (s.next ?? []).map((n) => ({ from: s.id, to: n?.to, label: n?.label ?? "" })),
    ),
  ];
  const flows = all.filter((f) => {
    if (!f || !ids.has(f.from) || !ids.has(f.to) || f.from === f.to) return false;
    const key = `${f.from}>${f.to}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const used = new Set(steps.map((s) => s.lane));
  return { lanes: lanes.filter((l) => used.has(l.id)), steps, flows };
}

/** Step numbers as the reader sees them: 1, 2, 3 for steps and G1, G2 for gaps, in flow order. */
export function numberSteps(order: Step[]): Map<string, string> {
  const out = new Map<string, string>();
  let n = 0;
  let g = 0;
  for (const s of order) out.set(s.id, s.kind === "gap" ? `G${++g}` : String(++n));
  return out;
}

export const counts = (map: PartialMap) => {
  const steps = (map.steps ?? []).filter(Boolean);
  return {
    steps: steps.filter((s) => s.kind !== "gap").length,
    pains: steps.filter((s) => s.pain).length,
    /** Open gaps only — closed (validated) gaps stay on the diagram separately. */
    gaps: steps.filter((s) => s.kind === "gap" && !s.closed).length,
    roles: (map.lanes ?? []).length,
    stakeholders: asStakeholders(map).length,
    personas: asPersonas(map).length,
    impacts: asImpacts(map).length,
    workshops: asWorkshops(map).length,
    requirements: asRequirements(map).length,
  };
};
