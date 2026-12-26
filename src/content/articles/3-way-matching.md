---
slug: 3-way-matching
source: authored
checked: 2026-12-25
intro: >-
  Three-way matching compares the purchase order, the goods receipt and the supplier invoice before an invoice is approved for payment.
  It catches overcharging and billing for goods that never arrived, but only when orders, receipts and tolerances are kept honest.
---

## The three documents

- **Purchase order**: What was [ordered](/guides/purchase-orders-and-receipting), at what price, on what terms. Evidence the spend was authorised.
- **Goods receipt**: What actually arrived, in what quantity, on what date. Evidence the business received value.
- **Supplier invoice**: What is being claimed. Evidence of the liability.

Where all three agree within tolerance, the invoice can move to payment without a manual check, if your approval policy allows it. Where they disagree, the mismatch is the useful information: it tells you whether the problem is price, quantity or timing.

## The basic matching workflow

```steps
Invoice linked to order :: The invoice is captured and tied to the right order and lines.
  - No order number: return it, or route it down a defined non-order path.
Receipts selected :: Each invoice line is compared with the receipts it is billing for.
  - One invoice may cover several receipts, and one receipt may be billed twice.
Price, quantity and charges tested :: Differences are measured against tolerance.
Exceptions held and routed :: Anything outside tolerance is held and sent to the person who can fix the cause.
Difference resolved :: The order is changed, the receipt corrected, a credit requested or an override approved with a reason.
Invoice released :: The matched invoice goes to approval and [payment](/guides/payments).
```

## Two-way and four-way variants

- **Two-way match**: PO to invoice only. Nobody confirms delivery, so keep it for low-risk spend such as fixed subscriptions. Services can be receipted by hours, milestone or period, and usually should be.
- **Three-way match**: PO, receipt and invoice. Quantity billed is also tested against quantity received.[^1] A sensible default for goods.
- **Four-way match**: Quantity billed is also tested against quantity accepted.[^1] Use it where goods are inspected before you agree to pay.

> Ask each vendor what their two-way match tests. Oracle's older Payables help describes price and quantity ordered.[^1] Microsoft's current pages describe price only, with quantity added in the three-way match.[^2] The same words can hide a missing check.

## Setting tolerances

Tolerances decide how much variance passes silently. Set them too tight and AP drowns in exceptions; too loose and the control stops controlling anything.

```qa
Price tolerance :: How much can unit price vary from the PO before someone must look at it? :: Set a percentage and an absolute cap, so a small percentage on a very large line still triggers review. Dynamics 365, for one, flags a line total that breaks either limit.[^2]
Quantity tolerance :: Will you accept over-delivery, and by how much? Does it differ by category? :: Allow over-receipt only where the commercial terms permit it, and differentiate bulk commodities from discrete items.
Timing and accruals :: What happens when the invoice arrives before the receipt is entered? :: Hold on receipt rather than reject, and report held invoices daily so they do not age unnoticed. Receipts with no invoice need [accruing](/guides/financial-close) at period end.[^3]
Freight, tax and charges :: Are ancillary charges on the PO, or added at invoice? :: Decide whether these match, are separately tolerated, or route for coded approval. Leave it vague and each processor will invent a rule.
Exception routing :: Who resolves a mismatch — AP, procurement, or the requisitioner? :: Route by mismatch type. Price goes to procurement, quantity to the receiver, coding to the budget holder.
```

> Before loosening a tolerance, look for the cause: late receipting, stale PO prices, or ancillary charges that were never on the order. A wider tolerance hides all three.

## What a current-state map usually misses

```checks
The receipt entered to clear the hold :: Accounts payable emails the site, someone receipts the invoiced quantity, and the match passes. Compare receipt times with invoice times.
The order edited to agree with the invoice :: The buyer changes the price after the fact. The match is clean and nobody approved the increase.
Invoices with no order :: They skip matching altogether. Ask for their share of invoice count and value before trusting any match rate.
Who can override, and whether anyone looks :: An override button with no reason code and no review turns a hold into a delay.
Credits and returns :: Goods went back, the full invoice was paid, and the credit is chased from memory.
Balances left after matching :: Part matches and small differences collect in the clearing account between receipt and invoice. In SAP that account should return to zero.[^4]
```

## Scope lines this usually becomes

```scope
Invoices are matched to order and receipt by line, with mismatches held from payment :: standard :: Test part deliveries and several receipts on one invoice.
Price tolerances can be set as a percentage and a dollar cap :: standard :: Check whether they vary by supplier and item.
Quantity tolerance and over-delivery limits differ by category :: configure :: Purchasing has to set the limits.
Freight and surcharges are matched or tolerated separately from goods :: configure :: Bring real invoices to the demo.
Mismatches go to the buyer, receiver or budget holder according to their cause :: configure :: Check routing by type, with escalation when ignored.
Overrides need a reason and a second person above a set value :: configure :: Ask to see the override report.
Service invoices match to accepted hours, milestones or periods :: validate :: Depends on how services are ordered and receipted today.
An invoice already paid is blocked when it arrives again with a changed number :: validate :: Ask what the duplicate check compares, then test an extra digit or a dropped prefix.
```

## Metrics and KPIs to track

```metrics
First-time match rate :: Invoices matching on first attempt with no intervention.
Exception rate by type :: Mismatches split into price, quantity, timing and coding.
Exception resolution time :: Average days from mismatch raised to cleared.
Invoices on receipt hold :: Value awaiting a goods receipt that has not been entered.
Tolerance override frequency :: How often a human waves a mismatch through, and by whom.
Invoices outside matching :: Share of invoice count and value paid with no order behind them.
```

## Australian specifics

Large businesses in the Payment Times Reporting Scheme generally measure payment time from the invoice issue date, or from invoice receipt if that is shorter.[^5] Days spent on a matching hold still count. Report held invoices from small suppliers separately, and tell [accounts payable](/guides/accounts-payable) which ones are close to their due date.

## Sources

```sources
Two-, three- and four-way matching :: Oracle :: https://docs.oracle.com/cd/A60725_05/html/comnls/us/ap/point04.htm :: What each level of match tests
Accounts payable invoice matching overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/finance/accounts-payable/accounts-payable-invoice-matching :: Match types and how tolerances are applied
AASB 137 Provisions, Contingent Liabilities and Contingent Assets: definitions :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/node/2796 :: Accruals for items received and not invoiced
Explaining GR/IR account maintenance :: SAP Learning :: https://learning.sap.com/courses/exploring-foundations-of-logistics-invoice-verification-in-sap-s-4hana-cloud-private-edition/explaining-gr-ir-account-maintenance-in-logistics-invoice-verification :: Balances left between receipt and invoice
Education sessions: questions and answers :: Payment Times Reporting Regulator :: https://paymenttimes.gov.au/sites/ptrs.gov.au/files/2025-04/education-sessions-questions-and-answers.pdf :: When the payment time clock starts
```
