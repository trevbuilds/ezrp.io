import type { JobId } from "./jobs";

/**
 * Everything the product does, grouped the way a visitor would look for it.
 * The /product page and the website's menus both read this list, so a
 * capability is described once. Every line must be true of the product today:
 * check the code before adding one, and say so plainly where something is
 * built but not yet switched on.
 */

export type Capability = {
  id: string;
  name: string;
  note: string;
  /** Built, but not yet switched on for everyone. */
  soon?: boolean;
};

export type ProductGroup = {
  id: string;
  /** The group in menus. */
  label: string;
  title: string;
  lead: string;
  /** Which job's colour the group wears. */
  job: JobId;
  /** The use-case page that goes deeper, where there is one. */
  more?: { to: string; label: string };
  items: Capability[];
};

export const product: ProductGroup[] = [
  {
    id: "reads",
    label: "What it reads",
    title: "It starts from what your sessions already produced",
    lead: "Nothing to fill in first. Drop in the records of the work you have already done and ezrp reads them as they are.",
    job: "map",
    items: [
      {
        id: "transcripts",
        name: "Workshop and interview transcripts",
        note: "Teams and Zoom transcripts, read with who said what where the file carries it.",
      },
      {
        id: "documents",
        name: "Procedures, policies and reports",
        note: "Word, PDF and PowerPoint, including the long ones nobody has read since they were signed.",
      },
      {
        id: "sheets",
        name: "Spreadsheets and registers",
        note: "Excel and CSV: requirements lists, issue logs, charts of accounts, role lists.",
      },
      {
        id: "maps-in",
        name: "Process maps you already have",
        note: "Visio, draw.io and BPMN files come in as maps, not as pictures.",
      },
      {
        id: "photos",
        name: "Whiteboard photos",
        note: "A photo of the wall from the workshop is read like any other note.",
      },
    ],
  },
  {
    id: "maps",
    label: "Process maps",
    title: "Current-state maps that show their working",
    lead: "Each process becomes a swimlane map. Every step points at the sentence it came from, so a reviewer can check it instead of trusting it.",
    job: "map",
    more: { to: "/use-cases/process-mapping", label: "Process mapping" },
    items: [
      {
        id: "swimlanes",
        name: "Swimlane maps by role",
        note: "Who does what, in what order, with the hand-offs between teams drawn in.",
      },
      {
        id: "sources",
        name: "A source for every step",
        note: "Open a step to see the quote behind it and the file it came from.",
      },
      {
        id: "pain",
        name: "Pain points and workarounds",
        note: "The complaints people made in the room, pinned to the step they were about.",
      },
      {
        id: "gaps",
        name: "Numbered gaps to chase",
        note: "What nobody said, listed as questions to take back to the right person.",
      },
      {
        id: "people",
        name: "People and change lists",
        note: "The roles each process touches and what would change for them.",
      },
      {
        id: "blueprints",
        name: "Service blueprints and integrations",
        note: "The same process seen from the customer's side, and the systems that pass data along it.",
      },
    ],
  },
  {
    id: "scope",
    label: "Scope",
    title: "A scope with fit, gaps and integrations",
    lead: "The maps become a scope you can defend: what a standard system covers, where it does not, and what has to connect.",
    job: "scope",
    more: { to: "/use-cases/erp-scope", label: "ERP scope" },
    items: [
      {
        id: "fit",
        name: "Fit and gap by process",
        note: "Each requirement marked as standard, configuration or a real gap, with the reason.",
      },
      {
        id: "integrations",
        name: "Integration list",
        note: "Every system the processes touch and what would need to flow between them.",
      },
      {
        id: "gotchas",
        name: "Gotchas, checked against published sources",
        note: "The traps others have hit on work like yours, each with a link you can open.",
      },
      {
        id: "scenarios",
        name: "Scenarios",
        note: "Try a smaller or larger scope beside the first one and compare them.",
      },
      {
        id: "industry",
        name: "A first scope from your industry",
        note: "No notes yet? Answer a few questions and start from what organisations like yours usually need.",
      },
    ],
  },
  {
    id: "select",
    label: "Selection",
    title: "A selection pack that keeps the decision yours",
    lead: "ezrp writes the documents a selection runs on. It never names, ranks or scores a supplier: that stays with the people in the room.",
    job: "choose",
    more: { to: "/use-cases/erp-selection", label: "ERP selection" },
    items: [
      {
        id: "requirements",
        name: "Requirements register",
        note: "Built from your scope, with the Australian must-haves already in and each one citing its source.",
      },
      {
        id: "tender",
        name: "Tender request",
        note: "A request for proposal in Word, ready for your own terms and dates.",
      },
      {
        id: "demos",
        name: "Demo scripts",
        note: "Scripts taken from your own maps, so every supplier shows the same real work.",
      },
      {
        id: "scoring",
        name: "Blank scoring sheet",
        note: "Your criteria and weights, with the scores left empty for your panel.",
      },
      {
        id: "references",
        name: "Reference and cost questions",
        note: "What to ask a supplier's customers, and what to ask about the price.",
      },
      {
        id: "respond",
        name: "Answer a buyer's request",
        note: "For partners and vendors: draft answers from your own files, with prices left to you.",
      },
    ],
  },
  {
    id: "plan",
    label: "Plan",
    title: "A programme plan through five gates",
    lead: "The scope becomes a plan with the documents each gate asks for, the tasks behind them and the names against them.",
    job: "plan",
    more: { to: "/use-cases/programme-plan", label: "Programme plan" },
    items: [
      {
        id: "gates",
        name: "Five gates",
        note: "From the investment decision to benefits, with what has to be true to pass each one.",
      },
      {
        id: "tasks",
        name: "Tasks by programme, project, role and person",
        note: "One list, cut four ways, so everyone sees their own work.",
      },
      {
        id: "status",
        name: "Status report",
        note: "Where each gate stands, written for the steering committee.",
      },
      {
        id: "templates",
        name: "Deliverable templates",
        note: "Business case, investment decision brief, project management plan, business analysis plan and more.",
      },
    ],
  },
  {
    id: "change",
    label: "Change",
    title: "Change that is seen before it lands",
    lead: "Programmes move. ezrp keeps the record of what was agreed and shows what a new piece of information does to it.",
    job: "change",
    more: { to: "/use-cases/change-control", label: "Change control" },
    items: [
      {
        id: "control",
        name: "Change control",
        note: "Each change with its reason, its cost to scope and plan, and who agreed it.",
      },
      {
        id: "versions",
        name: "Versions with what changed",
        note: "Every save is a version. Compare two, or go back to one.",
      },
      {
        id: "watched",
        name: "Watched places",
        note: "Name the folders where new recordings and documents land and ezrp lists what has arrived.",
        soon: true,
      },
      {
        id: "impact",
        name: "Impact assessment",
        note: "New material is read against the saved project: what it confirms, what it contradicts, what it adds.",
      },
    ],
  },
  {
    id: "benefits",
    label: "Benefits",
    title: "Benefits someone owns",
    lead: "The reasons for the programme, written down with a measure, a baseline and a name.",
    job: "benefits",
    more: { to: "/use-cases/benefits", label: "Benefits" },
    items: [
      {
        id: "register",
        name: "Benefits register",
        note: "Each benefit tied to the pain point it removes and the process it comes from.",
      },
      {
        id: "measures",
        name: "Measures and owners",
        note: "How it will be counted, where it starts, and who answers for it.",
      },
    ],
  },
  {
    id: "share",
    label: "Exports and connections",
    title: "Out of ezrp and into the tools you already use",
    lead: "Nothing is locked in. Every document leaves as a file your team can open, edit and send.",
    job: "plan",
    items: [
      {
        id: "office",
        name: "Word, Excel and PowerPoint",
        note: "Scope, registers, plans and reports as editable files, not PDFs of them.",
      },
      {
        id: "maps-out",
        name: "Maps to draw.io, Visio and BPMN",
        note: "Open a map in the diagram tool your organisation has standardised on.",
      },
      {
        id: "pack",
        name: "The whole project as one pack",
        note: "Every document and map in a single download for the project folder.",
      },
      {
        id: "branding",
        name: "Your firm's name on the exports",
        note: "Consultants and partners can put their own name and mark on what goes to the client.",
      },
      {
        id: "connections",
        name: "Jira, Confluence and Microsoft 365",
        note: "Send tasks to Jira, pages to Confluence and files to SharePoint or OneDrive.",
        soon: true,
      },
    ],
  },
  {
    id: "library",
    label: "Library",
    title: "A library that knows the Australian rules",
    lead: "Guides to how each process runs, and the obligations that differ by state. Open to everyone, no sign-in.",
    job: "benefits",
    more: { to: "/guides", label: "All guides" },
    items: [
      {
        id: "guides",
        name: "Process guides",
        note: "Finance, people, projects, customers, assets and supply chain, step by step.",
      },
      {
        id: "states",
        name: "Australia, state by state",
        note: "Payroll tax, leave, superannuation and awards, set out for each state and territory.",
      },
      {
        id: "method",
        name: "The five-gate method",
        note: "What each gate decides and the documents behind it.",
      },
      {
        id: "ask",
        name: "Ask the library",
        note: "From any step of your project, put a question in plain words and get an answer from the guides.",
      },
    ],
  },
  {
    id: "care",
    label: "Security and privacy",
    title: "Careful with what you give it",
    lead: "Workshop notes carry names and opinions. ezrp is built to hold as little of them as it can.",
    job: "scope",
    more: { to: "/disclaimer", label: "Security and privacy" },
    items: [
      {
        id: "browser",
        name: "Files are read in your browser",
        note: "The files you drop are not stored on our servers. Only the project you choose to save is.",
      },
      {
        id: "restore",
        name: "Delete, with thirty days to change your mind",
        note: "A deleted project can be restored for thirty days, then it is gone.",
      },
      {
        id: "no-vendor",
        name: "No supplier is named, ranked or scored",
        note: "ezrp writes the documents a decision runs on and leaves the decision to you.",
      },
    ],
  },
];

export const groupById = new Map(product.map((g) => [g.id, g]));
