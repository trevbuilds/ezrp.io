/**
 * Which of the catalogue's deliverables a project needs, and why.
 *
 * Rules run here in the browser over what the project already holds: its maps,
 * scope, systems, registers and intake answers. No AI call, so it costs
 * nothing and gives the same answer each time. Every switched-on entry says
 * which words did it, and the person can overrule any of them.
 */
import { caseBookReady } from "./business-case";
import { PAPERS, type PaperKey } from "./paper-spec";
import { paperOf, rowsOf } from "./papers";
import { dialUps } from "@/content/context";
import {
  CATALOGUE,
  entryId,
  SIGNALS,
  type Entry,
  type Made,
  type Signal,
} from "@/content/deliverable-catalogue";

import type { Session } from "./session";

/** Which value streams to read; the page passes the Areas filter. */
export type InArea = (mapRef: string | undefined) => boolean;
const ANY: InArea = () => true;

export const NEED_STATES = ["needed", "suggested", "no"] as const;
export type NeedState = (typeof NEED_STATES)[number];
export const needLabel: Record<NeedState, string> = {
  needed: "Needed",
  suggested: "Suggested",
  no: "Not needed",
};

/** The person's own call on one deliverable. */
export type DeliverableChoice = { state?: NeedState | undefined; owner?: string | undefined };
export type DeliverableChoices = Record<string, DeliverableChoice>;

export type Deliverable = Entry & {
  state: NeedState;
  /** What the rules say, whatever the person chose. */
  suggestedState: NeedState;
  why: string;
  ownerName: string;
};

/** The words a signal was found in, and where. */
export type Evidence = {
  quote: string;
  where: string;
  /** In the scope, a map's name, your systems or answers, or said in several places. */
  strong: boolean;
};

/** The project's own words, each with where they came from. Never our advice text. */
function sources(s: Session, inArea: InArea): { text: string; where: string; main: boolean }[] {
  const out: { text: string; where: string; main: boolean }[] = [];
  const add = (text: string | undefined, where: string, main = false) => {
    if (text?.trim()) out.push({ text, where, main });
  };
  const dropped = new Set(s.modulesOut ?? []);
  const lines = (s.scope.data?.lines ?? []).filter((l) => l?.text && inArea(l.map));
  const whole = s.runs.every((r) => inArea(r.id));
  for (const m of s.scope.data?.modules ?? [])
    if (m?.name && !dropped.has(m.id) && (whole || lines.some((l) => l.module === m.id)))
      add(m.name, "your scope", true);
  for (const r of s.runs.filter((x) => x.status === "done" && inArea(x.id))) {
    const name = r.map.name ?? r.name;
    const where = `the "${name}" map`;
    add(name, where, true);
    add(r.map.valueStream, where, true);
    for (const lane of r.map.lanes ?? []) add(lane?.name, where);
    for (const step of r.map.steps ?? []) add(`${step?.title ?? ""}. ${step?.detail ?? ""}`, where);
  }
  for (const l of lines) if (!dropped.has(l.module)) add(l.text, "a scope line");
  for (const x of s.connects.data?.systems ?? []) add(x?.name, "your systems", true);
  add(s.intake.industry, "your intake answers", true);
  for (const v of Object.values(s.intake.more ?? {})) add(v, "your intake answers", true);
  return out;
}

/** Fewer mentions than this, away from the headlines, is only a suggestion. */
const PASSING = 3;

export function findSignals(s: Session, inArea: InArea = ANY): Partial<Record<Signal, Evidence>> {
  const found: Partial<Record<Signal, Evidence>> = {};
  const list = sources(s, inArea);
  for (const [key, { words }] of Object.entries(SIGNALS) as [Signal, { words: RegExp }][]) {
    const hits = list.flatMap((src) => {
      const hit = src.text.match(words);
      return hit ? [{ quote: hit[0], where: src.where, main: src.main }] : [];
    });
    const first = hits.find((h) => h.main) ?? hits[0];
    if (first)
      found[key] = {
        quote: first.quote,
        where: first.where,
        strong: first.main || hits.length >= PASSING,
      };
  }
  // A system marked to retire or replace says the same as the words would.
  const gone = s.connects.data?.systems?.find((x) => x?.disposition === "retire");
  if (!found.replacing?.strong && gone)
    found.replacing = { quote: gone.name, where: "your systems", strong: true };
  return found;
}

const say = (signal: Signal, e: Evidence) =>
  `${SIGNALS[signal].label}: "${e.quote}" is in ${e.where}.`;

function judge(entry: Entry, found: Partial<Record<Signal, Evidence>>) {
  if (entry.when === "always")
    return { state: "needed" as NeedState, why: "Every ERP programme needs it." };
  const strong = entry.when.find((x) => found[x]?.strong);
  if (strong) return { state: "needed" as NeedState, why: say(strong, found[strong]!) };
  const passing = entry.when.find((x) => found[x]);
  if (passing)
    return {
      state: "suggested" as NeedState,
      why: `${say(passing, found[passing]!)} Only mentioned in passing, so check it belongs.`,
    };
  const missing = entry.when.length
    ? `Nothing in your maps or scope mentions ${entry.when
        .map((x) => SIGNALS[x].label.toLowerCase())
        .join(" or ")}.`
    : "Only some programmes need it.";
  return { state: (entry.otherwise ?? "no") as NeedState, why: missing };
}

/** Entries that depend on the sector the person named (ERP Field Guide dial-ups). */
function sectorEntries(s: Session): { entry: Entry; state: NeedState; why: string }[] {
  const dial = dialUps.find((d) => d.industry === s.intake.industry);
  if (!dial) return [];
  const group = `Your sector: ${dial.industry}`;
  const make = (name: string, owner: string, why: string) => ({
    entry: {
      id: entryId("sector", name),
      name,
      owner,
      group,
      stage: "Design" as const,
      when: "always" as const,
    },
    state: "suggested" as NeedState,
    why,
  });
  const out = [
    make(
      `Sector interfaces confirmed in or out: ${dial.integrations.join(", ")}`,
      "Solution architect",
      `Usual in ${dial.industry}.`,
    ),
    make("Sector controls check", "Risk", dial.controls),
  ];
  if (dial.industry === "Utilities & Water")
    out.push(
      make(
        "Critical infrastructure security obligations, confirmed or ruled out",
        "Risk",
        "Water and energy assets can fall under the Security of Critical Infrastructure Act.",
      ),
    );
  return out;
}

export function deliverables(s: Session, inArea: InArea = ANY): Deliverable[] {
  const found = findSignals(s, inArea);
  const choices = s.deliverables ?? {};
  const small = s.intake.size === "Under 200";
  return [
    ...CATALOGUE.map((entry) => ({ entry, ...judge(entry, found) })),
    ...sectorEntries(s),
  ].map(({ entry, state, why }) => {
    const choice = choices[entry.id];
    return {
      ...entry,
      suggestedState: state,
      state: choice?.state ?? state,
      why:
        small && entry.group === "Mobilise and govern" && state === "needed"
          ? `${why} With under 200 people, a page is enough.`
          : why,
      ownerName: choice?.owner ?? "",
    };
  });
}

export type MadeState = "made" | "not-made" | "typed";

/** Where ezrp makes each thing, and whether this project has it yet. */
export const MADE: Record<
  Made,
  {
    to:
      | "/app/scope"
      | "/app/gotchas"
      | "/app/map"
      | "/app/design"
      | "/app/plan"
      | "/app/changes"
      | "/app/select"
      | "/app/benefit"
      | "/app/tests"
      | "/app/requirements"
      | "/app/access"
      | "/app/config"
      | "/app/people"
      | "/app/cutover"
      | "/app/issues"
      | "/app/business-case";
    search?: Record<string, string>;
    label: string;
    ready: (s: Session) => boolean;
  }
> = (() => {
  const mapped = (s: Session) => s.runs.filter((r) => r.status === "done");
  const tab = (t: string) => ({ to: "/app/design" as const, search: { tab: t } });
  const paper = (key: Exclude<PaperKey, "defects">, ...tables: string[]) => ({
    to: `/app/${key}` as const,
    search: { tab: tables[0]! },
    label: PAPERS[key].title,
    ready: (s: Session) => tables.some((t) => rowsOf(paperOf(s, key).data, t).length > 0),
  });
  return {
    scope: { to: "/app/scope", label: "Scope statement", ready: (s) => !!s.scope.data },
    fit: {
      to: "/app/scope",
      search: { view: "fit" },
      label: "Fit and gap",
      ready: (s) => !!s.scope.data,
    },
    gotchas: { to: "/app/gotchas", label: "Gotchas", ready: (s) => !!s.gotchas.data },
    maps: { to: "/app/map", label: "Maps", ready: (s) => mapped(s).length > 0 },
    requirements: {
      to: "/app/requirements",
      label: "Requirements",
      ready: (s) => mapped(s).some((r) => !!r.map.requirements?.length) || !!s.scope.data,
    },
    roles: paper("access", "roles"),
    conflicts: paper("access", "conflicts"),
    limits: paper("access", "limits"),
    accounts: paper("config", "segments"),
    settings: paper("config", "settings"),
    codes: paper("config", "codes"),
    training: paper("people", "training"),
    comms: paper("people", "comms"),
    adoption: paper("people", "adoption"),
    runbook: paper("cutover", "runbook"),
    gonogo: paper("cutover", "criteria"),
    rollback: paper("cutover", "rollback"),
    support: paper("cutover", "support"),
    recovery: paper("cutover", "recovery"),
    issues: paper("issues", "issues", "assumptions", "questions"),
    signoff: {
      to: "/app/tests",
      label: "Testing",
      ready: (s) => Object.keys(s.testing?.signoff ?? {}).length > 0,
    },
    case: { to: "/app/business-case", label: "Business case", ready: (s) => caseBookReady(s) },
    impacts: {
      to: "/app/map",
      label: "Maps",
      ready: (s) => mapped(s).some((r) => !!r.map.impacts?.length),
    },
    stakeholders: {
      to: "/app/map",
      label: "Maps",
      ready: (s) => mapped(s).some((r) => !!r.map.stakeholders?.length),
    },
    futures: {
      ...tab("fs"),
      label: "Future state",
      ready: (s) => Object.values(s.futures ?? {}).some((p) => !!p.data),
    },
    blueprints: {
      ...tab("bp"),
      label: "Service blueprints",
      ready: (s) => Object.values(s.blueprints).some((p) => !!p.data),
    },
    context: { ...tab("ctx"), label: "How it connects", ready: (s) => !!s.connects.data },
    integrations: {
      ...tab("ig"),
      label: "Integrations",
      ready: (s) => !!s.connects.data?.integrations?.length,
    },
    migration: {
      ...tab("dm"),
      label: "Data migration",
      ready: (s) => !!s.registers.data?.objects?.length,
    },
    reports: { ...tab("rp"), label: "Reports", ready: (s) => !!s.registers.data?.reports?.length },
    plan: { to: "/app/plan", label: "Plan", ready: (s) => !!s.plan.data },
    tests: {
      to: "/app/tests",
      label: "Test scenarios",
      ready: (s) => !!s.tests?.data?.scenarios?.length,
    },
    budget: { to: "/app/plan", label: "Plan", ready: (s) => !!s.resources?.length },
    changes: {
      to: "/app/changes",
      label: "Change control",
      ready: (s) => !!s.change?.baselines?.length,
    },
    selection: { to: "/app/select", label: "Selection pack", ready: (s) => !!s.scope.data },
    benefits: {
      to: "/app/benefit",
      label: "Benefits",
      ready: (s) => !!s.benefits.data?.benefits?.length,
    },
  };
})();

export const tally = (list: Deliverable[]) => ({
  needed: list.filter((d) => d.state === "needed").length,
  suggested: list.filter((d) => d.state === "suggested").length,
  no: list.filter((d) => d.state === "no").length,
  made: list.filter((d) => d.state === "needed" && d.made).length,
});

/** Change one deliverable; clearing both fields hands it back to the rules. */
export function choose(
  choices: DeliverableChoices | undefined,
  id: string,
  patch: DeliverableChoice,
): DeliverableChoices {
  const next = { ...(choices ?? {}) };
  const merged = { ...next[id], ...patch };
  if (!merged.state && !merged.owner) delete next[id];
  else next[id] = merged;
  return next;
}
