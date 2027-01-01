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
    title: "Starts with what you already have.",
    lead: "Nothing to fill in. Drop in the records of work already done. ezrp reads them as they are.",
    job: "map",
    items: [
      {
        id: "transcripts",
        name: "Workshop and interview transcripts",
        note: "Teams and Zoom transcripts. Who said what, where the file carries it.",
      },
      {
        id: "documents",
        name: "Procedures, policies and reports",
        note: "Word, PDF and PowerPoint. Even the long ones nobody has read since they were signed.",
      },
      {
        id: "sheets",
        name: "Spreadsheets and registers",
        note: "Excel and CSV. Requirements lists, issue logs, charts of accounts, role lists.",
      },
      {
        id: "maps-in",
        name: "Process maps you already have",
        note: "Visio, draw.io and BPMN. They come in as maps, not pictures.",
      },
      {
        id: "photos",
        name: "Whiteboard photos",
        note: "A photo of the workshop wall. Read like any other note.",
      },
    ],
  },
  {
    id: "maps",
    label: "Process maps",
    title: "Maps that show their working.",
    lead: "Every process, a swimlane. Every step, the sentence it came from. Reviewers can check it. They don’t have to trust it.",
    job: "map",
    more: { to: "/use-cases/process-mapping", label: "Process mapping" },
    items: [
      {
        id: "swimlanes",
        name: "Swimlane maps by role",
        note: "Who does what, in what order. Hand-offs between teams drawn in.",
      },
      {
        id: "sources",
        name: "A source for every step",
        note: "Open a step. See the quote behind it, and the file it came from.",
      },
      {
        id: "pain",
        name: "Pain points and workarounds",
        note: "What people complained about in the room. Pinned to the step it was about.",
      },
      {
        id: "gaps",
        name: "Numbered gaps to chase",
        note: "What nobody said. Listed as questions for the right person.",
      },
      {
        id: "people",
        name: "People and change lists",
        note: "The roles each process touches and what would change for them.",
      },
      {
        id: "blueprints",
        name: "Future state, blueprints and integrations",
        note: "Each process as it could run, beside today. The same process from the customer's side. And the systems that pass data along it.",
      },
    ],
  },
  {
    id: "scope",
    label: "Scope",
    title: "Scope. Fit, gaps and integrations.",
    lead: "The maps become a scope you can defend. What a standard system covers. Where it doesn’t. What has to connect.",
    job: "scope",
    more: { to: "/use-cases/erp-scope", label: "ERP scope" },
    items: [
      {
        id: "fit",
        name: "Fit and gap by process",
        note: "Every requirement marked standard, configuration or a real gap. With the reason.",
      },
      {
        id: "integrations",
        name: "Integration list",
        note: "Every system the processes touch. And what has to flow between them.",
      },
      {
        id: "gotchas",
        name: "Gotchas, checked against published sources",
        note: "The traps others have hit on work like yours. Each with a link you can open.",
      },
      {
        id: "scenarios",
        name: "Scenarios",
        note: "Try a smaller scope, or a larger one. Compare them side by side.",
      },
      {
        id: "industry",
        name: "A first scope from your industry",
        note: "No notes yet? Answer a few questions. Start from what organisations like yours usually need.",
      },
    ],
  },
  {
    id: "select",
    label: "Selection",
    title: "A selection pack. The decision stays yours.",
    lead: "ezrp writes the documents a selection runs on. It never names, ranks or scores a supplier. That stays with the people in the room.",
    job: "choose",
    more: { to: "/use-cases/erp-selection", label: "ERP selection" },
    items: [
      {
        id: "requirements",
        name: "Requirements register",
        note: "Built from your scope. Australian must-haves already in, each citing its source.",
      },
      {
        id: "tender",
        name: "Tender request",
        note: "A request for proposal in Word. Ready for your terms and dates.",
      },
      {
        id: "demos",
        name: "Demo scripts",
        note: "Scripts from your own maps. Every supplier shows the same real work.",
      },
      {
        id: "scoring",
        name: "Blank scoring sheet",
        note: "Your criteria. Your weights. Scores left empty for your panel.",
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
    title: "One plan. Five gates.",
    lead: "The scope becomes a plan. The documents each gate asks for, the tasks behind them, the names against them.",
    job: "plan",
    more: { to: "/use-cases/programme-plan", label: "Programme plan" },
    items: [
      {
        id: "gates",
        name: "Five gates",
        note: "Investment decision to benefits. What has to be true to pass each one.",
      },
      {
        id: "tasks",
        name: "Tasks by programme, project, role and person",
        note: "One list, cut four ways. Everyone sees their own work.",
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
      {
        id: "golive",
        name: "Testing, cutover and training",
        note: "Test scenarios with results and sign-off. The steps to go live. Who needs to learn what, and when.",
      },
      {
        id: "setup",
        name: "Data, reports, roles and settings",
        note: "What to move, which reports to keep, who can do what, and the settings to agree.",
      },
    ],
  },
  {
    id: "change",
    label: "Change",
    title: "Change, seen before it lands.",
    lead: "Programmes move. ezrp keeps what was agreed, and shows what new information does to it.",
    job: "change",
    more: { to: "/use-cases/change-control", label: "Change control" },
    items: [
      {
        id: "control",
        name: "Change control",
        note: "Every change with its reason, its cost to scope and plan, and who agreed it.",
      },
      {
        id: "versions",
        name: "Versions with what changed",
        note: "Every save is a version. Compare two, or go back to one.",
      },
      {
        id: "watched",
        name: "Watched places",
        note: "Name the folders where new recordings and documents land. ezrp lists what has arrived.",
        soon: true,
      },
      {
        id: "impact",
        name: "Impact assessment",
        note: "New material, read against the saved project. What it confirms. What it contradicts. What it adds.",
      },
    ],
  },
  {
    id: "benefits",
    label: "Benefits",
    title: "Benefits someone owns.",
    lead: "Why the programme exists. Written down, with a measure, a baseline and a name.",
    job: "benefits",
    more: { to: "/use-cases/benefits", label: "Benefits" },
    items: [
      {
        id: "register",
        name: "Benefits register",
        note: "Every benefit tied to the pain point it removes, and the process it comes from.",
      },
      {
        id: "measures",
        name: "Measures and owners",
        note: "How it is counted. Where it starts. Who answers for it.",
      },
    ],
  },
  {
    id: "share",
    label: "Exports and connections",
    title: "Out of ezrp. Into the tools you use.",
    lead: "Nothing locked in. Every document leaves as a file your team can open, edit and send.",
    job: "plan",
    items: [
      {
        id: "office",
        name: "Word, Excel and PowerPoint",
        note: "Scope, registers, plans and reports. Editable files, not PDFs of them.",
      },
      {
        id: "maps-out",
        name: "Maps to draw.io, Visio and BPMN",
        note: "Open a map in the diagram tool your organisation has standardised on.",
      },
      {
        id: "pack",
        name: "The whole project as one pack",
        note: "Every document and map. One download for the project folder.",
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
    title: "A library that knows the Australian rules.",
    lead: "How each process runs, and the obligations that differ by state. Open to everyone. No sign-in.",
    job: "benefits",
    more: { to: "/guides", label: "All guides" },
    items: [
      {
        id: "guides",
        name: "Process guides",
        note: "Finance, people, projects, customers, assets and supply chain. Step by step.",
      },
      {
        id: "states",
        name: "Australia, state by state",
        note: "Payroll tax, leave, superannuation and awards. State by state.",
      },
      {
        id: "method",
        name: "The five-gate method",
        note: "What each gate decides and the documents behind it.",
      },
      {
        id: "ask",
        name: "Ask the library",
        note: "Ask in plain words, from any step of your project. The answer comes from the guides.",
      },
    ],
  },
  {
    id: "care",
    label: "Security and privacy",
    title: "Careful with what you give it.",
    lead: "Workshop notes carry names and opinions. ezrp holds as little of them as it can.",
    job: "scope",
    more: { to: "/disclaimer", label: "Security and privacy" },
    items: [
      {
        id: "browser",
        name: "Files are read in your browser",
        note: "The files you drop are not stored on our servers. Only the project you choose to save.",
      },
      {
        id: "restore",
        name: "Delete, with thirty days to change your mind",
        note: "Restore a deleted project for thirty days. Then it is gone.",
      },
      {
        id: "no-vendor",
        name: "No supplier is named, ranked or scored",
        note: "ezrp writes the documents a decision runs on. The decision stays with you.",
      },
    ],
  },
];

export const groupById = new Map(product.map((g) => [g.id, g]));
