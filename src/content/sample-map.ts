import type { Flow, ProcessMap } from "@/lib/import/process-map";

/**
 * The map shown on the homepage under "What comes out". Authored for EZRP:
 * Northbank Water is fictional, and so are the notes it cites.
 *
 * Five lanes stay in the sample. Early rows hit every actor and include a
 * pain box plus a decision so the clipped, width-fitted homepage preview
 * never shows an empty column or misses those markers. Layer fields below
 * seed BA elicitation (stakeholders, personas, change) when a full map is
 * shown elsewhere.
 */
type Diagram = Pick<ProcessMap, "lanes" | "steps"> & {
  flows: Flow[];
  stakeholders?: ProcessMap["stakeholders"];
  personas?: ProcessMap["personas"];
  impacts?: ProcessMap["impacts"];
  workshops?: ProcessMap["workshops"];
  requirements?: ProcessMap["requirements"];
  changeImpact?: string;
};

const step = (
  id: string,
  lane: string,
  kind: ProcessMap["steps"][number]["kind"],
  title: string,
  detail: string,
  extra: Partial<ProcessMap["steps"][number]> = {},
): ProcessMap["steps"][number] => ({
  id,
  lane,
  kind,
  title,
  detail,
  doneBy: "",
  tag: "",
  pain: "",
  severity: "",
  sources: [],
  ...extra,
});

export const sampleMap: Diagram = {
  lanes: [
    { id: "sup", name: "Supplier", sub: "Outside the organisation", kind: "external" },
    { id: "ap", name: "Accounts payable", sub: "Finance", kind: "team" },
    { id: "bh", name: "Budget holder", sub: "Business units", kind: "role" },
    { id: "fc", name: "Financial controller", sub: "Finance", kind: "role" },
    { id: "bank", name: "Bank", sub: "Transactional banking provider", kind: "external" },
  ],
  steps: [
    step("s1", "sup", "start", "Send the invoice", "By email, as a PDF", {
      sources: ["Interviews!C9"],
    }),
    step("s2", "ap", "task", "Capture the invoice", "Shared inbox, read overnight", {
      doneBy: "system",
      tag: "OCR capture",
      sources: ["Interviews!C11"],
    }),
    // Pain, Bank and decision sit early so the homepage clip shows every lane.
    step("s6", "ap", "task", "Check and fix the scan", "About 1 in 5 are rekeyed", {
      doneBy: "person",
      tag: "AP checks",
      pain: "Rekeying",
      severity: "high",
      sources: ["Interviews!C14"],
    }),
    step("s3", "bank", "task", "Confirm BSB and account", "Matched to supplier master", {
      doneBy: "system",
      tag: "Bank check",
      sources: ["Interviews!C15"],
    }),
    step("s4", "bh", "task", "Code the invoice", "From an emailed link", {
      doneBy: "person",
      tag: "Budget holder",
      sources: ["Interviews!C21"],
    }),
    step("s5", "fc", "decision", "Within delegated authority?", "", {
      sources: ["Workshop 2!B4"],
    }),
    step("g1", "bank", "gap", "Bank details confirmed?", "Gap: not in the notes", {
      sources: ["Interviews!C14"],
    }),
    step("s7", "bh", "decision", "Approved within 4 days?", "", { sources: ["Workshop 2!B8"] }),
    step("s8", "ap", "task", "Chase the approver", "By email, then phone", {
      doneBy: "person",
      tag: "AP chases",
      pain: "Chasing",
      severity: "medium",
      sources: ["Interviews!C26"],
    }),
    step("s9", "ap", "task", "Add to payment run", "Weekly, Tuesday cut-off", {
      doneBy: "system",
      tag: "Ledgerline",
      sources: ["Workshop 2!B12"],
    }),
    step("s10", "fc", "decision", "Payment run approved?", "", { sources: ["Workshop 2!B15"] }),
    step("s11", "ap", "task", "Hold the invoice", "Removed from this week's run", {
      sources: ["Workshop 2!B16"],
    }),
    step("s12", "ap", "task", "Upload the ABA file", "Left on the shared drive", {
      doneBy: "person",
      tag: "AP uploads",
      pain: "Control risk",
      severity: "high",
      sources: ["Interviews!C33"],
    }),
    step("s13", "bank", "task", "Pay the supplier", "Next business day", {
      doneBy: "system",
      tag: "Bank batch",
      sources: ["Interviews!C35"],
    }),
    step("s14", "sup", "end", "Payment received", "Remittance advice by email", {
      sources: ["Interviews!C36"],
    }),
    step("g2", "fc", "gap", "Reconcile to bank statement?", "Gap: still open", {
      sources: ["Interviews!C36"],
    }),
  ],
  flows: [
    { from: "s1", to: "s2", label: "" },
    { from: "s2", to: "s6", label: "" },
    { from: "s6", to: "s3", label: "" },
    { from: "s3", to: "g1", label: "" },
    { from: "s3", to: "s4", label: "" },
    { from: "s4", to: "s5", label: "" },
    { from: "s5", to: "s7", label: "Yes" },
    { from: "s5", to: "s10", label: "Escalate" },
    { from: "s7", to: "s8", label: "Not in 4 days" },
    { from: "s8", to: "s4", label: "Resend" },
    { from: "s7", to: "s9", label: "Approved" },
    { from: "s9", to: "s10", label: "" },
    { from: "s10", to: "s11", label: "Declined" },
    { from: "s11", to: "s9", label: "Next run" },
    { from: "s10", to: "s12", label: "Approved" },
    { from: "s12", to: "s13", label: "" },
    { from: "s13", to: "s14", label: "" },
    { from: "s13", to: "g2", label: "" },
  ],
  changeImpact:
    "Approvers move from email links to in-system queues; AP stops building ABA files by hand; budget holders see coded invoices in the ERP instead of a shared inbox.",
  stakeholders: [
    {
      id: "st-ap",
      name: "Accounts payable",
      area: "Finance · shared services",
      raci: "R",
      impact: "high",
      does: "Capture, chase and pay",
      note: "Three FTE today",
      sources: ["Interviews!C11"],
    },
    {
      id: "st-bh",
      name: "Budget holders",
      area: "Business units",
      raci: "C",
      impact: "medium",
      does: "Code and approve invoices",
      note: "",
      sources: ["Interviews!C21"],
    },
    {
      id: "st-fc",
      name: "Financial controller",
      area: "Finance",
      raci: "A",
      impact: "medium",
      does: "Delegated authority and payment-run sign-off",
      note: "",
      sources: ["Workshop 2!B15"],
    },
    {
      id: "st-bank",
      name: "Transactional bank",
      area: "External",
      raci: "I",
      impact: "low",
      does: "Accept ABA / payment files",
      note: "",
      sources: ["Interviews!C35"],
    },
  ],
  personas: [
    {
      id: "pe-ap",
      name: "AP clerk chasing approvals",
      role: "Accounts payable",
      represents: "Accounts payable",
      today: "Emails and phones budget holders when invoices sit more than four days",
      needs: "A queue that shows who is late without leaving the system",
      change: "Chasing moves into ERP reminders; less mailbox work",
      attitude: "champion",
      sources: ["Interviews!C26"],
    },
    {
      id: "pe-bh",
      name: "Busy budget holder",
      role: "Cost centre owner",
      represents: "Budget holders",
      today: "Approves from emailed links between meetings",
      needs: "Mobile-friendly coding with the PO visible",
      change: "Must approve in the ERP; email-only path goes",
      attitude: "resistant",
      sources: ["Interviews!C21"],
    },
  ],
  impacts: [
    {
      id: "im-ap",
      who: "Accounts payable",
      area: "Finance",
      severity: "high",
      today: "Shared inbox, OCR fixes, manual ABA upload",
      tomorrow: "ERP capture and payment run; no shared-drive ABA",
      training: "New capture and payment-run screens",
      readiness: "Bank file format agreed and tested",
      sources: ["Interviews!C33"],
    },
    {
      id: "im-bh",
      who: "Budget holders",
      area: "Business units",
      severity: "medium",
      today: "Email link approval",
      tomorrow: "In-system coding and approval",
      training: "Short role-based session",
      readiness: "Delegations loaded before UAT",
      sources: ["Interviews!C21"],
    },
  ],
  workshops: [
    {
      id: "ws-init",
      name: "AP current-state walkthrough",
      purpose: "Confirm lanes, pains and gaps with AP and the controller",
      phase: "initiation",
      attendees: "AP team leader, Financial controller, Business analyst",
      outputs: "Validated swimlane and open questions closed or parked",
      sources: ["Workshop 2!B4"],
    },
    {
      id: "ws-elic",
      name: "Approval and payment design workshop",
      purpose: "Settle coding, delegated authority and payment-run rules",
      phase: "elicitation",
      attendees: "Budget holder reps, AP, Financial controller, Change lead",
      outputs: "Draft requirements and RACI for approvals",
      sources: ["Workshop 2!B8"],
    },
  ],
  requirements: [
    {
      id: "rq-1",
      text: "Invoices without a PO must be coded by the budget holder before payment run",
      kind: "functional",
      status: "assumed",
      from: "Step 4",
      sources: ["Interviews!C21"],
    },
    {
      id: "rq-2",
      text: "Payment files must leave the ERP without a shared-drive hand-off",
      kind: "functional",
      status: "draft",
      from: "Step 12",
      sources: ["Interviews!C33"],
    },
    {
      id: "rq-3",
      text: "Delegated authority limits stay as they are in the finance policy",
      kind: "constraint",
      status: "confirmed",
      from: "Step 5",
      sources: ["Workshop 2!B4"],
    },
  ],
};
