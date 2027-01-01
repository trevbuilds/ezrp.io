/**
 * What the chat on each step may change. Shared by the page (which builds the
 * context and applies a confirmed change) and /api/steer (which checks that a
 * proposal only names things the step has, with values it allows).
 */
import { BENEFIT_STATUSES } from "./benefits";
import { PAPER_KEYS, PAPERS, rowKind, type Field as PaperField } from "./paper-spec";
import {
  DATA_TREATMENTS,
  DISPOSITIONS,
  FITS,
  REPORT_ACTIONS,
  ROLES,
  TEST_KINDS,
  TEST_PRIORITIES,
  TASK_STATUSES,
  WORKSTREAMS,
} from "./phase2";

export const STEPS = [
  "map",
  "scope",
  "gotchas",
  "design",
  "requirements",
  "access",
  "config",
  "tests",
  "people",
  "cutover",
  "issues",
  "plan",
  "deliver",
  "benefit",
  "project",
  "library",
] as const;
export type Step = (typeof STEPS)[number];

export const stepLabel: Record<Step, string> = {
  map: "Map",
  scope: "Scope",
  gotchas: "Vendor gotchas",
  design: "How it will work",
  requirements: "Requirements",
  access: PAPERS.access.title,
  config: PAPERS.config.title,
  tests: "Testing",
  people: PAPERS.people.title,
  cutover: PAPERS.cutover.title,
  issues: PAPERS.issues.title,
  plan: "Plan",
  deliver: "Deliver",
  benefit: "Benefits",
  project: "Project",
  library: "Library",
};

/** Which step a page is, from its path. Anything outside the journey is the library. */
export function stepOf(pathname: string): Step {
  // The app lives under /app; its first segment there is the step.
  const parts = pathname.split("/").filter(Boolean);
  const first = (parts[0] === "app" ? parts[1] : parts[0]) ?? "";
  return (
    (
      {
        map: "map",
        import: "map",
        incoming: "map",
        scope: "scope",
        gotchas: "gotchas",
        design: "design",
        deliverables: "scope",
        requirements: "requirements",
        select: "requirements",
        access: "access",
        config: "config",
        tests: "tests",
        people: "people",
        cutover: "cutover",
        issues: "issues",
        "business-case": "plan",
        plan: "plan",
        build: "plan",
        changes: "deliver",
        deliver: "deliver",
        benefit: "benefit",
        project: "project",
      } as Record<string, Step>
    )[first] ?? "library"
  );
}

/** A field takes free text, a number, a date (yyyy-mm-dd) or one of a list. */
export type FieldSpec = "text" | "number" | "date" | readonly string[];

export type KindSpec = {
  label: string;
  steps: readonly Step[];
  fields: Record<string, FieldSpec>;
  add?: boolean;
  remove?: boolean;
};

/** How the chat may fill a field of a programme document. Lists and links go as text. */
const paperField = (f: PaperField): FieldSpec =>
  f.kind === "pick"
    ? (f.options ?? []).map(([v]) => v)
    : f.kind === "date" || f.kind === "number"
      ? f.kind
      : "text";

/** Every row of every programme document, straight from its description. */
const PAPER_KINDS: Record<string, KindSpec> = Object.fromEntries(
  PAPER_KEYS.flatMap((k) =>
    PAPERS[k].tables.map((t) => [
      rowKind(k, t.key),
      {
        label: t.one.replace(/^an? /, "").replace(/^./, (c) => c.toUpperCase()),
        steps: [k === "defects" ? "tests" : k],
        fields: Object.fromEntries(t.fields.map((f) => [f.key, paperField(f)])),
        add: true,
        remove: true,
      } satisfies KindSpec,
    ]),
  ),
);

const GATE_NUMBERS = ["1", "2", "3", "4", "5"] as const;
const YES_NO = ["yes", "no"] as const;

export const KINDS: Record<string, KindSpec> = {
  ...PAPER_KINDS,
  requirement: {
    label: "Requirement",
    steps: ["requirements"],
    fields: {
      statement: "text",
      accept: "text",
      priority: ["must", "should", "could", "out"],
      owner: "text",
      note: "text",
    },
    add: true,
  },
  scope_line: {
    label: "Scope line",
    steps: ["scope"],
    fields: {
      text: "text",
      module: "text",
      fit: FITS,
      todo: "text",
      actions: "text",
      comments: "text",
      map: "text",
    },
    add: true,
    remove: true,
  },
  test_scenario: {
    label: "Test scenario",
    steps: ["tests"],
    fields: {
      title: "text",
      kind: TEST_KINDS,
      priority: TEST_PRIORITIES,
      given: "text",
      expected: "text",
      data: "text",
      tester: "text",
    },
    add: false,
    remove: true,
  },
  scope_module: {
    label: "Module",
    steps: ["scope"],
    fields: { name: "text", why: "text" },
    add: true,
    remove: true,
  },
  outside: {
    label: "Outside the scope",
    steps: ["scope"],
    fields: { name: "text", kind: ["stays", "undecided"], note: "text" },
    add: true,
    remove: true,
  },
  gotcha: {
    label: "Gotcha",
    steps: ["gotchas"],
    fields: { planAs: ["decision", "test", "task", "risk"], carry: YES_NO },
  },
  system: {
    label: "System",
    steps: ["design"],
    fields: { disposition: DISPOSITIONS, note: "text" },
  },
  integration: {
    label: "Integration",
    steps: ["design"],
    fields: {
      disposition: DISPOSITIONS,
      dispositionNote: "text",
      decision: "text",
      frequency: "text",
      volume: "text",
      owner: "text",
      failure: "text",
    },
  },
  data_object: {
    label: "Data to move",
    steps: ["design"],
    fields: {
      name: "text",
      source: "text",
      treatment: DATA_TREATMENTS,
      history: "text",
      volume: "text",
      owner: "text",
      cleansing: "text",
      check: "text",
      decision: "text",
    },
    remove: true,
  },
  report: {
    label: "Report",
    steps: ["design"],
    fields: {
      name: "text",
      audience: "text",
      frequency: "text",
      today: "text",
      data: "text",
      action: REPORT_ACTIONS,
      delivery: "text",
      owner: "text",
      decision: "text",
    },
    remove: true,
  },
  task: {
    label: "Task",
    steps: ["plan", "deliver"],
    fields: {
      title: "text",
      gate: GATE_NUMBERS,
      workstream: WORKSTREAMS,
      kind: ["task", "decision", "test"],
      role: ROLES,
      project: "text",
      owner: "text",
      status: TASK_STATUSES,
      who: "text",
      due: "date",
    },
    add: true,
    remove: true,
  },
  risk: {
    label: "Risk",
    steps: ["plan", "deliver"],
    fields: {
      title: "text",
      level: ["high", "medium", "low"],
      owner: "text",
      mitigation: "text",
      who: "text",
      closed: YES_NO,
    },
    add: true,
    remove: true,
  },
  constraint: {
    label: "Constraint",
    steps: ["plan", "deliver"],
    fields: { value: "text" },
  },
  benefit: {
    label: "Benefit",
    steps: ["benefit"],
    fields: {
      title: "text",
      measure: "text",
      baseline: "text",
      baselineValue: "number",
      target: "text",
      targetValue: "number",
      targetMonth: "number",
      owner: "text",
      who: "text",
      status: BENEFIT_STATUSES,
    },
    remove: true,
  },
  project: {
    label: "Project",
    steps: STEPS.filter((x) => x !== "library" && x !== "tests"),
    fields: { name: "text", description: "text", sponsor: "text", phase: "text" },
  },
};

/** The constraint ids, as the plan's constraints are keyed. */
export const CONSTRAINT_KEYS = ["date", "blackout", "team", "budget", "legacy", "other"] as const;

export type EditField = { name: string; value: string };
export type Edit = {
  op: "set" | "add" | "remove";
  kind: string;
  /** The item's id, or "new" when adding. */
  id: string;
  fields: EditField[];
};

/** True when a value suits its field. */
export function fieldOk(spec: FieldSpec, value: string): boolean {
  if (spec === "text") return value.length <= 1000;
  if (spec === "number") return value.trim() !== "" && Number.isFinite(Number(value));
  if (spec === "date") return /^\d{4}-\d{2}-\d{2}$/.test(value) || value === "";
  return spec.includes(value);
}

/**
 * Keeps only the edits a step allows: known kinds, ids the step has, fields
 * the kind has, values the field takes.
 */
export function cleanEdits(step: Step, raw: unknown, ids: Set<string>): Edit[] {
  if (!Array.isArray(raw)) return [];
  const out: Edit[] = [];
  for (const e of raw.slice(0, 40)) {
    if (!e || typeof e !== "object") continue;
    const { op, kind, id, fields } = e as Record<string, unknown>;
    if (typeof kind !== "string" || typeof id !== "string") continue;
    const spec = KINDS[kind];
    if (!spec || !spec.steps.includes(step)) continue;
    if (op === "add" ? !spec.add : op === "remove" ? !spec.remove : op !== "set") continue;
    if (op !== "add" && !ids.has(`${kind}:${id}`)) continue;
    const clean = (Array.isArray(fields) ? fields : [])
      .filter(
        (f): f is EditField =>
          !!f &&
          typeof f === "object" &&
          typeof (f as EditField).name === "string" &&
          typeof (f as EditField).value === "string",
      )
      .filter((f) => spec.fields[f.name] && fieldOk(spec.fields[f.name]!, f.value))
      .map((f) => ({ name: f.name, value: f.value.slice(0, 1000) }));
    if (op !== "remove" && !clean.length) continue;
    out.push({
      op: op as Edit["op"],
      kind,
      id: op === "add" ? "new" : id,
      fields: op === "remove" ? [] : clean,
    });
  }
  return out;
}

/** The kinds a step can change, written out for the prompt. */
export function kindsFor(step: Step): string {
  return Object.entries(KINDS)
    .filter(([, k]) => k.steps.includes(step))
    .map(([name, k]) => {
      const fields = Object.entries(k.fields)
        .map(([f, s]) => `${f} (${typeof s === "string" ? s : `one of: ${s.join(" | ")}`})`)
        .join(", ");
      const ops = ["set", k.add ? "add" : "", k.remove ? "remove" : ""].filter(Boolean).join("/");
      return `- ${name} [${ops}]: ${fields}`;
    })
    .join("\n");
}
