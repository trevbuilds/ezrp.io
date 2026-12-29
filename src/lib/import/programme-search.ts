import { GATES, cleanPlan, stepNumbers, type PlanRisk, type PlanTask } from "./phase2";
import type { Session } from "./session";

/**
 * In-project find: scope lines, map steps, tasks, gotchas and risks from the
 * active session. Client-only — never admin-gated.
 */

export type SearchKind = "map" | "step" | "scope" | "task" | "gotcha" | "risk";

export type SearchHit = {
  id: string;
  kind: SearchKind;
  title: string;
  subtitle: string;
  /** Space-separated tokens cmdk / filter match against. */
  haystack: string;
  href: {
    to: "/app/map" | "/app/scope" | "/app/plan" | "/app/deliver" | "/app/gotchas";
    search?: Record<string, string>;
  };
};

function norm(s: string) {
  return s.trim().toLowerCase();
}

function tokens(...parts: (string | undefined | null)[]) {
  return parts.filter((p): p is string => typeof p === "string" && p.trim().length > 0).join(" ");
}

/** Stamp the active scenario onto a search bag when one is selected. */
function withScenario(s: Session, search: Record<string, string>): Record<string, string> {
  const out = { ...search };
  if (s.activeScenarioId) out["scenario"] = s.activeScenarioId;
  return out;
}

/** Build every searchable hit from the working programme session. */
export function programmeSearchHits(s: Session): SearchHit[] {
  const hits: SearchHit[] = [];

  for (const run of s.runs) {
    if (run.status !== "done") continue;
    hits.push({
      id: `map:${run.id}`,
      kind: "map",
      title: run.name || "Map",
      subtitle: run.map.valueStream ? `Map · ${run.map.valueStream}` : "Map",
      haystack: tokens(run.name, run.map.valueStream, run.covers, run.map.whatThisIs),
      href: { to: "/app/map", search: withScenario(s, { map: run.id }) },
    });

    const nums = stepNumbers(run.map);
    for (const step of run.map.steps ?? []) {
      if (!step?.id || !step.title) continue;
      const num = nums.get(step.id) ?? "";
      const label = step.kind === "gap" ? num || "Gap" : num ? `Step ${num}` : "Step";
      hits.push({
        id: `step:${run.id}:${step.id}`,
        kind: "step",
        title: step.title,
        subtitle: `${label} · ${run.name}${step.pain ? " · pain" : ""}`,
        haystack: tokens(
          step.title,
          step.detail,
          step.pain,
          step.tag,
          label,
          num,
          run.name,
          run.map.valueStream,
        ),
        href: {
          to: "/app/map",
          search: withScenario(s, { map: run.id, ...(num ? { step: num } : {}) }),
        },
      });
    }
  }

  const scope = s.scope.data;
  if (scope) {
    const modName = new Map((scope.modules ?? []).map((m) => [m.id, m.name]));
    for (const line of scope.lines ?? []) {
      if (!line?.id || !line.text) continue;
      const module = modName.get(line.module) ?? line.module;
      hits.push({
        id: `scope:${line.id}`,
        kind: "scope",
        title: line.text,
        subtitle: `Scope · ${module}${line.fit ? ` · ${line.fit}` : ""}`,
        haystack: tokens(
          line.text,
          module,
          line.fit,
          line.todo,
          line.actions,
          line.comments,
          ...(line.steps ?? []),
        ),
        href: { to: "/app/scope", search: withScenario(s, { line: line.id }) },
      });
    }
  }

  const plan = cleanPlan(s.plan.data);
  if (plan) {
    for (const task of plan.tasks as PlanTask[]) {
      const gate = GATES[task.gate - 1] ?? `Gate ${task.gate}`;
      const isDecision = task.kind === "decision";
      hits.push({
        id: `task:${task.id}`,
        kind: "task",
        title: task.title,
        subtitle: `Task · ${gate} · ${task.workstream}${
          task.kind !== "task" ? ` · ${task.kind}` : ""
        }`,
        haystack: tokens(
          task.title,
          task.workstream,
          task.owner,
          task.from,
          task.role,
          task.project,
          task.kind,
          gate,
          s.tracker.tasks[task.id]?.who,
        ),
        href: {
          to: "/app/plan",
          search: withScenario(
            s,
            isDecision
              ? { section: "decisions", decision: task.id }
              : { section: "tasks", task: task.id },
          ),
        },
      });
    }
    for (const risk of plan.risks as PlanRisk[]) {
      hits.push({
        id: `risk:${risk.id}`,
        kind: "risk",
        title: risk.title,
        subtitle: `Risk · ${risk.level}${risk.owner ? ` · ${risk.owner}` : ""}`,
        haystack: tokens(risk.title, risk.level, risk.owner, risk.from, risk.mitigation),
        href: {
          to: "/app/plan",
          search: withScenario(s, { section: "risks", risk: risk.id }),
        },
      });
    }
  }

  for (const g of s.gotchas.data?.gotchas ?? []) {
    if (!g?.id || s.leftOut.includes(g.id)) continue;
    hits.push({
      id: `gotcha:${g.id}`,
      kind: "gotcha",
      title: g.title,
      subtitle: `Gotcha · ${g.kind}${g.map ? ` · ${g.map}` : ""}`,
      haystack: tokens(g.title, g.body, g.ask, g.kind, g.source, g.search, ...(g.steps ?? [])),
      href: { to: "/app/gotchas", search: withScenario(s, { g: g.id }) },
    });
  }

  return hits;
}

/** Ranked filter: every query word must appear in haystack or title. */
export function filterProgrammeHits(hits: SearchHit[], query: string): SearchHit[] {
  const q = norm(query);
  if (!q) return hits.slice(0, 40);
  const words = q.split(/\s+/).filter(Boolean);
  const scored: { hit: SearchHit; score: number }[] = [];
  for (const hit of hits) {
    const hay = norm(`${hit.title} ${hit.subtitle} ${hit.haystack}`);
    if (!words.every((w) => hay.includes(w))) continue;
    let score = 0;
    const title = norm(hit.title);
    if (title.startsWith(q)) score += 40;
    else if (title.includes(q)) score += 20;
    if (norm(hit.kind).includes(words[0]!)) score += 5;
    score += Math.max(0, 12 - hit.title.length / 20);
    scored.push({ hit, score });
  }
  scored.sort((a, b) => b.score - a.score || a.hit.title.localeCompare(b.hit.title));
  return scored.map((row) => row.hit).slice(0, 50);
}

export const SEARCH_KIND_LABEL: Record<SearchKind, string> = {
  map: "Maps",
  step: "Map steps",
  scope: "Scope lines",
  task: "Tasks",
  gotcha: "Gotchas",
  risk: "Risks",
};
