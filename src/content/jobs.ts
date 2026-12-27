import type { SampleStep } from "@/components/sample/OpenSample";

/**
 * The jobs people come to ezrp with. The menu, the homepage tiles and the
 * /use-cases pages all read this list, so a job is described once. Claims here
 * must be true of the product today: check the code before adding one.
 */

export type JobId = "map" | "scope" | "choose" | "plan" | "change" | "benefits";

export type Job = {
  id: JobId;
  slug: string;
  /** The job in the menu and on tiles. */
  name: string;
  note: string;
  title: string;
  lead: string;
  /** Where the sample project opens. */
  open: SampleStep;
  openLabel: string;
  bring: string[];
  get: string[];
  yours: string[];
  steps: [string, string][];
  questions: [string, string][];
  /** Guide slugs worth reading next. */
  guides: string[];
  description: string;
};

export const jobs: Job[] = [
  {
    id: "map",
    slug: "process-mapping",
    name: "Map how work runs today",
    note: "Swimlanes from your workshop notes",
    title: "Process maps that remember who said what.",
    lead: "Drop in interview notes, transcripts or an old Visio. ezrp draws the swimlanes, marks the pain points and cites the sentence behind every step.",
    open: "/app/map",
    openLabel: "Open the sample maps",
    bring: [
      "Workshop spreadsheets, typed notes and meeting transcripts",
      "Procedures, slide decks and PDFs",
      "Existing maps from Visio, draw.io or BPMN, or a photo of the whiteboard",
    ],
    get: [
      "A swimlane for each process, with lanes, decisions and handoffs",
      "Pain points marked where they happen",
      "A numbered gap wherever the notes go quiet",
    ],
    yours: [
      "Checking each map with the people who do the work",
      "Answering the gaps",
      "Taking out names and anything sensitive before you upload",
    ],
    steps: [
      ["Drop in what you have", "Several files at once is fine. They are read in your browser."],
      [
        "Choose the processes",
        "ezrp lists the ones it found and how much the notes say about each.",
      ],
      ["Check it step by step", "Select a step to see its sentence. Edit anything that is wrong."],
    ],
    questions: [
      [
        "Can I bring in maps I already have?",
        "Yes. Visio (.vsdx), draw.io and BPMN files are read, along with maps drawn in PowerPoint and pictures of maps.",
      ],
      [
        "Can I take the maps somewhere else?",
        "Yes. Maps download as PNG, SVG, PDF, Excel, draw.io or BPMN, so your process team can carry on in the tool they use.",
      ],
      [
        "What happens when the notes don’t cover a step?",
        "It is drawn as an empty dashed box with a question for a named role. ezrp marks it as a gap instead of filling it in.",
      ],
      [
        "Do I need an account?",
        "Not for your first map. A free account takes it on to scope and plan, and saves your work.",
      ],
    ],
    guides: ["process-mapping", "accounts-payable", "payroll"],
    description:
      "Turn workshop notes, transcripts and old Visio files into current-state swimlanes, with every step citing the sentence it came from.",
  },
  {
    id: "scope",
    slug: "erp-scope",
    name: "Agree what is in scope",
    note: "Fit, gaps and integrations, line by line",
    title: "A scope you can defend line by line.",
    lead: "Each line says what the new system does, how well it fits and which step of today’s process it answers. When someone asks why it is there, you can show them.",
    open: "/app/scope",
    openLabel: "Open the sample scope",
    bring: [
      "The maps you have checked",
      "Your industry, size and go-live window",
      "What can’t move: dates, budget, systems that stay",
    ],
    get: [
      "Scope lines marked as standard, set up or gap",
      "The integrations the maps imply",
      "A scope statement in Word or Excel, with its version and sponsor",
    ],
    yours: [
      "What is in, what waits and what stays as it is",
      "Challenging the fit against a real system",
      "Getting the sponsor to sign",
    ],
    steps: [
      ["Start from the maps", "Pain points and gaps carry across with their step numbers."],
      [
        "Work through the fit",
        "Read each line against its step, then keep it, change it or drop it.",
      ],
      ["Freeze a version", "Once agreed, later edits go through change control."],
    ],
    questions: [
      [
        "Is the fit rating for a particular product?",
        "It is a first pass to test, not a verdict on a product. Confirm it with a demonstration or a fit-to-standard workshop before design is signed off.",
      ],
      ["Can I edit the lines?", "Yes. Everything can be edited, and earlier versions are kept."],
      [
        "Does it know Australian rules?",
        "The library covers payroll tax, superannuation, Single Touch Payroll, leave and awards, with state differences. Check anything that matters with your adviser.",
      ],
    ],
    guides: ["fit-to-standard", "integration-catalogue", "governance"],
    description:
      "Build an ERP scope statement from your own process maps: fit, gaps and integrations, each line tied to the step it answers.",
  },
  {
    id: "choose",
    slug: "erp-selection",
    name: "Choose a system",
    note: "Tender request, demo scripts, blank scoring",
    title: "Run the selection on your terms.",
    lead: "Requirements come from your maps, demonstrations follow your own processes, and you set the weights. ezrp never names, ranks or scores a supplier.",
    open: "/app/select",
    openLabel: "Open the sample selection pack",
    bring: [
      "An agreed scope",
      "The processes you want every supplier to show",
      "The weights your panel has settled on",
    ],
    get: [
      "A requirements register with Australian obligations, each citing its source",
      "A tender request and demonstration scripts in Word",
      "A blank scoring workbook, reference questions and a cost sheet",
    ],
    yours: [
      "Which suppliers to invite",
      "Every score and the final decision",
      "Procurement and legal review before it goes out",
    ],
    steps: [
      ["Check the register", "Drop what doesn’t apply and set each requirement’s priority."],
      ["Pick the demonstrations", "Suppliers walk through your process, not their slides."],
      ["Send it, then score it", "Your fit notes and budget stay out of the supplier files."],
    ],
    questions: [
      [
        "Will it tell me which ERP to buy?",
        "No. It gives your panel the same questions, scripts and sheet for every supplier. The scoring is yours.",
      ],
      [
        "Where do the Australian requirements come from?",
        "From published obligations. Each one links to the source so your team can check it is current and applies to you.",
      ],
      [
        "Do suppliers see our notes?",
        "The tender request and demonstration scripts leave out source cells, first-pass fit, budget and internal constraints. Read them before you send them.",
      ],
    ],
    guides: ["finding-the-one", "contract-management", "procurement"],
    description:
      "An ERP selection pack from your own processes: requirements register, tender request, demo scripts and a blank scoring sheet. No supplier rankings.",
  },
  {
    id: "plan",
    slug: "programme-plan",
    name: "Plan the programme",
    note: "Tasks, owners and risks through five gates",
    title: "A plan that starts from the work, not a template.",
    lead: "Tasks come from your scope lines and gaps, sit under five gates and have an owner from day one.",
    open: "/app/plan",
    openLabel: "Open the sample plan",
    bring: ["The scope you agreed", "A go-live window", "The people who will own the work"],
    get: [
      "Tasks with an owner, a gate and the scope line they come from",
      "Risks and decisions beside the work they affect",
      "An Excel plan, and tracking through to go-live",
    ],
    yours: [
      "Real dates and real capacity",
      "Which decisions go to the steering committee",
      "Whether each gate is passed",
    ],
    steps: [
      ["Build from scope", "Every task points back to the line or gap that created it."],
      ["Put names to it", "Owners start as roles. Change them to suit your team."],
      ["Run it", "Update the work in Deliver and take a status report to the committee."],
    ],
    questions: [
      [
        "Can I use the plan in another tool?",
        "Yes. It downloads as an Excel workbook that you can carry into the tool your programme office uses.",
      ],
      [
        "How sure are the dates?",
        "They are a starting point worked back from your go-live window. Test them against your team’s real capacity.",
      ],
      [
        "What are the five gates?",
        "Points where someone has to say yes before the next stage starts. The method page explains each one.",
      ],
    ],
    guides: ["project-planning", "testing", "cutover-and-go-live"],
    description:
      "An ERP programme plan built from your scope: tasks, owners, risks and decisions through five gates, each traced to the line it came from.",
  },
  {
    id: "change",
    slug: "change-control",
    name: "Control the changes",
    note: "See what moves before you approve it",
    title: "See what moves before anyone says yes.",
    lead: "Freeze a baseline, raise a request and see which scope lines and tasks it touches. The old version stays on the record.",
    open: "/app/changes",
    openLabel: "Open change control in the sample",
    bring: ["An agreed scope and plan", "The change someone is asking for", "Who may approve it"],
    get: [
      "A comparison with the version everyone agreed",
      "The dates and lines the request affects",
      "A change register with who decided, and when",
    ],
    yours: [
      "Whether the change is worth it",
      "Who holds the authority",
      "Telling the people it affects",
    ],
    steps: [
      ["Set the baseline", "Freeze scope and plan once they are agreed."],
      ["Raise the request", "ezrp compares today’s version with the baseline."],
      [
        "Decide and record",
        "Once an approved change is in place the baseline moves. Reject it and nothing does.",
      ],
    ],
    questions: [
      [
        "What does approving a change do?",
        "The request is recorded as approved and the baseline moves when it is put in place. The earlier baseline is kept.",
      ],
      [
        "Can I go back?",
        "Yes. You can return an area to its baseline if the edits weren’t agreed.",
      ],
    ],
    guides: ["change-requests", "governance", "actions-and-decisions"],
    description:
      "ERP change control with a baseline, a request and an approval. See which scope lines, tasks and dates move before you agree.",
  },
  {
    id: "benefits",
    slug: "benefits",
    name: "Prove it was worth it",
    note: "Baseline, target and owner for each benefit",
    title: "Know what better looks like before you start.",
    lead: "Each benefit comes from a pain point on the map. It gets a measure, a baseline, a target and an owner, then you track it from go-live.",
    open: "/app/benefit",
    openLabel: "Open the sample benefits",
    bring: [
      "Pain points people put a number on",
      "A month of real counts to confirm them",
      "Someone who will own each result",
    ],
    get: [
      "A benefits register in Excel or PDF",
      "A baseline and a target for each measure",
      "Tracking from go-live until it is business as usual",
    ],
    yours: [
      "Confirming the baseline before cutover",
      "Agreeing the target with its owner",
      "Entering the readings each month",
    ],
    steps: [
      ["Start from the pain", "Each benefit points to the step on the map that it fixes."],
      ["Measure before cutover", "You can’t collect a baseline once the old system is off."],
      ["Track the readings", "See which benefits are on their way and which are behind."],
    ],
    questions: [
      [
        "Where do the numbers come from?",
        "From what people said in your notes. Treat them as estimates until you have counted for a month.",
      ],
      [
        "Does it work out a dollar return?",
        "It tracks the measures you set. Turning them into dollars is a call for your finance team.",
      ],
    ],
    guides: ["benefits-realisation", "change-people-and-adoption", "hypercare-and-support"],
    description:
      "An ERP benefits register traced from your process maps, with a baseline, target and owner for each benefit, tracked from go-live.",
  },
];

export const jobBySlug = new Map(jobs.map((j) => [j.slug, j]));

/** A job's colour with the ink that reads on it: for tags, tabs and dots. */
export const tint = (id: JobId) => ({
  backgroundColor: `var(--job-${id})`,
  color: `var(--job-${id}-ink)`,
});
/** A job's colour alone: for the block a product picture stands on. */
export const block = (id: JobId) => ({ backgroundColor: `var(--job-${id})` });
/**
 * A job's colour let down with the panel behind it, like the inner rings of a
 * colour wheel: `soft` for a surface that should read as coloured, `wash` for
 * one that should only lean that way. Words on both stay the page's own ink.
 */
export const soft = (id: JobId) => ({
  backgroundColor: `color-mix(in oklab, var(--job-${id}) 34%, var(--panel))`,
});
export const wash = (id: JobId) => ({
  backgroundColor: `color-mix(in oklab, var(--job-${id}) 13%, var(--panel))`,
});
