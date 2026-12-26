---
slug: inventory-management
source: authored
checked: 2026-12-25
intro: >-
  Inventory management is knowing what stock exists, where it is and what it is worth.
  It is the least glamorous data in an ERP and the one most other processes silently depend on.
---

## Why it matters

Inventory is the point where the physical world and the ledger are supposed to agree, and the place they most often do not. Every discrepancy is either a control failure or a process failure, and both cost money.

- **It is a balance sheet number**: Stock value flows straight into reported assets and cost of sales.
- **It constrains the promise**: Available-to-promise is only as good as stock on hand.
- **It feeds the plan**: [Production planning](/guides/production-planning) nets requirements against the stock record, right or wrong.
- **It hides loss**: Shrinkage, damage and obsolescence surface at count time unless something finds them sooner.

## The workflow

```steps
Item set-up :: Each item gets a base unit, conversions, a costing method, a tracking rule and a replenishment rule before its first transaction.
  - Hold one base unit for stock, with buying and selling units converted to it.
  - Decide lot, serial or neither by asking what a recall or warranty claim would need.
Stock monitoring :: On-hand, allocated and available tracked by location, continuously rather than periodically.
Reorder triggering :: Replenishment raised against min/max, reorder point or planned demand.
Receiving stock :: Goods receipted to location, with quantity and condition recorded.
  - Capture lot, serial and expiry here. Nobody goes back to add them.
  - Receive consignment stock as quantity only, with the owner recorded.
Moving and issuing :: Every transfer, issue and return recorded when it happens, including to vans, sites and job bins.
Inventory auditing :: Cycle counting by value and movement class, with variance investigated.
  - Count blind: the counter doesn't see the system quantity.
  - Check open receipts, picks and transfers before calling it a variance.
Adjusting :: Differences approved, given a reason code and posted to the ledger.
Reviewing value :: Slow, damaged and obsolete stock written down when its cost won't be recovered.
```

> Cycle count through the year, but don't assume it replaces the stocktake. Counting by ABC class finds the cause while the cause is still findable. For income tax, the ATO still expects a stocktake as close as possible to the end of the income year,[^2] unless the business qualifies for the simplified trading stock rules.[^3] Agree with the tax adviser and the auditor how the count programme will meet that.

## What a current-state map usually misses

```checks
Stock in vans and on sites :: It is often expensed at issue and drops off the map. Technicians then hold untracked stock while the warehouse buys more.
The conversion someone does in their head :: Bought by the pallet, stocked by the box, issued by the each. One wrong factor misstates quantity and unit cost together.
Negative on-hand :: Teams issue before the receipt is keyed and call it timing. Ask for the list of negative items and who clears it.
Stock owned by someone else :: Supplier consignment, customer returns and repair items share the shelf. Counted as yours, they inflate the balance sheet.
The second set of bins :: Quarantine, damaged, "to be sorted" and the manager's cage. Often the system shows all of it as available.
Who really posts adjustments :: The map says the supervisor approves. Check the log for shared log-ins and month-end bulk entries.
The write-down spreadsheet :: Finance ages stock outside the system. The warehouse never sees it and keeps reordering the same items.
```

## What you need in place

- **Location-level tracking**: Knowing you have twelve is useless if nobody can find them.
- **Valuation method decided and consistent**: AASB 102 measures inventory at the lower of cost and net realisable value. Cost is by specific identification for items that aren't interchangeable, and by FIFO or weighted average for the rest. Similar items use the same formula.[^1]
- **Standard cost kept honest**: It is allowed as a measurement shortcut only while it approximates actual cost, so standards need regular review.[^1]
- **Full landed cost**: Freight in, handling and duty that can't be recovered belong in the cost of stock. Storage and selling costs generally don't.[^1]
- **Cycle counting programme**: Frequency by value and movement, not uniform.
- **Variance investigation**: With a threshold and an owner, not just an adjustment.
- **Obsolescence policy**: Write-downs are usually judged item by item, and net realisable value is reassessed each period.[^1] A flat percentage by age is a prompt to look, so test it against what the stock really sells for.
- **Segregation of duties**: The person who counts should not be the person who adjusts. See [access and segregation](/guides/sod-and-rbac).

## Questions to ask

```qa
Accuracy :: What is our measured count accuracy? :: Measured, not believed.
Locations :: Do we track location, or only quantity? :: Quantity without location produces re-buying.
Units :: What do we buy, stock, issue and sell each item in? :: Load tested conversions with the item. Changing a base unit after transactions exist is a project of its own.
Lot and serial :: Which items need tracing, and from which step to which step? :: Turn it on only where it is needed, then enforce capture at receipt, issue and return.
Valuation :: Which method, and does everyone know the consequence? :: It changes reported margin period to period. Some packages also offer LIFO,[^4] which isn't one of the AASB 102 cost formulas.[^1]
Negative stock :: Which locations may go below zero, and who clears it? :: Block it by default. Where it is allowed, issues can be costed at a default price or at zero, which distorts margin until corrected.[^4]
Adjustments :: Who can adjust stock, and who reviews it? :: Unreviewed adjustment is how shrinkage disappears. Set count limits by user, with anything outside them held for review.[^5]
Obsolescence :: How is aged stock identified and provisioned? :: If only at year-end, the provision is always a surprise.
Consignment :: Do we hold stock we do not own, or vice versa? :: Track the owner on the stock record. Supplier-owned stock posts no value until ownership passes, often just before use.[^6] Your goods at a dealer stay yours until the dealer controls them.[^7]
Vans and sites :: Is each van or site a location with a holder? :: Set it up as one, replenish by transfer and count it. [Field service](/guides/field-service) then consumes from the van to the job.
```

## Scope lines this usually becomes

```scope
Show on-hand, allocated, available and quarantined quantity by location in real time :: standard :: Ask for the definition of "available" and test it with a held lot.
Convert buying, stocking, issuing and selling units using item-specific factors :: standard :: Clean the conversions before migration.
Trace any lot or serial from supplier receipt to customer and back :: configure :: Depends on capture at every step, returns included.
Generate counts by item class and low-stock trigger, with recounts outside tolerance :: configure :: Agree classes, tolerances and who approves.
Block negative stock by location, with named exceptions reported daily :: configure :: Decide the exceptions with operations and finance together.
Hold supplier-owned stock at no value and create the purchase on use :: configure :: Check planning, counting and invoicing for owned stock as well.
Transfer, count and consume van and site stock from a mobile device offline :: validate :: Depends on coverage on site and which field app is chosen.
Write down stock item by item, with reason, approval and reversal :: configure :: Many teams keep the assessment in a spreadsheet and post a journal.
Reconcile the stock ledger to the general ledger at every period end :: standard :: Block manual journals to the stock control account.
```

## Metrics and KPIs to track

```metrics
Count accuracy :: Cycle count variance, by value and by line.
Stock turns :: By category and location.
Days of inventory :: Against target, trended.
Obsolete and slow-moving :: Value and share of total.
Stockout frequency :: Demand unmet from available stock.
Adjustment value :: Net and absolute, by reason code. Net alone lets gains hide losses.
Negative stock lines :: Items below zero at close of day, and how long each has been there.
```

## Australian specifics

- **Tax value can differ from book value**: The ATO accepts cost, market selling value or replacement value, chosen item by item and year by year.[^2] The accounts still follow AASB 102, so plan for both if tax uses a different basis.
- **Public sector and not-for-profit stock**: Goods held to give away or for a nominal charge are measured at cost adjusted for lost service potential, not at the lower of cost and net realisable value.[^1]

Next: [purchase orders and receipting](/guides/purchase-orders-and-receipting), [master data management](/guides/master-data-management) and [logistics](/guides/logistics).

## Sources

```sources
AASB 102 Inventories (compiled, periods beginning before 1 January 2027) :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/aasb-102-dec-2021 :: Cost, cost formulas, standard cost, write-downs and not-for-profit stock
Valuing trading stock :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/income-deductions-and-concessions/income-and-deductions-for-business/accounting-for-trading-stock/valuing-trading-stock :: Year-end stocktake and tax valuation methods
Simplified trading stock rules :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/income-deductions-and-concessions/income-and-deductions-for-business/accounting-for-trading-stock/simplified-trading-stock-rules :: When a small business can skip the formal stocktake
Inventory costing FAQ :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/cost-management/inventory-costing-faq :: Costing methods on offer and what negative stock does to cost
Cycle counting :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/warehousing/cycle-counting :: Count triggers, user limits and pending review
Set up consignment :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/inventory/consignment :: Supplier-owned stock and the change of ownership
AASB 15 Appendix B, application guidance :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/node/4008 :: Goods held by a dealer on consignment
```
