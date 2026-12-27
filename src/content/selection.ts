/**
 * What the selection pack starts with before the buyer changes anything:
 * Australian must-haves, the criteria to weight, and the questions for
 * references and ten-year cost. It follows the method in the article
 * finding-the-one.md. Nothing here names, ranks or scores a supplier.
 *
 * Each must-have cites a source already used by a Library article, so check
 * both together when an obligation changes.
 */

export type MustHave = {
  id: string;
  area: "Payroll and people" | "Payments" | "Tax and invoicing" | "Records and privacy";
  text: string;
  /**
   * Pre-selected when the project's modules, value streams, maps or scope
   * lines match. Absent: applies to every ERP.
   */
  when?: RegExp;
  /** How the buyer can tell it is met. Our wording: tests to run, not extra obligations. */
  accept: string[];
  source: { label: string; url: string };
};

const PAYROLL = /payroll|\bpay run|\bhcm\b|human|hire.to.retire|employee|timesheet|rostering/i;
const PAYMENTS = /payable|payment|payroll|cash|treasury|procure.to.pay|expense|\bABA\b/i;
const TAX =
  /payable|receivable|billing|invoic|ledger|record.to.report|tax|GST|procure.to.pay|order.to.cash/i;
const PAYABLES = /payable|supplier|vendor|procure|purchas/i;
const SELLING = /receivable|billing|order.to.cash|invoice.to.cash|customer|sales/i;

const ATO = "https://www.ato.gov.au";
const FWO_RECORDS = {
  label: "Fair Work Ombudsman: record-keeping and pay slips",
  url: "https://www.fairwork.gov.au/tools-and-resources/fact-sheets/rights-and-obligations/record-keeping-pay-slips",
};

export const MUST_HAVES: MustHave[] = [
  {
    id: "stp",
    area: "Payroll and people",
    when: PAYROLL,
    text: "Report each pay to the ATO through Single Touch Payroll on or before pay day, including year-to-date qualifying earnings and super liability.",
    accept: [
      "A pay run can't be marked complete until its pay event has been lodged or someone has recorded why not.",
      "The pay event carries year-to-date qualifying earnings and super liability for each employee paid.",
      "A rejected or part-accepted event shows the employees affected and the reason, and can be corrected and sent again.",
      "Payroll can show the ATO's receipt for any past pay.",
    ],
    source: {
      label: "ATO: Single Touch Payroll reporting under Payday Super",
      url: `${ATO}/businesses-and-organisations/super-for-employers/paying-super-on-payday/single-touch-payroll-reporting-under-payday-super`,
    },
  },
  {
    id: "payday-super",
    area: "Payroll and people",
    when: PAYROLL,
    text: "Pay super so it reaches the employee's fund within 7 business days of each payday, and track rejected contributions against the same deadline.",
    accept: [
      "Each contribution shows its payday, its due date and the date the fund received it.",
      "A contribution that has not been confirmed as received is flagged before its due date, to a named role.",
      "A rejected contribution returns to payroll with the reason, and keeps its original due date.",
      "A report lists every contribution for a pay with its status.",
    ],
    source: {
      label: "ATO: payment deadlines for Payday Super",
      url: `${ATO}/businesses-and-organisations/super-for-employers/paying-super-on-payday/payment-deadlines-for-payday-super`,
    },
  },
  {
    id: "awards",
    area: "Payroll and people",
    when: PAYROLL,
    text: "Calculate pay from time records under the awards and enterprise agreements that apply, with dated rate and rule changes.",
    accept: [
      "Pay is calculated from approved time records with no figures worked out outside the system.",
      "Each rule and rate has a start date, and a past pay recalculates on the rules of its own date.",
      "A payslip line can be traced to the time record and the rule that produced it.",
      "Our own worked examples, including overtime, produce the expected pay.",
    ],
    source: FWO_RECORDS,
  },
  {
    id: "time-records",
    area: "Payroll and people",
    when: PAYROLL,
    text: "Keep employee time and pay records for seven years, readable and available to a Fair Work Inspector.",
    accept: [
      "Time and pay records for any employee, past or present, can be found and read for seven years.",
      "Records can be exported in a readable form for an inspector.",
      "A change to a record keeps the original, who changed it and when.",
    ],
    source: FWO_RECORDS,
  },
  {
    id: "long-service",
    area: "Payroll and people",
    when: PAYROLL,
    text: "Accrue long service leave under the law of the state or territory that applies to each employee, including any portable scheme.",
    accept: [
      "Each employee's accrual follows the state or territory recorded for them.",
      "A move between jurisdictions, or unpaid leave, is handled without a manual balance adjustment.",
      "A portable scheme can be recorded, with the figures its return needs.",
      "The balance can be shown with the service and rule behind it.",
    ],
    source: {
      label: "Fair Work Ombudsman: long service leave",
      url: "https://www.fairwork.gov.au/tools-and-resources/fact-sheets/minimum-workplace-entitlements/long-service-leave",
    },
  },
  {
    id: "payroll-tax",
    area: "Payroll and people",
    when: PAYROLL,
    text: "Report payroll tax wages by state and territory, including grouped employers.",
    accept: [
      "Wages are reported by state and territory for any chosen period.",
      "Grouped employers can be reported separately and together.",
      "Each figure on the report opens to the employees and pay items behind it.",
      "Whether a pay item counts as wages can be set for each jurisdiction.",
    ],
    source: {
      label: "Australian revenue offices: harmonised payroll tax",
      url: "https://payrolltax.gov.au/node/4",
    },
  },
  {
    id: "workers-comp",
    area: "Payroll and people",
    when: PAYROLL,
    text: "Produce the wage figures for each jurisdiction's workers compensation declaration, using that scheme's definition of wages.",
    accept: [
      "Wages can be reported for each jurisdiction and policy period.",
      "Each pay item can be included or left out under that scheme's definition of wages.",
      "The report reconciles to payroll for the same period, with differences listed.",
    ],
    source: {
      label: "Safe Work Australia: comparison of workers' compensation premiums",
      url: "https://www.safeworkaustralia.gov.au/book/comparison-workers-compensation-arrangements-australia-and-new-zealand-2025-30th-edition/chapter-8-scheme-administrative-and-funding-arrangements/premiums",
    },
  },
  {
    id: "aba",
    area: "Payments",
    when: PAYMENTS,
    text: "Produce bank payment files in the ABA (Direct Entry) format our bank accepts, with no manual editing of the file.",
    accept: [
      "A file made by the system is accepted by our bank's own test with no edits.",
      "The file goes to the bank without being saved where someone could open or change it.",
      "The file total matches the approved payment run, and a mismatch stops it being sent.",
      "The system records who approved and who released each file.",
    ],
    source: {
      label: "NAB: Direct Entry file specification",
      url: "https://www.nab.com.au/content/dam/nab/documents/guides/banking/nab-connect-australian-direct-entry-payments-and-dishonour-report.pdf",
    },
  },
  {
    id: "new-rails",
    area: "Payments",
    when: PAYMENTS,
    text: "Show a supported path from ABA files to newer payment formats, as the industry intends to move away from the BECS system over time.",
    accept: [
      "The supplier shows which newer payment formats are live with Australian customers today, and which are only planned.",
      "Moving a payment type from ABA to a newer format is described, with who does the work and any extra cost.",
      "Both ways of paying can run side by side during the change.",
    ],
    source: {
      label: "Reserve Bank of Australia: decommissioning of BECS",
      url: "https://www.rba.gov.au/payments-and-infrastructure/new-payments-platform/bulk-electronic-clearing-system/decommissioning-of-the-becs-rba-risk-assessment-03-2026/pdf/becs-decommissioning-risk-assessment-03-2026.pdf",
    },
  },
  {
    id: "bank-changes",
    area: "Payments",
    when: PAYMENTS,
    text: "Hold a change to a supplier's or employee's bank details until a second person has verified it, and keep the evidence.",
    accept: [
      "A new or changed bank account can't be paid until a second person has verified it.",
      "The person who entered the change can't be the one who verifies it.",
      "How it was verified, by whom and when is kept with the account.",
      "A report lists every change to bank details for a chosen period.",
    ],
    source: {
      label: "Australian Cyber Security Centre: business email compromise",
      url: "https://www.cyber.gov.au/resources-business-and-government/maintaining-devices-and-systems/system-hardening-and-administration/email-hardening/protecting-against-business-email-compromise",
    },
  },
  {
    id: "gst-bas",
    area: "Tax and invoicing",
    when: TAX,
    text: "Separate taxable, GST-free, input taxed and out-of-scope transactions, and reconcile the activity statement figures to the ledger.",
    accept: [
      "Every transaction line carries a tax code that separates taxable, GST-free, input taxed and out-of-scope.",
      "Each activity statement figure opens to the transactions behind it.",
      "The figures reconcile to the GST accounts in the ledger, with any difference shown.",
      "A change to a period already reported is flagged and appears in a later one.",
    ],
    source: {
      label: "ATO: Simpler BAS GST bookkeeping guide",
      url: `${ATO}/businesses-and-organisations/preparing-lodging-and-paying/business-activity-statements-bas/goods-and-services-tax-gst/simpler-bas-gst-bookkeeping-guide`,
    },
  },
  {
    id: "tax-invoices",
    area: "Tax and invoicing",
    when: SELLING,
    text: "Issue tax invoices and adjustment notes that carry everything the ATO requires.",
    accept: [
      "A tax invoice can't be issued with an item the ATO requires missing.",
      "An adjustment note refers to the invoice it changes.",
      "Copies can be found by customer, number or date, exactly as issued.",
    ],
    source: {
      label: "ATO: what your tax invoice needs to include",
      url: `${ATO}/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/tax-invoices/what-your-invoice-needs-to-include`,
    },
  },
  {
    id: "no-abn",
    area: "Tax and invoicing",
    when: PAYABLES,
    text: "Withhold from a supplier payment when no ABN is quoted and the rules require it, and report what was withheld.",
    accept: [
      "A supplier payment with no ABN on record is stopped for a decision before it is paid.",
      "Where withholding applies, the amount is worked out, posted and shown on the payment.",
      "A reason for not withholding can be recorded with its evidence.",
      "A report lists amounts withheld for a chosen period.",
    ],
    source: {
      label: "ATO: withholding if ABN is not provided",
      url: `${ATO}/businesses-and-organisations/hiring-and-paying-your-workers/payg-withholding/payments-you-need-to-withhold-from/withholding-from-suppliers/withholding-if-abn-not-provided`,
    },
  },
  {
    id: "tpar",
    area: "Tax and invoicing",
    when: PAYABLES,
    text: "Produce the taxable payments annual report for contractor payments, where we are required to lodge one.",
    accept: [
      "Payments to contractors in scope are identified by supplier or by line, not by hand at year end.",
      "The report can be checked and corrected before it is lodged.",
      "Each contractor's total opens to the payments behind it.",
    ],
    source: {
      label: "ATO: work out if you need to lodge a TPAR",
      url: `${ATO}/Business/Reports-and-returns/Taxable-payments-annual-report/Work-out-if-you-need-to-lodge-a-TPAR/`,
    },
  },
  {
    id: "peppol",
    area: "Tax and invoicing",
    when: TAX,
    text: "Receive and send Peppol e-invoices to the Australian and New Zealand specification.",
    accept: [
      "An e-invoice received through Peppol creates a supplier invoice without retyping.",
      "Invoices can be sent to a customer registered on Peppol from the normal billing process.",
      "A rejected or undelivered e-invoice is flagged to a named role with the reason.",
      "The supplier names the access point used and what it costs.",
    ],
    source: {
      label: "ATO: about Peppol eInvoicing",
      url: `${ATO}/businesses-and-organisations/einvoicing/about-peppol`,
    },
  },
  {
    id: "payment-times",
    area: "Tax and invoicing",
    when: PAYABLES,
    text: "Report supplier payment times for the Payment Times Reporting Scheme, if we meet its threshold.",
    accept: [
      "The figures the scheme asks for can be produced for a reporting period without a separate spreadsheet.",
      "Small business suppliers can be identified and the list refreshed.",
      "Each figure opens to the invoices and payments behind it.",
    ],
    source: {
      label: "Treasury: Payment Times Reporting Scheme",
      url: "https://treasury.gov.au/small-business/PTRS",
    },
  },
  {
    id: "privacy",
    area: "Records and privacy",
    text: "Protect personal information as the Australian Privacy Principles require: access removed on move or exit, and audit logs of access and changes.",
    accept: [
      "Access is removed when a person's move or exit takes effect, with no separate request.",
      "Access to personal information, and each change to it, is logged with who and when.",
      "Access is given by role, and a report shows who can see payroll and bank details.",
      "Logs can't be edited by the people they record.",
    ],
    source: {
      label: "OAIC: guide to securing personal information",
      url: "https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/handling-personal-information/guide-to-securing-personal-information",
    },
  },
  {
    id: "tax-records",
    area: "Records and privacy",
    text: "Keep tax records for at least five years, and company financial records for seven, readable through upgrades and after we leave the product.",
    accept: [
      "Records can be read and exported for the whole period we have to keep them.",
      "An upgrade does not change or drop past records.",
      "At exit, all records are returned in a documented format we can read without the product.",
    ],
    source: {
      label: "ATO: record-keeping rules for business",
      url: `${ATO}/businesses-and-organisations/preparing-lodging-and-paying/record-keeping-for-business/overview-of-record-keeping-rules-for-business`,
    },
  },
];

export type Criterion = { id: string; name: string; what: string };

export const CRITERIA: Criterion[] = [
  {
    id: "fit",
    name: "Fit to requirements",
    what: "Weighted response to the requirements register: standard, configured, built or not offered.",
  },
  {
    id: "demos",
    name: "Scripted demonstrations",
    what: "How the product handled our own scenarios, including the awkward ones.",
  },
  {
    id: "partner",
    name: "Implementation partner and people",
    what: "The named individuals proposed, their availability and their record on comparable work.",
  },
  {
    id: "references",
    name: "References",
    what: "What organisations of similar size and sector say, including ones we found ourselves.",
  },
  {
    id: "cost",
    name: "Ten-year total cost",
    what: "Licence or subscription, implementation, our own effort, support, upgrades and exit.",
  },
  {
    id: "support",
    name: "Support and exit",
    what: "Who supports it after go-live, and how we get our data out.",
  },
];

/**
 * An example split, shown greyed until the buyer sets their own. It is ours and
 * not a published standard, so the page says so and files print "To be set".
 */
export const EXAMPLE_WEIGHTS: Record<string, number> = {
  fit: 30,
  demos: 20,
  partner: 15,
  references: 10,
  cost: 20,
  support: 5,
};

export const REFERENCE_QUESTIONS = [
  "What went wrong, and what would you do differently?",
  "What do finance and payroll still do in a spreadsheet?",
  "Were the people who pitched the people who turned up?",
  "How far did the final cost and date move from what was signed, and why?",
  "Which requirements turned out to need development or another product?",
  "Who do you call when it breaks, and how long does a fix take?",
  "What did the last upgrade cost you in effort?",
  "Would you choose this product and this partner again?",
];

export type CostLine = { name: string; ask: string };

export const COST_LINES: CostLine[] = [
  {
    name: "Licence or subscription",
    ask: "What is each year's price for ten years, what increases are allowed, and what counts as a user?",
  },
  {
    name: "Implementation services",
    ask: "What is fixed price, what is time and materials, and what is assumed about us?",
  },
  {
    name: "Extra environments, storage and users",
    ask: "What is priced separately from the headline figure?",
  },
  {
    name: "Extensions and other products",
    ask: "Which requirements need another product or a build, and what does each cost to run?",
  },
  { name: "Integrations", ask: "Who builds each one, who maintains it, and what does it cost?" },
  {
    name: "Data migration",
    ask: "What history is moved, who cleanses it, and how many trial loads?",
  },
  {
    name: "Our own people and backfill",
    ask: "Which of our people are assumed, for how many hours, in which months?",
  },
  {
    name: "Support after go-live",
    ask: "Who provides it, at what service levels, and at what price?",
  },
  {
    name: "Upgrades and testing",
    ask: "How often are updates forced, and what testing falls to us?",
  },
  { name: "Exit", ask: "How do we get all our data out, in what format, and at what cost?" },
];

/** A fact suppliers or the panel need that maps rarely hold. */
export type PackFact = {
  id: string;
  /** Short label, as printed in the request for proposal. */
  label: string;
  ask: string;
  /** Greyed in the empty box, to show the kind of answer wanted. Never saved. */
  eg: string;
  /** Only asked when the project touches this. */
  when?: RegExp;
  /** Printed in the request for proposal. False: for the panel only. */
  toSuppliers: boolean;
};

export const PACK_FACTS: PackFact[] = [
  {
    id: "why",
    label: "Why we are changing",
    ask: "Why is the organisation replacing its system now?",
    eg: "For example: support for the current system ends in 2028",
    toSuppliers: true,
  },
  {
    id: "entities",
    label: "Entities",
    ask: "How many legal entities and ABNs are there, and do any operate outside Australia?",
    eg: "For example: 3 companies, 3 ABNs, all in Australia",
    toSuppliers: true,
  },
  {
    id: "users",
    label: "Users",
    ask: "How many people will use the system, and in which roles?",
    eg: "For example: 40 finance, 12 purchasing, 250 approvers",
    toSuppliers: true,
  },
  {
    id: "volumes",
    label: "Volumes",
    ask: "What are the monthly volumes, such as invoices, payments, orders and people paid?",
    eg: "For example: 2,000 supplier invoices and 600 people paid",
    toSuppliers: true,
  },
  {
    id: "states",
    label: "Where people work",
    ask: "In which states and territories do employees work?",
    when: PAYROLL,
    eg: "For example: Victoria and New South Wales",
    toSuppliers: true,
  },
  {
    id: "awards",
    label: "Awards and agreements",
    ask: "Which awards and enterprise agreements apply?",
    when: PAYROLL,
    eg: "For example: the enterprise agreement and one modern award",
    toSuppliers: true,
  },
  {
    id: "bank",
    label: "Bank",
    ask: "Which bank is used, and how do payment files reach it?",
    when: PAYMENTS,
    eg: "For example: one bank, ABA file uploaded by hand",
    toSuppliers: true,
  },
  {
    id: "history",
    label: "Data to move",
    ask: "How many years of history must move, and from which systems?",
    eg: "For example: 2 years of transactions and all open items",
    toSuppliers: true,
  },
  {
    id: "hosting",
    label: "Hosting and security",
    ask: "Are there rules on where data is held, or on security certification?",
    eg: "For example: data held in Australia, ISO 27001 certified",
    toSuppliers: true,
  },
  {
    id: "procurement",
    label: "Procurement rules",
    ask: "Which procurement rules apply, including any for public or government-owned entities?",
    eg: "For example: the state's procurement policy, or our own",
    toSuppliers: true,
  },
  {
    id: "questions-due",
    label: "Questions due",
    ask: "When must suppliers send their questions?",
    eg: "For example: 5 pm, Friday 12 March 2027",
    toSuppliers: true,
  },
  {
    id: "proposals-due",
    label: "Proposals due",
    ask: "When are proposals due?",
    eg: "For example: 2 pm, Thursday 1 April 2027",
    toSuppliers: true,
  },
  {
    id: "contact",
    label: "Contact",
    ask: "Who is the contact for suppliers?",
    eg: "For example: Procurement lead, tenders@example.com.au",
    toSuppliers: true,
  },
  {
    id: "panel",
    label: "Evaluation panel",
    ask: "Who is on the evaluation panel, and who approves the decision?",
    eg: "For example: CFO approves; finance, payroll and IT leads score",
    toSuppliers: false,
  },
];

/** What a buyer can send suppliers. Which one fits depends on how settled the need is. */
export type RfxKind = "rfi" | "rfp" | "rft" | "rfq";

export type Rfx = {
  id: RfxKind;
  name: string;
  /** File name part. */
  file: string;
  when: string;
  /** What a supplier sends back, in the wording this kind uses. */
  reply: string;
  replies: string;
};

export const RFX: Rfx[] = [
  {
    id: "rfi",
    name: "Request for information",
    file: "request-for-information",
    when: "Early on, to learn what the market offers and shape a shortlist. No scoring and no firm prices.",
    reply: "response",
    replies: "responses",
  },
  {
    id: "rfp",
    name: "Request for proposal",
    file: "request-for-proposal",
    when: "You know what you need and want suppliers to propose how. The usual choice for an ERP.",
    reply: "proposal",
    replies: "proposals",
  },
  {
    id: "rft",
    name: "Request for tender",
    file: "request-for-tender",
    when: "A formal tender with conditions and a draft contract, as many public bodies need.",
    reply: "tender",
    replies: "tenders",
  },
  {
    id: "rfq",
    name: "Request for quotation",
    file: "request-for-quotation",
    when: "The scope and requirements are settled and price is what is left to compare.",
    reply: "quotation",
    replies: "quotations",
  },
];

/** Asked in a request for information, where line-by-line answers come too early. */
export const RFI_QUESTIONS = [
  "Which product and edition would you suggest for this scope, and what does it not cover?",
  "Which of the processes listed usually need configuration, a build or another product?",
  "How does the product meet each Australian requirement listed, and what is left to the customer?",
  "Who implements and supports it in Australia, and how do you choose that partner?",
  "Which live customers of similar size and sector in Australia could we speak to later?",
  "How long does work like this usually take, and what do the customer's own people do?",
  "Where is data held, who can reach it, and which independent security certifications apply?",
  "What price range is typical, and what moves it up or down?",
  "What should we settle or clean up before we go to market?",
];
