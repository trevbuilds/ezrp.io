---
slug: production-planning
source: dx-guides
checked: 2026-12-25
intro: >-
  Production planning schedules, coordinates and optimises materials and production so goods are made on time and within budget.
  It sits directly on inventory levels, production efficiency and customer satisfaction — get it wrong and every one of those moves at once.
---

## Why it matters in an ERP context

Planning inside the ERP puts demand, stock, open orders and capacity in one calculation, which is what makes decisions defensible and responses to demand quick. Planned outside it — in a spreadsheet beside the system — the plan and the stock position drift apart from the next transaction onwards.

## The workflow

```steps
Demand forecasting :: Estimate future demand from history, known events and what sales is about to sign.
  - Decide how sales orders use up the forecast, or the same demand is counted twice.
Master scheduling :: Set the build schedule for finished items: what, how many and by when.[^1]
Material requirements planning :: Determine the materials and components needed to meet the schedule.
  - MRP takes the bill of materials, stock and the master schedule, and recommends orders.[^1]
  - Read the exception messages. They show what no longer fits the plan.
Capacity planning :: Assess the production capacity needed to hit the goals in the timeframe available.
  - Start with a rough cut: convert the master schedule into load on the key resources.[^2]
Scheduling :: Schedule production tasks in detail against available resources and constraints.
Firming and release :: A planner turns suggestions into real purchase, transfer and work orders.
  - Check material, tooling and labour before release, not after.
Execution :: Initiate and monitor production, holding to schedule and specification.
Review and adjustment :: Evaluate performance against plan and adjust schedules, capacity or material plans.
```

> The review step is the easiest one to skip, and it is the one that makes the next forecast better. A plan nobody reviews is a guess that repeats.

## What a current-state map usually misses

```checks
The planner's spreadsheet :: MRP runs, then the real sequence is built in a workbook. Ask to see what was on the floor today and trace where it came from.
Suggestions nobody reads :: Hundreds of old planned orders and messages mean the run is ignored. Buyers and planners are working from something else.
The verbal priority change :: A customer rings, a job jumps the queue, and nothing records which orders slipped because of it.
Shared operators and tooling :: The machine shows free time but the setter or the mould is somewhere else. The schedule looks feasible and isn't.
Outside processing :: Plating, heat treatment or cutting leaves the site mid-route. It needs a purchase order, a transit time and a way to see it.
Set-up and changeover order :: The floor runs light to dark or thin to thick for good reason. If the rule lives with one person, the system will keep breaking it.
Rework and samples :: They use real capacity and appear on no schedule. The plan is then late for reasons nobody can point to.
```

## Choosing how to plan

**Make to stock** builds ahead of orders. The forecast drives it, stock protects service, and the risk is making the wrong thing. **Make to order** starts when the customer commits. Lead time and capacity drive it, and the risk is promising a date the floor can't meet. **Assemble to order** holds common parts and does the final assembly against the order.[^2] Most plants run more than one, so set the strategy per item and never for the whole site.

**Infinite scheduling** sequences the work from the route and ignores whether the resource is already full.[^4] It is quick, and someone has to check the load by hand before the dates mean anything. **Finite scheduling** respects capacity and pushes the date out when there isn't any.[^3] It gives dates you can promise, but only if run times, calendars and existing load are right. A common middle ground is finite for the near term or the bottleneck, and infinite beyond that, which a finite capacity time fence sets up.[^3]

**Time fences** keep the plan still. Inside the planning time fence the system raises messages and creates no new planned orders.[^1] Without a fence, a small change at the top can throw lower-level plans around at every run, which planners call nervousness.[^2]

## What you need in place

- **Demand management**: Capturing and analysing demand signals to build forecasts worth acting on.
- **Resource allocation**: Assigning machines, labour and lines to production optimally rather than by habit.
- **Production order management**: Creating and managing production orders.
- **Product data management**: Products defined, including structures, components and the bill of materials. [Product lifecycle management](/guides/product-lifecycle-management) owns the changes.
- **Resource master data**: Machine, labour and production line information held as data, with calendars that match the shifts really worked.
- **Inventory parameters**: Stock levels, safety stock and reorder points set deliberately, on an accurate [stock record](/guides/inventory-management).
- **A replenishment rule per item**: Order for each requirement, batch by period, or top up between a minimum and a maximum.[^5] Expensive, irregular items suit the first.

## Implementing it

```steps
Define objectives :: Identify what the module is for — shorter lead times, lower inventory cost, or both.
Process mapping :: Document current production processes to find the gaps worth closing.
Configuration :: Tailor the system to the planning approach and integrate it with existing workflows.
Data migration :: Move product, inventory and resource data across. Fix bills, routes and lead times first.
Training and testing :: Train staff and test that planning behaves as intended.
  - Run the new plan beside the old one and explain every large difference.
Go-live and monitoring :: Launch, watch performance closely, and adjust.
```

## Questions to ask

```qa
Strategy :: Which items are made to stock, to order or assembled to order? :: Put the answer on the item record and review it when demand changes.
Capacity :: Which resources limit output, and are they scheduled finitely? :: Start finite scheduling on those. Everywhere at once needs data most plants don't have.
Fences :: How close to the start date can the plan change, and who can override it? :: Set the frozen period from real lead times and name one approver.
Run frequency :: How often does planning run, and who clears the messages? :: Match it to how fast demand moves, and give each planner their own list.
Scale :: Can the system scale with the business? :: Test against realistic order and SKU volumes, not the demo dataset.
Integration :: How well does planning integrate with the rest of the ERP and external systems? :: Confirm it reads live inventory and capacity.
Customisation :: What customisation is available for our requirements? :: Separate configuration from code before committing.
Support :: What support and training is offered? :: Pin down what is included and what is billable.
```

## Scope lines this usually becomes

```scope
Set make to stock, make to order or assemble to order per item :: standard :: Test an item that needs two strategies at once.
Plan net requirements through every bill level against live stock and open orders :: standard :: Confirm how held and consigned stock is treated.
Freeze the plan inside a set window and raise exception messages instead :: configure :: Agree the window per product family.
Schedule bottleneck resources to finite capacity and move dates when they are full :: configure :: Needs trusted run times and calendars.
Sequence work to minimise changeover by colour, size or tooling :: gap :: Often an advanced scheduling product. Validate volume and rules first.
Schedule machine, operator skill and tooling together for one operation :: validate :: Ask to see all three constraints in one demonstration.
Quote a delivery date from available stock, material and capacity :: configure :: Basic stock checks are common. Capacity-based promising needs more set-up.
Show which customer orders slip when a job is moved :: validate :: Ask for the trace from work order to sales order on screen.
```

## Metrics and KPIs to track

```metrics
Schedule adherence :: Orders finished in the planned period, counted against orders planned.
Forecast error :: Actual demand against forecast, by item and by how far ahead it was made.
Production efficiency :: Actual output against standard output for the period.
Capacity utilisation :: Hours used against hours available, on the resources that limit output.
Order fulfilment time :: Time from order placement to delivery.
Inventory levels :: Raw materials, work-in-progress and finished goods held.
Quality rate :: Share of products meeting quality standards.
Open exception messages :: Count and age, by planner.
```

Next: [materials management](/guides/materials-management), [manufacturing](/guides/manufacturing) and [supply chain management](/guides/supply-chain-management).

## Sources

```sources
Supply Planning Glossary :: Oracle NetSuite :: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_163664509886.html :: MRP, master schedule and planning time fence
Glossary, MRP and Supply Chain Planning :: Oracle :: https://docs.oracle.com/cd/A60725_05/html/comnls/us/mrp/gls.htm :: Rough cut capacity, assemble to order and nervousness (older release, terms only)
Finite capacity planning and scheduling :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/master-planning/planning-optimization/finite-capacity :: How finite scheduling moves dates and its time fence
Scheduling with infinite capacity :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/master-planning/planning-optimization/infinite-capacity-planning :: What infinite scheduling considers
Coverage settings :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/master-planning/coverage-settings :: Replenishment rules per item
```
