import type { Flow, ProcessMap } from "@/lib/import/process-map";

/**
 * The map shown on the homepage under "What comes out". Authored for EZRP:
 * Northbank Water is fictional, and so are the notes it cites.
 *
 * Kept to three lanes so every actor has a step in the first few rows of the
 * homepage preview — empty Budget holder / Financial controller / Bank columns
 * made the sample look unfinished.
 */
type Diagram = Pick<ProcessMap, "lanes" | "steps"> & { flows: Flow[] };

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
    step("s3", "bh", "task", "Code the invoice", "From an emailed link", {
      doneBy: "person",
      tag: "Budget holder",
      sources: ["Interviews!C21"],
    }),
    step("s4", "ap", "task", "Check and fix the scan", "About 1 in 5 are rekeyed", {
      doneBy: "person",
      tag: "AP checks",
      pain: "Rekeying",
      severity: "high",
      sources: ["Interviews!C14"],
    }),
    step("g1", "ap", "gap", "Bank details confirmed?", "Gap: not in the notes", {
      sources: ["Interviews!C14"],
    }),
    step("s5", "bh", "decision", "Approved within 4 days?", "", { sources: ["Workshop 2!B8"] }),
    step("s6", "ap", "task", "Chase the approver", "By email, then phone", {
      doneBy: "person",
      tag: "AP chases",
      pain: "Chasing",
      severity: "medium",
      sources: ["Interviews!C26"],
    }),
    step("s7", "ap", "task", "Upload the ABA file", "Left on the shared drive", {
      doneBy: "person",
      tag: "AP uploads",
      pain: "Control risk",
      severity: "high",
      sources: ["Interviews!C33"],
    }),
    step("s8", "sup", "end", "Payment received", "Remittance advice by email", {
      sources: ["Interviews!C36"],
    }),
  ],
  flows: [
    { from: "s1", to: "s2", label: "" },
    { from: "s2", to: "s3", label: "" },
    { from: "s3", to: "s4", label: "" },
    { from: "s4", to: "g1", label: "" },
    { from: "s4", to: "s5", label: "" },
    { from: "s5", to: "s6", label: "Not in 4 days" },
    { from: "s6", to: "s3", label: "Resend" },
    { from: "s5", to: "s7", label: "Approved" },
    { from: "s7", to: "s8", label: "" },
  ],
};
