---
slug: materials-management
source: authored
checked: 2026-12-25
intro: >-
  Materials management is making sure production has what it needs, when it needs it, without holding more than it should.
  It sits between planning and the shop floor, and it is where planning assumptions meet physical reality.
---

## Why it matters

A production schedule is a plan about materials. If the materials are not there, the schedule is a forecast of disappointment; if there are too many, the working capital is sitting in a warehouse.

- **It gates production**: A missing component stops a line regardless of what else is ready.
- **It ties up cash**: Raw materials and work in progress are working capital with a holding cost.
- **It depends on bill of materials accuracy**: MRP calculates from the bill of materials, stock and the master schedule.[^1] A wrong bill gives a wrong order.

## The workflow

```steps
Requisition creation :: Demand generated from the production plan and the bill of materials, not from observation of empty shelves.
Purchase order management :: Requirements converted to orders against contracted suppliers and lead times. See [purchase orders and receipting](/guides/purchase-orders-and-receipting).
Inventory receipt :: Materials received, inspected where required, and made available to production.
Shortage review :: Orders due to start are checked against stock and confirmed receipts, far enough ahead to do something.
Staging and issue :: Components picked to the line or the job, with lot recorded where it matters.
  - Return what wasn't used, and record it.
Consumption recording :: Use, scrap and substitution posted against the order.
Inventory replenishment :: Stock levels maintained against consumption, lead time and variability.
  - Choose the rule per item: order for each requirement, batch by period, or top up between a minimum and a maximum.[^2]
```

> Bill of materials accuracy is the input to everything. A BOM that is two revisions behind the shop floor produces shortages that look like supplier failures and are not.

## What a current-state map usually misses

```checks
The line-side buffer :: Operators keep their own stock so they never run out. The system has already issued it, so nobody plans or counts it.
Borrowing between jobs :: Parts are taken from tomorrow's order to finish today's. The shortage moves, and the record doesn't.
The expediting list :: Someone phones suppliers every morning from a spreadsheet. That list is the real plan, and it holds dates the system lacks.
Free-issue and customer-supplied material :: It arrives with no purchase order and has no obvious place in the system. Ask who owns it and who counts it.
Material waiting on inspection :: Planning may count it as available. The line finds out that it isn't.
Consumables outside the bill :: Glue, gas, labels and fixings stop a line as surely as a main component, and are bought on a hunch.
Minimum order and pack sizes :: Buyers round up outside the system. The excess turns up later as slow stock.
```

## What you need in place

- **Accurate bills of materials**: Version-controlled and matching what is actually built.
- **Real lead times**: Measured from supplier performance, not quoted at contract signing.
- **Safety stock set on variability**: A buffer for variation in demand,[^1] and for late supply as well. Calculate it, and recalculate when the pattern changes.
- **Consumption recording**: Backflush or issue, but recorded, or stock diverges immediately. Backflushing assumes the bill is right, so real over-use needs its own entry.
- **Scrap and yield factors**: In the plan, or runs come up short. Expected loss belongs in product cost. Abnormal waste is expensed when it happens,[^3] so record the two separately.
- **Shortage visibility**: Before the run, not at the line.

## Questions to ask

```qa
BOM accuracy :: When was each bill of materials last verified against the build? :: Drift here causes shortages nobody can explain.
Lead times :: Are they measured or quoted? :: Quoted lead times are a negotiating position.
Safety stock :: How was it calculated? :: If nobody can say, it is either too much or too little.
Consumption :: How is material issue recorded? :: Each unrecorded issue leaves the stock record overstated. Where use is estimated, as from a tank, set a routine for correcting negative stock.[^4]
Shortages :: How far ahead do we see a shortage? :: The answer determines whether it is a decision or a crisis.
Yield :: Are scrap and yield in the plan? :: Planning at one hundred percent yield leaves no room for normal loss.
Supplier-owned stock :: Does any supplier hold stock at our site? :: Ownership usually passes just before use, and that step raises the purchase.[^5] Make it part of the issue process.
```

## Scope lines this usually becomes

```scope
Generate purchase and transfer suggestions from the production plan and bills of materials :: standard :: Depends on lead times and stock being right.
List shortages by production order for a chosen number of days ahead :: standard :: Test with stock on inspection hold.
Set the replenishment rule, safety stock and order multiples per item and site :: standard :: Budget time to set values. Defaults aren't a decision.
Recalculate safety stock from actual demand and supplier lead time variation :: configure :: Ask what the calculation uses and how often it runs.
Deduct components automatically on reported output, with manual entry for over-use :: configure :: Choose by item. Traced items usually need a scan.
Move material to the line on an empty-bin signal :: configure :: Check whether it creates a transfer or a purchase.
Track customer-supplied material by owner, at no value, against the job :: validate :: Ownership tracking varies widely between products.
```

## Metrics and KPIs to track

```metrics
Material availability :: Production orders started with all materials available.
Shortage frequency :: Lines stopped for material, and hours lost.
BOM accuracy :: Verified bills against total.
Inventory turns :: Raw material and work in progress.
Supplier lead time variance :: Actual against planned.
Scrap rate :: Against yield assumption.
```

Next: [inventory management](/guides/inventory-management), [production planning](/guides/production-planning), [product lifecycle management](/guides/product-lifecycle-management) and [procurement](/guides/procurement).

## Sources

```sources
Supply Planning Glossary :: Oracle NetSuite :: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_163664509886.html :: What MRP reads, and the purpose of safety stock
Coverage settings :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/master-planning/coverage-settings :: Replenishment rules per item
AASB 102 Inventories (compiled, periods beginning before 1 January 2027) :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/aasb-102-dec-2021 :: Treatment of abnormal waste
Inventory costing FAQ :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/cost-management/inventory-costing-faq :: Estimated consumption and correcting negative stock
Set up consignment :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/inventory/consignment :: When supplier-owned material becomes yours
```
