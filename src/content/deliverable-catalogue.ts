/**
 * The deliverables catalogue: everything an ERP programme normally has to
 * produce, and when each one applies.
 *
 * Most entries are not restated here. They are the artefacts in ./build,
 * which already name a deliverable and its owner for each sub-module. This
 * file adds the rule that switches each set on from what a project's own
 * maps and scope say, the few programme-wide entries ./build does not carry
 * (authored for EZRP), and where ezrp already produces one.
 */

import { artefactsBySubModule, artefactsByTopic, type Artefact } from "./build";

export const STAGES = ["Mobilise", "Design", "Build and test", "Cut over", "Run"] as const;
export type Stage = (typeof STAGES)[number];

/** The plan's gate each stage ends at, so the list and the plan use the same words. */
export const GATE_OF: Record<Stage, string> = {
  Mobilise: "Mobilise",
  Design: "Design signed off",
  "Build and test": "Built and tested",
  "Cut over": "Ready to cut over",
  Run: "Benefits owned",
};

/** Things a project's own material can say, each with the words that say it. */
export const SIGNALS = {
  ledger: {
    label: "General ledger",
    words:
      /\b(general ledger|ledger|journals?|month[- ]end|period[- ]end|chart of accounts|record to report)\b/i,
  },
  payables: {
    label: "Supplier invoices and payments",
    words:
      /\b(accounts payable|supplier invoices?|payment runs?|pay (?:the )?suppliers?|aba file|procure to pay|invoice to pay)\b/i,
  },
  receivables: {
    label: "Customer billing and receipts",
    words:
      /\b(accounts receivable|receivables?|customer invoices?|billing|collections|order to cash|invoice to cash)\b/i,
  },
  cash: {
    label: "Cash and banking",
    words:
      /\b(bank rec\w*|cash management|cash forecast\w*|treasury|bank account|bank statements?)\b/i,
  },
  budgeting: {
    label: "Budgets and forecasts",
    words: /\b(budgets?|budgeting|forecasting|plan to perform)\b/i,
  },
  fixedAssets: {
    label: "Fixed assets",
    words: /\b(fixed assets?|asset register|capitalis\w+|depreciation|acquire to retire)\b/i,
  },
  maintenance: {
    label: "Asset maintenance",
    words: /\b(maintenance|work orders?|plant and equipment|asset condition)\b/i,
  },
  field: {
    label: "Field work",
    words: /\b(field (?:crews?|staff|service|work\w*)|dispatch\w*|technicians?|job sheets?)\b/i,
  },
  payroll: {
    label: "Payroll",
    words: /\b(payroll|pay runs?|payslips?|single touch|superannuation|calculate to disburse)\b/i,
  },
  time: {
    label: "Time, rosters and leave",
    words:
      /\b(timesheets?|rosters?|rostering|overtime|award|leave (?:requests?|balances?|types?))\b/i,
  },
  people: {
    label: "Employee records",
    words:
      /\b(employees?|onboarding|offboarding|core hr|hire to retire|position management|new starters?)\b/i,
  },
  recruitment: {
    label: "Recruitment",
    words: /\b(recruit\w*|requisition approval|candidates?|job applications?)\b/i,
  },
  learning: {
    label: "Training records",
    words: /\b(learning management|compliance training|competenc\w+|training records?)\b/i,
  },
  performance: {
    label: "Performance reviews",
    words: /\b(performance reviews?|appraisals?|calibration)\b/i,
  },
  sales: {
    label: "Sales and customers",
    words:
      /\b(sales orders?|quotes?|quoting|opportunit(?:y|ies)|crm|lead to order|sales pipeline)\b/i,
  },
  service: {
    label: "Customer service",
    words:
      /\b(customer (?:service|enquir\w+|complaints?)|service desk|call centre|contact centre)\b/i,
  },
  marketing: {
    label: "Marketing",
    words: /\b(marketing|campaigns?)\b/i,
  },
  purchasing: {
    label: "Purchasing",
    words:
      /\b(purchase orders?|purchasing|procurement|requisitions?|procure to pay|source to contract)\b/i,
  },
  inventory: {
    label: "Inventory and warehouse",
    words:
      /\b(inventory|warehouse\w*|stocktake|stock (?:levels?|counts?|on hand)|goods (?:receipt|received))\b/i,
  },
  orders: {
    label: "Order fulfilment",
    words: /\b(order fulfil\w*|order processing|backorders?|picking|order to fulfil)\b/i,
  },
  freight: {
    label: "Freight and delivery",
    words: /\b(freight|carriers?|proof of delivery|logistics|shipments?)\b/i,
  },
  manufacturing: {
    label: "Manufacturing",
    words:
      /\b(manufactur\w+|production (?:plan\w*|orders?|schedul\w+)|bill of materials|shop floor|plan to produce)\b/i,
  },
  quality: {
    label: "Quality checks",
    words:
      /\b(quality (?:control|inspection|checks?)|inspection plans?|quarantine|batch traceability)\b/i,
  },
  projects: {
    label: "Projects and job costing",
    words:
      /\b(capital (?:projects?|works|jobs?)|project (?:costing|accounting|billing)|job costing|wbs|work in progress|idea to investment)\b/i,
  },
  contracts: {
    label: "Contracts",
    words: /\b(contract (?:management|register)|contract variations?|source to contract)\b/i,
  },
  contractors: {
    label: "Contractors",
    words: /\b(contractors?|contingent workers?|labour hire)\b/i,
  },
  returns: {
    label: "Returns and credits",
    words: /\b(returns? and credits?|credit notes?|customer returns?|rma)\b/i,
  },
  pricing: {
    label: "Pricing and rebates",
    words: /\b(price lists?|pricing|rebates?|discounts?)\b/i,
  },
  safety: {
    label: "Health and safety",
    words: /\b(health and safety|incident reports?|permit to work|whs|ohs)\b/i,
  },
  replacing: {
    label: "A system being replaced",
    words:
      /\b(legacy|decommission\w*|replac(?:e|ed|ing|ement)|switch(?:ed|ing)? off|old system)\b/i,
  },
} as const;
export type Signal = keyof typeof SIGNALS;

/** Which of a project's signals switch a sub-module's artefacts on. */
const SUB_MODULE_SIGNALS: Record<string, Signal[]> = {
  "general-ledger": ["ledger"],
  "accounts-payable": ["payables"],
  "accounts-receivable": ["receivables"],
  "asset-accounting": ["fixedAssets"],
  "cash-management": ["cash"],
  "budgeting-and-forecasting": ["budgeting"],
  "core-hr": ["people", "payroll"],
  payroll: ["payroll"],
  "time-and-attendance": ["time"],
  "talent-acquisition": ["recruitment"],
  "learning-and-development": ["learning"],
  "performance-management": ["performance"],
  benefits: ["payroll"],
  sales: ["sales"],
  "customer-support": ["service"],
  "marketing-automation": ["marketing"],
  "field-service": ["field"],
  procurement: ["purchasing"],
  "inventory-management": ["inventory"],
  "order-processing": ["orders"],
  logistics: ["freight"],
  "production-planning": ["manufacturing"],
  "materials-management": ["manufacturing"],
  "product-lifecycle-management": ["manufacturing"],
  "quality-control": ["quality"],
  "maintenance-scheduling": ["maintenance"],
  "asset-lifecycle-management": ["maintenance"],
  "energy-management": [],
  "portfolio-and-investment": ["projects"],
  "project-planning": ["projects"],
  "resource-planning": ["projects"],
  "project-costing": ["projects"],
  billing: ["projects"],
};

const TOPIC_SIGNALS: Record<string, Signal[]> = {
  "contract-management": ["contracts"],
  "contingent-workforce": ["contractors"],
  "warehouse-management": ["inventory"],
  "returns-and-credits": ["returns"],
  "pricing-and-rebates": ["pricing"],
  "health-and-safety": ["safety"],
};

/** What ezrp itself makes, so an entry can say so and link to it. */
export type Made =
  | "scope"
  | "fit"
  | "gotchas"
  | "maps"
  | "requirements"
  | "impacts"
  | "stakeholders"
  | "blueprints"
  | "futures"
  | "context"
  | "integrations"
  | "migration"
  | "reports"
  | "plan"
  | "tests"
  | "roles"
  | "conflicts"
  | "limits"
  | "accounts"
  | "settings"
  | "codes"
  | "training"
  | "comms"
  | "adoption"
  | "runbook"
  | "gonogo"
  | "rollback"
  | "support"
  | "recovery"
  | "issues"
  | "signoff"
  | "case"
  | "budget"
  | "changes"
  | "selection"
  | "benefits";

export type Entry = {
  id: string;
  name: string;
  /** A role, never a person. */
  owner: string;
  group: string;
  stage: Stage;
  /** Library topic that covers how to do it. */
  topic?: string | undefined;
  made?: Made | undefined;
  /** A starting draft under /app/build, filled from library picks rather than the project. */
  draft?: string | undefined;
  /** Always needed, or needed when the project shows any of these. */
  when: "always" | Signal[];
  /** Offered, not needed, when the project shows none of `when`. */
  otherwise?: "suggested" | undefined;
};

export const entryId = (group: string, name: string) =>
  `${group}:${name}`
    .toLowerCase()
    .replace(/[^a-z0-9:]+/g, "-")
    .replace(/-+$/, "");

/** Artefacts in ./build that ezrp already produces, by their name there. */
const MADE_BY_NAME: Record<string, Made> = {
  "Interface catalogue, with an owner on both sides of each": "integrations",
  "Migration strategy: what moves, what is archived, what is left": "migration",
  "Report inventory, with an owner and a decision each supports": "reports",
  "One integrated plan across workstreams": "plan",
  "Decision and action register": "plan",
  "Change control route and approval thresholds": "changes",
  "Budget including internal effort, backfill and the year after": "budget",
  "Cutover plan at task level, with owners and durations": "runbook",
  "Conflict matrix in business language": "conflicts",
  "Role design built against the matrix": "roles",
  "Chart of accounts and segment design": "accounts",
  "Reference data and code list standards": "codes",
  "Go/no-go criteria, agreed before the pressure": "gonogo",
  "Rollback plan and the point of no return": "rollback",
  "Hypercare model covering the first period close": "support",
  "Hypercare exit criteria": "support",
  "Severity and ticket type rules": "support",
  "Recovery time and recovery point objectives, business-signed": "recovery",
  "Manual workarounds for processes that must continue": "recovery",
  "Training on the process, in a realistic environment": "training",
  "Adoption measures, tracked after go-live": "adoption",
  "Change impact assessment, role by role": "impacts",
};

const from = (
  list: readonly Artefact[],
  group: string,
  stage: Stage,
  when: Entry["when"],
  topic?: string,
  otherwise?: "suggested",
): Entry[] =>
  list.map((a) => ({
    id: entryId(group, a.name),
    name: a.name,
    owner: a.owner,
    group,
    stage,
    topic: a.topic ?? topic,
    made: MADE_BY_NAME[a.name],
    when,
    otherwise,
  }));

const sub = (slug: string) => artefactsBySubModule[slug] ?? [];
const own = (topic: string) => artefactsByTopic[topic] ?? [];

/** Programme-wide entries authored for EZRP (source: authored). */
const authored = (
  group: string,
  stage: Stage,
  rows: [string, string, string?, (Made | undefined)?, Entry["when"]?, "suggested"?][],
): Entry[] =>
  rows.map(([name, owner, topic, made, when, otherwise]) => ({
    id: entryId(group, name),
    name,
    owner,
    group,
    stage,
    topic,
    made,
    when: when ?? "always",
    otherwise,
  }));

const G = {
  mobilise: "Mobilise and govern",
  design: "Process and solution design",
  data: "Data, integrations and reporting",
  controls: "Access, approvals and compliance",
  test: "Testing",
  golive: "Cutover, support and recovery",
  change: "Change and adoption",
} as const;

/** The documents /app/build already drafts (see ./deliverables). */
const DRAFTED: [string, string, string][] = [
  ["Investment decision brief", "Programme sponsor", "investment-brief"],
  ["Business case", "Programme sponsor", "business-case"],
  ["Project management plan", "Delivery", "project-management-plan"],
  ["Business analysis plan", "Business analyst", "business-analysis-plan"],
  ["Workshop plan", "Business analyst", "workshop-plan"],
];

const PROGRAMME: Entry[] = [
  ...DRAFTED.map(([name, owner, draft]): Entry => ({
    id: entryId(G.mobilise, name),
    name,
    owner,
    group: G.mobilise,
    stage: "Mobilise",
    draft,
    made: draft === "business-case" ? "case" : undefined,
    when: "always",
  })),
  ...authored(G.mobilise, "Mobilise", [
    ["Scope statement, with what is out", "Programme sponsor", "governance", "scope"],
    ["Vendor selection pack and scoring", "Procurement lead", "finding-the-one", "selection"],
    ["Stakeholder map", "Change", "change-people-and-adoption", "stakeholders"],
    ["Issues, assumptions and dependencies log", "Delivery", "actions-and-decisions", "issues"],
    ["Roles and responsibilities (RACI)", "Delivery", "governance"],
    ["Benefits register with baselines", "Business sponsor", "benefits-realisation", "benefits"],
  ]),
  ...from(sub("governance"), G.mobilise, "Mobilise", "always"),

  ...authored(G.design, "Design", [
    ["Current-state process maps", "Business analyst", "process-mapping", "maps"],
    ["Requirements register", "Business analyst", "functional-specifications", "requirements"],
    ["Fit and gap register", "Solution architect", "fit-to-standard", "fit"],
    ["Vendor gotchas to test in demos", "Solution architect", "fit-to-standard", "gotchas"],
    ["Future state process maps", "Process owners", "process-mapping", "futures"],
    ["Future-state service blueprints", "Process owners", "process-mapping", "blueprints"],
    ["Configuration workbook", "Solution architect", "functional-specifications", "settings"],
    ["Technical specifications for any extension", "Technical lead", "technical-specifications"],
  ]),

  ...authored(G.data, "Design", [
    ["Context diagram of systems around the ERP", "Solution architect", "integration", "context"],
  ]),
  ...from(sub("integration-catalogue"), G.data, "Design", "always"),
  ...from(sub("middleware"), G.data, "Build and test", "always", "middleware"),
  ...from(sub("data-migration"), G.data, "Build and test", "always"),
  ...from(sub("master-data-management"), G.data, "Design", "always"),
  ...from(sub("business-intelligence"), G.data, "Design", "always"),
  ...from(sub("data-warehousing"), G.data, "Design", [], undefined, "suggested"),

  ...from(sub("sod-and-rbac"), G.controls, "Design", "always"),
  ...authored(G.controls, "Design", [
    ["Delegation of authority matrix", "Chief financial officer", "sod-and-rbac", "limits"],
    ["Privacy and security assessment", "Risk", "security"],
    [
      "STP, super and payroll tax compliance check",
      "Payroll manager",
      "single-touch-payroll",
      undefined,
      ["payroll"],
    ],
    [
      "GST and BAS treatment check",
      "Finance",
      "gst-and-bas",
      undefined,
      ["ledger", "payables", "receivables"],
    ],
  ]),

  ...authored(G.test, "Build and test", [
    ["Test strategy and defect severity rules", "Test lead", "testing"],
    ["Test scenarios traced to requirements", "Test lead", "testing", "tests"],
    ["Business acceptance testing plan and sign-off", "Process owners", "testing", "signoff"],
    [
      "Performance test at peak volumes",
      "Technical lead",
      "testing",
      undefined,
      ["payroll", "orders", "manufacturing"],
      "suggested",
    ],
    ["Environments and release plan", "Technology", "environment-and-deployment-management"],
  ]),

  ...from(sub("go-live-toolkit"), G.golive, "Cut over", "always"),
  ...from(own("hypercare-and-support"), G.golive, "Run", "always", "hypercare-and-support"),
  ...from(sub("disaster-recovery"), G.golive, "Cut over", "always"),
  ...from(
    own("legacy-decommissioning"),
    G.golive,
    "Run",
    ["replacing"],
    "legacy-decommissioning",
    "suggested",
  ),

  ...from(sub("change-people-and-adoption"), G.change, "Build and test", "always"),
  ...authored(G.change, "Build and test", [
    ["Training plan by role", "Change", "change-impact-and-training", "training"],
    ["Communications plan", "Change", "change-people-and-adoption", "comms"],
  ]),
];

const PROCESS_GROUPS: [string, string[], string[]][] = [
  [
    "Finance",
    [
      "general-ledger",
      "accounts-payable",
      "accounts-receivable",
      "asset-accounting",
      "cash-management",
      "budgeting-and-forecasting",
    ],
    [],
  ],
  [
    "People and payroll",
    [
      "core-hr",
      "payroll",
      "time-and-attendance",
      "talent-acquisition",
      "learning-and-development",
      "performance-management",
      "benefits",
    ],
    ["contingent-workforce", "health-and-safety"],
  ],
  [
    "Purchasing and supply chain",
    [
      "procurement",
      "inventory-management",
      "order-processing",
      "logistics",
      "production-planning",
      "materials-management",
      "product-lifecycle-management",
      "quality-control",
    ],
    ["contract-management", "warehouse-management", "returns-and-credits"],
  ],
  [
    "Assets and field work",
    ["maintenance-scheduling", "asset-lifecycle-management", "field-service", "energy-management"],
    [],
  ],
  ["Customers", ["sales", "customer-support", "marketing-automation"], ["pricing-and-rebates"]],
  [
    "Projects",
    [
      "portfolio-and-investment",
      "project-planning",
      "resource-planning",
      "project-costing",
      "billing",
    ],
    [],
  ],
];

const PROCESS: Entry[] = PROCESS_GROUPS.flatMap(([group, subs, topics]) => [
  ...subs.flatMap((s) =>
    from(
      // Delegation of authority is a programme-wide entry above, so it is not listed twice.
      sub(s).filter((a) => !a.name.startsWith("Delegation of authority")),
      group,
      "Design",
      SUB_MODULE_SIGNALS[s] ?? [],
      s,
    ),
  ),
  ...topics.flatMap((t) => from(own(t), group, "Design", TOPIC_SIGNALS[t] ?? [], t)),
]);

/**
 * Entries whose sub-module's usual stage is too early or too late for them.
 * Each is due when something else first needs it: what a request to suppliers
 * is built from belongs to Mobilise, rules the build has to follow belong to
 * Design, and how support will run is agreed before go-live, not after.
 */
const DUE: Record<string, Stage> = {
  "Current-state process maps": "Mobilise",
  "Requirements register": "Mobilise",
  "Fit and gap register": "Mobilise",
  "Vendor gotchas to test in demos": "Mobilise",
  "Cleansing plan with an owner per data domain": "Mobilise",
  "Named business owner accountable for adoption": "Mobilise",
  "Communications plan": "Mobilise",
  "Change impact assessment, role by role": "Design",
  "Training plan by role": "Design",
  "Integration pattern standard and when to use each": "Design",
  "Migration strategy: what moves, what is archived, what is left": "Design",
  "Reconciliation totals, agreed before the first load": "Design",
  "Test strategy and defect severity rules": "Design",
  "Environments and release plan": "Design",
  "Recovery time and recovery point objectives, business-signed": "Design",
  "Retention schedule by record type": "Design",
  "Legacy interface, report and login inventory": "Design",
  "Parallel run plan and acceptance criteria": "Build and test",
  "Training on the process, in a realistic environment": "Cut over",
  "Hypercare exit criteria": "Cut over",
  "Severity and ticket type rules": "Cut over",
  "Support model and handover pack": "Cut over",
  "Searchable archive with tested lookups": "Cut over",
  "Adoption measures, tracked after go-live": "Run",
};

export const CATALOGUE: Entry[] = [...PROGRAMME, ...PROCESS].map((e) => ({
  ...e,
  stage: DUE[e.name] ?? e.stage,
}));
