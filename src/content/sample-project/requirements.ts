import type { Detail } from "@/lib/import/selection";

import { scope } from "./programme";

/**
 * The sample's requirements in full, as a checked register would read. Every
 * figure is one the sample notes give. What the notes leave open stays in
 * square brackets, to be agreed.
 */
type Row = [
  id: string,
  statement: string,
  accept: string[],
  priority: NonNullable<Detail["priority"]>,
  why: string,
];

const rows: Row[] = [
  [
    "S-01",
    "The system must read each supplier invoice that arrives by email and create an invoice record without anyone retyping it.",
    [
      "An emailed PDF invoice becomes an invoice record with the supplier, ABN, invoice number, date, amounts and GST filled in.",
      "A field the system isn't sure of is highlighted for a person to check before the invoice moves on.",
      "A second invoice with the same supplier and number is stopped as a possible duplicate.",
      "The original PDF opens from the invoice record.",
    ],
    "should",
    "Removes the scans fixed by hand",
  ],
  [
    "S-02",
    "The system must send an invoice that has no purchase order to the budget holder responsible, with a second approval where the amount requires it.",
    [
      "An invoice with no order reaches the right budget holder without accounts payable choosing who.",
      "An invoice over $10,000 can't be paid until the financial controller has approved it as well as the budget holder.",
      "When a budget holder is away, the invoice goes to their named stand-in.",
      "Each approval shows who gave it, when, and under which limit.",
    ],
    "must",
    "Approval limits are a financial control",
  ],
  [
    "S-03",
    "The system must remind an approver about a waiting invoice and pass it up when it is not dealt with in time.",
    [
      "An approver is reminded, with no action by accounts payable, before four days have passed.",
      "An invoice still waiting after four days goes to [role to agree].",
      "Accounts payable can see every waiting invoice, who has it and for how long.",
    ],
    "should",
    "Removes the daily chasing",
  ],
  [
    "S-04",
    "The system must hold an invoice declined from a payment run and offer it again in the next run.",
    [
      "A declined invoice leaves the current run and the rest of the run goes ahead.",
      "It appears in the next weekly run without being entered again.",
      "The reason it was declined and who declined it stay with the invoice.",
    ],
    "should",
    "Keeps one decline from holding up a run",
  ],
  [
    "S-05",
    "The system must send an approved payment run to the bank directly, without a file anyone can open or move.",
    [
      "An approved run reaches the bank without a file being saved to a shared location.",
      "A run the financial controller has not approved can't be sent.",
      "The total and number of payments the bank confirms match the approved run, and a difference is flagged.",
      "If the connection fails, nothing is paid twice when it is sent again.",
    ],
    "must",
    "Payment files can be changed today",
  ],
  [
    "S-06",
    "The system must stop the first payment to a new or changed supplier bank account until the account is confirmed as belonging to that supplier.",
    [
      "A payment to an unconfirmed account can't be included in a run.",
      "The account name is checked against the supplier, not only the BSB.",
      "Confirmation is given by [role to agree], who can't be the person who entered the account.",
      "How the account was confirmed, by whom and when is kept.",
    ],
    "must",
    "Payment redirection is a fraud risk",
  ],
  [
    "S-07",
    "The system must match each supplier payment to the bank statement and show any that do not match.",
    [
      "A payment that appears on the statement for the same amount and reference is matched with no action by a person.",
      "An unmatched payment is listed for [role to agree] the day the statement arrives.",
      "Each match shows the statement line and the invoices it paid.",
    ],
    "must",
    "Nobody checks this today",
  ],
  [
    "S-08",
    "The system must let store staff raise a purchase request, and approvers approve it, on a phone.",
    [
      "A storeperson can raise a complete request on a phone, including a photo or attachment.",
      "An approver can approve or decline it on a phone, with a reason.",
      "An approved request becomes a purchase order without being typed again.",
    ],
    "should",
    "Replaces emailed spreadsheets",
  ],
  [
    "S-09",
    "The system must have an approved purchase order in place before goods or services are supplied.",
    [
      "An order can be raised, approved and sent to the supplier with a number they must quote.",
      "An urgent job has its own quick path, which still records an approval before the work starts.",
      "An order dated after its delivery or invoice is flagged and reported by area.",
    ],
    "must",
    "Spending is committed before approval today",
  ],
  [
    "S-10",
    "The system must let the store record goods as received on the day they arrive.",
    [
      "A receipt can be recorded at the store, against the order, when the goods are signed for.",
      "A part delivery leaves the rest of the order open.",
      "Accounts payable can see the receipt straight away.",
    ],
    "should",
    "Receipts are keyed on Fridays today",
  ],
  [
    "S-11",
    "The system must compare each invoice with its order and receipt and pass only those within the agreed difference.",
    [
      "An invoice that agrees with its order and receipt goes to payment without a person touching it.",
      "A difference in price above [amount or percentage to agree] stops the invoice.",
      "A stopped invoice goes to a named person with the difference shown, line by line.",
      "The allowed difference can be changed only by [role to agree], and each change is logged.",
    ],
    "must",
    "The core control over what is paid",
  ],
  [
    "S-12",
    "The system must close the month to supplier invoices on day one and direct later ones to the next period.",
    [
      "After cut-off on day one, an invoice for last month can't be posted to last month without an approved reason.",
      "A late invoice is posted to the open month and shown against the accrual made for it.",
      "The financial controller can reopen the month, and the system records who did and why.",
    ],
    "should",
    "Late invoices hold the month open",
  ],
  [
    "S-13",
    "The system must work out month-end accruals from goods received and orders not yet invoiced.",
    [
      "Accruals for everything received and not invoiced are proposed without a spreadsheet.",
      "Each accrual opens to the order and receipt behind it.",
      "Accruals reverse in the next month without a manual journal.",
    ],
    "should",
    "Replaces a spreadsheet built each month",
  ],
  [
    "S-14",
    "The system must settle completed capital jobs to AssetTrack with the detail the asset record needs.",
    [
      "A job is marked as capital or repair under the written rule, and the choice is recorded.",
      "A completed capital job creates or updates the asset in AssetTrack without a spreadsheet.",
      "The value sent to AssetTrack agrees with the ledger, and a difference is flagged.",
      "A job the rule doesn't settle goes to [role to agree].",
    ],
    "must",
    "AssetTrack stays, so the two must agree",
  ],
  [
    "S-15",
    "The system must reconcile bank statement lines to the ledger by rule and leave only the exceptions to a person.",
    [
      "Statement lines load from the bank without retyping.",
      "At least [percentage to agree] of lines match with no action by a person, tested on three of our own statements.",
      "An unmatched line shows likely matches to choose from.",
      "The reconciliation shows who completed it and any lines left open.",
    ],
    "should",
    "Removes two days of ticking lines",
  ],
  [
    "S-16",
    "The system must let field crews record hours against a job on a phone, with or without a signal.",
    [
      "A crew can record a full day against one or more jobs with the phone offline.",
      "The hours sync when a signal returns, with nothing lost or doubled.",
      "Hours can't be sent without a job and a person against them.",
      "It is shown working at one of our own sites with no signal.",
    ],
    "must",
    "Crews often work without a signal",
  ],
  [
    "S-17",
    "The system must have crew leaders approve hours against the job in the system before they reach payroll.",
    [
      "A crew leader sees each person's hours beside the job they were worked on.",
      "Hours that are not approved can't be paid without a recorded override.",
      "A change after approval goes back to the crew leader.",
    ],
    "must",
    "Hours are paid without a check today",
  ],
  [
    "S-18",
    "The system must calculate overtime and call-outs from approved hours under the enterprise agreement.",
    [
      "Overtime and call-outs are worked out from approved hours with nothing calculated by hand.",
      "Every one of our worked examples from the agreement gives the expected pay.",
      "A change to a rate or rule takes effect from its date, without altering past pays.",
      "Each pay line shows the hours and the rule behind it.",
    ],
    "must",
    "Pays must follow the agreement",
  ],
  [
    "S-19",
    "The system must report each pay to the ATO through Single Touch Payroll on or before payday.",
    [
      "A pay event is lodged from the pay run with no separate file or portal.",
      "A rejected event shows who is affected and why, and can be corrected and sent again.",
      "The ATO's receipt is kept with the pay run.",
    ],
    "must",
    "Required by law",
  ],
  [
    "S-20",
    "The system must pay super with each pay and show when each fund has received it.",
    [
      "Super for a pay run is sent without a separate upload to the clearing house.",
      "Each contribution shows as sent, received or rejected.",
      "A rejected contribution goes to [role to agree] with the reason and its due date.",
    ],
    "must",
    "Super has a legal deadline",
  ],
];

const line = new Map(scope.lines.map((l) => [l.id, l.text]));

export const requirementDetails: Record<string, Detail> = Object.fromEntries(
  rows.map(([id, statement, accept, priority, why]) => {
    const text = line.get(id);
    if (!text) throw new Error(`Sample project: no scope line "${id}"`);
    return [`scope:${id}|${text}`, { statement, accept, priority, why }];
  }),
);
