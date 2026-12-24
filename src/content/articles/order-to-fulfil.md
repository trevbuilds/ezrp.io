---
slug: order-to-fulfil
source: authored
checked: 2026-12-25
intro: >-
  Order to Fulfil takes an accepted order and makes it real: checking it can be met, reserving the stock, and getting the goods or service to the customer.
  It goes wrong when the promise date, the credit decision and the stock record are each kept by someone different.
---

## The workflow

```steps
Order entry :: The order enters the system, converted from the accepted quote.
  - Web, EDI, email and phone orders land in one queue with one numbering rule.
  - Ship-to, requested date, part-shipment preference and the customer's own reference are captured here.
Credit check :: The order is tested against the customer's limit, overdue balance and terms, and held if it fails.
  - Check again before release. An order that passed in March can be over the limit by the time stock arrives in June.
  - A later change to terms or value should send the order back through the check.
Availability check :: Stock or capacity is checked and a promise date established.
  - Available-to-promise nets uncommitted stock and planned receipts against known demand. Capable-to-promise also tests production capacity.[^1]
  - A date built from a fixed sales lead time ignores stock altogether.[^1]
Inventory allocation :: Stock is reserved against this order so it cannot be sold twice.
Shortage decision :: When the order can't be met in full, someone decides: ship part, hold for the lot, substitute, or cancel the balance.
  - The customer's part-shipment preference drives the answer, not the picker's judgement.
  - The backordered balance keeps its own promise date and an owner.
Picking and packing :: The order is assembled and readied for despatch.
  - Picked quantities, batches and serials are confirmed. Short picks are recorded as they happen.
Shipping and delivery :: Goods move, tracked, until receipt is confirmed.
Returns and refusals :: Goods coming back are authorised, inspected and given a disposition before any credit.
```

> The available-to-promise check is the honesty of the whole stream. A confident date the warehouse cannot meet converts a won deal into a service failure.

## What a current-state map usually misses

```checks
The credit release by text message :: Sales asks, someone in finance says yes, the hold comes off. No reason or limit is recorded, so nobody can say who accepted the risk.
Stock held off the books :: Reps ask the warehouse to put some aside. The system still shows it as available and promises it to someone else.
The second despatch :: Maps end at the first shipment. The backorder balance has its own pick, freight cost, invoice and customer call.
Direct shipments :: The supplier delivers straight to the customer. Nobody inside picks or receipts anything, so delivery is confirmed late or never.
The carrier portal :: Labels and tracking live in a [freight](/guides/logistics) site. Someone copies consignment numbers back, and proof of delivery stays there.
Goods that turn up unannounced :: A return arrives with no paperwork and sits in a corner. The customer is waiting for a credit no one has started.
```

## What you need in place

- **Accurate inventory**: System stock that matches physical stock, or every promise is a guess. See [inventory management](/guides/inventory-management).
- **Allocation rules**: Who gets the stock when there is not enough, decided by policy, not by whoever calls.
- **Backorder handling**: A defined path for what happens when the order cannot be met in full.
- **Release authority**: Named people who can lift a credit hold, with a limit and a reason code.
- **Return dispositions**: A short list that decides the credit, the stock and any replacement in one step. Typical codes are credit, credit only, replace, scrap and send back.[^2]
- **Delivery confirmation**: Proof of delivery captured, because it triggers [billing](/guides/fulfil-to-invoice).

## Configuring the solution

```qa
Promise method :: Which items promise from stock, which from a lead time, and which from capacity? :: Set the method by item group, with [production planning](/guides/production-planning) where capacity counts. Test a late purchase order to see whether promise dates move.
Credit rules :: What blocks an order, and at which point? :: Common tests are limit used, days overdue, overdue amount and account status.[^3] Decide which run at entry and which at pick release. Then ask the vendor which order types escape. Point of sale and call centre orders sometimes do.[^3]
Allocation :: Is stock reserved at entry, at release, or a set number of days before despatch? :: Early reservation protects the promise and strands stock. Pick a rule per customer class.
Part shipment :: Can a customer refuse part deliveries, by account and by order? :: Hold it as a field that stops the pick, not as a note on the order.
Returns :: Can a return link to the original invoice line? :: Linking it brings back the original price, discount and cost. An unlinked return can credit too much and misstate stock.[^2]
```

## Scope lines this usually becomes

```scope
Orders over credit limit hold automatically and release only with a reason code :: configure :: Confirm which order types the check covers.
Promise dates calculate from uncommitted stock and planned receipts :: standard :: Relies on supplier dates being kept current.
Part shipments follow the customer's stated preference :: configure :: Check order and account level.
Backordered lines carry a revised date and notify the customer when it moves :: validate :: Ask what triggers the notice and who words it.
Supplier-direct deliveries confirm without a warehouse receipt :: configure :: Agree what counts as proof of delivery.
Carrier labels, tracking and proof of delivery flow back to the order :: gap :: Usually a carrier integration or freight platform.
Returns are authorised, inspected and dispositioned before credit :: standard :: Decide the disposition codes first.
```

## Metrics and KPIs to track

```metrics
On-time in-full (OTIF) :: Orders delivered complete by the promised date. State whether you measure the first promise or the last one.
Order cycle time :: Elapsed time from order entry to delivery.
Fill rate :: Share of demand met from available stock.
Backorder value :: Value of orders waiting on stock, by age.
Promise date changes :: Average number of times a confirmed date moves before delivery.
Credit hold time :: Hours from hold to release or rejection.
Return rate by reason :: Returned lines as a share of lines shipped, split by cause.
```

## Australian specifics

- **Don't take money for what you can't supply**: The Australian Consumer Law bars accepting payment when you know you can't deliver by the promised date or within a reasonable time.[^4] A web store that sells past available stock can walk into that.
- **Tell customers about delays**: The ACCC expects clear stock and timing information, updates when a delay arises after purchase, and an offer of a solution.[^4]
- **Retention of title needs registering**: Where goods go out on credit and you keep title until paid, that interest can be registered on the PPSR as a purchase money security interest. For goods the customer will hold as inventory, register before they take possession.[^5] Make it part of account opening.

## Sources

```sources
Order promising :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/sales-marketing/delivery-dates-available-promise-calculations :: How sales lead time, available-to-promise and capable-to-promise dates are calculated
Sales returns :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/sales-marketing/sales-returns :: Return authorisation, disposition codes and linking a return to the original sale
Credit holds for sales orders :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/finance/accounts-receivable/cm-sales-order-credit-holds :: Blocking rules, the hold list, release reasons and excluded order types
Supplying products or services that are paid for :: ACCC :: https://www.accc.gov.au/business/selling-products-and-services/supplying-products-or-services-that-are-paid-for :: Taking payment, delivery times and what to do about delays
Do you have a purchase money security interest (PMSI)? :: Personal Property Securities Register :: https://www.ppsr.gov.au/registering/you-create-registration/do-you-have-purchase-money-security :: Registering retention of title and the timing for inventory
```
