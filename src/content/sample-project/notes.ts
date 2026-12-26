import type { Workbook } from "@/lib/import/workbook";

/**
 * The notes behind the sample project. Authored for EZRP: Northbank Water is
 * fictional, and so is everyone quoted here. Every step on the sample maps
 * cites one of these rows, so the trail from a sentence to a benefit is real.
 */

type Interview = { id: string; who: string; area: string; said: string; system: string };
type Agreed = { id: string; topic: string; said: string; who: string };

export const interviews: Interview[] = [
  // Paying suppliers
  {
    id: "inbox",
    who: "Accounts payable officer",
    area: "Supplier invoices",
    said: "Invoices come in by email as PDFs. They land in the shared inbox and get read overnight.",
    system: "Shared inbox",
  },
  {
    id: "scan",
    who: "Accounts payable officer",
    area: "Supplier invoices",
    said: "I fix about one in five scans by hand. It gets the ABN wrong, or the invoice number.",
    system: "Invoice scanner",
  },
  {
    id: "bsb",
    who: "Accounts payable team leader",
    area: "Supplier invoices",
    said: "The bank portal tells me the BSB is real. It doesn't tell me the account belongs to that supplier.",
    system: "Bank portal",
  },
  {
    id: "code",
    who: "Budget holder, field operations",
    area: "Approvals",
    said: "I get a link by email and pick a cost centre. If I'm out on site, it waits.",
    system: "Email",
  },
  {
    id: "chase",
    who: "Accounts payable officer",
    area: "Approvals",
    said: "After four days I email again, then I ring. That's about an hour of my day.",
    system: "Email",
  },
  {
    id: "file",
    who: "Accounts payable team leader",
    area: "Payments",
    said: "The payment file sits on the shared drive until I upload it. Anyone in finance can open it.",
    system: "Shared drive",
  },
  {
    id: "paid",
    who: "Accounts payable team leader",
    area: "Payments",
    said: "The bank pays it the next business day, and we email the remittance.",
    system: "Bank portal",
  },
  {
    id: "unmatched",
    who: "Financial controller",
    area: "Payments",
    said: "Nobody has told me who matches the payment back to the bank statement.",
    system: "",
  },
  // Buying
  {
    id: "request",
    who: "Storeperson",
    area: "Purchase orders",
    said: "I put the request in a spreadsheet and email it to purchasing.",
    system: "Spreadsheet",
  },
  {
    id: "after",
    who: "Purchasing officer",
    area: "Purchase orders",
    said: "A lot of the time the job is done before I see the request, so I raise the order after.",
    system: "Ledgerline",
  },
  {
    id: "docket",
    who: "Storeperson",
    area: "Purchase orders",
    said: "I sign the delivery docket and put it in the tray. Nobody keys it until Friday.",
    system: "Paper",
  },
  {
    id: "match",
    who: "Accounts payable officer",
    area: "Purchase orders",
    said: "If the order, the docket and the invoice don't agree, I ring the storeperson.",
    system: "Ledgerline",
  },
  {
    id: "tolerance",
    who: "Purchasing officer",
    area: "Purchase orders",
    said: "There's an allowance for small price differences. I couldn't tell you what it is.",
    system: "",
  },
  // Closing the month
  {
    id: "cutoff",
    who: "Systems accountant",
    area: "Month end",
    said: "Cut-off is day one, but invoices for last month keep turning up until day four.",
    system: "Ledgerline",
  },
  {
    id: "accruals",
    who: "Systems accountant",
    area: "Month end",
    said: "I build the accruals in a spreadsheet from the open invoices list.",
    system: "Spreadsheet",
  },
  {
    id: "capital",
    who: "Project accountant",
    area: "Month end",
    said: "Capital jobs come to me as an email asking, is this an asset or a repair?",
    system: "Email",
  },
  {
    id: "bankrec",
    who: "Systems accountant",
    area: "Month end",
    said: "The bank reconciliation is two days of ticking lines.",
    system: "Spreadsheet",
  },
  {
    id: "pack",
    who: "Financial controller",
    area: "Month end",
    said: "The board pack goes out on day nine. I'd like day five.",
    system: "Spreadsheet",
  },
  // Paying the crews
  {
    id: "ute",
    who: "Field crew leader",
    area: "Timesheets",
    said: "The crew write their hours on a sheet in the ute. I photograph it on Thursday.",
    system: "Paper",
  },
  {
    id: "reply",
    who: "Field crew leader",
    area: "Timesheets",
    said: "I approve by replying to the email. Nobody checks the hours against the job.",
    system: "Email",
  },
  {
    id: "overtime",
    who: "Payroll officer",
    area: "Payroll",
    said: "I type the sheets in, then work out overtime and call-outs from the agreement myself.",
    system: "Payroll system",
  },
  {
    id: "fixes",
    who: "Payroll officer",
    area: "Payroll",
    said: "We fix about fourteen pays a fortnight. It's nearly always overtime or a call-out.",
    system: "Payroll system",
  },
  {
    id: "stp",
    who: "Payroll officer",
    area: "Payroll",
    said: "The pay event goes to the ATO on payday, through the payroll system.",
    system: "Payroll system",
  },
  {
    id: "super",
    who: "Payroll officer",
    area: "Payroll",
    said: "Super goes to the clearing house after the pay run. I've never seen who checks that it arrived.",
    system: "Clearing house",
  },
];

export const agreed: Agreed[] = [
  {
    id: "limit",
    topic: "Approval limits",
    said: "Anything over $10,000 needs the financial controller as well as the budget holder.",
    who: "Financial controller",
  },
  {
    id: "four",
    topic: "Approval time",
    said: "Approvals should be back within four days.",
    who: "Financial controller",
  },
  {
    id: "run",
    topic: "Payment run",
    said: "The payment run is on Tuesdays. Cut-off is noon.",
    who: "Accounts payable team leader",
  },
  {
    id: "release",
    topic: "Payment run",
    said: "The financial controller approves every payment run.",
    who: "Financial controller",
  },
  {
    id: "hold",
    topic: "Payment run",
    said: "If an invoice is declined, it drops to next week's run.",
    who: "Accounts payable team leader",
  },
  {
    id: "assets",
    topic: "What stays",
    said: "The asset system stays. Only finance, purchasing and payroll are being replaced.",
    who: "Chief financial officer",
  },
  {
    id: "yearend",
    topic: "Limits on dates",
    said: "Nothing goes live in June or July.",
    who: "Chief financial officer",
  },
  {
    id: "volume",
    topic: "Volumes",
    said: "We process about 26,000 supplier invoices a year.",
    who: "Accounts payable team leader",
  },
  {
    id: "goal",
    topic: "What good looks like",
    said: "Fewer payments touched by hand, pays that are right first time, and a faster close.",
    who: "Chief financial officer",
  },
];

const FILE = "northbank-workshop-notes.xlsx";

/** The notes as the workbook a person would have dropped in. */
export const sampleWorkbook: Workbook = {
  fileName: FILE,
  kind: "xlsx",
  sheets: [
    {
      name: "Interviews",
      kind: "table",
      rows: [
        ["Who", "Area", "What they said", "System"],
        ...interviews.map((n) => [n.who, n.area, n.said, n.system]),
      ],
    },
    {
      name: "Workshop 2",
      kind: "table",
      rows: [["Topic", "What was agreed", "Who"], ...agreed.map((n) => [n.topic, n.said, n.who])],
    },
  ],
};

/** The cell a note sits in, as the maps cite it ("Interviews!C3"). */
export function cite(id: string): string {
  const i = interviews.findIndex((n) => n.id === id);
  if (i >= 0) return `Interviews!C${i + 2}`;
  const j = agreed.findIndex((n) => n.id === id);
  if (j >= 0) return `Workshop 2!B${j + 2}`;
  throw new Error(`Sample project: no note called "${id}"`);
}

export const noteById = (id: string) =>
  interviews.find((n) => n.id === id) ?? agreed.find((n) => n.id === id) ?? null;
