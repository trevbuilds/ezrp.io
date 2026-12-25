/**
 * EZRP guide corpus, copied from the "DX Guides" wiki.
 *
 * Every field here mirrors the source record. Where the source has no
 * definition, workflow or URL, the field is null — never invented.
 *
 * The one exception is `workflow`, which is being re-modelled against
 * published value streams (Lead-to-Cash, Issue-to-Resolution, and so on)
 * rather than the ad-hoc sequence a wiki record happened to carry. Every
 * such departure is marked with a comment naming the stream and the reason.
 * Definitions are still never invented from empty wiki sources. Where an
 * EZRP-authored article already states the idea (`source: authored`), a short
 * definition may be distilled from that article so listings and meta are not blank.
 */

import {
  allBands,
  bandByModule,
  streamBySlug,
  streamsInBand,
  subModuleBySlug,
  subModuleByTopic,
  type Band,
  type Consideration,
  type Jurisdiction,
  type Level,
  type Scope,
} from "./model";
import { considerationsBySlug, jurisdictionsBySlug, scopeBySlug, streamsBySlug } from "./tagging";

export type GuideCategory =
  | "Concept"
  | "Module"
  | "Component"
  | "Process"
  | "Solution"
  | "Technology"
  | "Integration"
  | "Local-AU"
  | "Global"
  | "Common"
  | "Project Management";

export type Guide = {
  slug: string;
  topic: string;
  parent: string | null;
  categories: GuideCategory[];
  definition: string | null;
  workflow: string[];
  sourceUrl: string | null;
  valueStream: ValueStream | null;
  domain: BusinessDomain | null;
  /** Where this sits in the structural or flow hierarchy. */
  level: Level | null;
  /** Top-level module this belongs to. */
  module: string | null;
  /** Nearest sub-module at or above this topic. */
  subModule: string | null;
  /** Stream slugs this topic sits in. */
  streams: string[];
  /** Tagged on leaves only; use considerationsOf() for the roll-up. */
  considerations: Consideration[];
  scope: Scope[];
  /** AU states and territories this topic actually differs between. */
  jurisdictions: Jurisdiction[];
};

/**
 * Bands and the module→band map live in ./model, which holds the structural
 * model (Band → Module → Sub-module → Component crossed with the stream
 * hierarchy). Re-exported here so existing imports keep working.
 */
export type BusinessDomain = Band;

/**
 * The field guide's named value streams. A module owns several; a topic is
 * tagged with the one it belongs to. Topics with no stream stay null rather
 * than being forced into one.
 */
/**
 * Display name of a stream. Stream identity lives in ./model; this is the
 * label the UI shows.
 */
export type ValueStream = string;

const raw: Array<
  Omit<
    Guide,
    | "workflow"
    | "valueStream"
    | "domain"
    | "level"
    | "module"
    | "subModule"
    | "streams"
    | "considerations"
    | "scope"
    | "jurisdictions"
  > & { workflow?: string | null }
> = [
  // ---------------------------------------------------------------- pillars
  {
    slug: "financial-accounting",
    topic: "Financial Accounting",
    parent: null,
    categories: ["Concept", "Module"],
    definition:
      "The ledger and the sub-ledgers that feed it, producing the numbers the business is legally accountable for.",
    workflow:
      "Cut Off the Subledgers → Post Subledgers to the Ledger → Process Adjusting Journals → Reconcile Balance Sheet Accounts → Review and Close the Period → Report",
    sourceUrl: "https://ezrp.io/finacc/",
  },
  {
    slug: "customer-relationship-management",
    topic: "Customer Relationship Management",
    parent: null,
    categories: ["Concept", "Module"],
    definition: "Sales force automation, customer support, marketing, and field service.",
    // Value stream: Lead-to-Cash, using SAP's five published stages. The wiki
    // carried an ad-hoc sequence ending at "Feedback & Improvement"; L2C runs
    // through to cash, handing off to order-processing and accounts-receivable.
    workflow:
      "Contact to Lead → Lead to Opportunity → Opportunity to Quote → Quote to Order → Order to Cash",
    sourceUrl: "https://ezrp.io/crm/",
  },
  {
    slug: "data-services",
    topic: "Data & Analytics",
    parent: null,
    categories: ["Concept", "Module"],
    definition:
      "Deciding what the organisation's data means, who owns its quality, and how it becomes measures people trust.",
    workflow:
      "Source Contract → Ingestion → Quality Rules → Issue Management → Modelling → Metric Definition → Publication",
    sourceUrl: null,
  },
  {
    slug: "enterprise-asset-management",
    topic: "Enterprise Asset Management",
    parent: null,
    categories: ["Concept", "Module"],
    definition: "Maintenance scheduling, asset lifecycle management, and energy management.",
    workflow:
      "Asset Tracking → Preventive Maintenance Scheduling → Work Order Management → Asset Performance Monitoring → Replacement Planning",
    sourceUrl: "https://ezrp.io/asset-management/",
  },
  {
    slug: "project-management",
    topic: "Projects and Portfolio (PPM)",
    parent: null,
    categories: ["Concept", "Module"],
    definition:
      "Running funded projects from plan to close, with people, cost, change, billing and benefits held against one baseline.",
    workflow:
      "Fund the Work → Plan and Baseline → Assign People → Execute and Record → Control Cost and Change → Bill and Recognise → Close and Hand Off Benefits",
    sourceUrl: null,
  },
  {
    slug: "human-capital-management",
    topic: "Human Capital Management",
    parent: null,
    categories: ["Concept", "Module"],
    definition:
      "Core employee records, payroll, time and attendance, talent, learning, benefits and compliance.",
    workflow:
      "Hire → Employee Record → Pay and Entitlements → Time and Attendance → Performance and Development → Exit",
    sourceUrl: null,
  },
  {
    slug: "governance",
    topic: "Programme Governance",
    parent: "pmo",
    categories: ["Process", "Project Management"],
    definition:
      "The structure that decides things: who can approve what, at what forum, on what evidence — so issues end somewhere rather than circulating.",
    workflow: null,
    sourceUrl: null,
  },
  {
    slug: "integration",
    topic: "Integration",
    parent: null,
    categories: ["Integration", "Technology"],
    definition:
      "Deciding which system owns each piece of data, how the others receive it, and what happens when a message fails or is sent twice.",
    workflow:
      "Data Ownership → Pattern Selection → Specification → Build and Test → Monitoring → Reconciliation → Change Management",
    sourceUrl: null,
  },
  {
    slug: "security",
    topic: "Security & Identity",
    parent: null,
    categories: ["Technology", "Process"],
    definition:
      "Who can do what in the system, how they prove who they are, who approved it, and how access is taken away when they move or leave.",
    workflow:
      "Role Design → Provisioning → Authentication → Approval → Review → Revocation → Monitoring",
    sourceUrl: null,
  },
  {
    slug: "pmo",
    topic: "PMO & Programme Governance",
    parent: null,
    categories: ["Project Management", "Process"],
    definition:
      "The function that holds one plan, one budget, one decision record and one risk register for a programme, and reports the truth about progress.",
    workflow: "Set Up → Plan → Track → Report → Control → Assure → Close",
    sourceUrl: null,
  },
  {
    slug: "go-live-toolkit",
    topic: "Cutover & Go-Live",
    parent: "pmo",
    categories: ["Process"],
    definition:
      "Everything needed to move from the old system to the new one in a defined window: strategy, rehearsal, readiness, execution and hypercare.",
    workflow:
      "Strategy → Planning → Rehearsal → Readiness Assessment → Execution → Verification → Hypercare",
    sourceUrl: null,
  },
  {
    slug: "atlas",
    topic: "Atlas",
    parent: null,
    categories: ["Concept"],
    definition: null,
    workflow: null,
    sourceUrl: null,
  },
  {
    slug: "guides",
    topic: "Guides",
    parent: null,
    categories: ["Concept"],
    definition: null,
    workflow: null,
    sourceUrl: null,
  },
  {
    slug: "payments",
    topic: "Payments",
    parent: "accounts-payable",
    categories: ["Solution"],
    definition:
      "Selecting approved invoices, authorising the run, sending it to the bank and dealing with what comes back.",
    workflow:
      "Payment Proposal → Review → Approval to Release → File Generation and Lodgement → Posting and Remittance → Returned Payments → Reconciliation",
    sourceUrl: null,
  },

  {
    slug: "supply-chain-management",
    topic: "Supply Chain Management",
    parent: null,
    categories: ["Concept", "Module"],
    definition:
      "Planning, buying, holding, moving and returning goods so that customer demand is met without tying up more cash than needed.",
    workflow:
      "Demand and Supply Planning → Supplier Management → Purchase Ordering → Goods Receiving → Inventory Control → Order Fulfilment → Logistics and Returns",
    sourceUrl: "https://ezrp.io/scm/",
  },
  {
    slug: "manufacturing",
    topic: "Manufacturing",
    parent: null,
    categories: ["Concept", "Module"],
    definition:
      "Planning, making, checking and costing products, from the production order to finished stock.",
    workflow:
      "Production Planning → Material Requirement Planning → Scheduling → Release and Issue → Execution → Quality Control → Order Close and Costing",
    sourceUrl: "https://ezrp.io/manufacturing/",
  },

  // ------------------------------------------------------- supply chain
  {
    slug: "procurement",
    topic: "Procurement",
    parent: "supply-chain-management",
    categories: ["Component", "Process"],
    definition:
      "Deciding what to buy and from whom, agreeing terms, ordering against them, and managing the supplier until the contract ends.",
    workflow:
      "Define Need → Source Suppliers → Award Contract → Onboard Supplier → Order and Receive → Manage Supplier Performance → Renew or Close",
    sourceUrl: null,
  },
  {
    slug: "inventory-management",
    topic: "Inventory Management",
    parent: "supply-chain-management",
    categories: ["Component", "Process"],
    definition: "Knowing what stock exists, where it is, who owns it and what it is worth.",
    workflow:
      "Item Set-up → Reorder Triggering → Receiving Stock → Moving and Issuing → Inventory Auditing → Adjusting → Reviewing Value",
    sourceUrl: null,
  },
  {
    slug: "order-processing",
    topic: "Order Processing",
    parent: "supply-chain-management",
    categories: ["Component", "Process"],
    definition:
      "Turning an accepted customer order into something delivered and billable, with holds, changes and returns controlled.",
    workflow:
      "Order Receipt → Order Confirmation → Allocation → Change and Cancellation → Picking and Packing → Shipping and Delivery → Delivery Confirmation",
    sourceUrl: null,
  },
  {
    slug: "logistics",
    topic: "Logistics",
    parent: "supply-chain-management",
    categories: ["Component", "Process"],
    definition:
      "Moving goods from the warehouse to the customer and back, with proof of delivery and freight cost.",
    workflow:
      "Shipment Release → Route Planning → Transportation Execution → Proof of Delivery → Exception Handling → Freight Settlement → Return Processing",
    sourceUrl: null,
  },

  // ----------------------------------------------------- manufacturing
  {
    slug: "production-planning",
    topic: "Production Planning",
    parent: "manufacturing",
    categories: ["Component", "Process"],
    definition:
      "Turning demand into a build schedule the plant has the material and capacity to meet.",
    workflow:
      "Demand Forecasting → Master Scheduling → Material Requirements Planning → Capacity Planning → Scheduling → Firming and Release → Review and Adjustment",
    sourceUrl: null,
  },
  {
    slug: "materials-management",
    topic: "Materials Management",
    parent: "manufacturing",
    categories: ["Component", "Process"],
    definition:
      "Getting the right material to production on time without holding more than needed.",
    workflow:
      "Requisition Creation → Purchase Order Management → Inventory Receipt → Shortage Review → Staging and Issue → Consumption Recording → Inventory Replenishment",
    sourceUrl: null,
  },
  {
    slug: "product-lifecycle-management",
    topic: "Product Lifecycle Management",
    parent: "manufacturing",
    categories: ["Component", "Process"],
    definition:
      "Managing a product's design, bill of materials and changes from concept to discontinuation.",
    workflow:
      "Concept Development → Design Engineering → Prototype Testing → Product Launch → Engineering Change → End of Life",
    sourceUrl: null,
  },
  {
    slug: "quality-control",
    topic: "Quality Control",
    parent: "manufacturing",
    categories: ["Component", "Process"],
    definition:
      "Inspecting, holding, releasing and recording goods against specification, and fixing the cause of failures.",
    workflow:
      "Inspection Planning → Quality Inspection → Non-Conformance Handling → Corrective Action → Quality Reporting",
    sourceUrl: null,
  },

  // ------------------------------------------------- financial accounting
  {
    slug: "accounts-payable",
    topic: "Accounts Payable",
    parent: "financial-accounting",
    categories: ["Component", "Process"],
    definition:
      "Turning a supplier's invoice into a checked, matched, approved and paid liability.",
    workflow:
      "Supplier Onboarding → Order and Receipt → Invoice Receipt and Checks → Matching → Approval → Payment → Reconciliation and Reporting",
    sourceUrl: "https://ezrp.io/accounts-payable/",
  },
  {
    slug: "accounts-receivable",
    topic: "Accounts Receivable",
    parent: "financial-accounting",
    categories: ["Component", "Process"],
    definition:
      "Turning a delivered order into an accurate invoice and then into cash, covering credit, billing, cash application, collections and disputes.",
    workflow:
      "Credit Assessment → Billing → Payment Receipt → Cash Application → Collections → Dispute Resolution",
    sourceUrl: "https://ezrp.io/accounts-receivable-ar/",
  },
  {
    slug: "3-way-matching",
    topic: "3-Way Matching",
    parent: "accounts-payable",
    categories: ["Process"],
    definition:
      "Comparing purchase order, goods receipt and supplier invoice, and holding any difference outside tolerance before payment.",
    workflow:
      "Link Invoice to Order → Select Receipts → Test Price, Quantity and Charges → Hold and Route Exceptions → Resolve Difference → Release Invoice",
    sourceUrl: null,
  },
  {
    slug: "ap-automation",
    topic: "AP Automation",
    parent: "accounts-payable",
    categories: ["Solution", "Technology"],
    definition:
      "Software that captures, matches, routes and pays supplier invoices, leaving people only the exceptions.",
    workflow: null,
    sourceUrl: null,
  },
  {
    slug: "general-ledger",
    topic: "General Ledger",
    parent: "financial-accounting",
    categories: ["Component", "Process"],
    definition:
      "The accounts, dimensions and periods that every financial posting ends up in, in detail or as a sub-ledger total.",
    workflow: "Entry → Validation → Approval → Posting → Reversal or Correction",
    sourceUrl: "https://ezrp.io/general-ledger/",
  },
  {
    slug: "cash-management",
    topic: "Cash Management",
    parent: "financial-accounting",
    categories: ["Component", "Process"],
    definition:
      "Knowing today's available cash, forecasting the next weeks and moving money before it is needed.",
    workflow:
      "Collect Balances → Build the Position → Update the Short Forecast → Decide → Execute and Confirm → Compare Actual to Forecast",
    sourceUrl: "https://ezrp.io/cash-management/",
  },
  {
    slug: "bank-reconciliation",
    topic: "Bank Reconciliation",
    parent: "cash-management",
    categories: ["Process"],
    definition:
      "Proving the ledger agrees with the bank: every statement line matched, explained or corrected.",
    workflow: null,
    sourceUrl: null,
  },
  {
    slug: "asset-management",
    topic: "Asset Management",
    parent: "financial-accounting",
    categories: ["Component", "Process"],
    definition:
      "Tracking capitalised assets from acquisition through depreciation to disposal, with the asset register agreed to the general ledger.",
    workflow:
      "Acquisition → Capitalisation → Depreciation → Revaluation or Impairment → Transfer → Disposal",
    sourceUrl: "https://ezrp.io/asset-management/",
  },

  // ------------------------------------------------------------- payments
  {
    slug: "eft-files",
    topic: "EFT Files",
    parent: "payments",
    categories: ["Solution", "Common"],
    definition:
      "A batch payment instruction in the format the receiving bank expects; treated as a technical detail until testing proves it is a design constraint.",
    workflow: null,
    sourceUrl: null,
  },
  {
    slug: "aba",
    topic: "ABA",
    parent: "payments",
    categories: ["Solution", "Local-AU"],
    definition:
      "The Australian bulk payment file — fixed-width text lodged with the bank — that pays suppliers and employees at volume, and the point where a config error becomes a real payment.",
    workflow: null,
    sourceUrl: null,
  },

  // -------------------------------------------------------- data services
  {
    slug: "business-intelligence",
    topic: "Business Intelligence",
    parent: "data-services",
    categories: ["Component", "Process"],
    definition:
      "The reports and dashboards people decide from, built on agreed measures, checked before release and retired when unused.",
    workflow: "Question Definition → Measure Selection → Build → Validation → Publication → Review",
    sourceUrl: null,
  },
  {
    slug: "data-models",
    topic: "Data Models",
    parent: "data-services",
    categories: ["Component", "Process"],
    definition:
      "The agreed description of what the business's records mean, how they relate to each other and who owns each one.",
    workflow:
      "Concept Definition → Relationships → Attributes → Ownership → Physical Design → Change Control",
    sourceUrl: "https://ezrp.io/data-models/",
  },
  {
    slug: "data-warehousing",
    topic: "Data Warehousing",
    parent: "data-services",
    categories: ["Component", "Process"],
    definition:
      "Bringing data from several systems into one store with shared definitions and kept history, so past and present can be reported together.",
    workflow: "Extraction → Landing → Conformance → Transformation → Historisation → Publication",
    sourceUrl: null,
  },
  {
    slug: "data-migration",
    topic: "Data Migration",
    parent: "data-services",
    categories: ["Process"],
    definition:
      "Moving data from the system being replaced into the one replacing it, and deciding what history moves, what is archived and what is left behind.",
    workflow:
      "Scope → Extract and Profile → Cleanse → Map → Trial Loads → Reconcile and Cut Over → Archive and Retire",
    sourceUrl: "https://ezrp.io/dm/",
  },

  // ----------------------------------------------------------------- CRM
  // Lead-to-Cash stages. Modelled on the published five-stage process and
  // its Order to Cash decomposition; described generically rather than
  // against any one vendor's product set.
  {
    slug: "contact-to-lead",
    topic: "Contact to Lead",
    parent: "customer-relationship-management",
    categories: ["Process"],
    definition: "Turning interest captured across channels into a scored, qualified lead.",
    workflow:
      "Channel Capture → Consent and Contact Creation → Interaction Tracking → Lead Scoring → Lead Qualification",
    sourceUrl: null,
  },
  {
    slug: "lead-to-opportunity",
    topic: "Lead to Opportunity",
    parent: "customer-relationship-management",
    categories: ["Process"],
    definition:
      "Assigning, reviewing and qualifying a lead, then accepting it as a forecast opportunity or returning it with a reason.",
    workflow:
      "Assignment → Lead Review → Qualification Assessment → Acceptance or Return → Opportunity Creation → Pipeline Entry",
    sourceUrl: null,
  },
  {
    slug: "opportunity-to-quote",
    topic: "Opportunity to Quote",
    parent: "customer-relationship-management",
    categories: ["Process"],
    definition:
      "Deciding an opportunity is ready to price, then configuring, costing, pricing, approving and issuing the quote.",
    workflow:
      "Opportunity Assessment → Needs Confirmation → Solution Configuration → Costing and Delivery Check → Pricing → Approval → Quote Issue",
    sourceUrl: null,
  },
  {
    slug: "quote-to-order",
    topic: "Quote to Order",
    parent: "customer-relationship-management",
    categories: ["Process"],
    definition:
      "Negotiating the quote to acceptance, checking credit, and converting it into an order without rekeying.",
    workflow:
      "Quote Presentation → Negotiation → Approval → Acceptance → Account and Credit → Order Creation → Handover",
    sourceUrl: null,
  },
  {
    slug: "order-to-cash",
    topic: "Order to Cash",
    // Field guide places Order-to-Cash in Financial Accounting: CRM ends at
    // the order (Lead-to-Order), finance owns order through to cash.
    parent: "financial-accounting",
    categories: ["Process"],
    definition:
      "From accepted order to cleared receipt: fulfil the order, invoice it, collect the money, and run returns and credits back through all three.",
    workflow: "Order to Fulfil → Fulfil to Invoice → Invoice to Cash → Return Loop",
    sourceUrl: null,
  },
  {
    slug: "order-to-fulfil",
    topic: "Order to Fulfil",
    parent: "order-to-cash",
    categories: ["Process"],
    definition:
      "From order entry and credit check through to goods or services delivered, including backorders, part shipments and returns.",
    workflow:
      "Order Entry → Credit Check → Availability Check → Inventory Allocation → Picking and Packing → Shipping and Delivery → Returns and Refusals",
    sourceUrl: null,
  },
  {
    slug: "fulfil-to-invoice",
    topic: "Fulfil to Invoice",
    parent: "order-to-cash",
    categories: ["Process"],
    definition:
      "Turning confirmed delivery into a correct tax invoice and recorded revenue, with credit notes and rebates handled.",
    workflow:
      "Delivery Confirmation → Pricing Check → Billing Document Creation → Invoice Generation → Revenue Recording → Credit and Re-bill → Rebates and Price Support",
    sourceUrl: null,
  },
  {
    slug: "invoice-to-cash",
    topic: "Invoice to Cash",
    parent: "order-to-cash",
    categories: ["Process"],
    definition:
      "Getting the invoice to the customer, applying their payment, and working disputes and overdue accounts until the receivable clears.",
    workflow:
      "Invoice Transmission → Payment Tracking → Receipt Application → Dispute Handling → Collections → Receivables Clearing",
    sourceUrl: null,
  },
  {
    slug: "marketing-automation",
    topic: "Marketing Automation",
    parent: "customer-relationship-management",
    categories: ["Component", "Process"],
    definition:
      "Running consented campaigns across channels, scoring the response and handing qualified leads to sales.",
    // Lead-to-Cash stage 1 — Contact to Lead.
    workflow:
      "Lead Capture → Consent Check → Segmentation → Campaign Execution → Evaluation and Scoring → Handover to Sales → Analysis and Reporting",
    sourceUrl: null,
  },
  {
    slug: "sales-force-automation",
    topic: "Sales Force Automation",
    parent: "customer-relationship-management",
    categories: ["Component", "Process"],
    definition: "Streamlining sales processes.",
    // Lead-to-Cash stages 2-4 — Lead to Opportunity, Opportunity to Quote,
    // Quote to Order.
    workflow:
      "Lead Qualification → Opportunity Conversion → Quote Creation → Quote Negotiation → Order Creation",
    sourceUrl: null,
  },
  {
    slug: "customer-support",
    topic: "Customer Support",
    parent: "customer-relationship-management",
    categories: ["Component", "Process"],
    definition:
      "Taking a customer's question, fault or complaint from first contact to a resolved case and recorded feedback.",
    // Value stream: Issue-to-Resolution, taken from this topic's own wiki body.
    // The wiki's Workflow field had the Sales Force Automation sequence
    // duplicated onto it; support starts at a case, not a lead.
    workflow:
      "Inquiry Initiation → Ticket Generation → Triage → Assignment and Notification → Issue Resolution → Escalation → Follow-up and Feedback",
    sourceUrl: null,
  },
  {
    slug: "field-service",
    topic: "Field Service",
    parent: "customer-relationship-management",
    categories: ["Component", "Process"],
    definition: "Scheduling, carrying out, recording and billing work done at the customer's site.",
    // Issue-to-Resolution, on-site. Extended to billing per the wiki body:
    // confirming the job is not the end of the stream, capturing the
    // parts and labour that make it billable is.
    workflow:
      "Service Request Creation → Service Order Management → Dispatching → Service Execution → Incomplete Visit → Review and Close → Billing and Payment",
    sourceUrl: null,
  },

  // --------------------------------------------- enterprise asset mgmt
  {
    slug: "asset-lifecycle-management",
    topic: "Asset Lifecycle Management",
    parent: "enterprise-asset-management",
    categories: ["Component", "Process"],
    definition:
      "Taking a physical asset from need to disposal, with cost, condition and accounting treatment recorded against it at each stage.",
    workflow:
      "Plan the Need → Acquire → Commission and Capitalise → Operate and Maintain → Assess Condition → Review Lives and Values → Renew or Dispose",
    sourceUrl: null,
  },
  {
    slug: "energy-management",
    topic: "Energy Management",
    parent: "enterprise-asset-management",
    categories: ["Component", "Process"],
    definition: "Monitoring and managing energy consumption.",
    workflow: null,
    sourceUrl: null,
  },

  // ------------------------------------------- human capital management
  {
    slug: "benefits",
    topic: "Benefits",
    parent: "human-capital-management",
    categories: ["Component", "Process"],
    definition:
      "Matching employees to benefits and salary packaging, applying them through pay, and tracking the fringe benefits tax that follows.",
    workflow:
      "Plan Design → Eligibility → Enrolment → Payroll Integration → FBT Tracking → Reporting",
    sourceUrl: null,
  },
  {
    slug: "compliance",
    topic: "Compliance",
    parent: "human-capital-management",
    categories: ["Component", "Process"],
    definition:
      "Tracking the licences, training, work rights, notices and records an employer must hold for each role, and acting before they expire.",
    workflow: "Obligation Register → Capture → Monitoring → Escalation → Verification → Reporting",
    sourceUrl: null,
  },
  {
    slug: "core-hr",
    topic: "Core HR",
    parent: "human-capital-management",
    categories: ["Component", "Process"],
    definition:
      "The system of record for people: the employee master, the position and reporting structure, and the effective-dated history every other process reads from.",
    workflow:
      "Position Approval → Hire → Employee Record Created → Assignment and Reporting Line → Effective-Dated Changes → Termination",
    sourceUrl: null,
  },
  {
    slug: "org-and-position-management",
    topic: "Org and Position Management",
    parent: "core-hr",
    categories: ["Component", "Process"],
    definition:
      "Legal entities, business units, cost centres, positions and the reporting lines that hang off them.",
    workflow: "Position Creation → Approval → Fill → Change → Vacancy → Abolition",
    sourceUrl: null,
  },
  {
    slug: "employee-self-service",
    topic: "Employee Self Service",
    parent: "core-hr",
    categories: ["Component", "Technology"],
    definition:
      "The employee and manager front door to HR transactions, with approval routing behind it.",
    workflow: "Request Raised → Validation → Approval → Record Updated → Notification",
    sourceUrl: null,
  },
  {
    slug: "onboarding",
    topic: "Onboarding",
    parent: "core-hr",
    categories: ["Process"],
    definition: "Turning an accepted offer into a provisioned, paid, productive employee.",
    workflow:
      "Offer Acceptance → Record Creation → Pre-boarding → Provisioning → Day One → Probation and Follow-up",
    sourceUrl: null,
  },
  {
    slug: "offboarding",
    topic: "Offboarding",
    parent: "core-hr",
    categories: ["Process"],
    definition:
      "Ending employment cleanly: final pay, access revocation, asset return and records retention.",
    workflow:
      "Notification → Access Revocation → Asset Recovery → Final Pay Calculation → Reporting → Knowledge and Handover → Exit Feedback",
    sourceUrl: null,
  },
  {
    slug: "payroll",
    topic: "Payroll",
    parent: "human-capital-management",
    categories: ["Component", "Process"],
    definition:
      "Calculating, approving, paying and reporting employee pay, deductions and statutory obligations.",
    workflow:
      "Input Cut-off → Calculation → Validation → Approval → Disbursement → Posting and Reporting",
    sourceUrl: null,
  },
  {
    slug: "payroll-automation",
    topic: "Payroll Automation",
    parent: "payroll",
    categories: ["Solution", "Technology"],
    definition:
      "The layer that removes the handling between time capture, pay calculation, payment and statutory reporting.",
    workflow:
      "Time Capture → Interpretation → Pre-Run Validation → Calculation → Review → Release and Reporting → Response Handling",
    sourceUrl: null,
  },
  {
    slug: "superannuation",
    topic: "Superannuation",
    parent: "payroll",
    categories: ["Component", "Local-AU"],
    definition:
      "Employer retirement contributions worked out on qualifying earnings and received by the employee's fund within days of each payday.",
    workflow:
      "Earnings Classification → Contribution Calculation → Fund and Member Matching → SuperStream Submission → Fund Receipt → Rejection Handling → Reconciliation",
    sourceUrl: null,
  },
  {
    slug: "single-touch-payroll",
    topic: "Single Touch Payroll",
    parent: "payroll",
    categories: ["Process", "Local-AU"],
    definition:
      "Reporting pay, withholding, qualifying earnings and super liability to the ATO on or before each pay day.",
    workflow:
      "Pay Run Completion → Event Construction → Submission → Response Handling → Correction → Finalisation",
    sourceUrl: null,
  },
  // The three obligations that are genuinely state-by-state rather than
  // federal. Without them the jurisdiction axis has nothing to hang on.
  {
    slug: "payroll-tax",
    topic: "Payroll Tax",
    parent: "payroll",
    categories: ["Process", "Local-AU"],
    definition:
      "A state tax on wages, with its own threshold and rate in each jurisdiction, assessed across the whole business group.",
    workflow:
      "Liability Assessment → Registration → Wage Allocation → Contractor Review → Monthly Return → Annual Reconciliation → Grouping Review",
    sourceUrl: null,
  },
  {
    slug: "long-service-leave",
    topic: "Long Service Leave",
    parent: "payroll",
    categories: ["Process", "Local-AU"],
    definition:
      "Leave earned by long service, usually under state law, and in some industries through a portable scheme that follows the worker.",
    workflow:
      "Instrument Check → Service Recognition → Accrual → Portable Scheme Return → Taking or Cashing Out → Termination Payout",
    sourceUrl: null,
  },
  {
    slug: "workers-compensation",
    topic: "Workers Compensation",
    parent: "benefits",
    categories: ["Process", "Local-AU"],
    definition:
      "Cover for work-related injury, run as a separate scheme with its own premium basis in every state and territory.",
    workflow:
      "Policy and Registration → Wage Declaration → Premium Calculation → Claim Lodgement → Weekly Payments → Return to Work → Reconciliation",
    sourceUrl: null,
  },
  {
    slug: "time-and-attendance",
    topic: "Time and Attendance",
    parent: "human-capital-management",
    categories: ["Component", "Process"],
    definition: "Capturing worked time and converting it into pay, cost and compliance outcomes.",
    workflow:
      "Roster Published → Time Captured → Exceptions Cleared → Manager Approval → Interpretation → Payroll Input",
    sourceUrl: null,
  },
  {
    slug: "rostering-and-scheduling",
    topic: "Rostering and Scheduling",
    parent: "time-and-attendance",
    categories: ["Component", "Process"],
    definition:
      "Planning who works when, against demand, skills, availability and rule constraints.",
    workflow:
      "Demand Forecast → Availability and Constraints → Roster Construction → Publication → Variation → Actual Against Roster",
    sourceUrl: null,
  },
  {
    slug: "leave-management",
    topic: "Leave Management",
    parent: "time-and-attendance",
    categories: ["Component", "Process"],
    definition: "Accruing, requesting, approving and paying absence.",
    workflow: "Accrual → Request → Approval → Balance Update → Payroll Input",
    sourceUrl: null,
  },
  {
    slug: "award-interpretation",
    topic: "Award Interpretation",
    parent: "time-and-attendance",
    categories: ["Process", "Local-AU"],
    definition:
      "Applying award, agreement and policy rules to raw worked time to produce payable hours.",
    workflow:
      "Employment System Check → Instrument Identification → Rule Encoding → Classification Mapping → Interpretation → Exception Review → Maintenance",
    sourceUrl: null,
  },
  {
    slug: "talent-acquisition",
    topic: "Talent Acquisition",
    parent: "human-capital-management",
    categories: ["Component", "Process"],
    definition: "Attracting, assessing and hiring people into approved positions.",
    workflow: "Vacancy Approval → Sourcing → Screening → Interview → Offer → Acceptance",
    sourceUrl: null,
  },
  {
    slug: "performance-management",
    topic: "Performance Management",
    parent: "human-capital-management",
    categories: ["Component", "Process"],
    definition: "Setting expectations, reviewing delivery and acting on the outcome.",
    workflow: "Goal Setting → Check-ins → Review → Calibration → Outcome and Development Plan",
    sourceUrl: null,
  },
  {
    slug: "learning-and-development",
    topic: "Learning and Development",
    parent: "human-capital-management",
    categories: ["Component", "Process"],
    definition:
      "Assigning, delivering and evidencing training, including mandatory compliance training.",
    workflow:
      "Needs Analysis → Curriculum Assignment → Delivery → Completion Evidence → Compliance Reporting",
    sourceUrl: null,
  },
  {
    slug: "workforce-analytics",
    topic: "Workforce Analytics",
    parent: "human-capital-management",
    categories: ["Component", "Process"],
    definition:
      "Headcount, turnover, cost and capability reporting drawn from the HR system of record.",
    workflow: "Data Consolidation → Measure Definition → Reporting → Workforce Planning",
    sourceUrl: null,
  },

  // -------------------------------------------------- project management
  {
    slug: "project-planning",
    topic: "Project Planning",
    parent: "project-management",
    categories: ["Component", "Process", "Project Management"],
    definition:
      "Structuring a project so it can be delivered, costed and reported against — scope, breakdown, schedule and gates.",
    workflow:
      "Initiation → Work Breakdown → Scheduling → Baseline → Gate Approval → Progress Measurement",
    sourceUrl: null,
  },
  {
    slug: "resource-planning",
    topic: "Resource Planning",
    parent: "project-management",
    categories: ["Component", "Process", "Project Management"],
    definition:
      "Matching the people and plant a portfolio needs against what it actually has, before commitments are made.",
    workflow:
      "Demand Forecast → Capacity Assessment → Assignment → Utilisation Tracking → Reforecast",
    sourceUrl: null,
  },
  {
    slug: "project-costing",
    topic: "Project Costing",
    parent: "project-management",
    categories: ["Component", "Process", "Project Management"],
    definition:
      "Bringing every cost that belongs to a project onto it — contractor, labour, materials and plant — and forecasting what it will finish at.",
    workflow:
      "Budget Allocation → Commitment Capture → Actual Cost Capture → Accrual → Forecast to Complete → Capitalisation or Closure",
    sourceUrl: null,
  },
  {
    slug: "billing",
    topic: "Billing",
    parent: "project-management",
    categories: ["Component", "Process"],
    definition:
      "Turning recorded project work into invoices or progress claims the client will pay, tracking retention, and keeping billing separate from revenue recognition.",
    workflow:
      "Identify Billable Work → Review the Draft Bill → Issue Invoice or Claim → Resolve Disputes → Recognise Revenue → Manage Unbilled Work → Release Retention",
    sourceUrl: null,
  },

  // ------------------------------------------------------------ governance
  {
    slug: "actions-and-decisions",
    topic: "Actions and Decisions",
    parent: "governance",
    categories: ["Process", "Project Management"],
    definition:
      "One register of what was decided, why, by whom and on what assumptions, and of who owes what by when.",
    workflow: "Capture → Classify → Record Rationale → Assign → Track → Close",
    sourceUrl: null,
  },
  {
    slug: "change-requests",
    topic: "Change Requests",
    parent: "governance",
    categories: ["Process", "Project Management"],
    definition:
      "How scope, schedule or cost moves deliberately rather than by accumulation of small unassessed changes.",
    workflow: null,
    sourceUrl: "https://ezrp.io/cr/",
  },
  {
    slug: "functional-specifications",
    topic: "Functional Specifications",
    parent: "governance",
    categories: ["Process", "Project Management"],
    definition:
      "What the system must do in business terms — the document testing is written against, and where ambiguity is resolved by whoever builds.",
    workflow: null,
    sourceUrl: "https://ezrp.io/functional-specs/",
  },
  {
    slug: "technical-specifications",
    topic: "Technical Specifications",
    parent: "governance",
    categories: ["Process", "Technology"],
    definition:
      "How the functional requirement will be built — objects, data, interfaces, error handling and operational behaviour — and usually the only build docs that survive.",
    workflow: null,
    sourceUrl: null,
  },
  {
    slug: "sod-and-rbac",
    topic: "SoD and RBAC",
    parent: "governance",
    categories: ["Process", "Technology"],
    definition:
      "How an ERP stops one person completing a whole risky transaction alone; the conflict design is business analysis, not just technical configuration.",
    workflow: null,
    sourceUrl: null,
  },

  // ----------------------------------------------------------- integration
  {
    slug: "development-standards",
    topic: "Development Standards",
    parent: "integration",
    categories: ["Integration", "Technology"],
    definition:
      "The agreed way interfaces and extensions are named, built, secured, logged and reviewed, so every one can be supported.",
    workflow: null,
    sourceUrl: "https://ezrp.io/integration-dev-standard/",
  },
  {
    slug: "integration-catalogue",
    topic: "Integration Catalogue",
    parent: "integration",
    categories: ["Integration"],
    definition:
      "The list of every interface: what it carries, who owns each end, what depends on it and when its technology goes out of support.",
    workflow:
      "Discovery → Recording → Dependency Mapping → Ownership Assignment → Review → Vendor Dates → Retirement",
    sourceUrl: null,
  },
  {
    slug: "environment-and-deployment-management",
    topic: "Environment and Deployment Management",
    parent: "integration",
    categories: ["Integration", "Technology"],
    definition:
      "Keeping test copies close to production and moving changes through them in one direction, approved, recorded and able to be backed out.",
    workflow:
      "Environment Definition → Refresh → Change Promotion → Release Packaging → Deployment Approval → Deployment → Verification",
    sourceUrl: null,
  },

  // -------------------------------------------------------------- security
  {
    slug: "bcp",
    topic: "Business Continuity",
    parent: "security",
    categories: ["Process"],
    definition:
      "How the organisation keeps operating while a system, site or supplier is down, and how the backlog is entered and checked afterwards.",
    workflow:
      "Impact Analysis → Dependency Mapping → Strategy → Plan Documentation → Exercise → Return to Normal → Review",
    sourceUrl: "https://ezrp.io/bcp/",
  },
  {
    slug: "disaster-recovery",
    topic: "Disaster Recovery",
    parent: "security",
    categories: ["Process", "Technology"],
    definition:
      "Restoring systems and data after a failure, within an agreed time and to an agreed point, then proving the restored data is right.",
    workflow:
      "Impact Analysis → Objectives → Architecture → Runbooks → Testing → Reconciliation → Review",
    sourceUrl: "https://ezrp.io/dr/",
  },

  // ------------------------------------------------------------------ PMO
  {
    slug: "cutover-and-go-live",
    topic: "Cutover and Go Live",
    parent: "pmo",
    categories: ["Process", "Project Management"],
    definition:
      "The sequenced switch from old system to new, run against the clock to a go/no-go decision, then supported until the business runs normally on its own.",
    workflow:
      "Freeze and Extract → Confirm Configuration → Load and Reconcile → Enable Interfaces → Validate and Decide → Release → Hypercare and Stabilisation",
    sourceUrl: "https://ezrp.io/launch/",
  },
  {
    slug: "change-people-and-adoption",
    topic: "Change and Adoption",
    parent: "pmo",
    categories: ["Concept", "Process", "Project Management"],
    definition:
      "Not a module anyone ships — a consideration on every programme, and the delivery work that earns the benefits after go-live.",
    workflow: null,
    sourceUrl: null,
  },
  {
    slug: "erp-project-budgeting",
    topic: "ERP Project Budgeting",
    parent: "pmo",
    categories: ["Process", "Project Management"],
    definition:
      "Funding the whole programme, including the costs no vendor quotes: internal people, data, integration, change and the year after go-live.",
    workflow:
      "Scope Definition → Cost Modelling → Contingency → Business Case → Approval → Tracking → Benefit Realisation",
    sourceUrl: "https://ezrp.io/budget",
  },

  // -------------------------------------------------------- go live toolkit
  {
    slug: "cutover-checklist",
    topic: "Cutover Checklist",
    parent: "go-live-toolkit",
    categories: ["Process"],
    definition:
      "The cutover plan in executable form: every task, owner, duration, dependency and verification in the order it must happen.",
    workflow: null,
    sourceUrl: "https://ezrp.io/go-live-checklist/",
  },
  {
    slug: "functional-module-implementation",
    topic: "Functional Module Implementation",
    parent: "go-live-toolkit",
    categories: ["Process"],
    definition:
      "Taking one functional module from design through configuration and testing to a team that can run it.",
    workflow: null,
    sourceUrl: "https://ezrp.io/functional/",
  },

  // ---------------------------------------------------------------- atlas
  {
    slug: "ask-for-help",
    topic: "Ask for Help",
    parent: "atlas",
    categories: ["Concept"],
    definition: null,
    workflow: null,
    sourceUrl: "https://ezrp.io/ask-for-help/",
  },
  {
    slug: "be-a-hero",
    topic: "Be a Hero",
    parent: "atlas",
    categories: ["Concept"],
    definition: null,
    workflow: null,
    sourceUrl: "https://ezrp.io/hero/",
  },
  {
    slug: "change-is-the-word",
    topic: "Change is the word",
    parent: "atlas",
    categories: ["Concept"],
    definition: null,
    workflow: null,
    sourceUrl: "https://ezrp.io/change/",
  },
  {
    slug: "ditch-the-dirty-talk",
    topic: "Ditch the Dirty Talk",
    parent: "atlas",
    categories: ["Concept"],
    definition: null,
    workflow: null,
    sourceUrl: "https://ezrp.io/dirtytalk/",
  },
  {
    slug: "empower-people",
    topic: "Empower People",
    parent: "atlas",
    categories: ["Concept"],
    definition: null,
    workflow: null,
    sourceUrl: null,
  },

  // --------------------------------------------------------------- guides
  {
    slug: "erp-health-check",
    topic: "ERP Health Check",
    parent: "guides",
    categories: ["Process"],
    definition:
      "A measured look at how well the current ERP estate supports the work, ending in costed options to fix, upgrade or replace.",
    workflow:
      "Scope → Functional Assessment → Data Assessment → Technical Assessment → Cost and Support → Risk and Controls → Findings",
    sourceUrl:
      "https://ezrp.io/tldr-how-to-conduct-an-erp-system-health-check-a-comprehensive-guide/",
  },
  {
    slug: "digital-transformation-readiness-checklist",
    topic: "Digital Transformation Readiness Checklist",
    parent: "guides",
    categories: ["Process"],
    definition:
      "A test, before committing, of whether sponsorship, people, data, governance and money are in place to deliver the programme.",
    workflow:
      "Sponsorship → Case and Scope → Capacity → Data → Governance → Funding → Decision to Start",
    sourceUrl: null,
  },
  {
    slug: "finding-the-one",
    topic: "Finding the One",
    parent: "guides",
    categories: ["Process"],
    definition:
      "Choosing an ERP product and an implementation partner against weighted requirements, scripted scenarios, independent references and whole-of-life cost.",
    workflow:
      "Requirements → Market Scan → Scripted Demonstrations → Reference Checks → Partner Assessment → Commercial Evaluation → Decision and Contract",
    sourceUrl: null,
  },

  // ------------------------------------------------ written for EZRP
  // Each of these fills a hole a real map or scope fell into: a stage of a
  // stream with no guide, a sub-module nothing described, or one of the five
  // steps. All are `source: authored` and cite published sources.
  {
    slug: "supplier-onboarding",
    topic: "Supplier Onboarding",
    parent: "procurement",
    categories: ["Process"],
    definition:
      "Checking who a supplier is, creating one verified record, and controlling every later change to it, above all the bank details.",
    workflow:
      "Supplier Request → Identity and Tax Checks → Risk and Insurance Checks → Bank Detail Verification → Approval and Release → Change Control → Review and Deactivation",
    sourceUrl: null,
  },
  {
    slug: "purchase-orders-and-receipting",
    topic: "Purchase Orders and Receipting",
    parent: "procurement",
    categories: ["Process"],
    definition:
      "Turning an approved need into an order, recording what arrived, and clearing what is left through returns, accruals and close.",
    workflow:
      "Requisition → Budget and Approval → Purchase Order Issue → Change Control → Goods and Service Receipt → Returns and Accruals → Order Close",
    sourceUrl: null,
  },
  {
    slug: "expense-management",
    topic: "Expense Management",
    parent: "accounts-payable",
    categories: ["Process"],
    definition:
      "How staff spend through claims and corporate cards is captured, coded for GST and FBT, approved, reconciled and repaid.",
    workflow:
      "Policy and Limits → Spend Capture → Coding and Tax Treatment → Policy Checks and Approval → Card Reconciliation → Reimbursement and Settlement → Tax and Ledger Posting",
    sourceUrl: null,
  },
  {
    slug: "e-invoicing",
    topic: "E-invoicing",
    parent: "accounts-payable",
    categories: ["Process", "Technology", "Local-AU"],
    definition:
      "Exchanging invoices as structured data between supplier and buyer software over the Peppol network.",
    workflow:
      "Registration → Supplier Sends → Access Point Validation → Load into the ERP → Business Checks → Matching and Approval → Posting and Payment",
    sourceUrl: null,
  },
  {
    slug: "financial-close",
    topic: "Financial Close",
    parent: "general-ledger",
    categories: ["Process"],
    definition:
      "Closing a month or year: cut-off, sub-ledger close, accruals, reconciliations, review, reporting and locking the period.",
    workflow:
      "Calendar and Task List → Cut-off → Sub-ledger Close → Accruals and Prepayments → Reconciliations → Review and Late Journals → Report and Lock",
    sourceUrl: null,
  },
  {
    slug: "consolidation-and-intercompany",
    topic: "Consolidation and Intercompany",
    parent: "general-ledger",
    categories: ["Process"],
    definition:
      "Agreeing what group entities traded with each other, then combining, translating and eliminating to report the group as one business.",
    workflow:
      "Agree the Trade → Post Both Sides → Match and Settle → Collect Entity Results → Map and Align → Translate → Eliminate",
    sourceUrl: null,
  },
  {
    slug: "gst-and-bas",
    topic: "GST and BAS",
    parent: "general-ledger",
    categories: ["Process", "Local-AU"],
    definition:
      "Coding GST on each transaction, proving it to the ledger, and lodging the business activity statement with the ATO.",
    workflow:
      "Set the Codes → Code the Transaction → Check the Evidence → Review Exceptions → Reconcile → Approve, Lodge and Pay",
    sourceUrl: null,
  },
  {
    slug: "budgeting-and-forecasting",
    topic: "Budgeting and Forecasting",
    parent: "financial-accounting",
    categories: ["Component", "Process"],
    definition:
      "Setting targets and drivers, building and approving the budget, loading it to the ledger, controlling commitments and updating the outlook through the year.",
    workflow:
      "Set Targets and Drivers → Build the Budget → Review and Approve → Load to the Ledger → Control Commitments → Report Variances → Reforecast",
    sourceUrl: null,
  },
  {
    slug: "lease-accounting",
    topic: "Lease Accounting",
    parent: "asset-management",
    categories: ["Process"],
    definition:
      "Finding leases in contracts, recognising the asset and liability, and keeping both right through payments, rent reviews, changes and disclosure.",
    workflow:
      "Identify the Lease → Capture the Data → Set the Term and Rate → Measure and Recognise → Post Each Period → Remeasure or Modify → Reconcile and Disclose",
    sourceUrl: null,
  },
  {
    slug: "revenue-recognition",
    topic: "Revenue Recognition",
    parent: "accounts-receivable",
    categories: ["Process"],
    definition:
      "Deciding how much revenue to book and when, from what a contract promises and what has been delivered, separately from billing.",
    workflow:
      "Identify the Contract → Identify Performance Obligations → Determine the Transaction Price → Allocate the Price → Recognise Revenue → Process Contract Changes → Reconcile and Report",
    sourceUrl: null,
  },
  {
    slug: "maintenance-scheduling",
    topic: "Maintenance and Work Management",
    parent: "enterprise-asset-management",
    categories: ["Component", "Process"],
    definition:
      "Turning faults, inspections and due dates into planned, safe, costed work orders, and recording what was done against the asset.",
    workflow:
      "Set Hierarchy and Criticality → Raise and Screen Requests → Plan the Job → Kit Parts and Schedule → Permit and Isolate → Execute the Work → Close Out and Settle",
    sourceUrl: null,
  },
  {
    slug: "portfolio-and-investment",
    topic: "Portfolio and Investment Planning",
    parent: "project-management",
    categories: ["Component", "Process", "Project Management"],
    definition:
      "Deciding which ideas get money and people, in what order, releasing funds by gate, and stopping or re-ranking work as things change.",
    workflow:
      "Capture and Screen Ideas → Build the Business Case → Score and Prioritise → Set Funding Envelopes → Release Funds by Gate → Report and Re-prioritise → Hand Off Benefits",
    sourceUrl: null,
  },
  {
    slug: "master-data-management",
    topic: "Master Data and Governance",
    parent: "data-services",
    categories: ["Component", "Process"],
    definition:
      "Owning, creating, checking and retiring the shared records every transaction uses: suppliers, customers, items, assets, employees, accounts and projects.",
    workflow:
      "Set the Standard → Raise the Request → Check for Duplicates → Complete and Validate → Approve → Publish → Review and Retire",
    sourceUrl: null,
  },
  {
    slug: "middleware",
    topic: "Middleware and Interface Monitoring",
    parent: "integration",
    categories: ["Component", "Technology"],
    definition:
      "The platform that moves, translates and retries messages between the ERP and other systems, and shows which ones failed and who has to fix them.",
    workflow:
      "Decide What Goes Through It → Choose the Pattern → Agree the Message → Make It Safe to Repeat → Handle Failure → Watch and Reconcile → Change and Retire",
    sourceUrl: null,
  },
  {
    slug: "process-mapping",
    topic: "Current-State Process Mapping",
    parent: "pmo",
    categories: ["Process", "Project Management"],
    definition:
      "Recording how work happens today, by role, with its exceptions, waits, volumes and workarounds, so the new system is scoped against what people really do.",
    workflow:
      "Choose Processes → Prepare Sources → Interview and Observe → Run Workshop → Draw Map → Validate and Close Gaps → Turn into Scope",
    sourceUrl: null,
  },
  {
    slug: "fit-to-standard",
    topic: "Requirements and Fit-to-Standard",
    parent: "pmo",
    categories: ["Process", "Project Management"],
    definition:
      "Testing the business against the product's standard processes, then deciding for each gap whether to change the process, extend, buy or go without.",
    workflow:
      "Bring the Map → Set Principles → Run Workshops → Classify Fit → Decide Gaps → Prioritise → Sign Off and Baseline",
    sourceUrl: null,
  },
  {
    slug: "testing",
    topic: "ERP Testing",
    parent: "pmo",
    categories: ["Process", "Project Management"],
    definition:
      "Proving that the configured system, its data, interfaces, roles and people can run the business before go-live, and again after every change.",
    workflow:
      "Set Strategy → Trace Scope to Tests → Unit and Functional Test → Integration and End-to-End Test → Performance and Security Test → User Acceptance Test → Mock Cutover and Sign-Off",
    sourceUrl: null,
  },
  {
    slug: "change-impact-and-training",
    topic: "Change Impact and Training",
    parent: "pmo",
    categories: ["Process", "Project Management"],
    definition:
      "Working out, role by role, what each person will do differently, then making sure they can do it before the old way is switched off.",
    workflow:
      "List the Impacts → Rate Severity → Build the Matrix → Prepare Super Users → Train and Assess → Release Access → Support and Reinforce",
    sourceUrl: null,
  },
  {
    slug: "benefits-realisation",
    topic: "Benefits Realisation",
    parent: "pmo",
    categories: ["Process", "Project Management"],
    definition:
      "Turning a promised improvement into a measured one, with a baseline, a target, a date and an operational owner who answers for it after the project closes.",
    workflow:
      "Start From the Pain → Write the Benefit → Name One Owner → Take the Baseline → Set Target and Date → Hand Over → Measure and Act",
    sourceUrl: null,
  },
  {
    slug: "contract-management",
    topic: "Contract Management",
    parent: "procurement",
    categories: ["Process"],
    definition:
      "Running a supplier contract after signature: tracking dates, spend and performance, controlling variations, and closing it properly.",
    workflow:
      "Contract Registration → Obligation Scheduling → Performance Review → Spend Tracking → Variation Control → Option or Exit Decision → Contract Close",
    sourceUrl: null,
  },
  {
    slug: "contingent-workforce",
    topic: "Contingent Workforce",
    parent: "human-capital-management",
    categories: ["Process"],
    definition:
      "Engaging, checking, paying and exiting contractors, labour hire workers and agency staff who are not on your payroll.",
    workflow:
      "Need and Route → Status Assessment → Provider and Licence Check → Engagement Approval → Onboarding and Access → Time Approval and Invoice → Extension or Exit",
    sourceUrl: null,
  },
  {
    slug: "warehouse-management",
    topic: "Warehouse Management",
    parent: "supply-chain-management",
    categories: ["Process"],
    definition:
      "Controlling where stock is put, how it is picked and packed, and how bin records stay true from dock to dispatch.",
    workflow:
      "Expected Arrivals → Goods Receiving → Putaway → Replenishment → Order Picking → Packing and Dispatch → Cycle Counting",
    sourceUrl: null,
  },
  {
    slug: "returns-and-credits",
    topic: "Returns and Credits",
    parent: "supply-chain-management",
    categories: ["Process"],
    definition:
      "Taking goods back from customers and sending them to suppliers, with the right decision, credit and tax record.",
    workflow:
      "Return Request → Authorisation → Receipt → Inspection → Disposition → Customer Settlement → Supplier Claim",
    sourceUrl: null,
  },
  {
    slug: "pricing-and-rebates",
    topic: "Pricing and Rebates",
    parent: "customer-relationship-management",
    categories: ["Process"],
    definition:
      "Setting the price each customer pays, approving exceptions to it, and tracking the rebates owed to customers and claimed from suppliers.",
    workflow:
      "Price List Set → Agreements and Promotions → Order Priced → Exception Approved → Price Change Handled → Rebate Accrued → Claim Checked and Settled",
    sourceUrl: null,
  },
  {
    slug: "health-and-safety",
    topic: "Health and Safety",
    parent: "human-capital-management",
    categories: ["Process"],
    definition:
      "Reporting hazards and incidents, clearing people and jobs to go ahead, fixing the cause, and passing injuries on to claims and payroll.",
    workflow:
      "Hazard or Incident Reported → Triage and Notification → Investigation and Risk Assessment → Corrective Actions → Work and People Cleared → Claim and Pay → Verify and Review",
    sourceUrl: null,
  },
  {
    slug: "hypercare-and-support",
    topic: "Hypercare and Support",
    parent: "pmo",
    categories: ["Process", "Project Management"],
    definition:
      "The weeks of extra help after go-live, run to exit criteria, and the handover to a standing team that owns tickets, fixes and vendor releases.",
    workflow:
      "Measure Normal → Stand Up Command Centre → Triage Tickets → Watch First Cycles → Transfer Knowledge → Test Exit and Hand Over → Take First Release",
    sourceUrl: null,
  },
  {
    slug: "legacy-decommissioning",
    topic: "Legacy Decommissioning",
    parent: "pmo",
    categories: ["Process", "Project Management"],
    definition:
      "Turning the old system off for good: keep the records you must, prove you can read them, end the contracts and destroy the rest.",
    workflow:
      "Name Owner and Date → List What Is There → Decide What Is Kept → Close Open Items → Cut Connections → Prove the Archive → Switch Off and Dispose",
    sourceUrl: null,
  },
];

/** Walk `raw` to the top-level module a topic belongs to. */
const rootModuleOf = (slug: string): string => {
  let current = slug;
  for (let hops = 0; hops < 10; hops += 1) {
    const node = raw.find((r) => r.slug === current);
    if (!node?.parent) return current;
    current = node.parent;
  }
  return current;
};

export const domainOf = (slug: string): BusinessDomain | null =>
  bandByModule[rootModuleOf(slug)] ?? null;

/** Nearest sub-module at or above this topic. */
const subModuleOf = (slug: string): string | null => {
  let current: string | null = slug;
  for (let hops = 0; hops < 10 && current; hops += 1) {
    if (subModuleBySlug.has(current)) return current;
    const named = subModuleByTopic[current];
    if (named) return named;
    current = raw.find((r) => r.slug === current)?.parent ?? null;
  }
  return null;
};

/** Level is derived, never restated: a slug that is a module, sub-module or
 * stream says so by being one. Editorial collections are not model nodes. */
const levelOf = (slug: string): Level | null => {
  if (bandByModule[slug]) return "Module";
  if (subModuleBySlug.has(slug)) return "Sub-module";
  const stream = streamBySlug.get(slug);
  if (stream) return stream.parent === null ? "Value stream" : "Sub-stream";
  return bandByModule[rootModuleOf(slug)] ? "Process" : null;
};

export const guides: Guide[] = raw.map((g) => {
  const root = rootModuleOf(g.slug);
  const module = bandByModule[root] ? root : null;
  const streamSlugs = streamsBySlug[g.slug] ?? [];
  const primary = streamSlugs[0];
  return {
    ...g,
    level: levelOf(g.slug),
    module,
    subModule: subModuleOf(g.slug),
    streams: streamSlugs,
    considerations: considerationsBySlug[g.slug] ?? [],
    scope: scopeBySlug[g.slug] ?? (module ? (["Global"] as Scope[]) : []),
    // Empty means the obligation does not vary between states — which for a
    // Local-AU topic is a statement, not a gap.
    jurisdictions: jurisdictionsBySlug[g.slug] ?? [],
    valueStream: primary ? (streamBySlug.get(primary)?.name ?? null) : null,
    domain: domainOf(g.slug),
    workflow: g.workflow
      ? g.workflow
          .split("→")
          .map((step) => step.trim())
          .filter((step) => step.length > 0 && !/no article found/i.test(step))
      : [],
  };
});

export const guideBySlug = new Map(guides.map((g) => [g.slug, g]));

export const pillars = guides.filter((g) => g.parent === null);

export function childrenOf(slug: string): Guide[] {
  return guides.filter((g) => g.parent === slug);
}

export function ancestorsOf(slug: string): Guide[] {
  const chain: Guide[] = [];
  let current = guideBySlug.get(slug)?.parent ?? null;
  while (current) {
    const node = guideBySlug.get(current);
    if (!node) break;
    chain.unshift(node);
    current = node.parent;
  }
  return chain;
}

export function pillarOf(slug: string): Guide | undefined {
  const chain = ancestorsOf(slug);
  return chain[0] ?? guideBySlug.get(slug);
}

export const allBusinessDomains: BusinessDomain[] = allBands;

/** L1 stream display names, in band order. */
export const allValueStreams: ValueStream[] = allBands.flatMap((band) =>
  streamsInBand(band).map((stream) => stream.name),
);

export const streamsInDomain = (domain: BusinessDomain): ValueStream[] =>
  streamsInBand(domain).map((stream) => stream.name);

/** True when any stream the guide sits on is this one, or is part of it. */
export const sitsOnStream = (guide: Guide, name: ValueStream): boolean =>
  guide.streams.some((slug) => {
    const stream = streamBySlug.get(slug);
    const root = stream?.parent ? streamBySlug.get(stream.parent) : stream;
    return stream?.name === name || root?.name === name;
  });

export const guidesInStream = (stream: ValueStream) =>
  guides.filter((g) => sitsOnStream(g, stream));

/** Considerations a topic raises, including every topic beneath it. */
export const considerationsOf = (slug: string): Consideration[] => {
  const seen = new Set<Consideration>();
  const walk = (s: string) => {
    (considerationsBySlug[s] ?? []).forEach((c) => seen.add(c));
    guides.filter((g) => g.parent === s).forEach((child) => walk(child.slug));
  };
  walk(slug);
  return Array.from(seen);
};

export const allCategories = Array.from(new Set(guides.flatMap((g) => g.categories))).sort();
