---
slug: accounts-receivable
source: authored
checked: 2026-12-25
intro: >-
  Accounts receivable is the back half of order-to-cash: turning a delivered order into an accurate invoice, then into cash in the bank, without losing the customer relationship on the way.
---

## The receivables cycle

```steps
Customer setup and credit assessment :: Credit limit and payment terms established before trading, not after the first default.
  - Credit review also belongs at order entry, not only when the account is opened.[^1]
Billing :: Invoice raised from the order, contract, meter reading or milestone. See [billing](/guides/billing).
Delivery of the invoice :: Email, portal, [e-invoicing](/guides/e-invoicing) network or post — whichever the customer will actually action.
Payment receipt :: Funds arrive by direct debit, card, EFT or BPAY.
Cash application :: Receipts matched to open invoices, ideally automatically by remittance data.
  - Short payments, overpayments and unidentified receipts each need a route and an owner.
  - Unapplied cash is cleared before reminders go out, or you chase customers who have paid.
Collections :: Overdue accounts worked through a defined escalation path.
Dispute resolution :: Queried invoices investigated, then credited or upheld with a reason recorded.
  - Credit notes and refunds need an approver who did not raise the invoice.
Revenue recognition and reporting :: [Revenue recognised](/guides/revenue-recognition) on the correct basis, and the aged debtors report reconciled to the ledger.
```

## Invoice accuracy is a collections strategy

Much late payment is not refusal to pay. It is a customer waiting on a corrected invoice, a missing purchase order reference, or an invoice sent to the wrong person. These are billing defects wearing a collections costume.

- **Capture their PO reference**: Many corporate customers will not process an invoice that lacks one. Make it a mandatory field at order entry.
- **Bill to the right contact**: The person who signed the contract is rarely the person who processes invoices.
- **Match their format**: Large customers may insist on a portal or e-invoicing network. Fighting it delays payment.
- **Invoice promptly**: Where terms run from the invoice date, every day of billing lag is a day added to the wait for cash.

## Credit and collections

- **Risk-based credit limits**: Limits set from credit data and trading history, reviewed rather than set once.
- **Automated dunning**: Escalating reminders triggered by age, with tone and channel varying by segment.
- **Credit holds**: System-enforced stops on new orders past a threshold, with a defined release authority.
- **Dispute codes**: Every held invoice carries a reason code, so the root causes can be reported and fixed.
- **Provisioning and write-off**: Impairment of receivables follows AASB 9, applied on a consistent policy, with write-off requiring approval.[^2]
- **Conduct**: The ACCC and ASIC debt collection guideline applies to creditors who collect their own debts as well as to agencies.[^3] Check reminder wording and frequency against it.

> Segment before you automate. Chasing a strategic account with the same automated sequence used for small accounts is how finance systems damage commercial relationships.

## What a current-state map usually misses

```checks
The unapplied cash account :: Receipts nobody can match sit there for months. The aged report overstates what customers owe.
Credit holds released by a phone call :: Sales asks, someone lifts the hold, and no reason is recorded. The limit is then only advice.
The collector's own notes :: Promises to pay live in an inbox or a notebook. When the collector is away, chasing starts again from nothing.
Billing from outside the ERP :: A field, usage or membership system raises invoices and sends totals. Disputes cannot be answered from the receivables ledger.
Bank details for refunds :: A customer asks for a refund to a new account by email. It carries the same fraud risk as a supplier bank change, usually with fewer checks.
Debts overdue by twelve months :: On a non-cash GST basis these can need an activity statement adjustment even with no write-off, and so can a later recovery.[^4]
```

## Scope lines this usually becomes

```scope
Bank receipts match to open invoices automatically, with exceptions queued :: configure :: Test with your own bank file and real remittance text.
Orders over the credit limit stop until an authorised person releases them :: standard :: Confirm which orders and channels the check covers.
Reminder sequences differ by customer segment and pause during a dispute :: configure :: Check whether the pause is by invoice or whole account.
Disputes carry a reason code, an owner and a due date :: configure :: Some products need a separate collections module.
Refunds and changed refund bank details need a second approver :: configure :: Ask who can change a customer bank account today.
Debts overdue by twelve months are flagged for GST review :: gap :: Often a report. Agree who acts on it.
Customers can view invoices, pay and raise a query online :: validate :: Portals are often separately licensed.
```

## Metrics and KPIs to track

```metrics
Days sales outstanding :: Average days from invoice to cash received.
Billing lag :: Days from delivery or milestone to invoice issued.
Aged debtors profile :: Balance by ageing bucket, and the trend in the oldest buckets.
Cash application auto-match rate :: Receipts allocated without manual intervention.
Dispute rate and value :: Invoices queried as a share of invoices issued.
Bad debt write-off :: Written off as a percentage of revenue.
Collection effectiveness index :: Cash collected against what was available to collect.
Unapplied cash :: Value of receipts not matched to an invoice at period end.
```

## Australian specifics

- **Card surcharges**: Since 1 October 2026 eftpos, Mastercard and Visa have not allowed surcharges, and American Express, PayPal and UnionPay chose to remove them too. Business-to-business payments are not generally exempt, and an older invoice paid by card after that date can be caught.[^5] Take those surcharges out of billing rules, payment pages and invoice wording.
- **GST on bad debts**: Writing off a debt, or having it overdue for 12 months or more, may lead to an adjustment if you account for GST on a non-cash basis.[^4] Agree the hand-off with whoever prepares [the activity statement](/guides/gst-and-bas).
- **Bulk payment files**: BECS, which carries direct debit files, had no end date as at December 2026, though its members intend to move away over time. The industry roadmap is due by the end of July 2027.[^6] Ask vendors what they support today before you lock in a [collection method](/guides/payments).

## Sources

```sources
Manage Financial Resources, process definitions and measures :: APQC :: https://www.apqc.org/sites/default/files/K04087_8.0_Manage_Financial_Resources.pdf :: Scope of customer credit, invoicing, receipts, collections and adjustments
AASB 15 Revenue from Contracts with Customers (compiled, periods from 1 July 2026) :: AASB :: https://standards.aasb.gov.au/aasb-15-dec-2022-0 :: What a receivable is and that AASB 9 applies to it
RG 96 Debt collection guideline: for collectors and creditors :: ASIC and ACCC :: https://asic.gov.au/regulatory-resources/find-a-document/regulatory-guides/rg-96-debt-collection-guideline-for-collectors-and-creditors/ :: Who the debt collection guideline applies to
Types of adjustments :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/completing-your-bas-for-gst/making-adjustments-on-your-activity-statements/types-of-adjustments :: GST adjustments for bad and long-overdue debts
Removal of card payment surcharges from 1 October 2026 :: Reserve Bank of Australia :: https://www.rba.gov.au/payments-and-infrastructure/review-of-retail-payments-regulation/2026-03/conclusions-paper/faqs/index.html :: Surcharge rules and business payments
A2A payments roadmap: progress update, December 2026 :: A2A Payments Roundtable :: https://www.a2apaymentsaustralia.com.au/wp-content/uploads/2026/12/A2A-payments-roadmap-progress-update.pdf :: No BECS end date and roadmap timing
```
