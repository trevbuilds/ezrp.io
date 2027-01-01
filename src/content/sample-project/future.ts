/**
 * The sample project's future state map: how "Pay a supplier without an
 * order" runs when it is done well, before Northbank's own decisions.
 */
import { toFuture, type Change, type FutureMap } from "@/lib/import/future-map";
import type { Step } from "@/lib/import/process-map";

import { stepNos } from "./programme";

const FROM = "pay-supplier";

const step = (
  id: string,
  lane: string,
  kind: Exclude<Step["kind"], "gap">,
  title: string,
  detail: string,
  change: Change,
  o: { today?: string[]; next?: [string, string?][]; by?: Step["doneBy"]; tag?: string } = {},
) => ({
  id,
  lane,
  kind,
  title,
  detail,
  doneBy: o.by ?? ("" as const),
  tag: o.tag ?? "",
  change,
  next: (o.next ?? []).map(([to, label]) => ({ to, label: label ?? "" })),
  today: stepNos(FROM, o.today ?? []),
});

export const futurePaySupplier: FutureMap = toFuture(
  {
    basis:
      "Typical good practice for paying supplier invoices without an order in a cloud ERP, before your own design decisions.",
    whatThisIs:
      "Invoices arrive as data, the right person approves on a phone, and payments go straight to the bank. People only touch the exceptions.",
    lanes: [
      { id: "sup", name: "Supplier", sub: "Outside Northbank", kind: "external" },
      { id: "erp", name: "ERP", sub: "Runs by itself", kind: "system" },
      { id: "ap", name: "Accounts payable", sub: "Finance", kind: "team" },
      { id: "bh", name: "Budget holder", sub: "Business units", kind: "role" },
      { id: "fc", name: "Financial controller", sub: "Finance", kind: "role" },
      { id: "bank", name: "Bank", sub: "Outside Northbank", kind: "external" },
    ],
    steps: [
      step("send", "sup", "start", "Send the invoice", "As an e-invoice or a PDF", "changed", {
        today: ["send"],
        next: [["capture"]],
      }),
      step(
        "capture",
        "erp",
        "task",
        "Read and check the invoice",
        "ABN, GST and duplicates",
        "changed",
        {
          today: ["read", "fix"],
          by: "system",
          tag: "ERP",
          next: [["clean"]],
        },
      ),
      step("clean", "erp", "decision", "Anything wrong?", "", "new", {
        next: [
          ["except", "Yes"],
          ["details", "No"],
        ],
      }),
      step("except", "ap", "task", "Fix the exception", "Only what failed a check", "changed", {
        today: ["fix"],
        by: "person",
        tag: "AP officer",
        next: [["details"]],
      }),
      step("details", "ap", "decision", "Bank details new or changed?", "", "changed", {
        today: ["bsb", "g-owner"],
        next: [
          ["confirm", "Yes"],
          ["code", "No"],
        ],
      }),
      step(
        "confirm",
        "ap",
        "task",
        "Confirm the account by phone",
        "On a number already held",
        "new",
        {
          today: ["g-owner"],
          by: "person",
          tag: "AP officer",
          next: [["code"]],
        },
      ),
      step("code", "erp", "task", "Suggest the cost centre", "From past invoices", "changed", {
        today: ["code"],
        by: "system",
        tag: "ERP",
        next: [["approve"]],
      }),
      step(
        "approve",
        "bh",
        "task",
        "Approve on a phone",
        "Reminders go out by themselves",
        "changed",
        {
          today: ["code", "back", "chase"],
          by: "person",
          tag: "Budget holder",
          next: [["limit"]],
        },
      ),
      step("limit", "erp", "decision", "Over the approval limit?", "", "same", {
        today: ["limit"],
        next: [
          ["second", "Yes"],
          ["run", "No"],
        ],
      }),
      step("second", "fc", "task", "Give a second approval", "In the same queue", "changed", {
        today: ["second"],
        by: "person",
        tag: "Controller",
        next: [["run"]],
      }),
      step("run", "erp", "task", "Propose the payment run", "By due date", "changed", {
        today: ["run", "hold"],
        by: "system",
        tag: "ERP",
        next: [["release"]],
      }),
      step("release", "fc", "decision", "Release the run?", "", "same", {
        today: ["approve"],
        next: [
          ["pay", "Yes"],
          ["run", "Take some out"],
        ],
      }),
      step(
        "pay",
        "bank",
        "task",
        "Pay the supplier",
        "File sent direct, nobody handles it",
        "changed",
        {
          today: ["upload", "pay"],
          by: "system",
          tag: "Bank link",
          next: [["paid"], ["match"]],
        },
      ),
      step("paid", "sup", "end", "Payment received", "Remittance by email", "same", {
        today: ["paid"],
      }),
      step("match", "erp", "end", "Match to the statement", "The next morning", "new", {
        today: ["g-match"],
        by: "system",
        tag: "ERP",
      }),
    ],
    stops: [
      {
        steps: stepNos(FROM, ["chase"]),
        what: "Chasing approvers by phone",
        why: "The system reminds them, then passes it to their delegate.",
      },
      {
        steps: stepNos(FROM, ["upload"]),
        what: "Uploading the payment file by hand",
        why: "The file goes straight to the bank, so it never sits on the shared drive.",
      },
      {
        steps: stepNos(FROM, ["hold"]),
        what: "Holding invoices for next week",
        why: "One invoice comes out of the run and the rest still go.",
      },
    ],
    decisions: [
      {
        step: "confirm",
        question: "Who confirms a supplier's bank account?",
        recommendation: "Accounts payable phones the supplier on a number already on file",
        why: "The bank checks the BSB, not the name",
        confidence: "high",
      },
      {
        step: "limit",
        question: "Does the $10,000 limit carry across as it is?",
        recommendation: "Keep it at go-live, then review with a year of approvals",
        why: "It is the one approval rule people could state",
        confidence: "medium",
      },
      {
        step: "approve",
        question: "What happens when an approver is away?",
        recommendation: "Name a delegate for every budget holder and pass it on after three days",
        why: "Chasing takes about an hour a day now",
        confidence: "high",
      },
      {
        step: "capture",
        question: "Do we use the ERP's own invoice reading or keep the scanner?",
        recommendation: "Test the ERP's own first with a month of real invoices",
        why: "The scanner gets one in five wrong",
        confidence: "medium",
      },
    ],
    decide: [
      {
        step: "Walk both maps with accounts payable and two budget holders",
        who: "Accounts payable, budget holders",
        output: "A corrected draft both agree on",
      },
      {
        step: "Settle the four decisions",
        who: "Financial controller",
        output: "Decisions written down with an owner",
      },
      {
        step: "Run ten real invoices through the vendor's standard set-up",
        who: "Accounts payable, implementation partner",
        output: "A list of what doesn't fit",
      },
      {
        step: "Sign off the future state",
        who: "Financial controller",
        output: "The map the build works from",
      },
    ],
  },
  { id: FROM, name: "Pay a supplier without an order", stream: "Procure to pay" },
);
