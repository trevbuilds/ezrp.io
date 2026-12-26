---
slug: bank-reconciliation
source: authored
checked: 2026-12-25
intro: >-
  Bank reconciliation proves that what the ledger says about cash agrees with what the bank says, and explains every difference.
  It is the most basic financial control there is, and a surprising number of organisations do it in a spreadsheet.
---

## How matching works

```steps
Import the statement :: Load the bank statement for the period, automatically and on a schedule.
  - Common formats are ISO 20022, BAI2 and MT940.[^1] Confirm which one your bank supplies.
  - Check the opening balance equals the last closing balance, so a missing day is caught.
Automatic matching :: System matches statement lines to ledger entries on reference, amount and date within tolerance.
Rules-based matching :: Configured rules handle recurring patterns — bank fees, interest, merchant settlements, direct debits.
  - Some systems can post the ledger entry straight from the statement line.[^1] Limit that to low-value, predictable items.
Suggested matches :: Near-misses presented for a human to confirm or reject. A pattern that keeps appearing should become a rule.
Manual matching :: Whatever remains is matched by hand, and each one is a candidate for a new rule.
Clear the exceptions :: Returned payments, unknown receipts and bank errors go to the person who can fix them, with a due date.
Review and sign-off :: The reconciliation is reviewed by someone who did not prepare it, and retained as evidence.
```

## What a current-state map usually misses

```checks
The clearing account :: Payments and receipts often post to a clearing account first. The bank account reconciles perfectly while old items pile up in clearing, where nobody signs anything.
Accounts that aren't on the list :: Trust, grant, petty cash, term deposit and online payment provider balances get missed. Ask the bank for every account held in your name and compare.
One deposit, many receipts :: Card and online takings arrive as a net daily total, less fees. Someone splits them in a spreadsheet that never appears on the map.
The plug :: Small differences are written off to a rounding code to finish the month. Look at that account's yearly total, not at each entry.
The late statement :: The feed drops a day and someone downloads the file by hand. That file can be edited before it is loaded.
Signed, not reviewed :: The reviewer sees a zero difference and approves. The list of open items underneath went unread.
```

## Reconciling items

- **Unpresented payments**: Issued but not yet cleared. Legitimate, but should age out quickly.
- **Returned payments**: Sent, then sent back because the receiving bank could not apply them. The original payment needs reversing so the supplier shows as unpaid.
- **Deposits in transit**: Received and recorded, not yet credited by the bank.
- **Bank-originated entries**: Fees, interest and charges the bank applied that the ledger does not know about.
- **Unidentified receipts**: Money arrived with no remittance advice. A receivables problem surfacing in cash. See [billing](/guides/billing).
- **Errors**: Keying mistakes on either side. The only category that should be zero over time.

> An ageing unreconciled item is the warning sign. A stale unpresented payment may be a payment that never actually went out, and an old unidentified receipt is cash the business owns but cannot attribute.

## Controls

- **Independence**: The reconciler must not also process payments or receipts. See [segregation of duties](/guides/sod-and-rbac).
- **Frequency**: Daily for high-volume operating accounts, monthly at absolute minimum.
- **Evidence of review**: Reviewer sign-off captured in the system, not as an email saying it looks fine. The NSW Auditor-General found 18 councils with no evidence of independent review of key account reconciliations in 2022–23.[^2]
- **Bank mandates**: Reconcile who can sign as well as what was paid. The same audit found eight councils with former employees still listed as signatories.[^2]
- **Ageing thresholds**: Items past a defined age escalate automatically rather than rolling forward.

## Scope lines this usually becomes

```scope
Statements for every bank account load each business day without manual handling :: configure :: Depends on the bank's feed and format. Start with the full account list.
A missing or out-of-sequence statement is reported before matching starts :: configure :: Ask to see what happens when a day is skipped.
Bulk payment runs match as one statement line and still clear each invoice :: configure :: Check how the bank shows the run, as one debit or one per payment.
Fees, interest and merchant charges post from rules with an approved limit :: configure :: Rules need an owner and a change log.
Net card settlements are split into sales, fees and refunds automatically :: validate :: Needs a settlement file from the payment provider. Often a third-party connector.
Open items past an agreed age go to a named owner :: configure :: Set ages by item type.
Preparer and reviewer sign-off are recorded, and one person cannot do both :: configure :: Some ERPs need a close tool or workflow for this.
```

## Metrics and KPIs to track

```metrics
Auto-match rate :: Statement lines matched without human intervention.
Reconciliation completion time :: Days after period end to a signed-off reconciliation.
Unreconciled items aged over 30 days :: Count and value of stale differences.
Unidentified receipts :: Value of cash received that cannot be allocated.
Adjusting entries raised :: Corrections arising from reconciliation, by cause.
Accounts reconciled on time :: Share of all bank accounts signed off by the due date, not only the main ones.
```

## Australian specifics

- **References are short**: A Direct Entry credit carries an 18-character lodgement reference to the statement.[^3] Put the invoice or customer number at the front of it, or matching has nothing to work with. The [ABA guide](/guides/aba) has the layout.
- **Cheques are ending**: Under the national transition plan, cheques stop being issued by 30 June 2028 and stop being accepted on 30 September 2029.[^4] Clear old unpresented cheques, and move remaining cheque payees, before then.
- **When to run it**: Reconciliation is an early task in the [financial close](/guides/financial-close). Doing it daily takes it off that list.

## Sources

```sources
Advanced bank reconciliation overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/finance/cash-bank-management/advanced-bank-reconciliation-overview :: Statement formats, matching rules, posting from statement lines
Local Government 2023 :: Audit Office of New South Wales :: https://www.audit.nsw.gov.au/our-work/reports/local-government-2023 :: Missing review of reconciliations, former employees as signatories
Australian Direct Entry Payments and Dishonour Report file specification :: NAB :: https://www.nab.com.au/content/dam/nab/documents/guides/banking/nab-connect-australian-direct-entry-payments-and-dishonour-report.pdf :: Lodgement reference length and use on statements
Cheques transition :: AusPayNet :: https://auspaynet.com.au/node/644 :: End dates for issuing and accepting cheques
```
