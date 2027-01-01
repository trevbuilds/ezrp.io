/**
 * The chat on every step. What someone types goes to /api/steer with the
 * step's own data, which proposes what to do: answer, keep it as context,
 * change named items, or make the step again. Nothing changes until the
 * person says "Do it", and every change to generated work keeps the version
 * before it under Versions.
 */
import { aiFetch } from "@/lib/allowance";
import { projectTitle } from "@/lib/saved-projects";
import { logActivity, type ActivityArea } from "./activity";
import {
  baselineOf,
  setBenefitTrack,
  startBenefits,
  targetOf,
  type Benefit,
  type Benefits,
} from "./benefits";
import {
  ADDED_IN_CHAT,
  cleanPlan,
  CONSTRAINT_FIELDS,
  setRisk,
  setTask,
  startBlueprint,
  startConnects,
  startRegisters,
  startGotchas,
  startPlan,
  startTests,
  startScope,
  type Connects,
  type Registers,
  type Constraints,
  type Plan,
  type PlanRisk,
  type PlanTask,
  type Scope,
  type ScopeLine,
} from "./phase2";
import { sourceCheckOf, sourceLine } from "./gotcha-sources";
import { PAPERS, rowKind, type PaperKey } from "./paper-spec";
import { addRow, many, paperOf, rowsOf, setRow, startPaper, val, type Row } from "./papers";
import { setRequirementTrack } from "./requirements";
import { addOwn, requirements, setDetail, setPriority, type Priority } from "./selection";
import { getSession, setSession, type Session } from "./session";
import { doSteer, mapNames, type Steer } from "./steer";
import { CONSTRAINT_KEYS, KINDS, stepLabel, type Edit, type Step } from "./step-chat-spec";
import { withCurrent, type Kept } from "./versions";

export type Proposal = {
  step: Step;
  action: "answer" | "note" | "edit" | "regenerate" | Steer["action"];
  edits: Edit[];
  reply: string;
  /** For the future state: the value stream whose blueprint to make again. */
  stream: string;
  /** Map step only. */
  steer?: Steer;
};

/** The note key for things said in a step's chat, kept as context for every step. */
export const noteKey = (step: Step) => `Said on ${stepLabel[step]}`;

// ---------------------------------------------------------------- what each step sends

const cut = (s: string | undefined, n = 160) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const MAX = 22000;

/** One line per item, with the ids the proposal may name. */
function lines<T>(items: T[] | undefined, row: (x: T, i: number) => string | null): string {
  const out = (items ?? []).map(row).filter(Boolean) as string[];
  return out.length ? out.join("\n") : "(none)";
}

/** A document's rows, every field named, with the ids a proposal may use. */
function paperContext(s: Session, key: PaperKey, id: (kind: string, x: string) => string): string {
  const data = paperOf(s, key).data;
  return PAPERS[key].tables
    .map(
      (t) =>
        `# ${t.name} (kind ${rowKind(key, t.key)})\n${lines(
          rowsOf(data, t.key),
          (r) =>
            `- ${id(rowKind(key, t.key), r.id)}${r.agreed ? " [agreed]" : ""} | ${t.fields
              .flatMap((f) => {
                const v = f.kind === "refs" ? many(r, f.key).join(", ") : cut(val(r, f.key), 110);
                return v ? [`${f.key}: ${v}`] : [];
              })
              .join(" | ")}`,
        )}`,
    )
    .join("\n");
}

/** The step's current data as compact text, and the ids in it, as "kind:id". */
export function stepContext(step: Step, s: Session): { text: string; ids: string[] } {
  const ids: string[] = [];
  const id = (kind: string, x: string) => {
    ids.push(`${kind}:${x}`);
    return x;
  };
  const p = s.project ?? {};
  ids.push("project:project");
  const head = `# Project (id project)\nname: ${projectTitle(s)}\ndescription: ${cut(p.description, 300)}\nsponsor: ${p.sponsor ?? ""}\nphase: ${p.phase ?? ""}\nOrganisation: ${s.intake.organisation}; heading to: ${s.intake.vendor}; go-live: ${s.intake.golive}`;
  const maps = lines(
    s.runs.filter((r) => r.status === "done"),
    (r) => `- ${r.name} (${r.map.valueStream ?? ""}, ${(r.map.steps ?? []).length} steps)`,
  );
  let body = "";
  switch (step) {
    case "scope": {
      const d = s.scope.data;
      body = d
        ? `# Scope: ${d.title}\n## Modules (id | name | why)\n${lines(d.modules, (m) => (m?.id ? `- ${id("scope_module", m.id)} | ${m.name} | ${cut(m.why)}` : null))}\n## Lines (id | module | fit | text | to do | actions | comments | map)\n${lines(d.lines, (l) => (l?.id ? `- ${id("scope_line", l.id)} | ${l.module} | ${l.fit} | ${cut(l.text)} | ${cut(l.todo, 100)} | ${cut(l.actions, 100)} | ${cut(l.comments, 100)} | ${l.map}` : null))}\n## Outside the scope (id | name | kind | note)\n${lines(d.outside, (o, i) => (o?.name ? `- ${id("outside", `outside-${i}`)} | ${o.name} | ${o.kind} | ${cut(o.note)}` : null))}`
        : "# Scope\n(not worked out yet)";
      break;
    }
    case "gotchas": {
      const d = s.gotchas.data;
      body = d
        ? `# Vendor gotchas for ${d.vendor} (id | kind | carried into plan | plan as | title | ask | published source)\n${lines(d.gotchas, (g) => (g?.id ? `- ${id("gotcha", g.id)} | ${g.kind} | ${s.leftOut.includes(g.id) ? "no" : "yes"} | ${s.gotchaAs?.[g.id] ?? g.planAs} | ${cut(g.title)} | ${cut(g.ask, 100)} | ${sourceLine(sourceCheckOf(s, g))}` : null))}`
        : "# Vendor gotchas\n(not worked out yet)";
      break;
    }
    case "design": {
      const c: Connects | null = s.connects.data;
      const bps = Object.entries(s.blueprints)
        .filter(([, b]) => b.data)
        .map(
          ([stream, b]) =>
            `- ${stream}: ${(b.data?.stages ?? []).length} stages; decisions: ${(
              b.data?.decisions ?? []
            )
              .map((d) => cut(d?.question, 80))
              .join("; ")}`,
        );
      body = `# Systems (id | name | role | disposition | note)\n${lines(c?.systems, (x) => (x?.id ? `- ${id("system", x.id)} | ${x.name} | ${cut(x.role, 60)} | ${x.disposition} | ${cut(x.note, 100)}` : null))}\n# Integrations (id | from -> to | what | disposition | decision | frequency | volume | owner | on failure)\n${lines(c?.integrations, (i) => (i?.id ? `- ${id("integration", i.id)} | ${i.from} -> ${i.to} | ${cut(i.what, 100)} | ${i.disposition} | ${cut(i.decision, 100)} | ${cut(i.frequency, 40)} | ${cut(i.volume, 40)} | ${cut(i.owner, 40)} | ${cut(i.failure, 100)}` : null))}\n# Data to move (id | name | source | treatment | history | owner)\n${lines(s.registers.data?.objects, (o) => (o?.id ? `- ${id("data_object", o.id)} | ${cut(o.name, 80)} | ${cut(o.source, 60)} | ${o.treatment} | ${cut(o.history, 100)} | ${cut(o.owner, 40)}` : null))}\n# Reports (id | name | audience | action | delivery | owner)\n${lines(s.registers.data?.reports, (r) => (r?.id ? `- ${id("report", r.id)} | ${cut(r.name, 80)} | ${cut(r.audience, 40)} | ${r.action} | ${cut(r.delivery, 40)} | ${cut(r.owner, 40)}` : null))}\n# Future-state blueprints, by value stream\n${bps.length ? bps.join("\n") : "(none yet)"}`;
      break;
    }
    case "access":
    case "config":
    case "people":
    case "cutover":
    case "issues":
      body = paperContext(s, step, id);
      break;
    case "requirements":
      body = `# Requirements (id | number | priority | agreed by | owner | statement)\n${lines(
        requirements(s),
        (r) => {
          const t = s.requirementTrack?.[r.id];
          return `- ${id("requirement", r.id)} | ${r.ref} | ${r.priority || "not set"} | ${t?.agreed?.by ?? "nobody"} | ${t?.owner ?? ""} | ${cut(r.statement, 160)}`;
        },
      )}`;
      break;
    case "tests": {
      body = `${paperContext(s, "defects", id)}\n# Test scenarios (id | priority | kind | tester | title | expected)\n${lines(s.tests.data?.scenarios, (t) => (t?.id ? `- ${id("test_scenario", t.id)} | ${t.priority} | ${t.kind} | ${cut(t.tester, 40)} | ${cut(t.title, 100)} | ${cut(t.expected, 120)}` : null))}`;
      break;
    }
    case "plan":
    case "deliver": {
      const plan = cleanPlan(s.plan.data);
      const tr = s.tracker;
      const cons = CONSTRAINT_KEYS.map((k) => {
        id("constraint", k);
        return `- ${k}: ${s.constraints?.[k] ?? ""}`;
      }).join("\n");
      body = plan
        ? `# Plan: ${plan.name}\nGates: 1 Mobilise, 2 Design signed off, 3 Built and tested, 4 Ready to cut over, 5 Benefits owned\n## Tasks (id | gate | workstream | kind | role | project | owner | status | who | due | title)\n${lines(plan.tasks, (t) => `- ${id("task", t.id)} | ${t.gate} | ${t.workstream} | ${t.kind} | ${t.role ?? ""} | ${t.project ?? ""} | ${t.owner} | ${tr.tasks[t.id]?.status ?? "Not started"} | ${tr.tasks[t.id]?.who ?? ""} | ${tr.tasks[t.id]?.due ?? ""} | ${cut(t.title, 120)}`)}\n## Risks (id | level | owner | who | closed | title | mitigation)\n${lines(plan.risks, (r) => `- ${id("risk", r.id)} | ${r.level} | ${r.owner} | ${tr.risks[r.id]?.who ?? ""} | ${tr.risks[r.id]?.closed ? "yes" : "no"} | ${cut(r.title, 100)} | ${cut(r.mitigation, 100)}`)}\n## Constraints (id: value; date is a fixed go-live, yyyy-mm-dd)\n${cons}`
        : `# Plan\n(not made yet)\n## Constraints (id: value)\n${cons}`;
      break;
    }
    case "benefit": {
      const d: Benefits | null = s.benefits.data;
      body = d
        ? `# Objectives\n${d.objectives.map((o) => `- ${o}`).join("\n")}\n# Benefits (id | title | measure | baseline | target | target month | owner | who | status)\n${lines(d.benefits, (b) => `- ${id("benefit", b.id)} | ${cut(b.title, 100)} | ${cut(b.measure, 80)} | ${baselineOf(b, s.benefitTrack[b.id]) ?? b.baseline} ${b.unit} | ${targetOf(b, s.benefitTrack[b.id]) ?? b.target} | ${b.targetMonth} | ${b.owner} | ${s.benefitTrack[b.id]?.who ?? ""} | ${s.benefitTrack[b.id]?.status ?? ""}`)}`
        : "# Benefits\n(not worked out yet)";
      break;
    }
    case "project":
    case "map":
    case "library":
      body = "";
  }
  const text = `${head}\n# Maps\n${maps}\n\n${body}`.slice(0, MAX);
  return { text, ids };
}

// ---------------------------------------------------------------- reading a message

/** Asks what the message wants done on this step. */
export async function readMessage(step: Step, message: string): Promise<Proposal> {
  const s = getSession();
  const { text, ids } = stepContext(step, s);
  const from = (ref: string) => ref.split("!")[0]?.trim() ?? "";
  const maps =
    step === "map"
      ? s.runs
          .filter((r) => r.status === "done")
          .map((r) => ({
            id: r.id,
            name: r.name,
            valueStream: r.map.valueStream ?? "",
            sources: [
              ...new Set((r.map.steps ?? []).flatMap((st) => (st?.sources ?? []).map(from))),
            ]
              .filter(Boolean)
              .slice(0, 30),
          }))
      : [];
  const sources =
    step === "map"
      ? [
          ...new Set(s.workbooks.flatMap((w) => [w.fileName, ...w.sheets.map((sh) => sh.name)])),
        ].slice(0, 60)
      : [];
  const res = await aiFetch("/api/steer", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      message,
      step,
      context: text,
      ids: ids.slice(0, 800),
      organisation: s.intake.organisation || undefined,
      project: projectTitle(s),
      sources,
      maps,
    }),
  });
  const body = (await res.json().catch(() => null)) as
    (Partial<Proposal> & Partial<Steer> & { message?: string }) | null;
  if (!res.ok || !body?.action) throw new Error(body?.message ?? "Couldn't read that just now.");
  const steer: Steer | undefined =
    step === "map" && ["remove_sources", "remove_maps", "split", "redraw"].includes(body.action)
      ? {
          action: body.action as Steer["action"],
          sources: body.sources ?? [],
          maps: body.maps ?? [],
          newProject: body.newProject ?? "",
          reply: body.reply ?? "",
          labels: mapNames(body.maps ?? []),
        }
      : undefined;
  return {
    step,
    action: body.action,
    edits: body.edits ?? [],
    reply: body.reply ?? "",
    stream: body.stream ?? "",
    ...(steer ? { steer } : {}),
  };
}

/** True when a proposal would change something, so it needs a "Do it". */
export function needsConfirm(p: Proposal): boolean {
  if (p.steer) return p.steer.maps.length > 0 || p.steer.sources.length > 0;
  if (p.action === "edit") return p.edits.length > 0;
  return p.action === "regenerate";
}

// ---------------------------------------------------------------- what a proposal touches

/** The name of an item, for the confirm card. */
function nameOf(kind: string, id: string, s: Session): string {
  const find = <T extends { id: string }>(xs: T[] | undefined, f: (x: T) => string) => {
    const x = xs?.find((y) => y?.id === id);
    return x ? f(x) : id;
  };
  for (const key of Object.keys(PAPERS) as PaperKey[])
    for (const t of PAPERS[key].tables)
      if (rowKind(key, t.key) === kind)
        return find(rowsOf(paperOf(s, key).data, t.key), (r) => val(r, t.title) || r.id);
  switch (kind) {
    case "requirement":
      return find(requirements(s), (r) => r.statement);
    case "scope_line":
      return find(s.scope.data?.lines, (l) => l.text);
    case "scope_module":
      return find(s.scope.data?.modules, (m) => m.name);
    case "outside":
      return s.scope.data?.outside?.[Number(id.replace("outside-", ""))]?.name ?? id;
    case "gotcha":
      return find(s.gotchas.data?.gotchas, (g) => g.title);
    case "system":
      return find(s.connects.data?.systems, (x) => x.name);
    case "test_scenario":
      return find(s.tests.data?.scenarios, (t) => t.title);
    case "integration":
      return find(s.connects.data?.integrations, (i) => i.what);
    case "data_object":
      return find(s.registers.data?.objects, (o) => o.name);
    case "report":
      return find(s.registers.data?.reports, (r) => r.name);
    case "task":
      return find(cleanPlan(s.plan.data)?.tasks, (t) => t.title);
    case "risk":
      return find(cleanPlan(s.plan.data)?.risks, (r) => r.title);
    case "benefit":
      return find(s.benefits.data?.benefits, (b) => b.title);
    case "constraint":
      return CONSTRAINT_FIELDS.find((f) => f.key === id)?.label ?? "Fixed go-live date";
    case "project":
      return projectTitle(s);
    default:
      return id;
  }
}

/** The field that names a row of a programme document. */
const paperTitles = (kind: string) =>
  (Object.keys(PAPERS) as PaperKey[]).flatMap((k) =>
    PAPERS[k].tables.filter((t) => rowKind(k, t.key) === kind).map((t) => t.title),
  );

export type EditLine = { verb: string; what: string; detail: string };

/** Plain lines for the confirm card: "Change · Task: Map AP approvals · status → Done". */
export function describeEdits(edits: Edit[]): EditLine[] {
  const s = getSession();
  return edits.map((e) => {
    const label = KINDS[e.kind]?.label ?? e.kind;
    const detail = e.fields.map((f) => `${f.name} → ${f.value || "(blank)"}`).join("; ");
    if (e.op === "add") {
      const title =
        e.fields.find((f) =>
          ["text", "title", "name", "statement", ...paperTitles(e.kind)].includes(f.name),
        )?.value ?? "";
      return { verb: "Add", what: `${label}: ${title}`, detail };
    }
    const what = `${label}: ${nameOf(e.kind, e.id, s)}`;
    return e.op === "remove"
      ? { verb: "Take out", what, detail: "" }
      : { verb: "Change", what, detail };
  });
}

// ---------------------------------------------------------------- applying a confirmed proposal

const newId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
const get = (e: Edit, name: string) => e.fields.find((f) => f.name === name)?.value;
const has = (e: Edit, name: string) => e.fields.some((f) => f.name === name);

/** A new current version of generated work, with the one before kept under Versions. */
function edited<T>(p: Kept<T>, data: T, summary: string): Kept<T> {
  const { error: _e, cut: _c, ...rest } = p;
  return {
    ...rest,
    data,
    status: "done",
    history: withCurrent(p),
    madeAt: new Date().toISOString(),
    basis: [
      ...(p.basis ?? []).filter((b) => !b.startsWith("Changed in chat:")),
      `Changed in chat: ${summary}`,
    ],
  };
}

/** Sets the named fields of one object, as strings or numbers by the field's kind. */
function patch<T extends object>(item: T, e: Edit, skip: string[] = []): T {
  const spec = KINDS[e.kind]!.fields;
  const out = { ...item } as Record<string, unknown>;
  for (const f of e.fields) {
    if (skip.includes(f.name)) continue;
    out[f.name] = spec[f.name] === "number" ? Number(f.value) : f.value;
  }
  return out as T;
}

function applyScope(edits: Edit[], summary: string) {
  const p = getSession().scope;
  if (!p.data) return;
  let d: Scope = { ...p.data };
  for (const e of edits) {
    if (e.kind === "scope_line") {
      if (e.op === "remove") d = { ...d, lines: d.lines.filter((l) => l.id !== e.id) };
      else if (e.op === "add")
        d = {
          ...d,
          lines: [
            ...d.lines,
            patch<ScopeLine>(
              {
                id: newId("L"),
                module: d.modules[0]?.id ?? "",
                text: "",
                map: "",
                steps: [],
                fit: "validate",
                todo: "",
              },
              e,
            ),
          ],
        };
      else d = { ...d, lines: d.lines.map((l) => (l.id === e.id ? patch(l, e) : l)) };
    } else if (e.kind === "scope_module") {
      if (e.op === "remove") d = { ...d, modules: d.modules.filter((m) => m.id !== e.id) };
      else if (e.op === "add")
        d = { ...d, modules: [...d.modules, patch({ id: newId("M"), name: "", why: "" }, e)] };
      else d = { ...d, modules: d.modules.map((m) => (m.id === e.id ? patch(m, e) : m)) };
    } else if (e.kind === "outside") {
      const at = Number(e.id.replace("outside-", ""));
      if (e.op === "remove") d = { ...d, outside: d.outside.filter((_, i) => i !== at) };
      else if (e.op === "add")
        d = {
          ...d,
          outside: [...d.outside, patch({ name: "", kind: "undecided" as const, note: "" }, e)],
        };
      else d = { ...d, outside: d.outside.map((o, i) => (i === at ? patch(o, e) : o)) };
    }
  }
  setSession({ scope: edited(p, d, summary) });
}

function applyGotchas(edits: Edit[]) {
  for (const e of edits) {
    if (e.kind !== "gotcha") continue;
    const planAs = get(e, "planAs");
    const carry = get(e, "carry");
    setSession((cur) => ({
      ...(planAs
        ? {
            gotchaAs: {
              ...cur.gotchaAs,
              [e.id]: planAs as "decision" | "test" | "task" | "risk",
            },
          }
        : {}),
      ...(carry
        ? {
            leftOut:
              carry === "no"
                ? [...new Set([...cur.leftOut, e.id])]
                : cur.leftOut.filter((x) => x !== e.id),
          }
        : {}),
    }));
  }
}

function applyDesign(edits: Edit[], summary: string) {
  const p = getSession().connects;
  if (!p.data || !edits.some((e) => e.kind === "system" || e.kind === "integration")) return;
  let d: Connects = { ...p.data };
  for (const e of edits) {
    if (e.kind === "system")
      d = { ...d, systems: d.systems.map((x) => (x.id === e.id ? patch(x, e) : x)) };
    if (e.kind === "integration")
      d = { ...d, integrations: d.integrations.map((x) => (x.id === e.id ? patch(x, e) : x)) };
  }
  setSession({ connects: edited(p, d, summary) });
}

function applyRegisters(edits: Edit[], summary: string) {
  const p = getSession().registers;
  if (!p.data || !edits.some((e) => e.kind === "data_object" || e.kind === "report")) return;
  let d: Registers = { ...p.data };
  for (const e of edits) {
    if (e.kind === "data_object")
      d = {
        ...d,
        objects:
          e.op === "remove"
            ? d.objects.filter((x) => x.id !== e.id)
            : d.objects.map((x) => (x.id === e.id ? patch(x, e) : x)),
      };
    if (e.kind === "report")
      d = {
        ...d,
        reports:
          e.op === "remove"
            ? d.reports.filter((x) => x.id !== e.id)
            : d.reports.map((x) => (x.id === e.id ? patch(x, e) : x)),
      };
  }
  setSession({ registers: edited(p, d, summary) });
}

function applyTests(edits: Edit[], summary: string) {
  const p = getSession().tests;
  if (!p.data) return;
  let scenarios = p.data.scenarios;
  for (const e of edits)
    if (e.kind === "test_scenario")
      scenarios =
        e.op === "remove"
          ? scenarios.filter((x) => x.id !== e.id)
          : scenarios.map((x) => (x.id === e.id ? patch(x, e) : x));
  setSession({ tests: edited(p, { scenarios }, summary) });
}

/** Rows of a programme document. The version before is kept, and agreed rows reopen if reworded. */
function applyPaper(key: PaperKey, edits: Edit[], summary: string) {
  const mine = edits.flatMap((e) => {
    const t = PAPERS[key].tables.find((x) => rowKind(key, x.key) === e.kind);
    return t ? [{ e, t }] : [];
  });
  if (!mine.length) return;
  const p = paperOf(getSession(), key);
  if (p.data)
    setSession((cur) => ({
      papers: { ...cur.papers, [key]: edited(p, p.data, summary) },
    }));
  for (const { e, t } of mine) {
    if (e.op === "remove") {
      setRow(key, t.key, e.id, { gone: true });
      continue;
    }
    const row: Partial<Row> = {};
    for (const { name, value } of e.fields) {
      const f = t.fields.find((x) => x.key === name);
      if (!f) continue;
      const known = new Set(rowsOf(paperOf(getSession(), key).data, f.of ?? "").map((r) => r.id));
      row[name] =
        f.kind === "refs"
          ? value.split(/[\s,;]+/).filter((x) => known.has(x))
          : f.kind === "list"
            ? value
                .split(/\n|;/)
                .map((x) => x.trim())
                .filter(Boolean)
            : value;
    }
    if (e.op === "add") addRow(key, t.key, row);
    else setRow(key, t.key, e.id, row);
  }
}

function applyRequirements(edits: Edit[]) {
  for (const e of edits) {
    if (e.kind !== "requirement") continue;
    if (e.op === "add") {
      addOwn(get(e, "statement") ?? "");
      continue;
    }
    const r = requirements(getSession()).find((x) => x.id === e.id);
    if (!r) continue;
    const statement = get(e, "statement")?.trim();
    const accept = get(e, "accept");
    if (statement || accept !== undefined)
      setDetail(r, {
        ...(statement ? { statement } : {}),
        ...(accept !== undefined
          ? {
              accept: accept
                .split(/\n|;/)
                .map((x) => x.trim())
                .filter(Boolean),
            }
          : {}),
      });
    if (has(e, "priority")) setPriority(e.id, get(e, "priority") as Priority);
    if (has(e, "owner")) setRequirementTrack(e.id, { owner: get(e, "owner") ?? "" });
    if (has(e, "note")) setRequirementTrack(e.id, { note: get(e, "note") ?? "" });
  }
}

const TRACK_TASK = ["status", "who", "due"];
const TRACK_RISK = ["who", "closed"];

function applyPlan(edits: Edit[], summary: string) {
  const p = getSession().plan;
  const plan = cleanPlan(p.data);
  let d: Plan | null = plan ? { ...plan } : null;
  let changedPlan = false;
  for (const e of edits) {
    if (e.kind === "constraint") {
      const value = get(e, "value") ?? "";
      setSession((cur) => ({
        constraints: { ...cur.constraints, [e.id as keyof Constraints]: value },
      }));
      continue;
    }
    if (!d) continue;
    if (e.kind === "task") {
      if (e.op === "remove") {
        d = { ...d, tasks: d.tasks.filter((t) => t.id !== e.id) };
        changedPlan = true;
        continue;
      }
      let taskId = e.id;
      if (e.op === "add") {
        taskId = newId("T");
        const base: PlanTask = {
          id: taskId,
          title: "",
          workstream: "Process and design",
          gate: 1,
          owner: "",
          kind: "task",
          from: ADDED_IN_CHAT,
        };
        d = { ...d, tasks: [...d.tasks, withGate(patch(base, e, TRACK_TASK), e)] };
        changedPlan = true;
      } else if (e.fields.some((f) => !TRACK_TASK.includes(f.name))) {
        d = {
          ...d,
          tasks: d.tasks.map((t) => (t.id === e.id ? withGate(patch(t, e, TRACK_TASK), e) : t)),
        };
        changedPlan = true;
      }
      const track = Object.fromEntries(
        e.fields.filter((f) => TRACK_TASK.includes(f.name)).map((f) => [f.name, f.value]),
      );
      if (Object.keys(track).length) setTask(taskId, track);
    } else if (e.kind === "risk") {
      if (e.op === "remove") {
        d = { ...d, risks: d.risks.filter((r) => r.id !== e.id) };
        changedPlan = true;
        continue;
      }
      let riskId = e.id;
      if (e.op === "add") {
        riskId = newId("R");
        const base: PlanRisk = {
          id: riskId,
          title: "",
          level: "medium",
          owner: "",
          from: ADDED_IN_CHAT,
          mitigation: "",
        };
        d = { ...d, risks: [...d.risks, patch(base, e, TRACK_RISK)] };
        changedPlan = true;
      } else if (e.fields.some((f) => !TRACK_RISK.includes(f.name))) {
        d = { ...d, risks: d.risks.map((r) => (r.id === e.id ? patch(r, e, TRACK_RISK) : r)) };
        changedPlan = true;
      }
      if (has(e, "who") || has(e, "closed"))
        setRisk(riskId, {
          ...(has(e, "who") ? { who: get(e, "who") ?? "" } : {}),
          ...(has(e, "closed") ? { closed: get(e, "closed") === "yes" } : {}),
        });
    }
  }
  if (d && changedPlan) setSession({ plan: edited(getSession().plan, d, summary) });
}

/** Gates are numbers on a task; the chat sends them as text. */
function withGate(t: PlanTask, e: Edit): PlanTask {
  const g = get(e, "gate");
  return g ? { ...t, gate: Number(g) } : t;
}

function applyBenefits(edits: Edit[], summary: string) {
  const p = getSession().benefits;
  if (!p.data) return;
  let d: Benefits = { ...p.data };
  let changed = false;
  const TRACK = ["who", "status"];
  for (const e of edits) {
    if (e.kind !== "benefit") continue;
    if (e.op === "remove") {
      d = { ...d, benefits: d.benefits.filter((b) => b.id !== e.id) };
      changed = true;
      continue;
    }
    if (e.fields.some((f) => !TRACK.includes(f.name))) {
      d = {
        ...d,
        benefits: d.benefits.map((b) => (b.id === e.id ? patch<Benefit>(b, e, TRACK) : b)),
      };
      changed = true;
    }
    // The page shows the tracked number once there is one, so change that too.
    const now = d.benefits.find((b) => b.id === e.id);
    if (now && has(e, "baselineValue")) setBenefitTrack(e.id, { baselineValue: now.baselineValue });
    if (now && has(e, "targetValue")) setBenefitTrack(e.id, { targetValue: now.targetValue });
    if (has(e, "who") || has(e, "status"))
      setSession((cur) => ({
        benefitTrack: {
          ...cur.benefitTrack,
          [e.id]: {
            ...cur.benefitTrack[e.id],
            ...(has(e, "who") ? { who: get(e, "who") ?? "" } : {}),
            ...(has(e, "status")
              ? {
                  status: get(e, "status") as NonNullable<
                    Session["benefitTrack"][string]["status"]
                  >,
                }
              : {}),
          },
        },
      }));
  }
  if (changed) setSession({ benefits: edited(p, d, summary) });
}

function applyProject(edits: Edit[]) {
  for (const e of edits) {
    if (e.kind !== "project") continue;
    const fields = Object.fromEntries(e.fields.map((f) => [f.name, f.value]));
    setSession((cur) => ({ project: { ...cur.project, ...fields } }));
  }
}

const LOG_AREA: Partial<Record<Step, ActivityArea>> = {
  map: "Map",
  scope: "Scope",
  gotchas: "Scope",
  design: "Scope",
  requirements: "Scope",
  access: "Scope",
  config: "Scope",
  tests: "Plan",
  people: "Plan",
  cutover: "Plan",
  issues: "Plan",
  plan: "Plan",
  deliver: "Deliver",
  benefit: "Benefit",
};

/** Applies confirmed edits to the step's data. */
export function applyEdits(step: Step, edits: Edit[]) {
  const before = getSession();
  // Worded first: once applied, something removed has no name left to look up.
  const made = describeEdits(edits).map((l) => `${l.verb} ${l.what}`);
  applyAll(step, edits);
  if (getSession() === before) return;
  const area = edits.every((e) => e.kind === "project") ? "Project" : LOG_AREA[step];
  const all = made.join("; ");
  logActivity(
    "chat-edit",
    area ?? "Project",
    `Made ${edits.length} change${edits.length === 1 ? "" : "s"} from the chat on ${stepLabel[step]}: ${all.length > 200 ? `${all.slice(0, 199)}…` : all}`,
    all.length > 200 || made.length > 1 ? made.join("\n") : "",
  );
}

function applyAll(step: Step, edits: Edit[]) {
  const summary = describeEdits(edits)
    .map((l) => `${l.verb} ${l.what}`)
    .join("; ")
    .slice(0, 200);
  applyProject(edits);
  const rest = edits.filter((e) => e.kind !== "project");
  if (!rest.length) return;
  if (step === "scope") applyScope(rest, summary);
  else if (step === "gotchas") applyGotchas(rest);
  else if (step === "design") {
    applyDesign(rest, summary);
    applyRegisters(rest, summary);
  } else if (step === "tests") {
    applyTests(rest, summary);
    applyPaper("defects", rest, summary);
  } else if (step === "requirements") applyRequirements(rest);
  else if (
    step === "access" ||
    step === "config" ||
    step === "people" ||
    step === "cutover" ||
    step === "issues"
  )
    applyPaper(step, rest, summary);
  else if (step === "plan" || step === "deliver") applyPlan(rest, summary);
  else if (step === "benefit") applyBenefits(rest, summary);
}

/** Keeps what was said as context for every step, so the next one made uses it. */
export function keepNote(step: Step, text: string) {
  const key = noteKey(step);
  setSession((cur) => {
    const prev = cur.intake.more[key] ?? "";
    return {
      intake: {
        ...cur.intake,
        more: { ...cur.intake.more, [key]: prev ? `${prev}\n${text}` : text },
      },
    };
  });
}

/** Makes the step again, with what was said kept as context. */
function regenerate(step: Step, stream: string): string {
  switch (step) {
    case "scope":
      void startScope();
      return "Working out the scope again with that.";
    case "gotchas":
      void startGotchas();
      return "Checking the vendor gotchas again with that.";
    case "design": {
      const s = getSession();
      if (stream && s.blueprints[stream]) {
        void startBlueprint(stream);
        return `Redesigning the ${stream} blueprint with that.`;
      }
      void startConnects();
      if (s.registers.data) void startRegisters();
      return s.registers.data
        ? "Working out the integrations, data and reports again with that."
        : "Working out the systems and integrations again with that.";
    }
    case "access":
    case "config":
    case "people":
    case "cutover":
      void startPaper(step);
      return `Writing ${PAPERS[step].what} again with that. Rows you agreed or added stay as they are.`;
    case "tests":
      void startTests();
      return "Writing the test scenarios again with that.";
    case "plan":
    case "deliver":
      void startPlan();
      return "Making the plan again with that. Progress you've tracked stays against the tasks that keep their ids.";
    case "benefit":
      void startBenefits();
      return "Working out the benefits again with that.";
    default:
      return "Kept as context.";
  }
}

/** Carries out a confirmed proposal. Returns what to tell the person. */
export async function doProposal(
  p: Proposal,
  message: string,
): Promise<{ text: string; openId?: string }> {
  if (p.steer) return doSteer(p.steer);
  if (p.action === "edit") {
    applyEdits(p.step, p.edits);
    const n = p.edits.length;
    const versioned = ["scope", "design", "plan", "deliver", "benefit"].includes(p.step);
    return {
      text: `Done. Made ${n} change${n === 1 ? "" : "s"}.${
        versioned ? " The version before is kept under Versions if you want it back." : ""
      }${p.step === "scope" || p.step === "design" ? " Later steps show what changed, with Regenerate." : ""}`,
    };
  }
  if (p.action === "regenerate") {
    keepNote(p.step, message);
    return { text: `${regenerate(p.step, p.stream)} The last version is kept under Versions.` };
  }
  return { text: p.reply };
}
