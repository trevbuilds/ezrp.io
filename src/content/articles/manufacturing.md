---
slug: manufacturing
source: dx-guides
checked: 2026-12-25
intro: >-
  The manufacturing module carries the work from planning and scheduling through to execution, costing and analysis.
  It only earns its keep when it is integrated with supply chain, inventory and finance rather than run as a shop-floor island.
---

## Why it matters

- **Real-time visibility**: Production status is visible as it happens rather than reconstructed from paperwork at the end of a shift.
- **Cost control**: Materials, labour and overheads are tracked against the order, so profitability is measurable per product rather than per month.
- **Quality**: Inspection and compliance are built into the process instead of bolted on at the end.
- **Stock value**: Factory cost ends up in inventory on the balance sheet, so poor shop floor recording becomes a finance problem.
- **Integration**: Production data flows into the rest of the business, which is what makes planning and costing credible.

## The workflow

```steps
Production planning :: Demand forecasts and sales orders become a plan: what to produce, how much, and by when. See [production planning](/guides/production-planning).
Material requirement planning :: The system works out material needs from the bill of materials, stock and the master schedule, and recommends orders.[^1]
Scheduling :: Production is scheduled to optimise machinery, labour and materials. Finite scheduling moves the date out when a resource is full.[^2]
Release and issue :: The order is released once material, tooling and labour are ready, and components are issued to it.
  - Decide which items are issued by scan and which are deducted automatically as output is reported.
Execution :: Production is initiated, monitored and controlled, with progress, quality and issues captured live.
  - Report good, scrapped and reworked quantity separately.
  - Record downtime with a reason.
Quality control :: Integrated quality management confirms products meet standards and compliance requirements.
Order close and costing :: Finished goods go into stock, the order is closed, and actual cost across materials, labour and overheads is compared with standard.
  - Chase orders left open. Their cost sits in work in progress until someone closes them.
```

> Material requirement planning is only as good as inventory accuracy. If system stock does not match physical stock, MRP will confidently order the wrong things.

## What a current-state map usually misses

```checks
The whiteboard sequence :: The system has a schedule and the supervisor runs another one. Without the real one, the new scheduling rules will be built on fiction.
Substitutions on the floor :: A component runs out and an alternative goes in. If nobody records it, stock is wrong twice and traceability is broken.
Time booked at the end of the week :: Labour is entered from memory or spread evenly. Product cost then looks precise and isn't.
Scrap and rework with no transaction :: It gets binned or fixed quietly. The cost lands in a variance nobody can explain.
Offcuts, remnants and by-products :: They have value and go back on a rack without a record, so the next job buys new material.
Partly finished work at subcontractors :: It has left the building and still belongs to you. Ask how it is counted at period end.
Orders that never close :: Old orders hold cost in work in progress and keep components reserved. Ask for the oldest ten.
```

## What you need in place

- **Bill of materials management**: The components and quantities required to produce a product, held by version. Instructions belong with the routing.
- **Work centre and routing management**: Work centres and production lines defined, with the sequence of operations for each product.
- **Production order management**: Issuing, tracking and closing production orders.
- **Inventory management**: Raw materials, work-in-progress and finished goods tracked in real time. See [inventory management](/guides/inventory-management).
- **Quality management**: Quality standards and inspection procedures defined before go-live, not after the first recall. See [quality control](/guides/quality-control).
- **An overhead rule finance has agreed**: Under AASB 102, fixed production overhead goes into stock on the basis of normal capacity. When volume drops or plant sits idle, the unabsorbed part is an expense of the period.[^3]
- **A standard cost review cycle**: Standards are acceptable while they approximate actual cost.[^3] Variances post to their own accounts,[^4] and someone has to read them.

## Implementing it

```steps
Requirements gathering :: Understand the specific manufacturing processes and requirements this business runs.
Module customisation :: Configure the module to the workflows and rules the business actually uses. Change code only where configuration can't get there.
Integration :: Ensure data flows between manufacturing and the other ERP components.
User training :: Train staff on the new functionality and workflows.
Data migration :: Move existing production and inventory data across.
Testing and go-live :: Test thoroughly, then go live.
```

## Questions to ask

```qa
Process fit :: How does our current manufacturing process align with the module's functionality? :: Walk a real production order end to end rather than accepting a demo product.
Strategy :: What manufacturing strategies do we run — make-to-stock, make-to-order, or both? :: The answer changes how planning and scheduling are configured.
Planning integration :: How will material requirement planning integrate with supply chain? :: Confirm MRP reads live inventory, not a nightly snapshot.
Customisation :: What customisation is needed for our processes? :: Establish what is configuration, what is code, and what breaks on upgrade.
Recording :: Who records material, time, output and scrap, on what device, and when? :: Design it for gloves, noise and shift change. If it takes longer than the paper, the paper stays.
Costing :: Do we cost by standard or actual, and who explains the variances? :: Settle it with finance before the item master is loaded.
Improvement :: How will production data be used for decision-making? :: Decide which reports someone will actually read before building them.
```

## Scope lines this usually becomes

```scope
Build to the bill of materials and routing version in force on the start date :: standard :: Ask what happens to orders already released.
Report material, time, output and scrap from the shop floor as it happens :: configure :: Screens and devices need trialling on the floor.
Collect run time, count and downtime directly from machines :: gap :: Usually a manufacturing execution system or an integration.
Record a substitute component with approval and keep the lot trace intact :: configure :: Agree who can approve on night shift.
Send part-finished work to a subcontractor and receive it back into the route :: configure :: Test costing and stock ownership together.
Handle co-products, by-products and variable yield on one order :: validate :: Decisive for process manufacturers. Demonstrate with a real recipe.
Compare actual with standard cost per order, split by material, labour and overhead :: standard :: Depends on orders being closed on time.
Post work in progress to the ledger and reconcile it each period :: standard :: Include orders open for longer than a set age.
```

## Metrics and KPIs to track

```metrics
Production efficiency :: Efficiency of the production process against standard.
On-time delivery :: Share of orders delivered by the promised date.
Product quality rate :: Share of products meeting quality standards.
Cost variance per order :: Actual against standard, split by material, labour and overhead.
Aged open orders :: Production orders past their finish date, with the value held in work in progress.
Inventory turnover :: How quickly inventory is sold and replaced over a period.
```

## Where it connects

- **[Supply chain management](/guides/supply-chain-management)**: Material sourcing and inventory.
- **Sales and distribution**: Customer orders and demand planning.
- **[General ledger](/guides/general-ledger)**: Production costs, work in progress and financial analysis.

## Sources

```sources
Supply Planning Glossary :: Oracle NetSuite :: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_163664509886.html :: What MRP reads and what it recommends
Finite capacity planning and scheduling :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/master-planning/planning-optimization/finite-capacity :: How finite scheduling moves dates
AASB 102 Inventories (compiled, periods beginning before 1 January 2027) :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/aasb-102-dec-2021 :: Overhead absorption, normal capacity and standard cost
Inventory costing FAQ :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/cost-management/inventory-costing-faq :: Where standard cost variances post
```
