---
slug: warehouse-management
source: authored
checked: 2026-12-25
intro: >-
  Warehouse management controls what happens to stock between the dock it arrives on and the truck it leaves on: where it is put, how it is picked, and who touched it.
  When the system and the floor disagree, orders ship short, people walk further and the stock figure in the ledger stops being believed.
---

## Why it matters

- **Orders depend on location**: A stock record that says twelve, with no bin, still sends someone looking.
- **Labour is movement**: Today's putaway decides how far pickers walk tomorrow.
- **Traceability is captured here**: A lot missed at the dock can't be reported later. Food manufacturers, wholesale suppliers and importers must have a recall system.[^10]
- **People share the floor with plant**: A business must eliminate traffic hazards, or minimise them, as far as is reasonably practicable.[^8]

## The basic warehouse management workflow

Every move leaves a record of item, quantity, place, person and time.

```steps
Expected arrivals loaded :: Purchase orders, transfers and authorised returns are visible to the dock before the truck is.
  - Ask regular suppliers for a despatch advice that lists each pallet's serial number and contents.[^7]
Goods received :: The receiver checks quantity and condition against the order, then labels each pallet or carton.
  - Capture lot, serial and expiry now.
  - Send failures and unknown items to a held location.
Putaway directed :: The system proposes a bin using item, size, storage condition and space.
  - Scan the bin on arrival. A putaway confirmed at the dock is a guess.
Pick faces replenished :: Stock moves from bulk to picking locations on a minimum level, or because released orders need it.
Orders released and picked :: Orders are grouped by carrier, cut-off or zone and sent to pickers.
  - Record a short pick at the bin, with a reason.
Packed and checked :: Items are confirmed against the order, then weighed, measured and labelled.
Dispatched :: The load is scanned onto the vehicle, and that event issues the stock.
Counted and corrected :: Bins are counted through the year, and differences are investigated before they are posted.
```

## What a current-state map usually misses

```checks
Stock on the floor but not in a bin :: Overflow sits in an aisle marked with chalk. The people who know where it is go on leave in January.
The picker who fixes a short alone :: They take from another bin and say nothing. Two bins are now wrong, and the count team blames receiving.
Order changes made by phone after release :: Sales rings the dispatch desk. The box is right, the pick record is wrong, and the invoice follows the record.
Items that won't scan :: New lines arrive with no barcode or carton size. The receiver writes a code by hand or skips the step.
The queue of failed messages :: Two systems means some transactions get stuck between them. Ask who opened that queue this morning.
Holds that exist in one system only :: Quality blocks a lot in the ERP and the warehouse system keeps picking it, or the reverse.
Loaded Friday, posted Monday :: The truck has gone and stock still shows on hand. Compare gate times with issue times around month-end.
One login per handheld :: The device stays signed in all shift. Every pick, count and adjustment belongs to whoever arrived first.
```

## Where the ERP stops and the warehouse system starts

Bin-level work can run inside the ERP or in a separate system. If separate, agree one owner for each of these.

- **Orders and value**: The ERP usually keeps customers, suppliers, prices, orders and the ledger. Dynamics 365's warehouse-only mode, for example, can leave all order and financial processing to an external system.[^1]
- **Item data**: The ERP usually sends items, unit conversions and barcodes. Nothing scans until they arrive.
- **Bins and tasks**: The warehouse system owns these. The ERP needs a total by site and status.
- **Confirmations**: Receipts, dispatches and counting results come back as messages. A failed one needs correcting and resending.[^2]
- **Reconciliation**: Compare on-hand by item, lot and status every day, on a cut-off both sides share. Post a difference only once someone can explain it.

## How a business implements it

### For small businesses

- **Name every location**: Label bins, floor spots and vans before buying anything.
- **Scan two events**: Start with receipt and dispatch, then add bin moves.
- **Count a few bins a day**: Fix the cause the same day.

### For medium-sized enterprises

- **Directed work**: Let rules choose the bin, and record each override.
- **Clean item data first**: Weigh and measure the fast movers. Bin and carton rules fail without it.
- **Personal logins**: Use a badge or PIN, so each scan belongs to a person.

### For large enterprises

- **One design, local settings**: Share process and messages. Let layout and equipment differ.
- **Release by capacity**: Balance waves against people and dock doors.
- **Automation last**: Prove bin accuracy before connecting conveyors or robots to it.

> A warehouse system does not fix inaccurate stock. Load wrong balances and it sends people to empty bins faster. Count every location at cutover, with movement frozen.

## What solutions are out there?

The market splits between bin features in the ERP, an advanced warehouse module from the same vendor, and a separate specialist system.

- **ERP bin tracking**: Bins, lots and simple pick lists. Suits a small store with manual work.
- **Dynamics 365 Supply Chain Management**: Directed work and a mobile app, used with its own orders or in a warehouse-only mode for another ERP.[^1]
- **SAP S/4HANA**: Offers Stock Room Management for simple bin control, and Extended Warehouse Management either embedded or as a separate system. SAP's course material ends the right to use classic Warehouse Management on 31 December 2025.[^9] SAP later gave most older functions until the end of May 2026, and until 2030 under a cloud subscription.[^11] Check your contract.
- **NetSuite WMS**: Guides picking on a mobile device, including bulk and multiple-order picks.[^6]
- **Specialist warehouse systems**: Cover high volume, automation or many clients' stock in one building.
- **Third-party logistics providers**: They run their own system. Put messages and count rights in the contract.

The choice turns on daily order lines, lot and expiry rules, automation, and how much integration you can support.

## Configuring the solution

Walk the floor with these before anyone opens a configuration screen.

```qa
Bin design :: Which locations are pick faces, bulk, staging, quarantine and returns? :: Give each type its own rules. Mark which can hold mixed items or lots.
Putaway :: What decides the bin, and what happens when nothing fits? :: Order the rules, then add a catch-all location. In Dynamics 365 you choose whether work stops or is created with no location.[^3]
Lots and expiry :: Does the customer choose the lot, or does the warehouse? :: Settle this per item. Dynamics 365 uses one reservation structure when the customer names the batch and another when the picker finds it.[^4]
Replenishment :: Minimum level, order demand or both? :: Set levels for fast movers. Test a morning when demand empties the face mid-pick.
Pick method :: Single order, batch, zone or wave? :: Match it to order profile. One-line orders and pallet orders need different methods.
Short picks :: What may a picker do at an empty bin? :: Allow a second bin only when the system offers it. Trigger a count of the first.
Counting :: Who sees the expected quantity, and who accepts a difference? :: Hide it. Dynamics 365 never shows it and holds counts outside a worker's limits for review.[^5] Check who is exempt.
Pallet labels :: Which pallet identity does everyone scan? :: The GS1 label carries a serial number, the SSCC, on every logistic unit. Put a new label on a rebuilt pallet and keep the link to the old one.[^7]
Devices :: What happens when Wi-Fi drops or a battery dies? :: Walk the racks with a device. Write a paper fallback and say who keys it in, by when.
```

## Scope lines this usually becomes

```scope
Every receipt, move, pick and count records user, device, bin and time :: standard :: Only true if logins are personal.
Lot, serial and expiry are captured at receipt and checked at pick :: configure :: Decide item by item. Test a wrong lot.
Putaway proposes a bin by item type, size, storage condition and available space :: configure :: Needs measured items and bins.
Pick faces refill from bulk before released orders run them empty :: configure :: Test with a peak day's orders.
A short pick prompts another bin or a backorder, and triggers a count :: configure :: Ask to see all three from one pick.
Held stock cannot be picked in either system within an agreed time :: gap :: Usually interface work. Agree the minutes.
Failed warehouse messages alert a named owner and can be corrected and resent :: validate :: Depends on the integration tool and who watches it.
Stock on hand agrees daily between ERP and warehouse system, by item and status :: validate :: Ask who supplies the comparison.
Receiving and picking continue through a network outage :: validate :: Ask for a demonstration with the network off.
```

## Metrics and KPIs to track

```metrics
Dock to stock time :: Truck arrival to stock available in a bin.
Bin accuracy :: Bins where item, lot and quantity all match, divided by bins counted.
Pick accuracy :: Lines picked without error, divided by lines picked. Count errors found by customers too.
Short pick rate :: Lines short at the bin while the system showed stock.
Unposted messages :: Warehouse transactions failed or waiting, by age.
System balance gap :: Items where ERP and warehouse quantities differ, with days open.
```

## Australian specifics

- **Traffic management**: Safe Work Australia's warehousing guide calls separating pedestrians from forklifts the best way to reduce injuries. Visiting drivers and contractors must know the site's traffic rules.[^8] The state, territory or Commonwealth regulator enforces the law. Bring [health and safety](/guides/health-and-safety) in before aisles and pick paths are fixed.
- **Food**: Only accept food if you can identify it and its supplier's name and address. Food Standards Australia New Zealand also advises recording batch, quantity, date and customer for what you send out.[^10] Test a trace both ways.

Next: [inventory management](/guides/inventory-management), [purchase orders and receipting](/guides/purchase-orders-and-receipting), [logistics](/guides/logistics), [returns and credits](/guides/returns-and-credits), [quality control](/guides/quality-control) and [middleware](/guides/middleware).

## Sources

```sources
Warehouse management only mode overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/warehousing/wms-only-mode-overview :: Splitting warehouse work from orders and finance
Exchange data between systems :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/warehousing/wms-only-mode-exchange-data :: Messages between an ERP and a warehouse system, and failed ones
Work with location directives :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/warehousing/create-location-directive :: Putaway and pick rules, and what happens without a location
Flexible warehouse-level dimension reservation policy :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/warehousing/flexible-warehouse-level-dimension-reservation :: Customer-chosen and warehouse-chosen batches
Cycle counting :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/warehousing/cycle-counting :: Blind counts, worker limits and pending review
Picking orders :: Oracle NetSuite :: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1541442950.html :: Mobile picking methods in NetSuite WMS
GS1 Logistic Label Guideline :: GS1 :: https://ref.gs1.org/guidelines/logistic-label/ :: Pallet serial numbers, despatch advice and relabelling
Traffic management: guide for warehousing :: Safe Work Australia :: https://www.safeworkaustralia.gov.au/sites/default/files/2021-04/Traffic%20management%20guide%20for%20warehousing.PDF :: Traffic duties and separating people from forklifts
Positioning warehouse management :: SAP Learning :: https://learning.sap.com/courses/exploring-business-processes-for-supply-chain-execution-in-sap-s-4hana-cloud-private-edition/positioning-warehouse-management :: SAP's warehouse options and the end date for classic Warehouse Management
Food traceability :: Food Standards Australia New Zealand :: https://www.foodstandards.gov.au/business/food-safety/food-traceability :: Recall system duty and traceability records
Compatibility packs extension, February 2026 :: SAP :: https://assets.dm.ux.sap.com/sap-user-groups/pdfs/260204_compatibility_packs_extension.pdf :: Later end dates for older functions in S/4HANA
```
