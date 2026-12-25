---
slug: invoice-to-cash
source: authored
checked: 2026-12-25
intro: >-
  Invoice to Cash gets the invoice to the customer and the money into the bank.
  It is the last stage of Lead-to-Cash, and the one that determines whether all the preceding work converts into working capital.
---

## The workflow

```steps
Invoice transmission :: The invoice reaches the customer in the format and channel they can actually process.
  - Email, portal, EDI or [e-invoicing](/guides/e-invoicing), set per customer, with bounces and rejections worked the same day.
  - Peppol e-invoices pass from the seller's software to the buyer's through accredited access points. A PDF by email is a different thing.[^1]
Payment tracking :: Expected receipts are monitored against terms.
  - Call the large ones before the due date to confirm they are approved for payment.
Receipt application :: Incoming payments are matched to invoices and applied.
  - Remittance advice, bank reference and amount are tried in turn.
  - Short payments apply in part, with the difference coded: deduction, rebate claimed early, bank fee, dispute or mistake.
  - Money nobody can place goes to unapplied cash with an owner and an age limit.
Dispute handling :: A queried invoice is flagged, coded, given an owner outside collections and taken out of the reminder run.
Collections :: Overdue accounts are worked to an agreed escalation path.
  - Reminder, call, account manager, stop supply, demand, then agency or legal. Write down who approves each move.
  - Promises to pay are recorded with a date and followed up on it.
Receivables clearing :: The receivable is cleared and the ledger agrees to the bank.
  - Write-off needs approval and a reason. The [GST](/guides/gst-and-bas) consequence is handled at the same time.
```

> Plenty of late payment is not a collections problem. It is an invoice the customer could not process: wrong purchase order reference, wrong format, wrong recipient. Fix it at transmission and you never have to chase it at day sixty.

## What a current-state map usually misses

```checks
Remittances in a personal inbox :: The advice goes to whoever set up the account in 2019. The payment sits unapplied while the customer gets a reminder.
Deductions the customer takes themselves :: Large customers net off rebates, freight claims and returns. The short payment is the first anyone hears of it.
One payment, many entities :: A parent pays for its branches, or pays the wrong company in your group. The fix is a journal someone knows how to do.
The portal upload :: Someone logs in to each major customer's site and re-keys the invoice. Rejections show only on that site.
Sales as the unofficial collector :: The account manager asks finance to hold off. No date, no record, and the debt ages.
Credit balances :: Overpayments and unused credits sit on accounts nobody reviews, and make the aged total look better than it is.
```

## What you need in place

- **Customer-ready invoicing**: Purchase order references and formats that match how the customer's payables team works, including e-invoicing where they use it.
- **Automated matching**: Receipts matched to invoices by rule, with a clean exception queue for the rest. See [bank reconciliation](/guides/bank-reconciliation).
- **Dunning and escalation**: A defined collections path with owners, not ad-hoc chasing. See [accounts receivable](/guides/accounts-receivable).
- **Dispute management**: Disputed invoices flagged and worked separately, so they do not distort ageing.
- **Clean contacts**: A payables contact and a remittance address on every account, checked yearly.

## Configuring the solution

```qa
Channels :: How does each of your top fifty customers want to receive an invoice? :: Ask their payables team, not your sales team. Store the answer on the customer record.
Matching rules :: What does your real bank file contain? :: Load three months of receipts and count what matches on reference, on amount and not at all, before believing a match rate.
Short payments :: What difference can be accepted without a person looking? :: Set a small tolerance and code everything above it.
Reminders :: Who gets which message, when, and what stops it? :: Segment by customer value and risk. Pause for a dispute and for unapplied cash on the account.
Ageing :: Is the aged report live or a snapshot? :: Some systems work collections from an ageing snapshot that has to be refreshed.[^2] Collectors need to know how old it is.
Customer pools :: How is work split between collectors? :: By segment or region, with cover for leave.
Card payments :: Do your payment links or terminals still add a surcharge? :: Check them now. See the Australian specifics below.
```

## Scope lines this usually becomes

```scope
Invoices send by each customer's chosen channel and failed deliveries raise a task :: configure :: Portals usually need a service or manual step.
E-invoices go out over the Peppol network from the billing run :: validate :: Ask which access point the vendor uses and what it costs.
Receipts match on remittance, reference and amount, with exceptions queued :: configure :: Test with your own bank file.
Short payments split into a paid part and a coded difference :: configure :: Agree the reason list with sales.
Disputed invoices leave the reminder run but stay in the aged report :: configure :: Some products do this only at account level.
Promises to pay create a dated follow-up for the collector :: standard :: Check it survives a change of collector.
Write-offs route for approval and post the GST adjustment :: configure :: Confirm the BAS mapping with your tax adviser.
```

## Metrics and KPIs to track

```metrics
Days sales outstanding :: Average days to collect after invoicing.
Aged receivables over terms :: Value past due, split by reason.
Auto-match rate :: Receipts applied without manual intervention.
Unapplied cash :: Value and age of receipts not matched to an invoice.
Dispute value and age :: Value under dispute and how long it has been there.
Promises kept :: Promises to pay met on the date given.
Bad debt write-off :: Value written off as uncollectable.
```

## Australian specifics

- **Card surcharges**: From 1 October 2026 eftpos, Mastercard and Visa brought in rules against surcharging, unless an exemption applies. The change applies to a payment made on or after that date even where the invoice was issued earlier.[^3] Old invoice templates and payment pages need checking.
- **Collection conduct**: The ACCC and ASIC guideline covers creditors collecting their own debts. When a person denies the debt, suspend collection and investigate before going on.[^4] The ACCC also sets out how often and when to call.[^5]
- **Bad debts and GST**: On a non-cash GST basis, a debt written off or overdue 12 months or more can give rise to an adjustment.[^6] Writing it off is a decreasing adjustment. Recovering it later is an increasing one.[^7]

## Sources

```sources
About Peppol eInvoicing :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/einvoicing/about-peppol :: How e-invoices move between access points, and the contrast with emailed PDFs
Collections management key concepts :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/finance/accounts-receivable/cm-collections-concepts :: Ageing snapshots, customer pools, disputes and write-offs in one ERP
Review of retail payments regulation: frequently asked questions :: Reserve Bank of Australia :: https://www.rba.gov.au/payments-and-infrastructure/review-of-retail-payments-regulation/2026-03/conclusions-paper/faqs/ :: End of card surcharging from 1 October 2026
Debt collection guideline for collectors and creditors :: ACCC and ASIC :: https://www.accc.gov.au/system/files/Debt%20collection%20guideline%20for%20collectors%20and%20creditors%20-%20April%202021.pdf :: Who the guideline covers, disputed debts and record keeping
Debt collection rules :: ACCC :: https://www.accc.gov.au/business/debt/debt-collection-rules :: Contact hours and frequency
Types of adjustments :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/in-detail/managing-gst-in-your-business/reporting-paying-and-activity-statements/making-adjustments-on-your-activity-statements/types-of-adjustments :: GST adjustments for debts written off or overdue 12 months
How to make adjustments :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/completing-your-bas-for-gst/making-adjustments-on-your-activity-statements/how-to-make-adjustments :: Direction of the adjustment on write-off and on recovery
```
