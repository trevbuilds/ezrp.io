import { benefitsInputsNow, startBenefits } from "./benefits";
import {
  inputsNow,
  startBlueprint,
  startConnects,
  startRegisters,
  startTests,
  startGotchas,
  startPlan,
  startScope,
  stepNumbers,
} from "./phase2";
import { futureInputsNow, startFuture } from "./future-map";
import { getSession } from "./session";
import { isStale, type Kept } from "./versions";

/**
 * After a map edit, what downstream work was built from those maps — and
 * which of it cites the steps that changed — so the person can preview the
 * knock-on before choosing what to regenerate.
 */

export type ImpactArea = {
  key:
    | "scope"
    | "gotchas"
    | "plan"
    | "connects"
    | "registers"
    | "tests"
    | "blueprint"
    | "future"
    | "benefits";
  label: string;
  stream?: string;
  /** Already out of date vs the edited maps (or never fingerprinted). */
  stale: boolean;
  /** Human lines that cite this map / the edited step numbers. */
  citations: string[];
  regenerate: () => Promise<unknown>;
};

function citesSteps(
  refs: string[] | undefined,
  labels: Set<string>,
  mapId: string,
  mapField: string,
) {
  if (mapField !== mapId) return false;
  if (!labels.size) return true;
  if (!refs?.length) return true;
  return refs.some((r) => {
    const n = r.replace(/^Step\s+/i, "").trim();
    return labels.has(r) || labels.has(n);
  });
}

/**
 * True when regenerating would use different map inputs than what this
 * output was made from. Missing fingerprints count as needing a review —
 * title/note edits land in the digests, so we must not skip them.
 */
function needsReview(p: Kept<unknown> | undefined, now: string): boolean {
  if (!p?.data || p.status !== "done") return false;
  if (!p.inputs) return true;
  return isStale(p, now);
}

/**
 * Build the impact preview for edits on one map. Only areas that already
 * exist are listed; nothing regenerates until the person confirms.
 * Returns an empty array when nothing downstream exists or nothing would
 * change — callers should still tell the person ("No downstream impact").
 */
export function mapEditImpact(runId: string, editedStepIds: string[]): ImpactArea[] {
  const s = getSession();
  const run = s.runs.find((r) => r.id === runId);
  if (!run) return [];
  const stream = run.map.valueStream || "Other";
  const nums = stepNumbers(run.map);
  const labels = new Set(editedStepIds.map((id) => nums.get(id)).filter((n): n is string => !!n));
  const out: ImpactArea[] = [];

  if (s.scope.data && s.scope.status === "done") {
    const lines = s.scope.data.lines.filter((l) => citesSteps(l.steps, labels, runId, l.map));
    const stale = needsReview(s.scope, inputsNow("scope"));
    if (stale || lines.length) {
      out.push({
        key: "scope",
        label: "Scope",
        stale,
        citations: lines.slice(0, 6).map((l) => l.text),
        regenerate: () => startScope(),
      });
    }
  }

  if (s.gotchas.data && s.gotchas.status === "done") {
    const items = s.gotchas.data.gotchas.filter((g) => citesSteps(g.steps, labels, runId, g.map));
    const stale = needsReview(s.gotchas, inputsNow("gotchas"));
    if (stale || items.length) {
      out.push({
        key: "gotchas",
        label: "Gotchas",
        stale,
        citations: items.slice(0, 6).map((g) => g.title),
        regenerate: () => startGotchas(),
      });
    }
  }

  if (s.connects.data && s.connects.status === "done") {
    const ints = (s.connects.data.integrations ?? []).filter((i) =>
      citesSteps(i.steps, labels, runId, i.map),
    );
    const stale = needsReview(s.connects, inputsNow("connects"));
    if (stale || ints.length) {
      out.push({
        key: "connects",
        label: "Systems and integrations",
        stale,
        citations: ints.slice(0, 6).map((i) => i.what),
        regenerate: () => startConnects(),
      });
    }
  }

  if (s.registers.data && s.registers.status === "done") {
    const rows = [...(s.registers.data.objects ?? []), ...(s.registers.data.reports ?? [])].filter(
      (x) => citesSteps(x.steps, labels, runId, x.map),
    );
    const stale = needsReview(s.registers, inputsNow("registers"));
    if (stale || rows.length) {
      out.push({
        key: "registers",
        label: "Data and reports",
        stale,
        citations: rows.slice(0, 6).map((x) => x.name),
        regenerate: () => startRegisters(),
      });
    }
  }

  if (s.tests.data && s.tests.status === "done") {
    const rows = (s.tests.data.scenarios ?? []).filter((x) =>
      citesSteps(x.steps, labels, runId, x.map),
    );
    const stale = needsReview(s.tests, inputsNow("tests"));
    if (stale || rows.length) {
      out.push({
        key: "tests",
        label: "Test scenarios",
        stale,
        citations: rows.slice(0, 6).map((x) => x.title),
        regenerate: () => startTests(),
      });
    }
  }

  if (s.plan.data && s.plan.status === "done") {
    const stale = needsReview(s.plan, inputsNow("plan"));
    if (stale) {
      out.push({
        key: "plan",
        label: "Plan",
        stale,
        citations: [
          "The plan was built from earlier maps. Regenerating rebuilds tasks and risks from the current maps, scope and gotchas.",
        ],
        regenerate: () => startPlan(),
      });
    }
  }

  const bp = s.blueprints[stream];
  if (bp?.data && bp.status === "done") {
    const stale = needsReview(bp, inputsNow("blueprint", stream));
    if (stale) {
      out.push({
        key: "blueprint",
        label: `Future-state blueprint (${stream})`,
        stream,
        stale,
        citations: ["This value stream's blueprint was built from earlier maps for this stream."],
        regenerate: () => startBlueprint(stream),
      });
    }
  }

  const future = s.futures[runId];
  if (future?.data && future.status === "done") {
    const now = futureInputsNow(runId);
    if (now && needsReview(future, now)) {
      out.push({
        key: "future",
        label: "Future state map",
        stale: true,
        citations: ["Its comparison with today was made from this map before the change."],
        regenerate: () => startFuture(runId),
      });
    }
  }

  if (s.benefits.data && s.benefits.status === "done") {
    const items = s.benefits.data.benefits.filter((b) => citesSteps(b.steps, labels, runId, b.map));
    const stale = needsReview(s.benefits, benefitsInputsNow());
    if (stale || items.length) {
      out.push({
        key: "benefits",
        label: "Benefits",
        stale,
        citations: items.slice(0, 6).map((b) => b.title),
        regenerate: () => startBenefits(),
      });
    }
  }

  return out;
}

/** Regenerate every area in the preview the person confirmed. */
/**
 * Each stage is built from the one before it, so they run in that order. Run
 * all at once, the later ones are made from the old scope and are out of date
 * again the moment the new scope lands.
 */
const STAGES: ImpactArea["key"][][] = [
  ["scope"],
  ["gotchas", "connects"],
  ["blueprint"],
  ["future"],
  ["registers"],
  ["tests"],
  ["plan"],
  ["benefits"],
];

export async function regenerateImpact(areas: ImpactArea[]) {
  for (const stage of STAGES)
    await Promise.allSettled(areas.filter((a) => stage.includes(a.key)).map((a) => a.regenerate()));
}
