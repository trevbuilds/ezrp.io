---
slug: maintenance-scheduling
source: authored
checked: 2026-12-25
intro: >-
  Maintenance and work management is the loop that turns a fault, an inspection or a due date into a planned job, done safely and recorded against the asset.
  It breaks where the work is quickest: the breakdown fixed by phone, the parts taken from the van and the order closed a week later from memory.
---

## Why it matters

- **Service and safety**: The person in control of plant must have it maintained, inspected and tested by a competent person.[^1]
- **Cost**: Planned work can be bundled, kitted and rostered. Emergency work buys parts at any price and sends whoever is awake.
- **Evidence**: Records for registrable plant are kept while the plant is in use and pass to whoever controls it next.[^1]
- **Asset history**: Renewal decisions use failure and cost history. That history only exists if orders are closed properly.
- **The ledger**: Each job is either an operating cost or part of an asset, and someone decides which.

## The basic maintenance workflow

Planned and reactive work join at planning and share the rest of the path.

```steps
Asset hierarchy and criticality :: Functional locations, equipment and spares are set up, then rated by the consequence of failure.
  - History can stay with the location, the equipment or both. Decide what follows an item when it is swapped.
  - A plan attached to the equipment stays with it when it moves. A plan attached to the location applies to whatever is installed there.[^2]
Maintenance strategy :: Each asset class gets a deliberate mix of preventive, condition-based and run-to-failure work.
  - Preventive work covers interval servicing, condition monitoring and tests that find hidden failures.[^3]
  - Run-to-failure can suit very low-criticality assets.[^3] Make it a written choice.
Trigger and request :: A due date, meter reading, condition alert or person raises the need for work.
  - A gatekeeper accepts, rejects or returns requests before anyone plans them.[^4] Merge duplicates here too.
  - Emergency work skips the queue and still gets an order number.
Planning :: The job is scoped with tasks, trades, hours, parts, tools, permits and estimated cost.
  - Estimated cost above a limit goes for approval before parts are [ordered](/guides/purchase-orders-and-receipting).
Parts and preparation :: Materials are reserved, bought or kitted, and the job stays off the schedule until they are ready.
Scheduling and dispatch :: Ready jobs are matched to people, access windows and outages for the coming week. Off-site crews overlap with [field service](/guides/field-service).
Permits and isolation :: Hazards are controlled and the plant is isolated, locked, tagged and tested before work starts.[^1]
Execution :: The crew does the work and records hours, parts, readings and what they found, on site.
Close-out :: Failure codes, follow-up work and test results are captured, then a supervisor accepts the job as technically complete.
  - Technical completion and financial closure are separate steps with separate owners.[^4]
Settlement and review :: Cost settles to an operating budget, a [project](/guides/project-costing) or an [asset](/guides/enterprise-asset-management), and the backlog and failure data feed next month's plan.
```

## What a current-state map usually misses

```checks
Orders raised after the work :: The night call is written up later, or never. Your worst failures then have the thinnest records.
The planner's whiteboard :: The weekly schedule is a spreadsheet, a board or a group chat. The system shows order dates nobody works to.
Deferral :: Someone decides an overdue service can wait. Find who, on what risk basis and where it is written.
Parts from outside the store :: Van stock, a trip to the trade counter on a card, or a part robbed from another machine. None of it reaches the order.
Permits on paper :: Permits and isolation sheets sit in a folder at the gate. The order closes with no link to them.
Contractor jobs :: The contractor closes work in their own system and sends an invoice. Hours, readings and failure codes stay with them.
Bulk closing :: Old orders are closed in one sweep to tidy the backlog. Completion figures jump and the history is empty.
```

## How a business implements it

### For small businesses

- **Start with the list**: Register the assets that stop work or need a statutory inspection.
- **One way in**: A single request form or number, with one person who screens every request.
- **Calendar plans first**: Load service dates before trying meters or sensors.

### For medium-sized enterprises

- **Separate planning from supervising**: A planner pulled into breakdowns stops planning.
- **Build job plans from repeat work**: Write the twenty commonest jobs first.
- **Connect the store**: Reserve parts against the order in [inventory management](/guides/inventory-management) so shortages show before the crew leaves.

### For large enterprises

- **One code set**: Common asset classes, work types and failure codes across sites, or fleet reporting won't work.
- **Prediction with a decision attached**: ISO 55001:2024 asks organisations to predict the behaviour of parameters that matter to their decisions.[^5] A sensor feed needs a rule for who acts and when.

> A preventive programme copied from manufacturers' manuals will generate more work than the crew can do. Everything goes overdue, and then nobody trusts the overdue list. Set the strategy by criticality and capacity.

## What solutions are out there?

The market splits between asset modules inside an ERP and specialist asset platforms that link to one.

- **SAP S/4HANA Asset Management**: Requests, planning, scheduling and completion as phases of an order inside SAP's ERP.
- **Oracle Fusion Cloud Maintenance**: Maintenance programs, forecasts and work orders within Oracle's supply chain suite.
- **Dynamics 365 Supply Chain Management, Asset Management**: Maintenance plans, requests and work orders, with cost held through project accounting.
- **TechnologyOne Enterprise Asset Management**: Asset register, condition, work scheduling and mobile within a SaaS ERP.
- **IBM Maximo Manage**: Specialist platform for work orders, job plans, failure codes and inventory, part of Maximo Application Suite.
- **Octave Attune EAM**: Specialist platform for assets, work orders and inventory. It was HxGN EAM until its recent renaming.

The choice turns on whether maintenance or finance has the harder requirements, and how much integration you can own.

## Configuring the solution

Answer these in order. Each plan depends on the ones above it.

```qa
Set the hierarchy :: Where will work be booked: the site, the system, the unit or the component? :: Go as deep as people will record history. Test it with ten real jobs.
Rate criticality :: What happens to safety, service and cost when this fails? :: Use a short matrix agreed with operations. Drive default priority and spares from it.
Define work types and priorities :: What counts as emergency, corrective, preventive and capital? :: Write one-line definitions with a response time each.
Load the plans :: Is the trigger time, usage or condition, and what happens when the last service was late? :: Choose fixed or floating intervals per plan. Load last-done dates, or every plan falls due on go-live day.
Build failure codes :: Which symptoms, causes and remedies would change a decision? :: Keep a short list per asset type, as [master data](/guides/master-data-management) with an owner.[^6]
Design the permit step :: Which jobs need a permit or isolation, and is that system staying? :: Make the permit a condition of starting. Confined space entry needs one completed in writing by a competent person, each time.[^8]
Set the capital rule :: When does a job become part of an asset? :: Day-to-day servicing is expensed. Replacement parts and major inspections that meet the recognition test are capitalised.[^7] Build it into the work type.
Equip the crew :: What must be captured on site, in gloves, with no signal? :: Cut close-out to the fields someone uses.
Plan the cutover :: Which open orders, plans and history come across? :: Bring open work, active plans and last-done dates. Archive history that won't map.
```

## Scope lines this usually becomes

```scope
Requests are screened, merged or rejected before they become work orders :: standard :: Agree the gatekeeper per site.
Plans trigger on date, meter reading or condition, whichever comes first :: configure :: Ask to see how a late service shifts the next date.
Work orders cannot be scheduled until parts, permits and approvals are ready :: configure :: Ready status is usually yours to define.
Overdue statutory work escalates to a named manager and cannot be silently deferred :: configure :: Deferral needs a reason, a risk rating and an approver.
A weekly schedule balances ready work against crew hours by trade and location :: validate :: Optimised scheduling is often a separate product.
Crews receive, complete and close work on a mobile device with no signal :: validate :: Test with your own devices, forms and dead spots.
Work cannot start on a permit job without an issued permit recorded :: gap :: Permit systems are often separate. Scope the link and its failure mode.
Labour, parts, plant and contractor cost post to the order and settle by work type :: standard :: Settlement rules need finance in the room.
Failure symptom, cause and remedy are mandatory at close-out for corrective work :: configure :: Short lists by asset type.
```

## Metrics and KPIs to track

```metrics
Planned work share :: Hours on planned orders divided by all maintenance hours.
Schedule compliance :: Jobs finished in the week they were scheduled, divided by jobs scheduled that week.
Preventive compliance :: Preventive jobs completed in their window, divided by those due.
Backlog in weeks :: Estimated hours of open approved work divided by available crew hours per week, by trade.
Break-in work :: Hours of unscheduled work done in the week, as a share of hours worked.
Mean time between failures :: Operating time divided by number of failures, by asset class.
Close-out quality :: Corrective orders closed with failure code, hours and parts, divided by all corrective orders closed.
```

## Australian specifics

- **Plant registration**: Some plant items must be registered before use. Under the model code, item registration runs for five years, and changes such as a relocation or loss of control are notified to the regulator within 14 days.[^1] Hold the number and expiry on the asset, and plan the renewal like any other inspection.
- **Check each regulator**: The plant code cited here is the national model. Read the version in force where you operate before you build inspection rules, as part of [compliance](/guides/compliance).

## Sources

```sources
Model Code of Practice, managing risks of plant in the workplace :: Safe Work Australia :: https://www.safeworkaustralia.gov.au/system/files/documents/1705/mcop-managing-risks-of-plant-in-the-workplace-v3.pdf :: Competent-person maintenance, isolation, records and plant registration
Preventive maintenance overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/asset-management/preventive-and-reactive-maintenance/preventive-maintenance-overview :: Plans attached to equipment versus location
Maintenance Framework, second edition :: Global Forum on Maintenance and Asset Management :: https://www.gfmam.org/sites/default/files/2021-02/GFMAM%20Maintenance%20Framework%20-%202nd%20Edition%20Final.pdf :: Maintenance types, criticality and run-to-failure
Introducing the phase model :: SAP Learning :: https://learning.sap.com/courses/implementing-sap-s-4hana-cloud-public-edition-asset-management/introducing-the-phase-model_d67a4149-addc-47a6-a93e-6f8c34d54323 :: Screening, preparation, technical completion and financial closure as separate phases
ISO 55001:2024 updated guidance on requirements :: ISO/TC 251 :: https://committee.iso.org/files/live/sites/tc251/files/guidance/ISO%20TC251%20ISO55001%20Rev3.pdf :: The predictive action requirement
Fault management in Asset Management :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/asset-management/setup-for-work-orders/fault-management :: Fault symptoms, areas and types set up per asset type, with lists of causes and remedies
AASB 116 Property, Plant and Equipment, recognition :: AASB :: https://standards.aasb.gov.au/node/79 :: Expensing servicing and capitalising replacements and inspections
Confined spaces code of practice 2021 :: WorkSafe Queensland :: https://www.worksafe.qld.gov.au/__data/assets/pdf_file/0025/72628/confined-spaces-cop-2021.pdf :: Written entry permits and who completes them
```
