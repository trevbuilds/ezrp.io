/**
 * Where every page sits in the journey, and in what order people use them.
 *
 * The header, the tab bars, the "Next" banners and the stage each deliverable
 * belongs to all read this one list, so they cannot disagree. Move a page here
 * and it moves everywhere; its address never changes.
 *
 * The order follows what each page is made from: integrations come before the
 * future state that names their systems, testing before the cutover that runs
 * its scenarios, the plan and the
 * benefits before the business case that puts a value on both.
 */

export const STAGE_IDS = ["map", "scope", "plan", "deliver", "benefit"] as const;
export type StageId = (typeof STAGE_IDS)[number];

export type PageId =
  | "maps"
  | "incoming"
  | "statement"
  | "fit"
  | "gotchas"
  | "ctx"
  | "ig"
  | "bp"
  | "fs"
  | "requirements"
  | "select"
  | "plan"
  | "register"
  | "case"
  | "people"
  | "tracker"
  | "issues"
  | "changes"
  | "dm"
  | "rp"
  | "access"
  | "config"
  | "tests"
  | "cutover"
  | "benefits"
  | "deliverables";

export type JourneyPage = {
  id: PageId;
  label: string;
  to: string;
  search?: Record<string, string>;
  /** One line on what the page is for. */
  about: string;
  /** Kept open throughout rather than finished, so "Next" passes over it. */
  log?: boolean;
  /** Can be narrowed to some value streams with the Areas filter. */
  areas?: boolean;
};

export type JourneyGroup = { label: string; pages: JourneyPage[] };
export type JourneyStage = {
  id: StageId;
  label: string;
  to: string;
  groups: JourneyGroup[];
};

const deliverablesOf = (stage: StageId, label: string): JourneyPage => ({
  id: "deliverables",
  label: "Deliverables",
  to: "/app/deliverables",
  search: { stage },
  about: `What the programme has to produce in ${label}. Change any of it, or look across every stage.`,
  log: true,
  areas: true,
});

const design = (
  id: "ctx" | "ig" | "bp" | "fs" | "dm" | "rp",
  label: string,
  about: string,
): JourneyPage => ({ id, label, to: "/app/design", search: { tab: id }, about, areas: true });

export const JOURNEY: readonly JourneyStage[] = [
  {
    id: "map",
    label: "Map",
    to: "/app/map",
    groups: [
      {
        label: "Today",
        pages: [
          {
            id: "maps",
            label: "Current state maps",
            to: "/app/map",
            about: "How the work happens today, step by step, traced to your notes.",
          },
          {
            id: "incoming",
            label: "New material",
            to: "/app/incoming",
            about: "What has landed since, and what each piece changes.",
            log: true,
          },
        ],
      },
      { label: "Produces", pages: [deliverablesOf("map", "Map")] },
    ],
  },
  {
    id: "scope",
    label: "Scope",
    to: "/app/scope",
    groups: [
      {
        label: "What's in",
        pages: [
          {
            id: "statement",
            label: "Scope statement",
            to: "/app/scope",
            about: "What's in and out, what to settle first, and the baseline it's signed off as.",
            areas: true,
          },
          {
            id: "fit",
            label: "Fit and gap",
            to: "/app/scope",
            search: { view: "fit" },
            about:
              "What your maps pull into scope, module by module, and how well a standard ERP fits each line.",
            areas: true,
          },
          {
            id: "gotchas",
            label: "Gotchas",
            to: "/app/gotchas",
            about:
              "What usually trips teams up, checked against your steps. Choose how each one carries into the plan.",
            areas: true,
          },
        ],
      },
      {
        label: "How it will work",
        pages: [
          design(
            "ctx",
            "How it connects",
            "The new ERP in the middle and every system it touches, with what happens to each one.",
          ),
          design(
            "ig",
            "Integrations",
            "One row per hand-off between systems: what moves, how often, who owns it, what happens when it fails and the decision it needs.",
          ),
          design(
            "bp",
            "Service blueprints",
            "Each value stream end to end: what people do and feel, what happens behind the scenes, and the system behind each stage.",
          ),
          design(
            "fs",
            "Future state",
            "One process at a time: how it could run beside how it runs today, what changes for the people who do it, and what you have to decide.",
          ),
        ],
      },
      {
        label: "Choose a system",
        pages: [
          {
            id: "requirements",
            label: "Requirements",
            to: "/app/requirements",
            about:
              "Everything the new system has to do, in one list: who agreed it, and the scope, design and tests that meet it.",
            areas: true,
          },
          {
            id: "select",
            label: "Selection pack",
            to: "/app/select",
            about:
              "What to send suppliers and how to judge them, built from your maps and scope. You set every weight and give every score.",
          },
        ],
      },
      { label: "Produces", pages: [deliverablesOf("scope", "Scope")] },
    ],
  },
  {
    id: "plan",
    label: "Plan",
    to: "/app/plan",
    groups: [
      {
        label: "Agree the work",
        pages: [
          {
            id: "plan",
            label: "Plan",
            to: "/app/plan",
            about: "Gates, tasks, owners, dates, risks and the team, built from the scope.",
          },
          {
            id: "register",
            label: "Benefits register",
            to: "/app/benefit",
            search: { view: "plan" },
            about:
              "What the programme should give back: a measure, baseline, target and owner for each benefit, agreed before the business case puts a value on it.",
          },
          {
            id: "case",
            label: "Business case",
            to: "/app/business-case",
            about: "What it costs and what it gives back, ready for approval.",
          },
          {
            id: "people",
            label: "Training and change",
            to: "/app/people",
            about: "Who is affected, what they need to hear and learn, and when.",
          },
        ],
      },
      { label: "Produces", pages: [deliverablesOf("plan", "Plan")] },
    ],
  },
  {
    id: "deliver",
    label: "Deliver",
    to: "/app/deliver",
    groups: [
      {
        label: "Run it",
        pages: [
          {
            id: "tracker",
            label: "Tracker",
            to: "/app/deliver",
            about: "Where you are, what's at risk and what's waiting on a decision, gate by gate.",
          },
          {
            id: "issues",
            label: "Issues and assumptions",
            to: "/app/issues",
            about: "What has gone wrong, what you're assuming, and what nobody has answered yet.",
            log: true,
          },
          {
            id: "changes",
            label: "Change control",
            to: "/app/changes",
            about: "The agreed scope and plan, and every change asked for since.",
            log: true,
          },
        ],
      },
      {
        label: "Design and build",
        pages: [
          design(
            "dm",
            "Data migration",
            "One row per kind of record: where it is now, what to take, who cleanses it and how to check it arrived.",
          ),
          design(
            "rp",
            "Reports",
            "Every report people rely on: who reads it, how it is made today and whether to keep, rebuild or retire it.",
          ),
          {
            id: "access",
            label: "Roles and access",
            to: "/app/access",
            about:
              "Who can do what, which duties to keep apart, and who approves how much. General control practice to agree, not your audit policy.",
          },
          {
            id: "config",
            label: "Configuration",
            to: "/app/config",
            about:
              "The chart of accounts, settings and code lists your finance lead and implementer have to agree.",
          },
        ],
      },
      {
        label: "Test and go live",
        pages: [
          {
            id: "tests",
            label: "Testing",
            to: "/app/tests",
            about: "Scenarios from your maps and requirements, with results, defects and sign-off.",
          },
          {
            id: "cutover",
            label: "Cutover and support",
            to: "/app/cutover",
            about: "The steps to go live, the decision to go, and the first weeks after.",
          },
        ],
      },
      { label: "Produces", pages: [deliverablesOf("deliver", "Deliver")] },
    ],
  },
  {
    id: "benefit",
    label: "Benefit",
    to: "/app/benefit",
    groups: [
      {
        label: "Prove it",
        pages: [
          {
            id: "benefits",
            label: "Track benefits",
            to: "/app/benefit",
            about:
              "Readings against the baseline and target agreed in Plan, from go-live until it is business as usual.",
          },
        ],
      },
      { label: "Produces", pages: [deliverablesOf("benefit", "Benefit")] },
    ],
  },
];

export const stageById = (id: StageId) => JOURNEY.find((s) => s.id === id)!;
export const isStage = (x: unknown): x is StageId => STAGE_IDS.includes(x as StageId);

const ALL = JOURNEY.flatMap((stage) =>
  stage.groups.flatMap((g) => g.pages.map((page) => ({ stage, page }))),
);

/** The page and its stage. Every stage has its own Deliverables, so say which. */
export function placeOf(id: PageId, stage?: StageId) {
  return ALL.find((x) => x.page.id === id && (!stage || x.stage.id === stage))!;
}

/** Pages with no tab of their own that still belong to a stage. */
const ALSO: [string, StageId][] = [["/app/build", "plan"]];

/** Which page an address is, or null outside the journey. */
export function placeAt(
  pathname: string,
  search: Record<string, unknown> = {},
  hash = "",
): { stage: JourneyStage; page?: JourneyPage } | null {
  const path = pathname.replace(/\/+$/, "");
  if (path === "/app/deliverables") {
    const stage = search["stage"];
    return isStage(stage) ? placeOf("deliverables", stage) : null;
  }
  const here = ALL.filter((x) => x.page.to === path && x.page.id !== "deliverables");
  if (here.length) {
    const fits = (x: (typeof here)[number]) =>
      Object.entries(x.page.search ?? {}).every(([k, v]) => search[k] === v);
    return (
      here.find((x) => x.page.search && fits(x)) ??
      here.find((x) => x.page.search?.["tab"] === hash.replace(/^#/, "")) ??
      here.find((x) => !x.page.search) ??
      // /app/design on its own has always opened the blueprints.
      here.find((x) => x.page.id === "bp") ??
      here[0]!
    );
  }
  const also = ALSO.find(([p]) => path === p || path.startsWith(`${p}/`));
  return also ? { stage: stageById(also[1]) } : null;
}

/** The page to work on after this one, across stages. Logs are passed over. */
export function nextAfter(id: PageId) {
  const at = ALL.findIndex((x) => x.page.id === id);
  return ALL.slice(at + 1).find((x) => !x.page.log) ?? null;
}
