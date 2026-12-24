---
slug: enterprise-asset-management
source: authored
checked: 2026-12-25
intro: >-
  Enterprise asset management is how an organisation keeps the things it owns working: maintenance, lifecycle and the cost of both.
  For asset-intensive organisations — utilities, councils, transport, manufacturing — it is where a large share of the operating budget is planned, spent and explained.
---

## Why it matters

In an asset-intensive organisation the asset register is not a finance artefact; it is the operating model. The decision to maintain, refurbish or replace is made against condition and criticality, and it is made every day. ISO 55001:2024 now asks for a defined decision-making framework with stated criteria, so if you work to the standard, "the supervisor knows" won't do.[^1]

- **It holds a large share of the spend**: Maintenance labour, materials and contractors are big lines in the operating budget. Measure yours before you size the module.
- **It carries safety and regulatory obligation**: Under the model work health and safety laws, plant must be maintained, inspected and tested by a competent person, and registrable plant needs a record kept for as long as it is used.[^2]
- **It is where finance and operations disagree**: The financial register and the physical register describe the same assets differently, and reconciling them is real work.

## The workflow

```steps
Asset tracking :: The register maintained against what physically exists, with location, criticality and condition.
Preventive maintenance scheduling :: Work planned from time, usage or condition, against the regime each asset requires. The [maintenance and work management](/guides/maintenance-scheduling) guide covers the request-to-close loop in full.
Work order management :: Work raised, scheduled, resourced, executed and closed with actuals captured.
  - Emergency work starts by phone. The order still has to exist before parts and hours can land on it.
  - Failure is coded as symptom, cause and remedy at close-out. Free text can't be counted.[^3]
Asset performance monitoring :: Failures, downtime and cost tracked against the asset, not just the cost centre.
Replacement planning :: Renewal decided on condition, criticality and whole-of-life cost rather than age alone.
  - The renewal list feeds [portfolio and investment planning](/guides/portfolio-and-investment), where it competes with everything else.
  - A replaced part comes off the financial register when the new one goes on.[^4]
```

> The financial asset register and the maintenance asset register are often two different lists. Decide deliberately which is the master for which attribute, and reconcile on a cycle — otherwise depreciation runs on assets that were scrapped two years ago.

## What a current-state map usually misses

```checks
Work done before the order exists :: Breakdowns are phoned through and the order is raised afterwards, or never. Hours, parts and downtime on the worst failures go missing.
The depot spreadsheet :: Planners keep the real schedule outside the system because it is quicker to change. The map shows the system and nobody mentions the spreadsheet.
Assets with no owner :: Leased, gifted, contributed or third-party-maintained assets sit on one register or neither. Someone still inspects them.
Statutory inspections held by a contractor :: Certificates sit in the contractor's portal or a shared mailbox. When the contract ends, so does the evidence.
Swaps in the field :: A unit is changed over and the register still shows the old serial number. History, warranty and depreciation all follow the wrong item.
The renewal-or-maintenance call :: Somebody in finance reclassifies jobs at year end. That step is a second approval nobody drew.
Squirrel stock :: Vans and sheds hold parts that were expensed on issue. The system reports a stock-out while the part is on site.
```

## What you need in place

- **A hierarchy that matches how work is done**: Functional location and asset, so history stays with the location when the asset is swapped.
- **Criticality assessment**: What fails, how badly, and how quickly it must be restored.
- **Maintenance strategy per asset class**: Run-to-failure is a legitimate strategy when chosen, not when defaulted to.
- **Work order actuals**: Labour, materials and downtime captured, or cost per asset is fiction.
- **A link to finance**: Capitalisation of renewal work, and the depreciation consequence, through to the [general ledger](/guides/general-ledger).
- **Mobile capability**: Technicians record in the field or they record later, which means approximately. Check it works with no signal.

## Questions to ask

```qa
Registers :: Do the financial and maintenance registers agree? :: Match them line by line on a sample asset class before the design starts. The size of the gap sets the size of the data job.
Criticality :: Which assets would stop the service if they failed? :: This drives maintenance strategy and spares holding.
Actuals :: Do work orders capture real labour and materials? :: Without it, whole-of-life cost cannot be calculated.
Planned ratio :: What share of maintenance is planned rather than reactive? :: Trend it by asset class. A falling share is an early sign of a growing backlog.
Compliance :: Which inspections are legally mandated, and where is the evidence? :: List each one with its frequency, the competent person and where the record lives. Registrable plant records must be available for inspection and pass to the next owner.[^2]
Capitalisation :: When does maintenance become renewal? :: Day-to-day servicing is expensed. A replacement part or major inspection that meets the recognition criteria is capitalised, and what it replaces is derecognised.[^4] Write the rule down with worked examples.
```

## Scope lines this usually becomes

```scope
One asset hierarchy holds functional locations and equipment, with history kept when equipment moves :: standard :: Check history reports at both levels, not only on the equipment.
Every asset carries a criticality rating that sets default work order priority :: configure :: Agree the scale and who may change it before loading data.
Statutory inspections raise their own work orders and cannot be closed without evidence attached :: configure :: Ask to see the close-out block, not a reminder email.
Work orders post labour, parts, plant and contractor cost to the asset :: standard :: Contractor cost needs the purchase order linked to the work order.
Failures are coded by symptom, cause and remedy from a list per asset type :: configure :: Short lists get used. Long ones get "other".
Technicians complete and close work on a mobile device with no signal :: validate :: Test sync conflicts, photos and parts issue with your own devices.
Maintenance and financial registers reconcile each period, with exceptions reported by asset :: gap :: Usually a report or integration you design. Decide which system masters each field.
Capital work orders flow to an asset under construction and settle on completion :: configure :: Depends on the capitalisation policy being written first.
```

## Metrics and KPIs to track

```metrics
Planned maintenance ratio :: Planned work as a share of total maintenance hours.
Schedule compliance :: Planned work completed in its window.
Mean time between failures :: By asset class and criticality.
Asset availability :: Uptime for critical assets against target.
Maintenance cost per asset :: Against replacement value, trended.
Register reconciliation :: Variance between financial and maintenance registers.
Compliance inspection currency :: Mandated inspections completed on time.
```

## Sources

```sources
ISO 55001:2024 updated guidance on requirements :: ISO/TC 251 :: https://committee.iso.org/files/live/sites/tc251/files/guidance/ISO%20TC251%20ISO55001%20Rev3.pdf :: The 2024 requirement for a decision-making framework and criteria
Model Code of Practice, managing risks of plant in the workplace :: Safe Work Australia :: https://www.safeworkaustralia.gov.au/system/files/documents/1705/mcop-managing-risks-of-plant-in-the-workplace-v3.pdf :: Competent-person inspection, registrable plant and record keeping
Fault management in Asset Management :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/asset-management/setup-for-work-orders/fault-management :: Structured symptom, cause and remedy codes per asset type
AASB 116 Property, Plant and Equipment, recognition :: AASB :: https://standards.aasb.gov.au/node/79 :: Expensing servicing, capitalising replacements and inspections, derecognising what is replaced
```
