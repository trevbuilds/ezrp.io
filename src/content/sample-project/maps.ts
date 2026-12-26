import type { ProcessMap, Step } from "@/lib/import/process-map";

import { cite } from "./notes";

/** Four current-state maps for the sample project, across three value streams. */

type Draft = {
  tag?: string;
  by?: "person" | "system";
  pain?: string;
  severity?: "high" | "medium" | "low";
  notes: string[];
  next?: [to: string, label?: string][];
};

const step = (
  id: string,
  lane: string,
  kind: Step["kind"],
  title: string,
  detail: string,
  d: Draft,
): Step => ({
  id,
  lane,
  kind,
  title,
  detail,
  doneBy: d.by ?? "",
  tag: d.tag ?? "",
  pain: d.pain ?? "",
  severity: d.severity ?? (d.pain ? "medium" : ""),
  next: (d.next ?? []).map(([to, label]) => ({ to, label: label ?? "" })),
  sources: d.notes.map(cite),
});

const invoice: ProcessMap = {
  id: "pay-supplier",
  name: "Pay a supplier without an order",
  valueStream: "Procure to pay",
  whatThisIs:
    "How a supplier invoice with no purchase order gets from the shared inbox to the supplier's bank account.",
  howItDiffers: "The payment file is made in the ledger but uploaded to the bank by hand.",
  lanes: [
    { id: "sup", name: "Supplier", sub: "Outside Northbank", kind: "external" },
    { id: "ap", name: "Accounts payable", sub: "Finance", kind: "team" },
    { id: "bh", name: "Budget holder", sub: "Business units", kind: "role" },
    { id: "fc", name: "Financial controller", sub: "Finance", kind: "role" },
    { id: "bank", name: "Bank", sub: "Outside Northbank", kind: "external" },
  ],
  steps: [
    step("send", "sup", "start", "Send the invoice", "By email, as a PDF", {
      notes: ["inbox"],
      next: [["read"]],
    }),
    step("read", "ap", "task", "Read the invoice in", "Shared inbox, overnight", {
      by: "system",
      tag: "Invoice scanner",
      notes: ["inbox"],
      next: [["fix"]],
    }),
    step("fix", "ap", "task", "Check and fix the scan", "About 1 in 5 fixed by hand", {
      by: "person",
      tag: "AP officer",
      pain: "About one in five scans is fixed by hand",
      severity: "high",
      notes: ["scan"],
      next: [["bsb"]],
    }),
    step("bsb", "bank", "task", "Check the BSB is real", "Not matched to a name", {
      by: "system",
      tag: "Bank portal",
      notes: ["bsb"],
      next: [["code"], ["g-owner"]],
    }),
    step("g-owner", "bank", "gap", "Who checks the account is theirs?", "Gap: not in the notes", {
      notes: ["bsb"],
    }),
    step("code", "bh", "task", "Pick a cost centre", "From an emailed link", {
      by: "person",
      tag: "Budget holder",
      notes: ["code"],
      next: [["limit"]],
    }),
    step("limit", "bh", "decision", "Over $10,000?", "", {
      notes: ["limit"],
      next: [
        ["second", "Yes"],
        ["back", "No"],
      ],
    }),
    step("second", "fc", "task", "Give a second approval", "As well as the budget holder", {
      by: "person",
      tag: "Controller",
      notes: ["limit"],
      next: [["run"]],
    }),
    step("back", "bh", "decision", "Back within 4 days?", "", {
      notes: ["four"],
      next: [
        ["chase", "No"],
        ["run", "Yes"],
      ],
    }),
    step("chase", "ap", "task", "Chase the approver", "By email, then by phone", {
      by: "person",
      tag: "AP officer",
      pain: "Chasing approvals takes about an hour a day",
      severity: "medium",
      notes: ["chase"],
      next: [["code", "Ask again"]],
    }),
    step("run", "ap", "task", "Add to the payment run", "Tuesdays, noon cut-off", {
      by: "system",
      tag: "Ledgerline",
      notes: ["run"],
      next: [["approve"]],
    }),
    step("approve", "fc", "decision", "Payment run approved?", "", {
      notes: ["release"],
      next: [
        ["hold", "Declined"],
        ["upload", "Approved"],
      ],
    }),
    step("hold", "ap", "task", "Hold the invoice", "Until next week's run", {
      notes: ["hold"],
      next: [["run", "Next run"]],
    }),
    step("upload", "ap", "task", "Upload the payment file", "Left on the shared drive", {
      by: "person",
      tag: "AP team leader",
      pain: "The payment file sits where anyone in finance can open it",
      severity: "high",
      notes: ["file"],
      next: [["pay"]],
    }),
    step("pay", "bank", "task", "Pay the supplier", "Next business day", {
      by: "system",
      tag: "Bank portal",
      notes: ["paid"],
      next: [["paid"], ["g-match"]],
    }),
    step("paid", "sup", "end", "Payment received", "Remittance by email", { notes: ["paid"] }),
    step("g-match", "fc", "gap", "Who matches it to the statement?", "Gap: still open", {
      notes: ["unmatched"],
    }),
  ],
  howItWorksToday: [
    {
      stepId: "read",
      text: "Invoices arrive in a shared inbox and a scanner reads them overnight.",
    },
    { stepId: "fix", text: "An officer checks each scan and fixes about one in five by hand." },
    { stepId: "code", text: "The budget holder codes and approves from an emailed link." },
    { stepId: "upload", text: "The team leader uploads the payment file to the bank by hand." },
  ],
  whereItGoesWrong: [
    {
      title: "One in five scans is fixed by hand",
      text: "The scanner misreads ABNs and invoice numbers, so an officer corrects them before anything else can happen.",
    },
    {
      title: "Approvals are chased by phone",
      text: "Budget holders on site don't see the email, and chasing them takes about an hour a day.",
    },
    {
      title: "The payment file is exposed",
      text: "It waits on a shared drive that anyone in finance can open before it goes to the bank.",
    },
  ],
  changeImpact:
    "Approvals move from email to one queue, and accounts payable stops handling payment files.",
  whoIsInvolved: [
    { role: "Accounts payable", where: "Finance", does: "Reads in, checks, chases and pays" },
    { role: "Budget holder", where: "Business units", does: "Codes and approves" },
    {
      role: "Financial controller",
      where: "Finance",
      does: "Approves large invoices and each run",
    },
  ],
  systems: ["Invoice scanner", "Ledgerline", "Bank portal", "Shared drive"],
  records: ["Supplier invoice", "Payment run", "Payment file"],
  notCovered: "Credit notes and foreign currency payments.",
  openQuestions: [
    "Who confirms that a bank account belongs to the supplier?",
    "Who matches payments back to the bank statement?",
  ],
  stakeholders: [
    {
      id: "sh-ap",
      name: "Accounts payable",
      area: "Finance",
      raci: "R",
      impact: "high",
      does: "Reads in, checks, chases and pays",
      note: "",
      sources: [cite("scan"), cite("chase")],
    },
    {
      id: "sh-bh",
      name: "Budget holders",
      area: "Business units",
      raci: "C",
      impact: "medium",
      does: "Code and approve invoices",
      note: "Often out on site",
      sources: [cite("code")],
    },
    {
      id: "sh-fc",
      name: "Financial controller",
      area: "Finance",
      raci: "A",
      impact: "medium",
      does: "Approves large invoices and every payment run",
      note: "",
      sources: [cite("limit"), cite("release")],
    },
  ],
  personas: [
    {
      id: "pe-ap",
      name: "The officer who fixes scans",
      role: "Accounts payable officer",
      represents: "Accounts payable",
      today: "Corrects one in five scans, then chases approvals by phone",
      needs: "Invoices that arrive right, and a list of who is late",
      change: "Works from exceptions, not from every invoice",
      attitude: "champion",
      sources: [cite("scan"), cite("chase")],
    },
    {
      id: "pe-bh",
      name: "The budget holder on site",
      role: "Field operations manager",
      represents: "Budget holders",
      today: "Approves from an email when back at a desk",
      needs: "To approve on a phone in under a minute",
      change: "Approving by email stops",
      attitude: "neutral",
      sources: [cite("code")],
    },
  ],
  impacts: [
    {
      id: "im-ap",
      who: "Accounts payable",
      area: "Finance",
      severity: "high",
      today: "Fixes scans, chases approvals and uploads files",
      tomorrow: "Handles exceptions. Payments go straight to the bank",
      training: "Exceptions queue and payment runs",
      readiness: "Supplier bank details checked before they are loaded",
      sources: [cite("scan"), cite("file")],
    },
    {
      id: "im-bh",
      who: "Budget holders",
      area: "Business units",
      severity: "medium",
      today: "Approve from emailed links",
      tomorrow: "Approve in one queue, on a phone",
      training: "A ten-minute walk-through",
      readiness: "Approval limits agreed and loaded",
      sources: [cite("code")],
    },
  ],
};

const buying: ProcessMap = {
  id: "buy-on-order",
  name: "Buy on a purchase order",
  valueStream: "Procure to pay",
  whatThisIs: "How a store or depot asks for something, receives it and gets the invoice matched.",
  howItDiffers: "Many orders are raised after the goods have already arrived.",
  lanes: [
    { id: "req", name: "Requester", sub: "Stores and depots", kind: "role" },
    { id: "pur", name: "Purchasing", sub: "Finance", kind: "team" },
    { id: "sup", name: "Supplier", sub: "Outside Northbank", kind: "external" },
    { id: "ap", name: "Accounts payable", sub: "Finance", kind: "team" },
  ],
  steps: [
    step("ask", "req", "start", "Ask for goods or services", "Spreadsheet, by email", {
      by: "person",
      tag: "Storeperson",
      notes: ["request"],
      next: [["already"]],
    }),
    step("already", "pur", "decision", "Already delivered?", "", {
      notes: ["after"],
      next: [
        ["late", "Yes"],
        ["order", "No"],
      ],
    }),
    step("late", "pur", "task", "Raise the order afterwards", "Only to get the invoice paid", {
      by: "person",
      tag: "Purchasing",
      pain: "Orders are raised after the job is done",
      severity: "high",
      notes: ["after"],
      next: [["docket"]],
    }),
    step("order", "pur", "task", "Raise the order", "Sent as a PDF", {
      by: "system",
      tag: "Ledgerline",
      notes: ["after"],
      next: [["deliver"]],
    }),
    step("deliver", "sup", "task", "Deliver and invoice", "", {
      notes: ["docket"],
      next: [["docket"]],
    }),
    step("docket", "req", "task", "Sign the delivery docket", "Paper tray, keyed on Friday", {
      by: "person",
      tag: "Storeperson",
      pain: "Receipts are keyed up to a week late",
      severity: "medium",
      notes: ["docket"],
      next: [["agree"]],
    }),
    step("agree", "ap", "decision", "Do all three agree?", "", {
      notes: ["match"],
      next: [["ring", "No"], ["ready", "Yes"], ["g-allow"]],
    }),
    step("ring", "ap", "task", "Ring the storeperson", "To find out what arrived", {
      by: "person",
      tag: "AP officer",
      pain: "Mismatches are sorted out by phone",
      severity: "medium",
      notes: ["match"],
      next: [["agree", "Sorted"]],
    }),
    step("ready", "ap", "end", "Ready to pay", "Joins Tuesday's run", { notes: ["run"] }),
    step("g-allow", "pur", "gap", "What price difference is allowed?", "Gap: nobody could say", {
      notes: ["tolerance"],
    }),
  ],
  howItWorksToday: [
    { stepId: "ask", text: "A storeperson emails a spreadsheet to purchasing." },
    { stepId: "docket", text: "Dockets wait in a tray until someone keys them on Friday." },
  ],
  whereItGoesWrong: [
    {
      title: "Orders come after the job",
      text: "The order is raised to get the invoice paid, so it controls nothing.",
    },
    {
      title: "Receipts are late",
      text: "Dockets are keyed on Friday, so invoices can't be matched until then.",
    },
  ],
  changeImpact: "Requests and receipts move to a phone at the store, on the day.",
  whoIsInvolved: [
    { role: "Requester", where: "Stores and depots", does: "Asks for and receives goods" },
    { role: "Purchasing", where: "Finance", does: "Raises the order" },
    { role: "Accounts payable", where: "Finance", does: "Matches and pays" },
  ],
  systems: ["Ledgerline", "Spreadsheet"],
  records: ["Purchase request", "Purchase order", "Delivery docket"],
  notCovered: "Tenders and contracts.",
  openQuestions: ["What price difference is allowed before someone has to check?"],
};

const close: ProcessMap = {
  id: "close-month",
  name: "Close the month",
  valueStream: "Record to report",
  whatThisIs:
    "How the books close each month, from cut-off on day one to the board pack on day nine.",
  howItDiffers: "Late supplier invoices keep the ledger open until day four.",
  lanes: [
    { id: "ap", name: "Accounts payable", sub: "Finance", kind: "team" },
    { id: "sys", name: "Systems accountant", sub: "Finance", kind: "role" },
    { id: "proj", name: "Project accountant", sub: "Capital works", kind: "role" },
    { id: "fc", name: "Financial controller", sub: "Finance", kind: "role" },
  ],
  steps: [
    step("cut", "ap", "start", "Close off last month", "Day 1", {
      notes: ["cutoff"],
      next: [["late"]],
    }),
    step("late", "ap", "task", "Post late invoices", "Still arriving on day 4", {
      by: "person",
      tag: "AP officer",
      pain: "Late invoices hold the month open until day four",
      severity: "high",
      notes: ["cutoff"],
      next: [["accrue"]],
    }),
    step("accrue", "sys", "task", "Build the accruals", "In a spreadsheet", {
      by: "person",
      tag: "Accountant",
      pain: "Accruals are rebuilt in a spreadsheet every month",
      severity: "medium",
      notes: ["accruals"],
      next: [["asset"]],
    }),
    step("asset", "proj", "decision", "Asset or repair?", "", {
      notes: ["capital"],
      next: [["settle", "Asset"], ["rec", "Repair"], ["g-capital"]],
    }),
    step("settle", "proj", "task", "Settle the capital job", "To the asset system", {
      by: "person",
      tag: "AssetTrack",
      notes: ["capital", "assets"],
      next: [["rec"]],
    }),
    step(
      "g-capital",
      "proj",
      "gap",
      "Who decides what is capital?",
      "Gap: settled by email today",
      {
        notes: ["capital"],
      },
    ),
    step("rec", "sys", "task", "Reconcile the bank", "Two days, line by line", {
      by: "person",
      tag: "Accountant",
      pain: "The bank reconciliation takes two days of ticking lines",
      severity: "high",
      notes: ["bankrec"],
      next: [["ok"]],
    }),
    step("ok", "fc", "decision", "Do the numbers hold?", "", {
      notes: ["pack"],
      next: [
        ["accrue", "Fix it"],
        ["pack", "Yes"],
      ],
    }),
    step("pack", "fc", "end", "Send the board pack", "Day 9", { notes: ["pack"] }),
  ],
  howItWorksToday: [
    { stepId: "late", text: "Invoices for last month are posted until day four." },
    { stepId: "rec", text: "The bank reconciliation is ticked line by line over two days." },
  ],
  whereItGoesWrong: [
    { title: "The month stays open", text: "Late invoices push every later step back three days." },
    { title: "Two days of ticking", text: "Bank lines are matched by eye in a spreadsheet." },
  ],
  changeImpact: "Accruals come from open orders, and most bank lines match themselves.",
  whoIsInvolved: [
    { role: "Systems accountant", where: "Finance", does: "Accruals and reconciliation" },
    { role: "Project accountant", where: "Capital works", does: "Capital jobs" },
    { role: "Financial controller", where: "Finance", does: "Reviews and reports" },
  ],
  systems: ["Ledgerline", "Spreadsheet", "AssetTrack"],
  records: ["Accrual journal", "Bank statement", "Board pack"],
  notCovered: "Year-end statements and audit.",
  openQuestions: ["Who decides whether a job is capital, and from what rule?"],
};

const crew: ProcessMap = {
  id: "pay-crew",
  name: "Turn a crew timesheet into pay",
  valueStream: "Hire to retire",
  whatThisIs: "How a field crew's hours become a pay, a report to the ATO and a super payment.",
  howItDiffers:
    "Overtime and call-outs are worked out from the enterprise agreement by one person.",
  lanes: [
    { id: "crew", name: "Field crew", sub: "Operations", kind: "team" },
    { id: "lead", name: "Crew leader", sub: "Operations", kind: "role" },
    { id: "pay", name: "Payroll", sub: "People and culture", kind: "team" },
    { id: "ext", name: "ATO and super funds", sub: "Outside Northbank", kind: "external" },
  ],
  steps: [
    step("write", "crew", "start", "Write down the hours", "Paper sheet in the ute", {
      by: "person",
      tag: "Crew",
      notes: ["ute"],
      next: [["photo"]],
    }),
    step("photo", "lead", "task", "Photograph the sheet", "Thursday afternoon", {
      by: "person",
      tag: "Phone",
      notes: ["ute"],
      next: [["reply"]],
    }),
    step("reply", "lead", "task", "Approve by reply email", "Not checked against the job", {
      by: "person",
      tag: "Email",
      pain: "Nobody checks the hours against the job",
      severity: "medium",
      notes: ["reply"],
      next: [["key"]],
    }),
    step("key", "pay", "task", "Type in the hours", "From the photo", {
      by: "person",
      tag: "Payroll officer",
      notes: ["overtime"],
      next: [["rules"]],
    }),
    step("rules", "pay", "task", "Work out overtime", "By hand, from the agreement", {
      by: "person",
      tag: "Payroll officer",
      pain: "Overtime and call-outs are worked out by hand",
      severity: "high",
      notes: ["overtime"],
      next: [["wrong"]],
    }),
    step("wrong", "pay", "decision", "Anything to fix?", "", {
      notes: ["fixes"],
      next: [
        ["fix", "Yes"],
        ["runpay", "No"],
      ],
    }),
    step("fix", "pay", "task", "Correct the pay", "About 14 each fortnight", {
      by: "person",
      tag: "Payroll officer",
      pain: "About fourteen pays are corrected every fortnight",
      severity: "high",
      notes: ["fixes"],
      next: [["runpay"]],
    }),
    step("runpay", "pay", "task", "Run the pay", "Every second Wednesday", {
      by: "system",
      tag: "Payroll system",
      notes: ["stp"],
      next: [["stp"], ["super"], ["paid"]],
    }),
    step("stp", "ext", "task", "Receive the pay event", "Single Touch Payroll, on payday", {
      by: "system",
      tag: "ATO",
      notes: ["stp"],
    }),
    step("super", "ext", "task", "Receive the super", "Through a clearing house", {
      by: "system",
      tag: "Clearing house",
      notes: ["super"],
      next: [["g-super"]],
    }),
    step("paid", "crew", "end", "Get paid", "Wednesday night", { notes: ["stp"] }),
    step("g-super", "pay", "gap", "Who checks the super arrived?", "Gap: not in the notes", {
      notes: ["super"],
    }),
  ],
  howItWorksToday: [
    { stepId: "write", text: "Crews write hours on paper and the leader photographs the sheet." },
    { stepId: "rules", text: "One officer works out overtime and call-outs from the agreement." },
  ],
  whereItGoesWrong: [
    {
      title: "Overtime is worked out by hand",
      text: "One person interprets the agreement, and about fourteen pays a fortnight need fixing.",
    },
    {
      title: "Hours aren't checked",
      text: "Approval is a reply to an email, not a check on the job.",
    },
  ],
  changeImpact: "Crews record time on a phone against a job, and the rules work out the pay.",
  whoIsInvolved: [
    { role: "Crew leader", where: "Operations", does: "Collects and approves hours" },
    { role: "Payroll", where: "People and culture", does: "Keys, calculates, corrects and pays" },
  ],
  systems: ["Payroll system", "Clearing house"],
  records: ["Timesheet", "Pay event", "Super payment"],
  notCovered: "Leave, recruitment and performance.",
  openQuestions: ["Who checks that super reached each fund on time?"],
};

export const sampleMaps: ProcessMap[] = [invoice, buying, close, crew];
