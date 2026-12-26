---
slug: field-service
source: dx-guides
checked: 2026-12-25
intro: >-
  Field service is Issue-to-Resolution carried out at the customer's site rather than over a phone line.
  It manages resources that are away from the business's own premises, and it only truly closes when the work has been recorded and billed.
---

## Why it matters in an ERP context

Field service bridges office processes and field operations. Done properly it keeps data flowing between the two, which is what makes scheduling, parts availability and invoicing agree with one another.

- **Customer satisfaction**: Service arrives when it was promised, with the right parts.
- **Resource utilisation**: Scheduling and dispatch that makes proper use of technician time and skills.
- **Visibility**: Real-time insight into what is happening in the field.
- **Inventory control**: Parts and equipment tracked against jobs rather than disappearing into vans.

## The workflow

Note that this sequence ends at billing. Confirming the job is not the end of the stream — capturing parts and labour is what connects field work back to revenue.

```steps
Service request creation :: Raised by a customer call, or automatically by a connected device.
  - Check entitlement first: warranty, contract, or chargeable. It decides who pays.
  - A planned job from a [maintenance schedule](/guides/maintenance-scheduling) enters here too.
Service order management :: Generate and schedule orders against priority, technician availability and location.
Dispatching :: Assign the order to a technician with the detail, parts and instructions needed.
  - Match skill, licence and site induction, not only distance.
  - Reserve parts, or book the visit after they arrive.
Service execution :: The technician performs the work and records what was done, what was used, and the customer sign-off.
  - Risk assessment comes before the tools do.
  - Extra work found on site needs a price and a yes before it starts.
Incomplete visit :: No access, wrong part or more work needed. The job goes back to be rescheduled with the reason, and stays open.
Review and close :: The office checks time, parts and photos, then releases the job for billing.
  - In some products completed and posted are separate statuses, and only the second can raise the invoice.[^1]
Billing and payment :: Invoice against the completed service and process payment. See [Invoice to Cash](/guides/invoice-to-cash).
```

## What a current-state map usually misses

```checks
Van stock nobody counts :: Parts are issued to the van and then vanish from the record. The truth is known only to the technician.
Parts bought on the way :: A technician stops at a trade counter and pays by card. The job cost misses it, and so does the invoice.
The review pile :: Completed jobs wait for one person to check them. It is unbilled revenue with no report.
The dispatcher's memory :: Who can work with whom, which customer has a dog, which site needs an induction. None of it is in the scheduling tool.
Warranty claims back to the maker :: You fix it free for the customer and could recover the cost. No one is assigned to claim it.
Dead spots :: Jobs finished without coverage are written up at night from memory, so times and parts are guesses.
```

## What you need in place

- **Service catalogue**: A defined set of services the business offers.
- **Resource management**: Technicians, their skills and their availability held as data.
- **Inventory management**: Parts and equipment needed for field work, tracked to the van and the job. Treating each van as a warehouse makes this possible.[^2] See [inventory management](/guides/inventory-management).
- **Scheduling and dispatch**: Tools that automate assignment rather than relying on a whiteboard.
- **Mobile access**: Applications that let technicians update job status in real time, including offline.
- **Customer portal**: So customers can request service, track status and pay.

## Built-in or specialist?

Some ERPs ship field service capability; specialist products exist for industries whose service model is unusual. The question is not which is better but whether the specialist's advantage outweighs another integration to maintain.

- **Compatibility**: Whether the product integrates without extensive customisation.
- **Functionality against need**: Whether its industry-specific features match what this business actually does.
- **Vendor support**: Whether there is real support and an active user community behind it.

> Industries with genuinely distinct field service models — telecommunications, utilities, healthcare equipment, heavy manufacturing — are where specialist tools earn their integration cost. Elsewhere, test the ERP's own module first.

## Questions to ask vendors

```qa
Integration :: How does the module integrate with the rest of the ERP? :: Confirm how inventory, CRM and accounting stay in step with field activity.
Scheduling :: Can it support real-time scheduling and dispatch? :: Test against a realistic day, including same-day reschedules.
Mobile :: Is there a mobile app for technicians, and what can it do? :: Check offline behaviour specifically — field work happens where coverage does not. Ask which functions stop. Purchase orders, returns and stock checks can be among them.[^3]
Parts :: How does it handle parts and inventory? :: Follow a part from warehouse to van to job to invoice. Try to use a part the van doesn't have, because some products let stock go negative.[^2]
Entitlement :: How does the system know if a job is warranty, contract or chargeable? :: It should come from the asset record, not from the technician's judgement on the day.
Safety :: What happens when a lone technician stops responding? :: Decide the check-in rule, who is alerted, and whether the app or another system does it.
```

## Scope lines this usually becomes

```scope
Jobs show warranty, contract or chargeable status before dispatch :: configure :: Needs a clean asset and contract register.
Scheduling matches skill, licence, location and parts availability :: configure :: Automatic optimisation is often a separate licence.
Technicians record time, parts, photos and sign-off with no coverage :: validate :: Test on your worst site with your own forms.
Parts used on a job reduce van stock and price onto the invoice :: configure :: Depends which system owns inventory.
Completed jobs not yet billed report daily by age :: configure :: The first report to ask for.
Incomplete visits return to the schedule with a reason and required part :: standard :: Agree the reason list.
Lone technicians have a timed check-in with an alert :: gap :: Usually a separate safety product or a procedure.
Warranty costs recoverable from manufacturers become claims :: gap :: Often manual. Size the money first.
```

## Metrics and KPIs to track

```metrics
First-time fix rate :: Share of issues resolved on the first visit.
Customer satisfaction (CSAT) :: Customer feedback following the service call.
Technician utilisation :: How effectively technician time and skills are used.
Service completion rate :: Calls completed within the expected timeframe.
Completion to invoice :: Days from job completed to invoice issued.
Return visit reasons :: Second visits by cause: part, skill, access or diagnosis.
Van stock accuracy :: Counted against recorded stock, by van.
```

## Australian specifics

- **Remote and isolated work**: A business has to manage the risks to workers on their own or in remote places, and have a way to communicate effectively with them.[^4] State and territory regulators enforce the local version of the model laws.
- **Time to complete**: If no date was agreed, a service has to be supplied within a reasonable time, and with due care and skill.[^5]
- **Spare parts**: Manufacturers and importers must keep parts and repair facilities available for a reasonable time, unless the buyer was told otherwise at purchase.[^5] It belongs in your stocking policy if you import what you service.

## Sources

```sources
Work order lifecycle and system statuses :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/field-service/work-order-status-booking-status :: Completed and posted as separate steps, with invoicing on the second
Overview of inventory, purchasing and returns :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/field-service/inventory-purchasing-returns-overview :: Trucks as warehouses, and negative stock allowed by default
Best practices and limitations for the offline profile :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/field-service/mobile/best-practices-limitations-offline-profile :: What a field app can't do without coverage
Remote and isolated work: WHS duties :: Safe Work Australia :: https://www.safeworkaustralia.gov.au/safety-topic/hazards/remote-and-isolated-work/whs-duties :: Duty to manage risk and keep communication with remote or isolated workers
Consumer rights and guarantees :: ACCC :: https://www.accc.gov.au/consumers/buying-products-and-services/consumer-rights-and-guarantees :: Service timing, care and skill, and spare parts
```
