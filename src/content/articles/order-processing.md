---
slug: order-processing
source: authored
checked: 2026-12-25
intro: >-
  Order processing turns an accepted customer order into something delivered and billable.
  It sits between the commercial agreement and the receivable, which makes it the step that decides whether revenue is recognised on time and whether the customer gets what they agreed to.
---

## Why it matters

Order processing is where a promise made by sales becomes an obligation carried by operations. The finance consequences are immediate. If the customer paid up front for an order you cannot fulfil, you hold a contract liability, not revenue.[^1] An order fulfilled but not confirmed is revenue nobody has invoiced.

- **It gates revenue**: On delivery-billed orders, nothing bills until delivery is confirmed.
- **It carries the promise**: The date given at quoting is honoured or broken here.
- **It feeds the receivable**: Order accuracy determines invoice accuracy, and invoice accuracy often determines whether a customer pays on time or disputes.

## The workflow

```steps
Order receipt :: The accepted quote or customer instruction enters as an order, converted rather than rekeyed.
  - Match the customer's purchase order to the quote: price, quantity, delivery terms and whose conditions it quotes.
  - Check for duplicates. The same order often arrives by email and again by phone.
Order confirmation :: Availability and credit are checked, and a promise date is confirmed to the customer.
  - A failed check puts the order on hold with a reason. It does not leave the order in someone's inbox.
Allocation :: Stock or capacity is reserved against the order so it cannot be committed twice.
Change and cancellation :: Changes after confirmation follow a cut-off, and re-run price, stock and credit.
Picking and packing :: The order is assembled and readied.
Shipping and delivery :: Goods move, tracked, until receipt is confirmed.
Delivery confirmation :: Proof of delivery is captured, the event that makes a delivery-billed order billable.
Returns :: Returned goods are authorised, inspected and linked to the original order before credit.
```

> Bill from the delivery, not from the order. Billing the order is how organisations invoice for what was short-shipped, and then pay again in credit notes and lost patience.

## What a current-state map usually misses

```checks
Orders typed from an email or PDF :: The map says "order received". Someone reads an attachment and keys twenty lines, and that is where wrong items start.
The hold nobody can see :: Orders wait on credit, price or a missing address. Sales finds out when the customer rings.
Changes after picking has started :: A phone call alters the quantity. The warehouse is told verbally and the system never is.
The side list of special customers :: One person knows who gets free freight, who needs a call before delivery and who must not receive part orders.
Old open orders :: Remnant lines nobody will ever ship still reserve stock and inflate the order book.
Samples, warranty and internal orders :: They skip price and credit, use real stock and have no owner.
```

## What you need in place

- **Order conversion**: A system path from accepted quote to order with no manual re-entry. Any rekeying is a defect regardless of how careful the person is. See [Quote to Order](/guides/quote-to-order).
- **Available-to-promise**: A real availability check behind the promise date, or the date is a guess that becomes a service failure.
- **Credit check**: Customer credit assessed before acceptance, not after delivery.
- **Allocation rules**: Who gets the stock when there is not enough, decided by policy rather than by whoever calls.
- **Backorder handling**: A defined path for orders that cannot be met in full. See [Order to Fulfil](/guides/order-to-fulfil).
- **Proof of delivery**: Captured in a form that triggers billing automatically. See [Fulfil to Invoice](/guides/fulfil-to-invoice).

## Questions to ask

```qa
Conversion :: Does an accepted quote become an order without anyone retyping it? :: Rekeying introduces a variance between what the customer agreed and what the business will deliver.
Promise dates :: What is behind the date we give the customer? :: An availability check, or optimism. Only one of them survives contact with the warehouse.
Holds :: What puts an order on hold, who can release it, and is the reason kept? :: Common credit rules look at limit used, days overdue and account status. Ask which order types skip them.[^2]
Changes :: Until when can a customer change an order? :: Set the cut-off by status, such as released to pick, and make later changes a new order or a return.
Short shipment :: What happens when we deliver part of an order? :: Partial billing and backorder handling need to exist before the first one occurs.
Billing trigger :: What event causes an invoice? :: Delivery confirmation for most goods. Test it with a part shipment, because some set-ups let you ship part of an order and invoice all of it.[^3]
Returns :: How does a return reverse the revenue and the stock? :: Link it to the original sale so price, discount and cost come back as they went out.[^4] Handled by hand, returns quietly erode reported margin.
```

## Scope lines this usually becomes

```scope
Orders from web, EDI and email land in one queue with duplicates flagged :: configure :: Email and PDF capture is often a separate product.
Orders failing price, credit or address checks hold with a visible reason :: standard :: Ask to see the hold list, by age.
Changes after confirmation re-run price, stock and credit checks :: configure :: Agree the cut-off status first.
Customers see order status and delivery dates without ringing :: validate :: Depends on portal licensing and carrier data.
Customer delivery instructions print on pick and despatch documents :: standard :: Move the side list onto the customer record.
Open order lines with no movement report for closure each month :: configure :: Name who may cancel them.
Customer EDI orders load with item codes translated to ours :: gap :: Usually an EDI provider plus a cross-reference table. See [integration](/guides/integration).
```

## Metrics and KPIs to track

```metrics
On-time in-full (OTIF) :: Orders delivered complete by the promised date.
Order cycle time :: Elapsed time from order entry to delivery.
Delivered not invoiced :: Value delivered but not yet billed, and its age.
Order accuracy :: Orders fulfilled without amendment to what was accepted.
Orders on hold :: Count and value on hold, by reason and age.
Touchless order rate :: Orders entered and released with nobody keying or correcting them.
Credit note rate :: Credit notes as a share of invoices, split by cause.
Backorder value :: Value of orders waiting on stock or capacity.
```

## Australian specifics

- **Taking payment**: You must not accept payment when you know you can't supply by the promised date or within a reasonable time.[^5] Tie pre-payment to the availability check.
- **Faulty goods**: For a major problem the consumer chooses between a refund and a replacement, and store policy can't remove that right.[^6] Business customers are covered too for many purchases, though not for goods bought to resell or use up in production.[^7] The returns path has to tell a faulty return from a change of mind.

## Sources

```sources
AASB 15 Revenue from Contracts with Customers :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/aasb-15-dec-2022 :: Contract liability when a customer pays before supply
Credit holds for sales orders :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/finance/accounts-receivable/cm-sales-order-credit-holds :: Credit blocking rules and the order types left outside them
Billing or invoicing a sales order :: Oracle NetSuite Help Center :: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_N1240951.html :: How fulfilment and billing are joined or separated, and part shipments
Sales returns :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/sales-marketing/sales-returns :: Linking a return to the original sale
Supplying products or services that are paid for :: ACCC :: https://www.accc.gov.au/business/selling-products-and-services/supplying-products-or-services-that-are-paid-for :: When a business must not accept payment
Repair, replace, refund, cancel :: ACCC :: https://www.accc.gov.au/business/problem-with-a-product-or-service-you-sold/repair-replace-refund-cancel :: Major and minor problems and who chooses the remedy
Consumer rights and guarantees :: ACCC :: https://www.accc.gov.au/consumers/buying-products-and-services/consumer-rights-and-guarantees :: Which business purchases the consumer guarantees cover
```
