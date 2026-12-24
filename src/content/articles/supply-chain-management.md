---
slug: supply-chain-management
source: authored
checked: 2026-12-25
intro: >-
  Supply chain management covers what the organisation buys, holds, moves and delivers.
  In the value stream model it spans plan-to-replenish and the delivery half of order-to-cash, which is why it touches both the customer promise and the balance sheet.
---

## Why it matters

Supply chain decisions become financial outcomes with a delay. Stock bought today is working capital now and can be obsolete later. A supplier chosen on price alone can become a service failure after the contract is signed.

- **It covers more than buying**: The industry reference model, SCOR DS, spans planning, ordering, sourcing, transforming, fulfilling and returning, with an orchestration layer over them.[^1]
- **It ties up working capital**: Inventory is cash that has already been spent and not yet earned.
- **It determines the customer promise**: Availability is what makes a delivery date real.
- **It carries concentration risk**: Single-source dependency is invisible until it is not.

## The workflow

```steps
Supply and demand planning :: Requirements compared with stock and capacity, and the gaps turned into actions.[^1]
  - Separate the forecast, the safety stock setting and the person who overrides both.
Supplier management :: Suppliers [qualified](/guides/supplier-onboarding), contracted and measured against what was agreed.
Purchase ordering :: Demand converted to commitment, priced from contract rather than memory.
Goods receiving :: What arrived recorded accurately and promptly. Three-way matching holds an invoice billed for more than was received, beyond tolerance.[^2]
Inventory control :: [Stock](/guides/inventory-management) counted, valued, located and aged, with accuracy verified rather than assumed.
Order fulfilment :: Customer demand met from available stock or capacity, allocated by policy.
Logistics management :: [Movement](/guides/logistics) planned, executed and tracked through to proof of delivery.
Returns :: Goods coming back inspected, credited and sent to stock, repair, supplier or disposal.
  - Returns from customers and returns to suppliers are different processes with different owners.
```

> Stock accuracy is the constraint on everything else. Planning, promising and fulfilment all read the same number, so one error reaches all three.

## What you need in place

- **Accurate stock on hand**: With cycle counting to prove it, not an annual stocktake to correct it.
- **Contracted pricing as data**: So orders price themselves.
- **Receipting discipline**: Prompt and accurate, because payables and stock both depend on it.
- **Allocation policy**: Who gets constrained stock, decided in advance.
- **Supplier performance measurement**: On-time and in-full, measured rather than felt.
- **Landed cost**: Decide with finance how freight, duty and handling reach the item cost. If they sit in overheads, product margin looks better than it is.

## Questions to ask

```qa
Stock accuracy :: What is our count accuracy, measured by cycle count? :: Everything downstream inherits this number.
Working capital :: How much cash is in stock, and how old is it? :: Ageing is where obsolescence hides.
Concentration :: Which items have a single supplier? :: Name them before you need to.
Receipting :: How quickly are receipts recorded? :: Lag here blocks invoices and misstates stock.
Landed cost :: Do freight and duty reach the item cost, or sit in overheads? :: Agree the treatment with finance before comparing product margins.
Allocation :: Who decides when there is not enough? :: Policy, or whoever escalates loudest.
```

## What a current-state map usually misses

```checks
The planner's spreadsheet :: The system suggests an order and the planner exports it, changes it and types it back. The rules that matter live in that file.
Stock that is in the system but cannot be used :: Quarantined, damaged, reserved or expired stock counts as available until someone checks the shelf.
Transfers between sites :: Goods leave one location and arrive at another days later. Ask what the system shows in between, and who fixes the difference.
Stock nobody records :: Van stock, site stores, consignment and customer-owned goods often sit outside the count.
Substitutions :: The warehouse sends the nearest equivalent. The order, the stock record and the invoice then disagree.
Units of measure :: Bought by the pallet, stored by the carton, issued by the unit. One wrong conversion corrupts stock and price together.
```

## Scope lines this usually becomes

```scope
Replenishment suggestions show the demand, stock and lead time behind each quantity :: standard :: Test with an item that has erratic demand.
Planners can override a suggestion and the reason is kept :: configure :: Ask what proportion is overridden today.
Stock in transit between sites is visible and belongs to one location :: standard :: Confirm how short deliveries are resolved.
Constrained stock is allocated by an agreed priority rule :: configure :: The business has to agree the rule first.
Freight, duty and handling are added to item cost when goods are received :: configure :: Confirm how estimates are trued up to the actual bills.
Cycle counts are scheduled by item value and movement, with variances approved :: configure :: Check counting on a handheld device.
Batch or serial numbers trace from supplier receipt to customer delivery :: validate :: Depends on which items need tracing, and why.
Supplier on-time and in-full results come from receipts against promised dates :: configure :: Only works if promised dates are kept current.
```

## Metrics and KPIs to track

```metrics
Inventory accuracy :: Cycle count variance by value and by line.
Stock turns :: By category, against target.
Inventory ageing :: Value by age band, and obsolescence provision.
Supplier on-time in-full :: By supplier, against contract.
Fill rate :: Demand met from available stock.
Receipting lag :: Delivery to receipt recorded.
```

## Australian specifics

- **Modern slavery**: Entities with consolidated revenue of $100 million or more report on the risks in their operations and supply chains.[^3] Hold country of supply and category against each supplier, so you can show where the risk sits.
- **Outsourced warehouse and delivery labour**: In Victoria, a business using workers supplied by a labour hire provider must use a licensed one.[^4] Check whether each arrangement counts.

For the buying half in detail, see [procurement](/guides/procurement) and [purchase orders and receipting](/guides/purchase-orders-and-receipting).

## Sources

```sources
SCOR Digital Standard :: Association for Supply Chain Management :: https://www.ascm.org/corporate-solutions/standards-tools/scor-ds/ :: The level 1 supply chain processes, including planning and returns
Two-, three- and four-way matching :: Oracle :: https://docs.oracle.com/cd/A60725_05/html/comnls/us/ap/point04.htm :: Quantity billed tested against quantity received
Modern Slavery Act :: Attorney-General's Department :: https://www.ag.gov.au/crime/modern-slavery/modern-slavery-act :: Who reports on supply chain risks
Labour hire hosts :: Labour Hire Authority (Victoria) :: https://www.labourhireauthority.vic.gov.au/host/ :: Host duty to use licensed providers
```
