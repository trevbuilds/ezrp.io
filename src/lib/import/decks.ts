/**
 * The PowerPoint packs: a status pack for the steering meeting, and a project
 * pack that tells the whole story from today's process to the benefits.
 * Titles say what the slide shows, in the project's own numbers, and nothing
 * is claimed that the project doesn't hold.
 */

import {
  BODY,
  pageRows,
  tableHeight,
  type Box,
  type Deck,
  type Item,
  type SlideOut,
  type TableCell,
} from "@/lib/pptx-write";
import { longDate } from "@/lib/xlsx-write";
import { BRAND } from "@/lib/brand-assets";
import { baselineOf, targetText } from "./benefits";
import {
  cleanPlan,
  CONSTRAINT_FIELDS,
  currentGate,
  dispositionLabel,
  FITS,
  fitLabel,
  gateDates,
  GATES,
  integrationOpen,
  isOutsideDecisionId,
  isRiskOpen,
  statusOf,
  valueStreams,
  WORKSTREAMS,
  type Fit,
  type Plan,
  type Tracker,
} from "./phase2";
import { asPains, counts } from "./process-map";
import type { Session } from "./session";
import {
  overdueTasks,
  programmeRag,
  ragReason,
  workstreamRag,
  type Rag,
  type StatusReportModel,
} from "./status-report";

const RAG: Record<Rag, { label: string; fill: string; c: string }> = {
  green: { label: "Green", fill: "#e7f6ec", c: "#1f7a45" },
  amber: { label: "Amber", fill: "#fff1c2", c: "#7a5a00" },
  red: { label: "Red", fill: "#ffe1e1", c: "#b42323" },
};
const LEVEL: Record<string, Rag> = { high: "red", medium: "amber", low: "green" };
const FIT_FILL: Record<Fit, string> = {
  standard: "#1f7a45",
  configure: "#3f5d8c",
  gap: BRAND.accent,
  validate: "#b8c0cf",
};
const SOFT = "#f4f5f8";

const n = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;
const day = (d: Date) =>
  d.toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
const isoDay = (s: string) => (s ? day(new Date(`${s}T00:00:00`)) : "No date");
const title = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
/** "a, b and c" */
const list = (xs: string[]) =>
  xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
/** Shortened at a word, so a long name never breaks a slide. */
const cut = (s: string, most: number) =>
  s.length <= most ? s : `${s.slice(0, most - 1).replace(/\s+\S*$/, "")}…`;

const pill = (rag: Rag, x: number, y: number, w = 1.5, h = 0.46): Box => ({
  kind: "box",
  x,
  y,
  w,
  h,
  round: true,
  fill: RAG[rag].fill,
  text: [RAG[rag].label],
  c: RAG[rag].c,
  b: true,
  sz: 16,
  align: "ctr",
  anchor: "ctr",
});

const ragCell = (rag: Rag, t = RAG[rag].label): TableCell => ({
  t,
  b: true,
  c: RAG[rag].c,
  fill: RAG[rag].fill,
});

/** A table over as many slides as it needs. Later ones say they carry on. */
function tableSlides(
  heading: string,
  head: string[],
  rows: TableCell[][],
  cols: number[],
  { sz = 12, lead }: { sz?: number; lead?: string } = {},
): SlideOut[] {
  const top = BODY.y + (lead ? 0.5 : 0);
  const room = BODY.h - (top - BODY.y);
  // A size down is better than a second slide for a row or two.
  let pages = pageRows({ cols, head, rows, sz }, room);
  for (let less = sz - 1; pages.length > 1 && less >= 11; less--) {
    const tighter = pageRows({ cols, head, rows, sz: less }, room);
    if (tighter.length < pages.length) {
      pages = tighter;
      sz = less;
    }
  }
  return pages.map((page, i) => ({
    title: i ? `${heading} (${i + 1} of ${pages.length})` : heading,
    items: [
      ...(lead
        ? [
            {
              kind: "box",
              x: BODY.x,
              y: BODY.y - 0.02,
              w: BODY.w,
              h: 0.4,
              text: [lead],
              sz: 14,
              c: BRAND.muted,
            } satisfies Box,
          ]
        : []),
      { kind: "table", x: BODY.x, y: top, cols, head, rows: page, sz },
    ],
  }));
}

/** Big numbers in a row: the figure, and under it what it counts. */
function figures(items: [string, string][], x: number, y: number, w: number): Box[] {
  const gap = 0.2;
  const each = (w - gap * (items.length - 1)) / items.length;
  return items.map(([value, label], i) => ({
    kind: "box" as const,
    x: x + i * (each + gap),
    y,
    w: each,
    h: 1.25,
    fill: SOFT,
    pad: 0.15,
    anchor: "ctr" as const,
    text: [
      { runs: [{ t: value, b: true, sz: 26, c: BRAND.ink }], after: 2 },
      { runs: [{ t: label, sz: 12, c: BRAND.muted }] },
    ],
  }));
}

/** The five gates as a line with a stop for each, the current one filled in. */
function gateLine(plan: Plan, tracker: Tracker, gates: Date[], here: number, y: number): Item[] {
  const each = BODY.w / GATES.length;
  const items: Item[] = [
    { kind: "box", x: BODY.x, y: y + 0.13, w: BODY.w - each * 0.55, h: 0.04, fill: BRAND.line },
  ];
  GATES.forEach((g, i) => {
    const tasks = plan.tasks.filter((t) => t.gate === i + 1);
    const done = tasks.filter((t) => statusOf(tracker, t.id) === "Done").length;
    const complete = tasks.length > 0 && done === tasks.length;
    const now = i + 1 === here;
    const x = BODY.x + i * each;
    items.push(
      {
        kind: "box",
        x,
        y,
        w: 0.3,
        h: 0.3,
        fill: complete ? "#1f7a45" : now ? BRAND.accent : "#ffffff",
        line: complete ? "#1f7a45" : now ? BRAND.accent : "#9aa6bd",
      },
      {
        kind: "box",
        x,
        y: y + 0.45,
        w: each - 0.25,
        h: 1.35,
        text: [
          { runs: [{ t: `${i + 1}. ${g}`, b: true, sz: 15, c: BRAND.ink }], after: 3 },
          { runs: [{ t: gates[i] ? day(gates[i]!) : "No date", sz: 13 }], after: 3 },
          {
            runs: [
              {
                t: `${now ? "Now: " : ""}${done} of ${n(tasks.length, "task")} done`,
                sz: 12,
                b: now,
                c: now ? "#b8431a" : BRAND.muted,
              },
            ],
          },
        ],
      },
    );
  });
  return items;
}

const riskRows = (risks: Plan["risks"], tracker: Tracker): TableCell[][] => {
  const order = ["high", "medium", "low"];
  return [...risks]
    .sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level))
    .map((r) => [
      ragCell(LEVEL[r.level] ?? "amber", title(r.level)),
      { t: r.title, b: true },
      tracker.risks[r.id]?.who?.trim() || (r.owner ? `${r.owner} (role)` : "Not named"),
      r.mitigation || "Not agreed yet",
    ]);
};
const RISK_COLS = [1.1, 4.3, 2.2, 4.533];
const RISK_HEAD = ["Level", "Risk", "Owner", "What we are doing about it"];

// ---------------------------------------------------------------- status pack

/** The status pack for a steering meeting, from the same model as the PDF. */
export function statusDeck(m: StatusReportModel): Deck {
  const rag = programmeRag(m);
  const gate = GATES[m.here - 1] ?? `Gate ${m.here}`;
  const goLive = m.gates[3];
  const reason = list(ragReason(m, rag).replace(/\.$/, "").split("; ")).replace(
    /^[A-Z](?=[a-z])/,
    (c) => c.toLowerCase(),
  );
  const late = overdueTasks(m).length;
  const slides: SlideOut[] = [
    {
      title: m.name,
      items: [pill(rag, BODY.x, 5.75)],
      cover: {
        sub: `Status report, ${longDate(m.asOf)}`,
        facts: [m.organisation, m.vendor, goLive ? `Go-live planned for ${day(goLive)}` : ""]
          .filter(Boolean)
          .join("  ·  "),
      },
    },
  ];

  // Where things stand
  const streams = WORKSTREAMS.flatMap((w): TableCell[][] => {
    const r = workstreamRag(m.plan, m.tracker, w, m.here);
    if (!r) return [];
    const tasks = m.plan.tasks.filter((t) => t.workstream === w && t.gate === m.here);
    const done = tasks.filter((t) => statusOf(m.tracker, t.id) === "Done").length;
    const none = tasks.every((t) => statusOf(m.tracker, t.id) === "Not started");
    return [[w, `${done} of ${tasks.length}`, ragCell(r, none ? "Not started" : RAG[r].label)]];
  });
  slides.push({
    title: `Status is ${RAG[rag].label.toLowerCase()}: ${reason}`,
    items: [
      ...figures(
        [
          [`${m.allDone} of ${m.plan.tasks.length}`, "tasks done in the whole plan"],
          [`${m.gateDone} of ${m.gateTotal}`, `done in this gate, ${gate.toLowerCase()}`],
        ],
        BODY.x,
        BODY.y,
        5.2,
      ),
      ...figures(
        [
          [`${m.openRisks.length}`, `open risks, ${m.highRisks} of them high`],
          [`${late + m.overdueDecisions}`, "tasks and decisions overdue"],
        ],
        BODY.x,
        BODY.y + 1.45,
        5.2,
      ),
      {
        kind: "table",
        x: BODY.x + 5.7,
        y: BODY.y,
        cols: [3.4, 1.4, 1.633],
        head: ["Workstream", "Done", "This gate"],
        rows: streams,
        sz: 13,
      },
      ...gateLine(m.plan, m.tracker, m.gates, m.here, BODY.y + 3.45),
    ],
  });

  // Milestones, when someone has set some
  const open = m.brief.milestones.filter((x) => !x.done);
  const days = Math.ceil(((m.gates[m.here - 1]?.getTime() ?? 0) - m.asOf.getTime()) / 864e5);
  const when = m.gates[m.here - 1];
  if (open.length)
    slides.push(
      ...tableSlides(
        when
          ? `${n(open.length, "milestone")} open. This gate is ${days > 0 ? `due in ${n(days, "day")}` : days === 0 ? "due today" : `${n(-days, "day")} past its date`}, on ${day(when)}`
          : `${n(open.length, "milestone")} open`,
        ["Milestone", "Owner", "Due"],
        open.map((x) => [
          { t: x.text, b: true },
          x.owner || "Not named",
          /^\d{4}-\d\d-\d\d$/.test(x.due ?? "") ? isoDay(x.due!) : x.due || "No date",
        ]),
        [7.2, 2.6, 2.333],
        { sz: 13 },
      ),
    );

  if (m.openRisks.length)
    slides.push(
      ...tableSlides(
        `${n(m.openRisks.length, "risk")} open${m.highRisks ? `, ${m.highRisks} high` : ""}${m.noOwnerRisks ? `, ${m.noOwnerRisks} without a named person` : ""}`,
        RISK_HEAD,
        riskRows(m.openRisks, m.tracker),
        RISK_COLS,
      ),
    );

  if (m.openDecisions.length)
    slides.push(
      ...tableSlides(
        `${n(m.openDecisions.length, "decision")} needed in this gate${m.overdueDecisions ? `, ${m.overdueDecisions} overdue` : ""}`,
        ["Decision", "Who decides", "By"],
        m.openDecisions.map((t) => {
          const due = m.dueOf(t.id);
          const over = !!due && new Date(`${due}T23:59:59`) < m.asOf;
          return [
            { t: t.title, b: true },
            m.tracker.tasks[t.id]?.who?.trim() || (t.owner ? `${t.owner} (role)` : "Not named"),
            over ? { t: `${isoDay(due)}, overdue`, c: RAG.red.c, b: true } : isoDay(due),
          ];
        }),
        [7.0, 2.9, 2.233],
        { sz: 13 },
      ),
    );

  const next = m.plan.tasks
    .filter(
      (t) => t.gate === m.here && t.kind !== "decision" && statusOf(m.tracker, t.id) !== "Done",
    )
    .sort((a, b) => m.dueOf(a.id).localeCompare(m.dueOf(b.id)))
    .slice(0, 8);
  if (next.length)
    slides.push(
      ...tableSlides(
        next.length === 1 ? "One task is next" : `The next ${next.length} tasks, soonest first`,
        ["Task", "Owner", "Due", "Status"],
        next.map((t) => [
          { t: t.title, b: true },
          m.tracker.tasks[t.id]?.who?.trim() || (t.owner ? `${t.owner} (role)` : "Not named"),
          isoDay(m.dueOf(t.id)),
          statusOf(m.tracker, t.id),
        ]),
        [6.1, 2.8, 1.7, 1.533],
        { sz: 13 },
      ),
    );

  return {
    title: `${m.name}: status report`,
    footer: [m.organisation, `Status report, ${longDate(m.asOf)}`].filter(Boolean).join("  ·  "),
    slides,
  };
}

// ---------------------------------------------------------------- project pack

/** Everything a project holds, as one deck for the people who have to back it. */
export function projectDeck(s: Session, name: string, asOf = new Date()): Deck {
  const org = s.intake.organisation?.trim() ?? "";
  const vendor =
    s.intake.vendor && !/not chosen|another/i.test(s.intake.vendor) ? s.intake.vendor : "";
  const maps = s.runs.filter((r) => r.status === "done");
  const nameOf = new Map(maps.map((r) => [r.id, r.map.name ?? r.name]));
  const count = maps.map((r) => ({ r, c: counts(r.map) }));
  const pains = count.reduce((a, x) => a + x.c.pains, 0);
  const gaps = count.reduce((a, x) => a + x.c.gaps, 0);
  const out = new Set(s.modulesOut ?? []);
  const scope = s.scope.data;
  const modules = (scope?.modules ?? []).filter((m) => m?.id && m.name && !out.has(m.id));
  const lines = (scope?.lines ?? []).filter((l) => l?.id && l.text && !out.has(l.module));
  const plan = cleanPlan(s.plan.data);
  const gates = gateDates(
    s.intake.golive,
    new Date(s.startedAt ?? asOf.getTime()),
    s.constraints?.date,
    s.constraints?.blackout,
  );
  const benefits = (s.benefits.data?.benefits ?? []).filter((b) => b?.id && b.title);
  const slides: SlideOut[] = [
    {
      title: name,
      items: [],
      cover: {
        sub: "From how work runs today to the benefits of changing it",
        facts: [org, vendor, longDate(asOf)].filter(Boolean).join("  ·  "),
      },
    },
  ];

  // At a glance
  const streams = valueStreams(s.runs);
  const facts: [string, string][] = [
    [`${maps.length}`, `processes mapped, in ${n(streams.length, "value stream")}`],
    [`${pains}`, "pain points found on the maps"],
    ...(scope
      ? ([[`${lines.length}`, `scope lines in ${n(modules.length, "module")}`]] as [
          string,
          string,
        ][])
      : []),
    ...(plan ? ([[day(gates[3]!), "planned go-live"]] as [string, string][]) : []),
  ];
  const about = [
    org && vendor
      ? `${org} is moving to ${vendor}.`
      : org
        ? `${org} is replacing its ERP. No system has been chosen yet.`
        : "",
    ...CONSTRAINT_FIELDS.flatMap((f) => {
      const v = s.constraints?.[f.key]?.trim();
      return v ? [f.key === "other" ? v : `${f.label}: ${v}`] : [];
    }),
  ].filter(Boolean);
  slides.push({
    title: `${n(pains, "pain point")} across ${n(maps.length, "process", "processes")} ${pains === 1 ? "makes" : "make"} the case for change`,
    items: [
      ...figures(facts, BODY.x, BODY.y, BODY.w),
      ...(about.length
        ? [
            {
              kind: "box",
              x: BODY.x,
              y: BODY.y + 1.6,
              w: BODY.w,
              h: 3.2,
              sz: 16,
              text: about
                .slice(0, 7)
                .map((t) => ({ runs: [{ t: cut(t, 190) }], bullet: true, after: 7 })),
            } satisfies Box,
          ]
        : []),
    ],
  });

  // Today
  if (maps.length)
    slides.push(
      ...tableSlides(
        `How work runs today, and where ${n(gaps, "question is", "questions are")} still open`,
        ["Process", "Value stream", "Steps", "Pain points", "Open gaps", "Systems used"],
        [...count]
          .sort((a, b) => b.c.pains - a.c.pains)
          .map(({ r, c }) => [
            { t: r.map.name ?? r.name, b: true },
            r.map.valueStream ?? "",
            `${c.steps}`,
            `${c.pains}`,
            `${c.gaps}`,
            cut((r.map.systems ?? []).join(", "), 90),
          ]),
        [3.4, 1.9, 0.8, 1.1, 1.0, 3.933],
      ),
    );

  // What hurts: the first and biggest problem on each map, worst maps first.
  const worst = [...count]
    .sort((a, b) => b.c.pains - a.c.pains)
    .flatMap(({ r }) =>
      asPains(r.map.whereItGoesWrong)
        .filter((p) => !p.closed)
        .slice(0, 1)
        .map((p) => ({ p, name: r.map.name ?? r.name })),
    )
    .slice(0, 7);
  if (worst.length)
    slides.push(
      ...tableSlides(
        "The biggest problem in each process",
        ["Problem", "What happens today", "Process"],
        worst.map(({ p, name: where }) => [{ t: p.title, b: true }, p.text, where]),
        [3.5, 5.9, 2.733],
        maps.length > worst.length
          ? {
              lead: `The ${worst.length} processes with the most pain points. The rest are on the maps.`,
            }
          : {},
      ),
    );

  // Scope
  if (scope && modules.length) {
    const beyond = lines.filter((l) => l.fit === "gap").length;
    const unsure = lines.filter((l) => l.fit === "validate").length;
    const shown = modules.slice(0, 12);
    const step = Math.min(0.42, 4.2 / shown.length);
    const bar = { x: BODY.x + 3.3, w: 3.9 };
    const most = Math.max(1, ...shown.map((m) => lines.filter((l) => l.module === m.id).length));
    const items: Item[] = [];
    shown.forEach((m, i) => {
      const y = BODY.y + 0.45 + i * step;
      const mine = lines.filter((l) => l.module === m.id);
      items.push({
        kind: "box",
        x: BODY.x,
        y,
        w: 3.2,
        h: step,
        text: [cut(m.name, 36)],
        sz: 13,
        anchor: "ctr",
      });
      let x = bar.x;
      for (const f of FITS) {
        const k = mine.filter((l) => l.fit === f).length;
        if (!k) continue;
        const w = (bar.w * k) / most;
        items.push({
          kind: "box",
          x,
          y: y + step * 0.18,
          w,
          h: step * 0.64,
          fill: FIT_FILL[f],
          text: w > 0.22 ? [`${k}`] : [],
          c: f === "validate" ? "#1a1a1a" : "#ffffff",
          sz: 11,
          b: true,
          align: "ctr",
          anchor: "ctr",
        });
        x += w;
      }
    });
    // The key, above the bars it explains.
    let kx: number = BODY.x;
    for (const f of FITS) {
      const w = 0.2 + fitLabel[f].length * 0.075;
      items.push(
        { kind: "box", x: kx, y: BODY.y + 0.12, w: 0.14, h: 0.14, fill: FIT_FILL[f] },
        {
          kind: "box",
          x: kx + 0.2,
          y: BODY.y + 0.05,
          w,
          h: 0.28,
          text: [fitLabel[f]],
          sz: 11,
          c: BRAND.muted,
          anchor: "ctr",
        },
      );
      kx += w + 0.12;
    }
    const stays = scope.outside.filter((o) => o?.name && o.kind === "stays").map((o) => o.name);
    const undecided = scope.outside.filter((o) => o?.name && o.kind === "undecided");
    const left = scope.modules.filter((m) => out.has(m.id)).map((m) => m.name);
    const side = (heading: string, xs: string[]): Box["text"] =>
      xs.length
        ? [
            { runs: [{ t: heading, b: true, sz: 14, c: BRAND.ink }], after: 3 },
            ...xs.slice(0, 6).map((t, i, all) => ({
              runs: [{ t: cut(t, 80), sz: 13 }],
              bullet: true,
              after: i === all.length - 1 ? 12 : 2,
            })),
          ]
        : [];
    items.push({
      kind: "box",
      x: BODY.x + 8.0,
      y: BODY.y + 0.05,
      w: BODY.w - 8.0,
      h: BODY.h - 0.1,
      text: [
        ...(side("Not in scope", [...left, ...stays]) ?? []),
        ...(side(
          "In or out, still to decide",
          undecided.map((o) => o.name),
        ) ?? []),
      ],
    });
    slides.push({
      title: `${n(modules.length, "module")} in scope. ${beyond ? `${n(beyond, "line needs", "lines need")} more than set-up` : "Nothing needs more than set-up"}${unsure ? `, and ${unsure} can't be judged yet` : ""}`,
      items,
    });
  }

  // Systems
  const systems = (s.connects.data?.systems ?? []).filter((x) => x?.name);
  const ints = (s.connects.data?.integrations ?? []).filter((i) => i?.id && i.what);
  if (systems.length) {
    const retire = systems.filter((x) => x.disposition === "retire").length;
    const openInts = ints.filter(integrationOpen).length;
    slides.push(
      ...tableSlides(
        `${n(systems.length, "system")} around the new ERP${retire ? `, ${retire} to retire` : ""}. ${openInts ? `${openInts} of ${n(ints.length, "integration")} still to decide` : `${n(ints.length, "integration")} agreed`}`,
        ["System", "What it does today", "What happens to it", "Depends on"],
        systems.map((x) => [
          { t: x.name, b: true },
          x.role,
          dispositionLabel[x.disposition] ?? x.disposition,
          x.note,
        ]),
        [2.2, 3.4, 1.7, 4.833],
      ),
    );
  }

  // Vendor traps to settle
  const gotchas = (s.gotchas.data?.gotchas ?? []).filter(
    (g) => g?.id && g.title && !s.leftOut.includes(g.id),
  );
  const first = [...gotchas].sort(
    (a, b) => Number(b.kind === "decide") - Number(a.kind === "decide"),
  );
  if (first.length)
    slides.push(
      ...tableSlides(
        `${n(first.length, "thing")} to settle with ${vendor ? "the implementer" : "a vendor"} before design`,
        ["What to watch", "The question to ask", "Where it lands"],
        first.map((g) => [{ t: g.title, b: true }, g.ask, nameOf.get(g.map) ?? ""]),
        [4.3, 5.1, 2.733],
      ),
    );

  // Plan
  if (plan?.tasks.length) {
    const here = currentGate(plan, s.tracker);
    const shaped = (plan.shaped ?? []).slice(0, 6);
    const cols = [4.0, 8.133];
    const head = ["Limit on the programme", "What it did to the plan"];
    const rows = shaped.map((x): TableCell[] => [{ t: x.constraint, b: true }, x.effect]);
    const fits = pageRows({ cols, head, rows, sz: 12 }, BODY.h - 2.2)[0];
    slides.push({
      title: `Go-live on ${day(gates[3]!)}, through five gates and ${n(plan.tasks.length, "task")}`,
      items: [
        ...gateLine(plan, s.tracker, gates, here, BODY.y + 0.1),
        ...(fits
          ? [
              {
                kind: "table",
                x: BODY.x,
                y: Math.min(
                  BODY.y + 2.15,
                  BODY.y + BODY.h - tableHeight({ cols, head, rows: fits, sz: 12 }),
                ),
                cols,
                head,
                rows: fits,
                sz: 12,
              } satisfies Item,
            ]
          : []),
      ],
    });
    const risks = plan.risks.filter((r) => isRiskOpen(s.tracker, r.id));
    if (risks.length) {
      const high = risks.filter((r) => r.level === "high").length;
      slides.push(
        ...tableSlides(
          `${n(risks.length, "risk")} to manage${high ? `, ${high} of them high` : ""}`,
          RISK_HEAD,
          riskRows(risks, s.tracker),
          RISK_COLS,
        ),
      );
    }
  }

  // Benefits
  if (benefits.length) {
    const unknown = benefits.filter((b) => baselineOf(b, s.benefitTrack[b.id]) == null).length;
    slides.push(
      ...tableSlides(
        `${n(benefits.length, "benefit")} to measure${unknown ? `, ${unknown} still without a starting figure` : ", each with a starting figure"}`,
        ["Benefit", "Today", "Target", "Owner"],
        benefits.map((b) => {
          const t = s.benefitTrack[b.id];
          const base = baselineOf(b, t);
          return [
            { t: b.title, b: true },
            base == null
              ? { t: "Not known", c: RAG.amber.c }
              : base === b.baselineValue && b.baseline
                ? b.baseline
                : `${base}${b.unit === "%" ? "%" : b.unit ? ` ${b.unit}` : ""}`,
            // Said once above the table rather than on every row.
            targetText(b, t).replace(
              /[,;.]?\s*to be agreed (?:by|with) (?:the|its) owner\.?$/i,
              "",
            ) || "Not set",
            t?.who?.trim() || (b.owner ? `${b.owner} (role)` : "Not named"),
          ];
        }),
        [4.0, 2.6, 3.2, 2.333],
        { lead: "Targets are suggestions until each owner agrees theirs." },
      ),
    );
  }

  // What is needed
  const asks: TableCell[][] = [];
  const undecided = (scope?.outside ?? []).filter((o) => o?.name && o.kind === "undecided");
  for (const o of undecided.slice(0, 3))
    asks.push([{ t: `Decide if ${o.name} is in or out`, b: true }, o.note]);
  const decisions = (plan?.tasks ?? []).filter(
    (t) =>
      t.kind === "decision" &&
      t.gate === currentGate(plan!, s.tracker) &&
      statusOf(s.tracker, t.id) !== "Done" &&
      !isOutsideDecisionId(t.id),
  );
  for (const t of decisions.slice(0, 7 - asks.length))
    asks.push([{ t: t.title, b: true }, t.owner ? `Owned by the ${t.owner.toLowerCase()}` : ""]);
  if (asks.length)
    slides.push(
      ...tableSlides(
        `${n(asks.length, "decision")} would let the programme move on`,
        ["What we need", "Detail"],
        asks,
        [6.0, 6.133],
        { sz: 13 },
      ),
    );

  return {
    title: `${name}: project pack`,
    footer: [org, `Project pack, ${longDate(asOf)}`].filter(Boolean).join("  ·  "),
    slides,
  };
}
