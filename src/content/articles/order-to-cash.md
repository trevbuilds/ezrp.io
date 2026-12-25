---
slug: order-to-cash
source: authored
checked: 2026-12-25
intro: >-
  The final stage of Lead-to-Cash executes the order, bills it, and collects the money.
  It is large enough to be a value stream in its own right, and decomposes into three: Order to Fulfil, Fulfil to Invoice, and Invoice to Cash.
---

## Why it matters

Order to Cash is where a sale becomes revenue. It runs mostly outside CRM, in supply chain, billing and receivables, which is why projects scoped as CRM implementations tend to miss it.

- **Cash**: Every day lost between delivery and invoice is a day added to the wait for payment.
- **Revenue**: Revenue follows transfer of control to the customer, not the order and not the invoice.[^1]
- **Risk**: Credit is a decision made before despatch. After despatch it is a debt.
- **Trust**: The customer sees one company. Three departments each see a third of the order.

## The three sub-stages

Each sub-stage has its own guide. This one is about the whole, and the joins.

```steps
Order to Fulfil :: Order entry, credit check, availability, allocation, picking and packing, shipping and delivery. See [Order to Fulfil](/guides/order-to-fulfil).
  - Hands over: a confirmed delivery, with quantities.
  - Exceptions: credit holds, backorders, part shipments.
Fulfil to Invoice :: Delivery confirmation, billing document creation, invoice generation and revenue recording. See [Fulfil to Invoice](/guides/fulfil-to-invoice).
  - Hands over: a correct invoice with the customer's reference on it.
  - Exceptions: price differences, blocked billing, credit and re-bill.
Invoice to Cash :: Invoice transmission, payment tracking, receipt application, collections and clearing. See [Invoice to Cash](/guides/invoice-to-cash).
  - Hands over: a cleared receivable that agrees to the bank.
  - Exceptions: short payments, disputes, unapplied cash, write-off.
Return loop :: Returns, credits and rebates run backwards through all three stages. Map them as their own path, because they touch stock, revenue, tax and cash together.
```

> Each boundary between these three is a place where a document can exist in one system and not the other. Delivered but not invoiced, and invoiced but not collected, are the two balances worth watching weekly.

## What a current-state map usually misses

```checks
The policy work before the first order :: Prices, terms, credit limits and customer set-up decide most later exceptions. One published process model puts sales policy ahead of order management for that reason.[^2]
Who owns an order end to end :: Sales owns the start, the warehouse the middle, finance the end. When an order stalls between them, no one has it on their list.
Order types that skip a stage :: Counter sales, supplier-direct, services, samples and intercompany orders each take a different route. A map of the standard order covers only some of the volume.
Customer accounts opened in a hurry :: A new account is set up to get an order out. Trading name, ABN, terms and credit are fixed later, or never.
The month-end reconciliation workbook :: Someone lists deliveries against invoices to find the gap. That sheet is the real control.
Credit notes and rebates :: Shown as a footnote if at all. They have their own approvals, tax documents and arguments.
```

## What you need in place

- **One order record**: The order the customer placed, visible to sales, warehouse and finance alike.
- **Clean handovers**: Defined triggers between sub-stages, so nothing waits on someone noticing.
- **Revenue recognition policy**: When revenue is recognised, agreed with finance and configured accordingly.
- **Exception handling**: Short shipments, returns and disputes have a defined path rather than an email chain.
- **A clean customer master**: One account per legal entity, with bill-to, ship-to and payer held separately. See [master data management](/guides/master-data-management).
- **Split duties**: The person who sets a credit limit or raises a credit note is not the one who books the sale or banks the receipt. See [SoD and RBAC](/guides/sod-and-rbac).

## Configuring the solution

```qa
Order types :: How many different routes does an order take, and what share of value goes down each? :: List them before the workshop. Configure the big ones, then ask whether the rest need to exist.
System boundaries :: Which system holds the order at each stage, and what is the matching key? :: Draw one order across every system it touches. Any point where the number changes needs a cross-reference.
Statuses :: Can sales, warehouse and finance describe the same order with the same status? :: Agree one status list and its meaning. Build reports on it, not on each team's version.
Triggers :: What event moves an order from one stage to the next, and what if it fails? :: Name the event, the receiving queue and the person who watches for failures.
Business model :: Is this mostly account customers, or payment at the point of sale? :: Credit limits and collections carry most weight in business-to-business. Consumer sales still bring failed payments and refunds.[^2]
Reconciliation :: How do you prove that everything delivered was billed and everything billed was posted? :: Specify the two reconciliations as reports with owners, not as a task for later.
```

## Scope lines this usually becomes

```scope
One order number traces from quote to cleared receipt :: configure :: Easy in one suite. Needs cross-references where CRM or web store is separate.
Delivered-not-invoiced and invoiced-not-collected values report daily :: standard :: Agree the definitions with finance first.
Every stalled order appears in a queue with an owner and an age :: configure :: Ask what counts as stalled at each stage.
Customer accounts cannot trade until terms, credit and tax details are approved :: configure :: Decide what a cash-only account can skip.
A return reverses stock, revenue, GST and the receivable in one transaction :: standard :: Test it with a part return against a discounted order.
Orders, deliveries and invoices from acquired or legacy systems reconcile monthly :: validate :: Depends on how long the systems run in parallel.
```

## Metrics and KPIs to track

```metrics
Order-to-cash cycle time :: Elapsed time from order to cash received.
Perfect order rate :: Orders entered accurately, with stock allocated right away, delivered on time and invoiced correctly.[^3] Fail one and the order fails.
Delivered not invoiced :: Value delivered but not yet billed.
Days sales outstanding :: Average days to collect after invoicing.
Exception rate by stage :: Orders needing a manual fix, split by the stage where they stopped.
Credits as a share of sales :: Value credited, by reason, against value invoiced.
```

## Sources

```sources
AASB 15 Revenue from Contracts with Customers :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/aasb-15-dec-2022 :: Revenue recognised on transfer of control
Overview of the order to cash end-to-end business process :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/business-processes/order-to-cash-areas-overview :: The process areas in order to cash and how the sales model changes scope
What is perfect order performance? :: APQC :: https://www.apqc.org/What-Is-Perfect-Order-Performance :: The four conditions for a perfect order
```
