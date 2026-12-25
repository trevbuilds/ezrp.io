---
slug: purchase-orders-and-receipting
source: authored
checked: 2026-12-25
intro: >-
  Purchase orders and receipting turn an approved need into a commitment, then record what arrived and what is still owed.
  When either is late or missing, invoices stop, budgets mislead and month-end accruals become guesswork.
---

## Why it matters

- **Spend control**: An order approved before the supplier starts is a decision. An order raised to match an invoice is paperwork.
- **Budget visibility**: Open orders show money already promised, before any invoice arrives.
- **Matching**: Under [three-way matching](/guides/3-way-matching), an invoice billed for more than was received, beyond tolerance, goes on hold.[^8]
- **Month-end**: Goods and services received but not yet invoiced are a liability that has to be accrued.[^5]

## The basic purchase order and receipting workflow

The path runs from a costed need to an order with nothing left open on it.

```steps
Requisition raised :: The requester records what is needed, when, for whom and which budget pays.
  - Pick from a catalogue or contract where one exists.
  - Code it now. Coding at invoice stage puts the work on accounts payable.
Budget and policy checked :: The system compares the request with available funds and buying rules, then warns or stops.
Approval given :: The request goes to someone whose delegation covers the full value, including tax treatment and options where your policy counts them.
Order created and issued :: The approved request becomes an order with price, terms, delivery date and matching rule.
  - The supplier receives it from the system and confirms price, quantity and date.
Changes controlled :: Changes to price, quantity, scope or supplier create a new version, and go back for approval when they cross your rule.
Goods or services received :: The person who can see the delivery records what arrived and when.
  - Record part deliveries, over-supply, damage and rejected items separately.
  - For services, confirm the period, milestone or hours delivered.
Returns and corrections processed :: Returned goods, reversed receipts and expected supplier credits link to the original order.
Accrual raised :: At period end, receipted and uninvoiced value goes to the ledger, plus an estimate for work done but not receipted.
Order closed :: Leftover quantity and value are cancelled so the commitment is released.
```

## What a current-state map usually misses

```checks
The order raised after the invoice :: Nobody volunteers it in an interview. NSW's auditor-general lists it among common control weaknesses.[^7] Compare order dates with invoice dates.
Receipting by someone who saw nothing :: Accounts payable or an assistant receipts the invoiced amount to clear a hold. The match passes and proves nothing.
Services with no receipt at all :: The work happened, the manager knows, and the system does not. Invoices wait, or the order is set to skip the check.
The order used as a bucket :: One large annual order covers unrelated purchases until the money runs out, then gets topped up without a fresh decision.
Goods sent back with no trace :: The carton goes out the door before anyone records the return or asks for the credit.
The accrual spreadsheet :: Finance emails managers at month-end and keys the replies, sometimes for orders that already accrued automatically.
The clearing account nobody owns :: Many ERPs park value between receipt and invoice. In SAP that account should return to zero once both are posted, and quantity gaps, price differences and returns leave balances behind.[^6]
Orders that never close :: Small balances sit open for years, overstating commitments and letting late invoices match.
```

## How a business implements it

### For small businesses

- **Orders above a set value**: Require one for larger or repeat purchases, and list what is exempt.
- **Receipt on the order**: Mark the order received when it arrives. A signed docket in a drawer helps nobody.
- **Monthly sweep**: Close or chase every order older than your usual lead time.

### For medium-sized enterprises

- **Requisitions in the system**: Replace email approval with workflow that reads the delegation table.
- **Receipting where work happens**: Give sites and depots a phone or tablet screen.
- **One accrual method**: Let receipts drive the accrual, and collect only the exceptions by hand.

### For large enterprises

- **Order types by purpose**: Set separate rules for stock, services, projects, capital and intercompany.
- **Agreements that drive orders**: Hold contract price and ceiling once and draw orders against them.
- **Central monitoring**: Report late orders, split orders and self-receipting across all entities.

> A receipt is a statement that something arrived. If the person entering it is copying the invoice, you have a two-way match with extra steps.

## What solutions are out there?

Most ERPs cover the core. Products differ in how easy they are for occasional requesters and how well they handle services.

- **ERP purchasing modules**: Keep orders, receipts, stock, commitments and the ledger together. Dynamics 365 Supply Chain Management and SAP S/4HANA are examples.
- **Procurement suites**: Add guided buying, catalogues and supplier collaboration in front of the ERP.
- **Accounting packages**: Offer basic orders. Check receipting, partial delivery and budget checks before relying on them.
- **Warehouse and mobile receiving**: Capture deliveries by scan at the dock or on site.
- **Work and [asset management](/guides/enterprise-asset-management) systems**: Raise demand for parts and contractors from work orders.
- **Contractor and timesheet tools**: Record approved hours that can feed a service receipt.

The choice turns on your mix of goods and services, how many people buy only occasionally, and where deliveries land.

## Configuring the solution

Decide the order types first, because approval, receipt and accrual rules hang off them.

```qa
Order types :: Which kinds of purchase behave differently? :: Keep the list short: standard, service, blanket or agreement release, and return. Add a type only when a rule differs. Products vary: Dynamics 365 handles supplier returns as an order type with negative quantities.[^4]
Agreements :: Does the ceiling count quantity, value or a category? :: Set validity dates and enforce the maximum. In Dynamics 365 the ceiling limits orders, and requisitions can still exceed it.[^3]
Delegation :: Which value is tested, and what happens when an approver is away? :: Test the whole commitment, include later increases, and time-limit any [delegation](/guides/sod-and-rbac).
Budget check :: At requisition, at order, or both? Warn or stop? :: Agree the rule with finance and define who can override it. See [budgeting](/guides/budgeting-and-forecasting).
Change control :: Which edits trigger re-approval? :: Set limits for value, quantity, supplier and coding. Check it is on: in Dynamics 365, orders are approved at creation unless change management is active.[^1]
Receipt rules :: Who may receipt, and can they receipt their own order? :: Name a receiver per delivery point. Allow self-receipting only below a low limit, and report it.
Over-supply :: How much extra is accepted? :: Set limits by category and decide who approves the excess.
Corrections :: How is a wrong receipt fixed? :: Test it. In Dynamics 365 a correction can only reduce the quantity, and a cancellation posts a separate reversal.[^2]
Accruals :: Which lines accrue on receipt, and which by estimate? :: Give every line one method so nothing is accrued twice. Agree cut-off with [financial close](/guides/financial-close).
Closing :: When does an order close by itself? :: Close when fully invoiced, and queue aged remainders for the owner. A financially closed order should refuse further posting.
```

## Scope lines this usually becomes

```scope
Requisitions route to an approver whose delegation covers the full order value :: configure :: Ask how the delegation table is maintained.
Orders over budget are stopped or flagged before they reach the supplier :: configure :: Depends on budget structure and timing of the check.
Changes above set limits return for approval and keep every earlier version :: configure :: Ask to see the version history.
Orders drawn from an agreement use its price and cannot exceed its ceiling :: standard :: Check whether requisitions are limited too.
Site staff record part deliveries and rejections on a phone at the delivery point :: validate :: Depends on coverage, devices and licence cost for occasional users.
Service orders are receipted by milestone, hours or period by the person who accepted the work :: configure :: Bring your three messiest service contracts to the demo.
Supplier returns link to the original receipt and track the credit until it arrives :: standard :: Test a return after the invoice is paid.
Receipted, uninvoiced orders accrue at period end without a manual journal :: configure :: Confirm treatment of services and foreign currency.
Orders dated after their invoice appear on a weekly report by business unit :: configure :: Ask whether the report exists or has to be built.
```

## Metrics and KPIs to track

```metrics
After-the-fact orders :: Orders dated after the supplier's invoice, divided by all orders invoiced.
Requisition to order time :: Request submitted to order issued, by value band.
Receipting lag :: Days from physical delivery to receipt entered.
Received not invoiced :: Value and age of receipted lines with no invoice.
Invoiced not received :: Value and age of invoices waiting for a receipt.
Aged open orders :: Orders past expected delivery date with a balance remaining.
Self-receipted value :: Share of receipted value where requester and receiver are the same person.
```

## Australian specifics

- **Payment times**: For large businesses in the Payment Times Reporting Scheme, payment time generally runs from the invoice issue date, or from receipt of the invoice if that is shorter.[^9] A late goods receipt does not stop that clock.
- **Accruals**: AASB 137 separates accruals from trade payables by whether the item has been invoiced or formally agreed with the supplier.[^5] That is the line your received-not-invoiced report should follow.

## Sources

```sources
Approve and confirm purchase orders :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/procurement/purchase-order-approval-confirmation :: Change management, re-approval, versions, budget check and finalising
Product receipt against purchase orders :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/procurement/product-receipt-against-purchase-orders :: Receipting, corrections and cancellations
Purchase agreements :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/procurement/purchase-agreements :: Commitment types, validity and maximums
Purchase order overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/procurement/purchase-order-overview :: Order types and statuses, including returns
AASB 137 Provisions, Contingent Liabilities and Contingent Assets: definitions :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/node/2796 :: Accruals compared with trade payables
Explaining GR/IR account maintenance :: SAP Learning :: https://learning.sap.com/courses/exploring-foundations-of-logistics-invoice-verification-in-sap-s-4hana-cloud-private-edition/explaining-gr-ir-account-maintenance-in-logistics-invoice-verification :: How receipt and invoice differences build up
Internal controls and governance 2025: procurement and technology :: Audit Office of New South Wales :: https://www.audit.nsw.gov.au/our-work/reports/internal-controls-and-governance-2025-procurement-and-technology :: Orders missing or raised after the invoice
Two-, three- and four-way matching :: Oracle :: https://docs.oracle.com/cd/A60725_05/html/comnls/us/ap/point04.htm :: Quantity billed tested against quantity received, and holds
Education sessions: questions and answers :: Payment Times Reporting Regulator :: https://paymenttimes.gov.au/sites/ptrs.gov.au/files/2025-04/education-sessions-questions-and-answers.pdf :: When the payment time clock starts
```
