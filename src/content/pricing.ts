/**
 * What the pricing page says. Keep it in step with `allowance.server.ts`
 * (the free allowance and what each step costs) and with the credit packs
 * when buying opens. Until then `OPEN` stays false and the page says so.
 */

/** Whether a pack can be bought today. */
export const OPEN = false;

/** Credits one process uses from first notes to benefits, without the `extras`. */
export const PROCESS = 14;

export type Plan = {
  id: "free" | "starter" | "project" | "programme";
  name: string;
  /** Australian dollars, GST not shown. */
  price: number;
  unit: string;
  credits: string;
  processes: string;
  note: string;
  lead: string;
  points: string[];
  featured?: boolean;
};

export const plans: Plan[] = [
  {
    id: "free",
    name: "Free",
    price: 0,
    unit: "no card needed",
    credits: "15 each week",
    processes: "1 each week",
    note: "One process. Notes to plan.",
    lead: "What you get",
    points: [
      "One process a week, start to finish",
      "A first map before you sign in",
      "Every document and export",
      "The whole library",
    ],
  },
  {
    id: "starter",
    name: "Starter",
    price: 29,
    unit: "once, 60 credits",
    credits: "60",
    processes: "About 4",
    note: "A handful of processes. One team, or one workshop series.",
    lead: "Everything in Free, plus",
    points: ["About 4 more processes", "About A$7 a process", "Credits do not run out"],
  },
  {
    id: "project",
    name: "Project",
    price: 99,
    unit: "once, 250 credits",
    credits: "250",
    processes: "About 19",
    note: "One area of the business. Mapped and scoped properly.",
    lead: "Everything in Starter, plus",
    points: ["About 19 processes", "Room to redraw and ask questions", "About A$5 a process"],
    featured: true,
  },
  {
    id: "programme",
    name: "Programme",
    price: 299,
    unit: "once, 900 credits",
    credits: "900",
    processes: "About 69",
    note: "Finance, people and projects together. With change along the way.",
    lead: "Everything in Project, plus",
    points: ["About 69 processes", "About A$4 a process", "Several projects side by side"],
  },
];

/** What one process spends, step by step. Sums to `PROCESS`. */
export const steps: [string, number][] = [
  ["Read your files", 1],
  ["Outline the processes found", 1],
  ["Draw the map, with its people and change lists", 2],
  ["Scope: fit, gaps and integrations", 2],
  ["Gotchas, then the check against published sources", 2],
  ["Integration and service blueprint", 2],
  ["Programme plan", 3],
  ["Benefits register", 1],
];

/** Drafts outside that count: each is one credit, and only when you ask for it. */
export const extras =
  "Future state maps, data and report lists, test scenarios, roles and access, configuration, training and cutover are 1 credit each, and only when you ask for them.";

/** Rows of the comparison: a tick for everyone unless a row says otherwise. */
export const everyone = [
  "Process maps with a source for every step",
  "Scope with fit, gaps and integrations",
  "Selection pack",
  "Programme plan through five gates",
  "Testing, training and cutover lists",
  "Change control and versions",
  "Benefits register",
  "Word, Excel and PowerPoint exports",
  "Maps to draw.io, Visio and BPMN",
  "The library, with Australian rules by state",
];
