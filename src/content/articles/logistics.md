---
slug: logistics
source: authored
checked: 2026-12-25
intro: >-
  Logistics is the movement half of fulfilment: planning routes, executing transport, tracking delivery and handling what comes back.
  It is where the customer's experience of the order is actually formed.
---

## Why it matters

Everything upstream can be right and the customer still only sees the delivery. It is also the step that produces the evidence billing depends on.

- **It produces the evidence**: Proof of delivery supports the invoice and settles the dispute. Possession and customer acceptance are two of the signs AASB 15 uses to decide when control passes, so delivery terms affect when revenue is recognised.[^8]
- **It is a visible cost**: Freight is measurable per order, and often unmeasured per customer.
- **It carries a safety duty**: Booking, packing, loading and receiving heavy vehicle freight can each make a business a party in the chain of responsibility.[^1]
- **Returns erode margin quietly**: Reverse logistics needs its own costing, or it disappears into warehouse overhead.

## The workflow

```steps
Shipment release :: The warehouse confirms what is picked and packed, with actual weight, dimensions and any dangerous goods.
  - Ship what was packed. Weigh and measure it, and don't lean on item master weights.
Route planning :: Loads consolidated and sequenced against delivery windows and vehicle capacity.
  - Allow real loading, travel and rest time in the schedule.
Transportation execution :: Dispatch, carrier allocation and documentation.
  - Rate the load before it leaves, so an expected cost exists.
  - Record who took the goods, in which vehicle, and when.
Delivery tracking :: Status visible to the customer and to the people who will be asked.
Proof of delivery :: Quantity, condition, time and receiver captured at the door, including shorts and refusals.
Exception handling :: Failed, short, damaged and refused deliveries get a reason, an owner and a next step.
Freight settlement :: The carrier's invoice is matched to the expected cost, and differences are approved or disputed.
Return processing :: Goods received back, inspected, dispositioned, and the revenue and stock reversed.
```

> Capture proof of delivery in a form the system can act on. A signed paper docket in a driver's folder is evidence that delivery happened and no trigger for the invoice that should follow it.

## What a current-state map usually misses

```checks
The carrier's own portal :: Dispatch re-keys the order there and the consignment number never comes back. Tracking and invoice matching then rely on someone's memory.
Weight and size at packing :: If the carrier re-measures and charges more, nobody can argue. Ask who records the packed figures.
The short or refused delivery :: The docket is marked by hand and the invoice goes out in full. Follow one marked docket all the way to the credit note.
Freight nobody ordered :: Urgent couriers booked by phone or on a card. They skip rating, approval and recovery from the customer.
Goods between two warehouses :: Issued from one and not yet received at the other. Ask whose stock it is overnight and at period end.
Returns with no paperwork :: They sit in a corner of the dock with no owner. The customer waits for credit and stock is understated.
Pallets, cages and containers :: Loaned equipment moves with the goods and is tracked in a side spreadsheet, or not at all. Losses turn up as fees.
Who sets the delivery times :: Sales promises a slot and the schedule absorbs it. That decision affects speed and fatigue, and it needs to be on the map.
```

## What you need in place

- **Delivery windows as data**: Customer requirements the plan can respect.
- **Carrier rates in the system**: So freight cost is known per shipment rather than reconciled from invoices.
- **Freight matching with a tolerance**: The system's expected freight bill is matched to the carrier's invoice, small differences post to a reason code and the rest go to a person.[^5]
- **Proof of delivery captured electronically**: Feeding [billing](/guides/billing) automatically.
- **Tracking the customer can see**: Or your service desk becomes the tracking system.
- **A returns process with dispositions**: Credit, replace, scrap or send back to the customer. Each has its own stock movement and accounting.[^6]
- **Freight cost allocation**: To customer and product, or profitability by either is wrong.

## Questions to ask

```qa
Proof of delivery :: How is it captured, and does it trigger billing? :: Release the invoice from the delivery event, using delivered quantities. A paper docket holds up billing until it comes back.
Delivery terms :: At what point does the customer take control of the goods? :: Get finance to rule on each set of terms, then set the posting event to match.
Freight cost :: Do we know cost per shipment before the carrier invoice? :: If not, neither the carrier's invoice nor freight recovery can be checked.
Allocation :: Is freight allocated to customer and product? :: Unallocated freight hides unprofitable customers.
Returns :: What does a return cost us, end to end? :: Add freight, inspection, repacking, write-down and the time to raise the credit.
Return value :: At what cost does returned stock go back on the shelf? :: Link the return to the original sale. Without the link, stock value and the credit can both be wrong.[^6]
Visibility :: Can the customer see status without calling? :: Every call is a cost the system could have avoided.
Failed delivery :: What happens on a failed delivery attempt? :: Rework costs compound quickly when this is ad hoc.
Chain of responsibility :: Which of our roles schedule, consign, pack, load, receive or unload? :: List them by function, then decide what record shows each one did its part.
```

## Scope lines this usually becomes

```scope
Rate each load by carrier and service before dispatch and store the expected cost :: configure :: Depends on carriers supplying rate cards that can be loaded.
Send consignments to carriers and receive tracking events without re-keying :: gap :: Usually carrier integration or a third-party platform. List carriers by volume.
Capture signature, photo, time and actual quantity on a mobile device :: validate :: Depends on who drives. Contract carriers may only offer their own format.
Release the customer invoice from confirmed delivery, for delivered quantities only :: configure :: Agree the rule for shorts and refusals first.
Match carrier invoices to expected freight and route differences outside tolerance :: configure :: Check fuel levies and re-measure charges are separate lines.
Receive returns against the original sale with a disposition before any credit :: standard :: Test unannounced returns as well.
Allocate actual freight cost to order, customer and product :: configure :: Pick the basis: weight, volume or value.
Record load weight, loader, dispatch time and schedule changes for each heavy vehicle load :: validate :: Ask what the transport management system or carrier already holds.
```

## Metrics and KPIs to track

```metrics
On-time delivery :: Against the promised window.
Delivery in full :: Complete against ordered.
Freight cost per order :: And as a share of order value.
Freight invoice variance :: Carrier invoice against expected cost, by carrier and reason.
Failed delivery rate :: With cause.
Return rate :: Volume and value, by reason.
Proof of delivery lag :: Delivery to billing trigger.
```

## Australian specifics

- **Where the heavy vehicle law applies**: The Heavy Vehicle National Law applies in the ACT, NSW, Queensland, South Australia, Tasmania and Victoria, to vehicles over 4.5 tonnes gross vehicle mass. It has not commenced in WA or the NT, though their vehicles are covered once they enter a participating state. Amendments took effect on 1 August 2026.[^2]
- **Who is in the chain**: The driver's employer or prime contractor, the operator, scheduler, consignor, consignee, packer, loading manager, loader and unloader.[^1] It turns on the function performed, whatever the job title.[^3]
- **What the duty is**: Each party must eliminate public risk from its transport activities, or minimise it, so far as is reasonably practicable. The duty can't be transferred, and using a contractor doesn't end it.[^4] So an outsourced fleet still needs a line on your map.
- **Returns under consumer law**: A customer doesn't need the original packaging. The seller pays to collect large or heavy items, and can't send the customer to the manufacturer.[^7] Check your returns rules against this for faulty products, starting with any that insist on the box.

Next: [order to fulfil](/guides/order-to-fulfil), [fulfil to invoice](/guides/fulfil-to-invoice), [inventory management](/guides/inventory-management) and [revenue recognition](/guides/revenue-recognition).

## Sources

```sources
Heavy Vehicle National Law (Queensland), current :: Queensland Government :: https://www.legislation.qld.gov.au/view/whole/html/current/act-2012-hvnlq :: Section 5 list of parties in the chain of responsibility
Heavy Vehicle National Law and Regulations :: National Heavy Vehicle Regulator :: https://www.nhvr.gov.au/law-policies/heavy-vehicle-national-law-and-regulations :: Where the law applies, the mass threshold and the 2026 commencement
Regulatory Advice: Local Government as a CoR Party :: National Heavy Vehicle Regulator :: https://www.nhvr.gov.au/safety-accreditation-compliance/chain-of-responsibility/regulatory-advice/local-government-as-a-cor-party :: Parties decided by function
Regulatory Advice: The Primary Duty :: National Heavy Vehicle Regulator :: https://www.nhvr.gov.au/safety-accreditation-compliance/chain-of-responsibility/regulatory-advice/the-primary-duty :: What the duty requires and why it can't be contracted out
Reconcile freight in transportation management :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/transportation/reconcile-freight-transportation-management :: Freight bill matching, tolerances and reason codes
Sales returns :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/sales-marketing/sales-returns :: Dispositions and return cost
Repair, replace, refund, cancel :: Australian Competition and Consumer Commission :: https://www.accc.gov.au/business/problem-with-a-product-or-service-you-sold/repair-replace-refund-cancel :: Packaging, collection and who handles the claim
AASB 15 Revenue from Contracts with Customers, Recognition :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/node/4000 :: Paragraph 38 signs that control has passed
```
