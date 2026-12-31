/**
 * The future state process map for one process: how it typically runs in a
 * well-run organisation with a modern ERP, drawn beside the current-state map
 * it answers. The flow is generic good practice and says so. The current map
 * is used for three things only: naming today's step beside each future one,
 * saying what stops, and the recommendations on what is still to decide.
 */
import { drawable, numberSteps, type PartialMap, type ProcessMap, type Step } from "./process-map";
import {
  decisionKey,
  digestScopeLines,
  mapsForAi,
  digestMaps,
  dispositionLabel,
  futureDecisions,
  type DesignDecision,
  type FutureStep,
} from "./phase2";
import { getSession, setSession, type DecisionChoice, type MapRun, type Session } from "./session";
import { flowOrder } from "./swimlane-layout";
import { fingerprint, generate, KEEP, logOutput, restoreVersion, type Version } from "./versions";

/** How a future step compares with today. */
export const CHANGES = ["same", "changed", "new"] as const;
export type Change = (typeof CHANGES)[number];
export const changeLabel: Record<Change, string> = {
  same: "Same as today",
  changed: "Changed",
  new: "New",
};

/** Something people do today that the future flow no longer needs. */
export type Stop = { steps: string[]; what: string; why: string };
/** An open choice, pinned to the future step it decides. */
export type FutureDecision = Pick<
  DesignDecision,
  "question" | "recommendation" | "why" | "confidence"
> & { step: string };

export type FutureMap = {
  /** What the flow rests on: generic good practice, not this organisation's design. */
  basis: string;
  map: PartialMap;
  stops: Stop[];
  decisions: FutureDecision[];
  /** The real-world steps to settle their own version. */
  decide: FutureStep[];
};

// ---------------------------------------------------------------- what the AI returns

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

// Lanes, then steps, so the drawing arrives first. `today` is each step's last
// field: once it is there, the step has come through whole.
export const futureJsonSchema = obj({
  basis: str,
  whatThisIs: str,
  lanes: arr(
    obj({ id: str, name: str, sub: str, kind: en(["role", "team", "system", "external"]) }),
  ),
  steps: arr(
    obj({
      id: str,
      lane: str,
      kind: en(["start", "task", "decision", "wait", "end"]),
      title: str,
      detail: str,
      doneBy: en(["person", "system", ""]),
      tag: str,
      change: en(CHANGES),
      next: arr(obj({ to: str, label: str })),
      today: strs,
    }),
  ),
  stops: arr(obj({ steps: strs, what: str, why: str })),
  decisions: arr(
    obj({
      step: str,
      question: str,
      recommendation: str,
      why: str,
      confidence: en(["high", "medium", "low"]),
    }),
  ),
  decide: arr(obj({ step: str, who: str, output: str })),
});

export type FutureRaw = {
  basis?: string;
  whatThisIs?: string;
  lanes?: ProcessMap["lanes"];
  steps?: (Pick<Step, "id" | "lane" | "title" | "detail" | "doneBy" | "tag" | "next"> & {
    kind: Exclude<Step["kind"], "gap">;
    change: Change;
    today: string[];
  })[];
  stops?: Stop[];
  decisions?: FutureDecision[];
  decide?: FutureStep[];
};

/** "Step 4" and "4" are the same step. */
const stepNo = (x: string) => x.replace(/^steps?\s*/i, "").trim();

/** The answer, or as much of it as has streamed in, in the shape every map tool here reads. */
export function toFuture(
  raw: FutureRaw,
  run: { id: string; name: string; stream: string },
): FutureMap {
  return {
    basis: raw.basis ?? "",
    map: {
      id: run.id,
      name: run.name,
      valueStream: run.stream,
      whatThisIs: raw.whatThisIs ?? "",
      lanes: (raw.lanes ?? []).filter(Boolean),
      steps: (raw.steps ?? [])
        .filter((s) => s && Array.isArray(s.today))
        .map((s) => ({
          ...s,
          today: s.today
            .filter((t) => typeof t === "string")
            .map(stepNo)
            .filter(Boolean),
          pain: "",
          severity: "" as const,
          sources: [],
        })),
    },
    stops: (raw.stops ?? [])
      .filter((x) => x?.what && typeof x.why === "string")
      .map((x) => ({ ...x, steps: (x.steps ?? []).map(stepNo).filter(Boolean) })),
    decisions: (raw.decisions ?? []).filter((d) => d?.question && d.confidence),
    decide: (raw.decide ?? []).filter((d) => d?.step),
  };
}

// ---------------------------------------------------------------- reading one

/** Steps in reading order with the numbers the map shows. */
export const ordered = (map: PartialMap) => {
  const { steps, flows } = drawable(map);
  const order = flowOrder(steps, flows).order;
  return { order, nums: numberSteps(order) };
};

export type TodayRow = {
  num: string;
  title: string;
  pain: string;
  /** Where it goes: the future steps that take its place. */
  becomes: { num: string; title: string; change: Change }[];
  stop?: Stop;
};

/** Every step on the current map and what becomes of it, then what is brand new. */
export function fromToday(
  current: PartialMap,
  f: FutureMap,
): { rows: TodayRow[]; added: { num: string; title: string; detail: string }[] } {
  const now = ordered(current);
  const next = ordered(f.map);
  const rows = now.order
    .filter((s) => !(s.kind === "gap" && s.closed))
    .map((s): TodayRow => {
      const num = now.nums.get(s.id) ?? "";
      const stop = f.stops.find((x) => x.steps.includes(num));
      return {
        num,
        title: s.title,
        pain: s.pain,
        becomes: next.order
          .filter((n) => (n.today ?? []).includes(num))
          .map((n) => ({
            num: next.nums.get(n.id) ?? "",
            title: n.title,
            change: n.change ?? "changed",
          })),
        ...(stop ? { stop } : {}),
      };
    });
  const added = next.order
    .filter((n) => (n.change ?? "new") === "new" && !(n.today ?? []).length)
    .map((n) => ({ num: next.nums.get(n.id) ?? "", title: n.title, detail: n.detail }));
  return { rows, added };
}

export function changeCounts(f: FutureMap) {
  const steps = drawable(f.map).steps;
  const of = (c: Change) => steps.filter((s) => (s.change ?? "same") === c).length;
  return { steps: steps.length, same: of("same"), changed: of("changed"), new: of("new") };
}

/** What was picked for a decision, in words, or "" while it is open. */
export function pickedFor(
  choices: DecisionChoice | undefined,
  stream: string,
  d: DesignDecision,
): string {
  const c = choices?.[decisionKey(stream, d)];
  if (!c) return "";
  return c.status === "accepted" ? d.recommendation : c.note || "Something else (not written down)";
}

// ---------------------------------------------------------------- making one

const streamOf = (run: MapRun) => run.map.valueStream || "Other";
const nameOf = (run: MapRun) => run.map.name ?? run.name;

/**
 * Answers of their own that this flow has to follow: on this process, or on
 * the value stream's blueprint. Accepting our recommendation changes nothing,
 * because the flow is already drawn that way.
 */
function ownAnswers(s: Session, run: MapRun): string {
  const stream = streamOf(run);
  const others = new Set(s.runs.filter((r) => r.id !== run.id).map(nameOf));
  return Object.entries(s.decisionChoice ?? {})
    .filter(([, c]) => c.status === "alternative" && c.note?.trim())
    .map(([k, c]) => ({ at: k.split("::"), note: c.note!.trim() }))
    .filter(({ at }) => at[0] === stream && !others.has(at[1] ?? ""))
    .map(({ at, note }) => `- ${at.slice(2).join("::")} THEIR ANSWER: ${note}`)
    .sort()
    .join("\n");
}

/** What it stands on: this process as it runs today, and the choices they have made. */
export function futureText(s: Session, run: MapRun, maps = digestMaps): string {
  const own = ownAnswers(s, run);
  return `${maps([run])}${own ? `\n\n# Decisions they have made differently\n${own}` : ""}`;
}

/** What is sent as well, so names and questions line up with work already done. */
function futureSend(s: Session, run: MapRun): string {
  const stream = streamOf(run);
  const lines = digestScopeLines(s, run.id);
  const systems = (s.connects.data?.systems ?? [])
    .filter((x) => x?.name)
    .map((x) => `- ${x.name} (${x.role}): ${dispositionLabel[x.disposition] ?? x.disposition}`)
    .join("\n");
  const asked = (s.blueprints[stream]?.data?.decisions ?? [])
    .filter((d) => d?.question)
    .map((d) => `- ${d.question} (recommended: ${d.recommendation})`)
    .join("\n");
  return [
    futureText(s, run, mapsForAi),
    lines && `# Scope for this process\n${lines}`,
    systems && `# Systems and what is likely to happen to each\n${systems}`,
    asked && `# Decisions already on the ${stream} blueprint\n${asked}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function futureInputsNow(runId: string): string | null {
  const s = getSession();
  const run = s.runs.find((r) => r.id === runId);
  return run ? fingerprint("future", futureText(s, run), s.intake, runId) : null;
}

/** Draws the future state of one process. */
export function startFuture(runId: string): Promise<boolean> {
  const s = getSession();
  const run = s.runs.find((r) => r.id === runId && r.status === "done");
  if (!run) return Promise.resolve(false);
  const name = nameOf(run);
  return generate<FutureMap, FutureRaw>({
    mode: "future",
    stream: runId,
    label: name,
    process: {
      id: runId.slice(0, 80),
      name: name.slice(0, 300),
      covers: (run.map.whatThisIs || run.covers || "").slice(0, 2000),
    },
    text: futureText(s, run),
    send: futureSend(s, run),
    get: () => getSession().futures[runId],
    set: (p) => setSession((cur) => ({ futures: { ...cur.futures, [runId]: p } })),
    parse: (raw) => toFuture(raw, { id: runId, name, stream: streamOf(run) }),
  });
}

export function restoreFuture(runId: string, index: number) {
  const s = getSession();
  const picked = s.futures[runId]?.history?.[index];
  setSession((cur) => {
    const p = cur.futures[runId];
    return p ? { futures: { ...cur.futures, [runId]: restoreVersion(p, index) } } : {};
  });
  const run = s.runs.find((r) => r.id === runId);
  if (picked)
    logOutput(
      "version-restored",
      "future",
      run ? nameOf(run) : "",
      `The version made on ${new Date(picked.at).toLocaleString("en-AU")}`,
    );
}

/** Saves a hand edit. The drawing before it stays in Versions. */
export function saveFutureEdit(runId: string, next: PartialMap) {
  setSession((cur) => {
    const p = cur.futures[runId];
    if (!p?.data) return {};
    const before: Version<FutureMap> = {
      at: p.madeAt ?? new Date().toISOString(),
      data: p.data,
      note: "Before a hand edit",
      ...(p.inputs ? { inputs: p.inputs } : {}),
      ...(p.basis ? { basis: p.basis } : {}),
    };
    const map: PartialMap = {
      ...next,
      // A step someone adds in the editor has no counterpart today.
      steps: (next.steps ?? []).map((x) => (x.change ? x : { ...x, change: "new", today: [] })),
    };
    return {
      futures: {
        ...cur.futures,
        [runId]: {
          ...p,
          data: { ...p.data, map },
          madeAt: new Date().toISOString(),
          history: [before, ...(p.history ?? [])].slice(0, KEEP),
        },
      },
    };
  });
}

/** What a future state map's downloads carry besides the drawing. */
export function futureExtras(s: Session, run: MapRun, data: FutureMap) {
  return {
    data,
    decisions: futureDecisions(s, run.id).map((d) => ({
      d,
      picked: pickedFor(s.decisionChoice, streamOf(run), d),
    })),
    changes: fromToday(run.map, data),
  };
}

/** Steps whose decision nobody has made yet, to mark on the drawing. */
export function openSteps(s: Session, run: MapRun, data: FutureMap): Set<string> {
  const rows = futureDecisions(s, run.id);
  return new Set(
    data.decisions
      .filter((d) => d.question)
      .filter((d, i) => d.step && rows[i] && !pickedFor(s.decisionChoice, streamOf(run), rows[i]))
      .map((d) => d.step),
  );
}

/** Every process with a finished future state, in the order the maps are in. */
export function futureMaps(s: Session, inLens: (mapId: string) => boolean = () => true) {
  return s.runs.flatMap((run) => {
    const p = s.futures?.[run.id];
    if (run.status !== "done" || p?.status !== "done" || !p.data || !inLens(run.id)) return [];
    return [
      {
        run,
        stream: streamOf(run),
        name: nameOf(run),
        data: p.data,
        madeAt: p.madeAt,
      },
    ];
  });
}
