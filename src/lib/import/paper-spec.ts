/**
 * The programme documents that are lists of rows: roles and access, training
 * and change, configuration, cutover, and the logs people keep by hand. Each
 * one is described here once, and the page, the AI request, the chat, the
 * workbook and the checks all read this description.
 *
 * A field with `ask` is drafted by the AI. One without is filled only by a
 * person, and is kept when the document is made again.
 */
export type Field = {
  key: string;
  label: string;
  /** list: one entry per line. refs: ids of rows in another table of the same document. */
  kind: "line" | "text" | "list" | "pick" | "refs" | "date" | "number";
  options?: readonly (readonly [value: string, label: string])[];
  /** The table `refs` points at. */
  of?: string;
  /** What the AI is told to write. */
  ask?: string;
  /** Shown in the empty box. */
  hint?: string;
};

export type Table = {
  key: string;
  name: string;
  /** "a role" */
  one: string;
  prefix: string;
  about: string;
  /** The field that names a row. */
  title: string;
  /** Fields shown beside the name while a row is closed. */
  brief: readonly string[];
  /** Rows are grouped by this field. */
  group?: string;
  /** Rows say which map and steps they come from. */
  trace?: boolean;
  /** How many, and what to cover. Missing when the table is only ever filled by hand. */
  ask?: string;
  /** People agree each row, and an agreed row is kept as it is when the document is made again. */
  agree?: boolean;
  fields: readonly Field[];
};

export type PaperKey = "access" | "config" | "people" | "cutover" | "issues" | "defects";
export type Paper = {
  key: PaperKey;
  title: string;
  /** In a sentence: "the roles and access design". */
  what: string;
  eyebrow: "Scope" | "Plan" | "Deliver";
  sub: string;
  file: string;
  /** Who the workbook is for. */
  readers: string;
  /** Missing when it is kept by hand and no AI is involved. */
  task?: string;
  working?: string;
  howTo: readonly string[];
  notes: readonly string[];
  tables: readonly Table[];
};

const LEVELS = [
  ["high", "High"],
  ["medium", "Medium"],
  ["low", "Low"],
] as const;
const PROGRESS = [
  ["not-started", "Not started"],
  ["in-progress", "In progress"],
  ["done", "Done"],
] as const;
const notes: Field = { key: "notes", label: "Notes", kind: "text", hint: "Anything to remember" };
const owner = (ask: string): Field => ({ key: "owner", label: "Owner (role)", kind: "line", ask });
const ROLE_ONLY = "a business or project role from the maps where one fits, never a person's name";

export const PAPERS: Record<PaperKey, Paper> = {
  access: {
    key: "access",
    title: "Roles and access",
    what: "the roles and access design",
    eyebrow: "Scope",
    sub: "Who can do what in the new system, which duties one person should not hold together, and who can approve how much. A draft from your maps and good practice for your auditors and process owners to settle.",
    file: "roles-and-access",
    readers: "Process owners, internal audit and the security lead",
    working: "Working out roles, duties and approvals…",
    task: `Draft the role design for the new ERP: the duties people need, the roles that hold them, the duties one person must not hold together, and who approves what.

Work from the jobs on the maps and the future state where there is one. The duty conflicts are established internal control practice (the person who creates a supplier should not also pay one). Roles are a starting design to test with the process owners and internal audit, not a security configuration for any product.
Never state a dollar limit, a threshold or a policy the input doesn't give. Where a limit is needed and not stated, leave it to the people who set it.`,
    howTo: [
      "Check the duties first with each process owner, then tick which role holds each one.",
      "Settle every clash: split the duties, or agree the control that covers the risk and who runs it.",
      "Have the chief financial officer set each approval limit. ezrp never suggests an amount.",
      "List who will hold each role before go-live, and check the clashes again: two safe roles can clash when one person holds both.",
    ],
    notes: [
      "The duty conflicts are general internal control practice, not your audit policy. Agree them with internal audit.",
      "This is a design, not a security setup. Your implementer turns it into the product's own roles.",
    ],
    tables: [
      {
        key: "duties",
        name: "Duties",
        one: "a duty",
        prefix: "DU-",
        about: "The separate things someone can do in the system",
        title: "name",
        brief: ["area"],
        group: "area",
        trace: true,
        agree: true,
        ask: "One per thing a person can do in the system that matters for control: creating and changing master records, raising, approving, receipting, entering, paying, posting, reconciling, changing pay, changing settings, and giving access. Cover every map. Usually 15 to 35.",
        fields: [
          {
            key: "name",
            label: "Duty",
            kind: "line",
            ask: 'verb first, at most 8 words ("Change supplier bank details").',
          },
          {
            key: "area",
            label: "Area",
            kind: "line",
            ask: 'the ERP area it belongs to, in at most 3 words ("Payables").',
          },
          {
            key: "today",
            label: "Who does it today",
            kind: "line",
            ask: 'the role or team on the maps that does it now, or "Not in the notes".',
          },
          notes,
        ],
      },
      {
        key: "roles",
        name: "Roles",
        one: "a role",
        prefix: "RO-",
        about: "The roles in the new system and the duties each one holds",
        title: "name",
        brief: ["who"],
        agree: true,
        ask: "The roles the system should have, named for the job and not the person, each with the fewest duties that let the job be done. Include a read-only role and a system administrator. Never give one role two duties you list as a conflict unless the maps show a team too small to split them; then say so in why. Usually 8 to 20.",
        fields: [
          {
            key: "name",
            label: "Role",
            kind: "line",
            ask: 'at most 5 words ("Accounts payable officer").',
          },
          {
            key: "who",
            label: "Who holds it",
            kind: "line",
            ask: "the lanes or teams on the maps who would hold it, never a person's name.",
          },
          {
            key: "duties",
            label: "Duties it holds",
            kind: "refs",
            of: "duties",
            ask: "the ids of the duties above that it holds.",
          },
          {
            key: "sees",
            label: "What it can see",
            kind: "line",
            ask: 'the limits on what it can see, in at most 15 words ("Own cost centres only"), or "Everything in its area".',
          },
          {
            key: "why",
            label: "Why it is set up this way",
            kind: "line",
            ask: "one line, citing what the maps show.",
          },
          {
            key: "people",
            label: "Named people, one per line",
            kind: "list",
            hint: "Add the people who will hold it, to check for clashes across roles",
          },
          notes,
        ],
      },
      {
        key: "conflicts",
        name: "Conflicting duties",
        one: "a conflict",
        prefix: "CF-",
        about: "Pairs of duties one person should not hold, why, and what to do when they must",
        title: "risk",
        brief: ["level"],
        agree: true,
        ask: "Every pair of duties above that one person should not hold together, by established internal control practice. Usually 10 to 25, worst first.",
        fields: [
          {
            key: "risk",
            label: "What could go wrong",
            kind: "line",
            ask: 'at most 16 words ("Creates a false supplier and pays it").',
          },
          {
            key: "pair",
            label: "The two duties",
            kind: "refs",
            of: "duties",
            ask: "exactly two duty ids from above.",
          },
          {
            key: "level",
            label: "How serious",
            kind: "pick",
            options: LEVELS,
            ask: "high when money, pay or the accounts could be changed without anyone noticing.",
          },
          {
            key: "control",
            label: "If they can't be split",
            kind: "text",
            ask: "the check that would cover the risk when a team is too small to split the duties, and which role runs it, at most 25 words.",
          },
          {
            key: "decision",
            label: "What you decided",
            kind: "line",
            hint: "Split the duties, or accept it with the control",
          },
          notes,
        ],
      },
      {
        key: "limits",
        name: "Approval limits",
        one: "an approval",
        prefix: "AL-",
        about: "Who can approve what, up to how much, and who steps in",
        title: "what",
        brief: ["approver", "limit"],
        group: "what",
        trace: true,
        agree: true,
        ask: "One row per kind of approval and level of approver: purchase orders, invoices without an order, contracts, payments, journals, new suppliers and bank changes, pay changes, leave, expenses, write-offs and credit notes, budget moves and asset disposals, as far as the maps and scope reach. Usually 12 to 30.",
        fields: [
          {
            key: "what",
            label: "What is approved",
            kind: "line",
            ask: 'the same words for every level of one approval ("Purchase order").',
          },
          { key: "approver", label: "Approver (role)", kind: "line", ask: ROLE_ONLY + "." },
          {
            key: "limit",
            label: "Up to",
            kind: "line",
            ask: 'only a limit the input states, copied as it is written; otherwise "[to agree]". Never suggest one.',
          },
          {
            key: "above",
            label: "Above that goes to",
            kind: "line",
            ask: 'the next approver, or "No one above".',
          },
          {
            key: "standin",
            label: "When they are away",
            kind: "line",
            ask: "how approval is passed on when the approver is away, at most 15 words.",
          },
          {
            key: "rule",
            label: "Other rules",
            kind: "line",
            ask: 'a condition besides the amount ("Never their own claim"), or "".',
          },
          notes,
        ],
      },
    ],
  },

  config: {
    key: "config",
    title: "Configuration",
    what: "the configuration workbook",
    eyebrow: "Scope",
    sub: "The chart of accounts, the settings someone has to choose and the code lists, ready for your finance lead and implementer to fill in and agree.",
    file: "configuration-workbook",
    readers: "The finance lead and the implementer",
    working: "Drafting the chart of accounts and settings…",
    task: `Draft the configuration workbook: the structure of the chart of accounts, the settings someone has to choose, and the numbering and code lists.

This is a design to settle with the finance lead and the implementer. Structure comes from general good practice; the organisation's facts come only from the input. Describe settings in plain words, not as the menu names of a product, and never claim a product has or lacks a setting.
Never give an account number, a code, a tax rate, a length or a value as this organisation's own unless the input states it.`,
    howTo: [
      "Settle the chart of accounts first. Reports, integrations and data migration all depend on it.",
      "Work through the settings with the process owner named on each row, and write the choice in Decided.",
      "Hand the agreed rows to your implementer as the build list, and check the built system against them.",
    ],
    notes: [
      "Suggestions are general good practice, not your accounting policy or your vendor's advice.",
      "A product may name or split a setting differently. Your implementer maps each row to the product.",
    ],
    tables: [
      {
        key: "segments",
        name: "Chart of accounts",
        one: "a segment",
        prefix: "CA-",
        about: "The parts of an account code, in order, and what each one is for",
        title: "name",
        brief: ["answers", "decided"],
        agree: true,
        ask: "The parts an account code should have, in order: usually entity, natural account, cost centre, then only what reporting really needs (project, fund, location, activity). Fewer is better: say when something belongs in a module such as projects or assets rather than the code. Usually 3 to 7. Return [] when nothing in scope posts to a ledger.",
        fields: [
          { key: "name", label: "Segment", kind: "line", ask: 'at most 4 words ("Cost centre").' },
          {
            key: "answers",
            label: "The question it answers",
            kind: "line",
            ask: 'at most 12 words ("Which team spent it?").',
          },
          {
            key: "source",
            label: "Where its values come from",
            kind: "line",
            ask: 'the list or system on the maps that holds them today, or "Not in the notes".',
          },
          {
            key: "rule",
            label: "Rules",
            kind: "text",
            ask: "when it must be filled in and which combinations to stop, at most 30 words.",
          },
          {
            key: "why",
            label: "Why it is in the code",
            kind: "line",
            ask: "the report or control that needs it, at most 18 words.",
          },
          owner(ROLE_ONLY + "."),
          {
            key: "length",
            label: "Length and format",
            kind: "line",
            hint: "For example, 4 digits",
          },
          { key: "decided", label: "Decided", kind: "line", hint: "What you agreed" },
          notes,
        ],
      },
      {
        key: "accounts",
        name: "Old to new accounts",
        one: "an account",
        prefix: "AC-",
        about: "How each account today maps to the new chart. Filled in by your finance team",
        title: "old",
        brief: ["new"],
        fields: [
          { key: "old", label: "Account today", kind: "line", hint: "Code and name" },
          { key: "new", label: "New account", kind: "line", hint: "Code and name" },
          {
            key: "action",
            label: "What happens",
            kind: "pick",
            options: [
              ["same", "Carries across"],
              ["merge", "Merged into another"],
              ["split", "Split"],
              ["close", "Closed"],
            ],
          },
          notes,
        ],
      },
      {
        key: "settings",
        name: "Settings to decide",
        one: "a setting",
        prefix: "CG-",
        about: "The choices that shape how the system behaves, by area",
        title: "question",
        brief: ["owner", "decided"],
        group: "area",
        trace: true,
        agree: true,
        ask: "The set-up choices the scope needs, by area: calendars and periods, currencies, tax handling, matching and tolerances, approval routing, payment methods and files, customer terms, asset books, pay calendars and leave, project types, and whatever else the scope lines marked as needing configuration call for. Cover every scope line marked as needs configuring. Usually 20 to 45.",
        fields: [
          {
            key: "question",
            label: "What has to be set",
            kind: "line",
            ask: 'as a question, at most 16 words ("When does an invoice need a receipt before it can be paid?").',
          },
          { key: "area", label: "Area", kind: "line", ask: "the module in scope it belongs to." },
          {
            key: "options",
            label: "Options",
            kind: "list",
            ask: "2 to 4 workable options, each at most 12 words.",
          },
          {
            key: "suggested",
            label: "Suggested starting point",
            kind: "line",
            ask: 'one of the options and why, at most 25 words, or what has to be known first. A figure the input doesn\'t give is "[to agree]".',
          },
          owner(ROLE_ONLY + "."),
          {
            key: "scope",
            label: "Scope lines it serves",
            kind: "list",
            ask: "the scope line ids it serves, copied exactly, or [].",
          },
          { key: "decided", label: "Decided", kind: "line", hint: "What you chose" },
          {
            key: "built",
            label: "Built and checked",
            kind: "pick",
            options: PROGRESS,
          },
          notes,
        ],
      },
      {
        key: "codes",
        name: "Numbering and code lists",
        one: "a code list",
        prefix: "CL-",
        about: "The numbering rules and lists of values the system needs before data is loaded",
        title: "name",
        brief: ["owner", "decided"],
        trace: true,
        agree: true,
        ask: "The numbering rules and lists the scope needs before data can be loaded: supplier, customer, employee and asset numbers, document types, payment terms, spend categories, tax codes, units, leave types, reasons and statuses. Usually 10 to 25.",
        fields: [
          { key: "name", label: "List", kind: "line", ask: 'at most 5 words ("Payment terms").' },
          { key: "use", label: "What it is for", kind: "line", ask: "at most 15 words." },
          {
            key: "today",
            label: "Where it is today",
            kind: "line",
            ask: 'the system or spreadsheet on the maps that holds it, or "Not in the notes".',
          },
          {
            key: "rule",
            label: "Suggested rule",
            kind: "line",
            ask: "how to number it or keep it short, at most 20 words, as general practice.",
          },
          owner(ROLE_ONLY + "."),
          { key: "decided", label: "Decided", kind: "line", hint: "What you agreed" },
          notes,
        ],
      },
    ],
  },

  people: {
    key: "people",
    title: "Training and change",
    what: "the training and change plan",
    eyebrow: "Plan",
    sub: "Everyone the change touches, in one list by role: what is different for them, what they have to learn, what they need to hear and how you will know it has stuck.",
    file: "training-and-change",
    readers: "The change lead, trainers and process owners",
    working: "Bringing the change together by role…",
    task: `Bring the people side of every map into one plan by role: who is affected and how, what each has to learn, what each needs to hear and when, and how to tell whether the change has stuck.

The same role often appears on several maps under slightly different names: list it once and bring its changes together. Say what changes from the maps, the design decisions and the future state where there is one. Never claim a mood, a number of people or a date the input doesn't give.`,
    howTo: [
      "Read each role's row back to someone who does the job, and fix what is wrong before you plan anything on it.",
      "Name a person against each course and message, and give each a date once the plan's gates are set.",
      "Review readiness by role at every gate. A role that isn't ready is a reason to hold a go-live.",
    ],
    notes: [
      "Made from your maps and design decisions. It doesn't know how people feel: ask them.",
      "Numbers of people, course lengths and dates are left for you wherever your notes don't give them.",
    ],
    tables: [
      {
        key: "groups",
        name: "Who is affected",
        one: "a role",
        prefix: "PE-",
        about: "One row per role across every process, with what changes for them",
        title: "name",
        brief: ["level", "ready"],
        agree: true,
        ask: "One per role or group affected, across every map: those who do the work, those who approve it, those who read the results, and outside parties who must act differently. Most affected first. Usually 8 to 20.",
        fields: [
          { key: "name", label: "Role or group", kind: "line", ask: "at most 6 words." },
          {
            key: "maps",
            label: "Processes",
            kind: "list",
            ask: "the ids of the maps it appears on.",
          },
          {
            key: "level",
            label: "How much changes",
            kind: "pick",
            options: LEVELS,
            ask: "high when the daily work is different or a task goes away.",
          },
          {
            key: "today",
            label: "Today",
            kind: "text",
            ask: "how they work now, from the maps, at most 30 words.",
          },
          {
            key: "tomorrow",
            label: "After go-live",
            kind: "text",
            ask: "what they will do differently, at most 30 words.",
          },
          {
            key: "stops",
            label: "What they stop doing",
            kind: "line",
            ask: 'at most 15 words, or "Nothing stops".',
          },
          {
            key: "needs",
            label: "What must be true before go-live",
            kind: "line",
            ask: "what this role needs in place to be ready, at most 20 words.",
          },
          {
            key: "count",
            label: "How many people",
            kind: "line",
            ask: 'only a number the input states; otherwise "[to confirm]".',
          },
          {
            key: "ready",
            label: "Ready?",
            kind: "pick",
            options: [
              ["not-asked", "Not checked"],
              ["no", "Not ready"],
              ["nearly", "Nearly"],
              ["yes", "Ready"],
            ],
          },
          notes,
        ],
      },
      {
        key: "training",
        name: "Training plan",
        one: "a course",
        prefix: "TR-",
        about: "What each role has to be able to do, and how they will learn it",
        title: "name",
        brief: ["how", "status"],
        agree: true,
        ask: "The courses that would get every role above ready, shared across roles where the content is the same. Include approvers, and a short one for the service desk. Time each against the gates, close enough to go-live that people remember it. Usually 8 to 18.",
        fields: [
          { key: "name", label: "Course", kind: "line", ask: "at most 8 words." },
          {
            key: "groups",
            label: "Who it is for",
            kind: "refs",
            of: "groups",
            ask: "ids from the list of roles above.",
          },
          {
            key: "able",
            label: "They will be able to",
            kind: "list",
            ask: "2 to 5 tasks they can do afterwards, verb first, in the organisation's own words.",
          },
          {
            key: "how",
            label: "How",
            kind: "pick",
            options: [
              ["hands-on", "Hands-on class"],
              ["guide", "Short guide"],
              ["video", "Recorded demo"],
              ["floor", "Help at the desk"],
              ["briefing", "Briefing"],
            ],
            ask: "hands-on for anything that moves money, pay or stock.",
          },
          {
            key: "when",
            label: "When",
            kind: "line",
            ask: 'against a gate ("Two to four weeks before cutover"), at most 10 words.',
          },
          {
            key: "proof",
            label: "How you know they can do it",
            kind: "line",
            ask: "a task they complete without help, at most 18 words.",
          },
          {
            key: "data",
            label: "What it needs",
            kind: "line",
            ask: "the practice system, data and materials it needs, at most 15 words.",
          },
          { key: "trainer", label: "Trainer", kind: "line", hint: "Name the person" },
          { key: "date", label: "Date", kind: "date" },
          { key: "status", label: "Status", kind: "pick", options: PROGRESS },
          notes,
        ],
      },
      {
        key: "comms",
        name: "Communications plan",
        one: "a message",
        prefix: "CM-",
        about: "Who needs to hear what, from whom and when",
        title: "message",
        brief: ["when", "status"],
        agree: true,
        ask: "The messages that take every role above from first hearing about it to working the new way, in the order they go out, from mobilise to after go-live. Include the cutover freeze, where to get help, and what suppliers, customers or employees outside the team must do. Usually 12 to 25.",
        fields: [
          {
            key: "message",
            label: "The message",
            kind: "line",
            ask: "what they will understand afterwards, at most 20 words.",
          },
          {
            key: "groups",
            label: "Who it is for",
            kind: "refs",
            of: "groups",
            ask: "ids from the list of roles above, or [] for everyone.",
          },
          {
            key: "sender",
            label: "Who it comes from (role)",
            kind: "line",
            ask: "the sponsor for why, the line manager for what changes for me.",
          },
          {
            key: "channel",
            label: "How",
            kind: "line",
            ask: "at most 6 words, preferring one the input says they use.",
          },
          { key: "when", label: "When", kind: "line", ask: "against a gate, at most 10 words." },
          {
            key: "action",
            label: "What they should do",
            kind: "line",
            ask: 'at most 12 words, or "Nothing yet".',
          },
          { key: "who", label: "Who sends it", kind: "line", hint: "Name the person" },
          { key: "date", label: "Date", kind: "date" },
          { key: "status", label: "Status", kind: "pick", options: PROGRESS },
          notes,
        ],
      },
      {
        key: "adoption",
        name: "Is it working?",
        one: "a measure",
        prefix: "AD-",
        about: "Signs that people are working the new way, checked after go-live",
        title: "measure",
        brief: ["when", "result"],
        ask: "Signs that show whether people are using the new way, not whether training was attended: work still done in the old spreadsheet, orders raised after the invoice, help requests by topic, approvals overdue. Usually 5 to 10.",
        fields: [
          { key: "measure", label: "What to watch", kind: "line", ask: "at most 14 words." },
          {
            key: "source",
            label: "Where the number comes from",
            kind: "line",
            ask: "at most 10 words.",
          },
          {
            key: "means",
            label: "What to do if it goes the wrong way",
            kind: "line",
            ask: "at most 18 words.",
          },
          {
            key: "when",
            label: "When to check",
            kind: "line",
            ask: 'at most 8 words ("Weekly for the first month").',
          },
          { key: "target", label: "Target", kind: "line", hint: "What you agreed" },
          { key: "result", label: "Latest", kind: "line", hint: "What you last saw" },
          notes,
        ],
      },
    ],
  },

  cutover: {
    key: "cutover",
    title: "Cutover and support",
    what: "the cutover and support plan",
    eyebrow: "Deliver",
    sub: "The go-live weekend step by step, what has to be true to start, how to go back if it fails, the first weeks of support, and how each process keeps going if the system is down.",
    file: "cutover-and-support",
    readers: "The cutover manager, support lead and sponsor",
    working: "Writing the cutover runbook…",
    task: `Write the cutover and early support plan: the runbook for go-live, the go or no-go criteria, the way back, support for the first weeks, and how each process keeps going if the system is down.

Work from the systems, integrations, data, reports, test scenarios, plan and constraints in the input, and name them as it does. Order the runbook so nothing starts before what it needs. Durations, clock times, response times and how long a process can be down are for the organisation to set: write "[to agree]" unless the input states them. Never invent a system, a team, a bank or a date.`,
    howTo: [
      "Rehearse the runbook at least once with real data volumes, and write down how long each step took.",
      "Read the go or no-go criteria aloud at the decision meeting. Each one is met, not met, or waived by a named person.",
      "Agree before the weekend who can call it off, and the last moment you can go back without losing work.",
      "Try each recovery plan once with the people who would run it.",
    ],
    notes: [
      "A first draft for your cutover manager. It has not been rehearsed, and the order needs checking by the people who will do it.",
      "Times and response targets are left for you to agree.",
    ],
    tables: [
      {
        key: "runbook",
        name: "Runbook",
        one: "a step",
        prefix: "RB-",
        about: "Every step of the cutover, in order",
        title: "task",
        brief: ["owner", "state"],
        group: "stage",
        ask: "Every step from the freeze to the first day of business, in the order they run: freezes and notices, last transactions in the old system, extracts, loads and checks for each data object, switching each integration, access, checks by the business, the go or no-go decision, opening the new system, and making the old one read-only. Usually 30 to 60.",
        fields: [
          { key: "task", label: "Step", kind: "line", ask: "verb first, at most 14 words." },
          {
            key: "stage",
            label: "Stage",
            kind: "pick",
            options: [
              ["prepare", "Before the weekend"],
              ["freeze", "Freeze and close the old system"],
              ["load", "Move the data"],
              ["connect", "Connect and switch on"],
              ["check", "Check"],
              ["open", "Decide and open"],
              ["after", "First days"],
            ],
            ask: "the stage it belongs to.",
          },
          owner(ROLE_ONLY + "."),
          {
            key: "after",
            label: "Starts after",
            kind: "refs",
            of: "runbook",
            ask: "ids of the steps that must finish first, each listed earlier, or [].",
          },
          {
            key: "check",
            label: "Done when",
            kind: "line",
            ask: "what must be seen before moving on, at most 18 words.",
          },
          {
            key: "back",
            label: "Can you go back after this?",
            kind: "pick",
            options: [
              ["yes", "Yes, easily"],
              ["work", "Yes, with rework"],
              ["no", "No"],
            ],
            ask: "no for steps others outside the organisation act on, such as a payment file released to the bank.",
          },
          { key: "planned", label: "Planned start", kind: "line", hint: "Day and time" },
          { key: "takes", label: "How long", kind: "line", hint: "From the rehearsal" },
          { key: "who", label: "Who", kind: "line", hint: "Name the person" },
          {
            key: "state",
            label: "State",
            kind: "pick",
            options: [...PROGRESS, ["stuck", "Stuck"]],
          },
          notes,
        ],
      },
      {
        key: "criteria",
        name: "Go or no-go",
        one: "a criterion",
        prefix: "GN-",
        about: "What has to be true to start, and to open the new system",
        title: "what",
        brief: ["weight", "state"],
        group: "about",
        agree: true,
        ask: "Each as something a person can say yes or no to, with the evidence: testing and open defects, data loaded and agreed to the old system, integrations proved, access given, people trained, support in place, statutory and pay dates safe, and the way back tested. Usually 12 to 22.",
        fields: [
          { key: "what", label: "What must be true", kind: "line", ask: "at most 20 words." },
          {
            key: "about",
            label: "About",
            kind: "pick",
            options: [
              ["testing", "Testing"],
              ["data", "Data"],
              ["systems", "Systems and access"],
              ["people", "People"],
              ["support", "Support"],
              ["business", "Business"],
            ],
            ask: "the kind of readiness it is.",
          },
          {
            key: "weight",
            label: "If it isn't met",
            kind: "pick",
            options: [
              ["stop", "We stop"],
              ["waive", "Someone has to accept it"],
            ],
            ask: "stop when pay, payments, billing, safety, a statutory return or the accounts would be wrong.",
          },
          {
            key: "evidence",
            label: "How you will know",
            kind: "line",
            ask: "the record that proves it, at most 15 words.",
          },
          { key: "owner", label: "Who confirms it (role)", kind: "line", ask: ROLE_ONLY + "." },
          {
            key: "state",
            label: "Now",
            kind: "pick",
            options: [
              ["open", "Not checked"],
              ["met", "Met"],
              ["not-met", "Not met"],
              ["waived", "Waived"],
            ],
          },
          {
            key: "by",
            label: "Confirmed or waived by",
            kind: "line",
            hint: "Name and date",
          },
          notes,
        ],
      },
      {
        key: "rollback",
        name: "Going back",
        one: "a trigger",
        prefix: "GB-",
        about: "What would make you go back, who decides, and how",
        title: "trigger",
        brief: ["who"],
        agree: true,
        ask: "One per thing that would make you go back to the old system, before and after opening. Usually 4 to 8.",
        fields: [
          {
            key: "trigger",
            label: "What has gone wrong",
            kind: "line",
            ask: "something observable, at most 18 words.",
          },
          {
            key: "until",
            label: "Last moment to go back",
            kind: "line",
            ask: "the step in the runbook after which going back loses work, naming it.",
          },
          {
            key: "how",
            label: "How",
            kind: "list",
            ask: "3 to 6 steps in order, each at most 14 words.",
          },
          {
            key: "catchup",
            label: "What to catch up on",
            kind: "line",
            ask: "the work entered since that must be keyed again, and by whom, at most 20 words.",
          },
          { key: "who", label: "Who decides (role)", kind: "line", ask: ROLE_ONLY + "." },
          notes,
        ],
      },
      {
        key: "support",
        name: "Early support",
        one: "a rule",
        prefix: "ES-",
        about: "How the first weeks run, how problems are ranked, and when early support ends",
        title: "what",
        brief: ["owner", "state"],
        group: "kind",
        agree: true,
        ask: "Problem levels 1 to 4 (what each means in this organisation's terms), the daily and weekly routines, what to watch at the first pay run, payment run, month end and statutory return in scope, and the conditions for handing over to normal support. Usually 12 to 20.",
        fields: [
          {
            key: "what",
            label: "What",
            kind: "line",
            ask: 'at most 18 words. Start a level with "Level 1:".',
          },
          {
            key: "kind",
            label: "Kind",
            kind: "pick",
            options: [
              ["level", "How problems are ranked"],
              ["routine", "Daily and weekly routine"],
              ["first", "First time through"],
              ["exit", "When early support ends"],
            ],
            ask: "which of the four it is.",
          },
          {
            key: "detail",
            label: "In practice",
            kind: "text",
            ask: "an example or the steps, at most 30 words.",
          },
          owner(ROLE_ONLY + "."),
          {
            key: "time",
            label: "How fast, or when",
            kind: "line",
            ask: 'only a time the input states, or one that follows from the event ("The first pay run"); otherwise "[to agree]".',
          },
          { key: "state", label: "State", kind: "pick", options: PROGRESS },
          notes,
        ],
      },
      {
        key: "recovery",
        name: "If the system is down",
        one: "a recovery plan",
        prefix: "RC-",
        about: "How each process keeps going without the system, and how to catch up",
        title: "process",
        brief: ["down", "tried"],
        trace: true,
        agree: true,
        ask: "One per process that would hurt if the system were down: pay, payments, receipting, billing, safety and statutory work first. Usually 5 to 12.",
        fields: [
          { key: "process", label: "Process", kind: "line", ask: "the process's own name." },
          {
            key: "hurts",
            label: "What happens if it stops",
            kind: "line",
            ask: "at most 18 words, from the maps.",
          },
          {
            key: "how",
            label: "How to keep going by hand",
            kind: "list",
            ask: "3 to 6 steps in order, each at most 14 words.",
          },
          {
            key: "needs",
            label: "What to have ready",
            kind: "line",
            ask: "the forms, lists or extracts to keep outside the system, at most 18 words.",
          },
          {
            key: "catchup",
            label: "How to catch up",
            kind: "line",
            ask: "how work done by hand gets in once, at most 20 words.",
          },
          owner(ROLE_ONLY + "."),
          {
            key: "down",
            label: "Longest it can be down",
            kind: "line",
            hint: "Agree with the owner",
          },
          {
            key: "lost",
            label: "Most data you can lose",
            kind: "line",
            hint: "For example, one hour",
          },
          { key: "tried", label: "Last tried", kind: "date" },
          notes,
        ],
      },
    ],
  },

  issues: {
    key: "issues",
    title: "Issues and assumptions",
    what: "the issues and assumptions log",
    eyebrow: "Deliver",
    sub: "One log for what has gone wrong, what you are assuming and what you are waiting for. Kept by hand, and it can bring in the open questions and assumptions from your maps.",
    file: "issues-and-assumptions",
    readers: "The project manager and workstream leads",
    howTo: [
      "Review the open rows each week. Give every one an owner and a date.",
      "A risk that has happened becomes an issue. Close the risk in the plan and add the issue here.",
      "Check each assumption by its date. One that turns out wrong becomes an issue or a change request.",
    ],
    notes: [
      "Risks live with the plan, and dependencies on others live under Plan. Both are in the plan workbook.",
    ],
    tables: [
      {
        key: "issues",
        name: "Issues",
        one: "an issue",
        prefix: "IS-",
        about: "Things that have gone wrong or are in the way",
        title: "what",
        brief: ["level", "state"],
        trace: true,
        fields: [
          { key: "what", label: "Issue", kind: "line", hint: "What is wrong, in one line" },
          {
            key: "effect",
            label: "What it affects",
            kind: "text",
            hint: "Dates, cost, people or quality",
          },
          { key: "level", label: "Priority", kind: "pick", options: LEVELS },
          { key: "owner", label: "Owner", kind: "line", hint: "Who is fixing it" },
          { key: "due", label: "Due", kind: "date" },
          {
            key: "state",
            label: "State",
            kind: "pick",
            options: [
              ["open", "Open"],
              ["working", "Being fixed"],
              ["closed", "Closed"],
            ],
          },
          { key: "fix", label: "What was done", kind: "text", hint: "How it was settled" },
          notes,
        ],
      },
      {
        key: "assumptions",
        name: "Assumptions",
        one: "an assumption",
        prefix: "AS-",
        about: "What the plan takes as true until someone checks",
        title: "what",
        brief: ["state"],
        trace: true,
        fields: [
          { key: "what", label: "Assumption", kind: "line", hint: "What you are taking as true" },
          {
            key: "effect",
            label: "If it is wrong",
            kind: "text",
            hint: "What would have to change",
          },
          { key: "owner", label: "Who will check", kind: "line", hint: "A person" },
          { key: "due", label: "Check by", kind: "date" },
          {
            key: "state",
            label: "State",
            kind: "pick",
            options: [
              ["open", "Not checked"],
              ["true", "True"],
              ["wrong", "Wrong"],
            ],
          },
          notes,
        ],
      },
      {
        key: "questions",
        name: "Open questions",
        one: "a question",
        prefix: "QU-",
        about: "Questions someone outside the team has to answer",
        title: "what",
        brief: ["state"],
        trace: true,
        fields: [
          { key: "what", label: "Question", kind: "line", hint: "What you need to know" },
          { key: "owner", label: "Who can answer", kind: "line", hint: "A person or team" },
          { key: "due", label: "Needed by", kind: "date" },
          {
            key: "state",
            label: "State",
            kind: "pick",
            options: [
              ["open", "Open"],
              ["asked", "Asked"],
              ["closed", "Answered"],
            ],
          },
          { key: "fix", label: "Answer", kind: "text", hint: "What they said" },
          notes,
        ],
      },
    ],
  },

  defects: {
    key: "defects",
    title: "Defects",
    what: "the defect log",
    eyebrow: "Plan",
    sub: "What failed in testing, how serious it is, who is fixing it and whether it passed the second time.",
    file: "defects",
    readers: "The test lead and the implementer",
    howTo: [
      "Agree what each level means before testing starts, and stick to it.",
      "A defect closes only when the scenario that found it passes again.",
    ],
    notes: ["Kept by hand by the test lead and testers."],
    tables: [
      {
        key: "defects",
        name: "Defects",
        one: "a defect",
        prefix: "DF-",
        about: "Every failure, from found to passed",
        title: "what",
        brief: ["level", "state"],
        fields: [
          { key: "what", label: "What went wrong", kind: "line", hint: "What you saw" },
          {
            key: "level",
            label: "Level",
            kind: "pick",
            options: [
              ["1", "1 · Stops work, no way around"],
              ["2", "2 · Serious, with a way around"],
              ["3", "3 · Minor"],
              ["4", "4 · Cosmetic"],
            ],
          },
          {
            key: "state",
            label: "State",
            kind: "pick",
            options: [
              ["open", "Open"],
              ["fixing", "Being fixed"],
              ["retest", "Ready to test again"],
              ["closed", "Closed, passed"],
              ["accepted", "Accepted as it is"],
            ],
          },
          { key: "scenario", label: "Found by scenario", kind: "line", hint: "For example, T-04" },
          {
            key: "detail",
            label: "How to see it again",
            kind: "text",
            hint: "Steps, data and what was expected",
          },
          {
            key: "owner",
            label: "Who is fixing it",
            kind: "line",
            hint: "A person or the partner",
          },
          { key: "due", label: "Due", kind: "date" },
          notes,
        ],
      },
    ],
  },
};

export const PAPER_KEYS = Object.keys(PAPERS) as PaperKey[];
/** The ones the AI drafts. */
export const DRAFTED_PAPERS = PAPER_KEYS.filter((k) => PAPERS[k].task);
export const isPaper = (k: string | undefined): k is PaperKey => !!k && k in PAPERS;
export const tableOf = (paper: PaperKey, key: string) =>
  PAPERS[paper].tables.find((t) => t.key === key);

/** "access_roles": how the chat and comments name a row in one table. */
export const rowKind = (paper: PaperKey, table: string) => `${paper}_${table}`;

// ---------------------------------------------------------------- what the AI is asked for

const str = { type: "string" } as const;
const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const draftedTables = (k: PaperKey) => PAPERS[k].tables.filter((t) => t.ask);
const asked = (t: Table) => t.fields.filter((f) => f.ask);

export const paperJsonSchema = (k: PaperKey) =>
  obj(
    Object.fromEntries(
      draftedTables(k).map((t) => [
        t.key,
        {
          type: "array",
          items: obj({
            id: str,
            ...Object.fromEntries(
              asked(t).map((f) => [
                f.key,
                f.kind === "list" || f.kind === "refs"
                  ? { type: "array", items: str }
                  : f.kind === "pick"
                    ? { type: "string", enum: f.options!.map(([v]) => v) }
                    : str,
              ]),
            ),
            ...(t.trace ? { map: str, steps: { type: "array", items: str } } : {}),
          }),
        },
      ]),
    ),
  );

export const paperTask = (k: PaperKey) => `${PAPERS[k].task}

${draftedTables(k)
  .map(
    (t) => `${t.key}: ${t.ask}
  - id: "${t.prefix}01", "${t.prefix}02" and so on.
${asked(t)
  .map(
    (f) =>
      `  - ${f.key}: ${f.kind === "pick" ? `one of ${f.options!.map(([v, l]) => `"${v}" (${l})`).join(", ")}; ` : ""}${f.ask}`,
  )
  .join("\n")}${
      t.trace
        ? '\n  - map and steps: the map id and the step numbers or gap ids on the current map it comes from, or "" and [] when it rests on the scope or good practice alone.'
        : ""
    }`,
  )
  .join("\n\n")}

When the input has "Design decisions made", "Future state maps" or "Requirements the team added, reworded or left out", follow them. They win over the current maps on how work will be done.`;
