---
slug: opportunity-to-quote
source: authored
checked: 2026-12-25
intro: >-
  The third stage decides whether an opportunity is ready to be priced, then prices it.
  It is where the commercial rules of the business — configuration, pricing, discounting, approval — stop being policy and start being system behaviour.
---

## Why it matters

Quoting is where much of the ERP's sales configuration lands. Pricing rules, discount authority and approval thresholds all meet here, and a quote that the business cannot honour is worse than a slow one.

## The workflow

```steps
Opportunity assessment :: Sales judge whether the opportunity is ready to be quoted, or needs more work first.
Needs confirmation :: What the customer actually requires is confirmed, not assumed from the original enquiry.
Solution configuration :: Products, services and options are configured into a valid combination.
Costing and delivery check :: Cost, lead time and capacity are confirmed for anything not on the shelf.
  - Supplier prices used in the quote carry their own expiry date.
Pricing :: Price is derived from the configuration, with discount applied inside approval limits.
  - Several prices can apply at once: list, customer, group, campaign, volume. Know which one the system picks.[^1]
  - Freight, installation, rebates and payment terms are part of the price. Show them.
Approval :: Anything outside limits goes to the right approver with the margin effect in view.
Quote issue :: The quote is issued — raised by the rep, or self-served by the customer.
  - It has a version, a validity date, the terms, and what is excluded.
Follow-up and expiry :: Open quotes are chased, revised or closed. None are left to lapse unnoticed.
```

> Configure, price and quote capability earns its cost when the product set is genuinely configurable. For a simple catalogue it is overhead. Judge it on how many invalid combinations a rep could otherwise sell.

## What a current-state map usually misses

```checks
The pricing workbook :: The real price comes from a spreadsheet one person maintains. The system price list is out of date and everyone knows it.
The call to the engineer :: Someone technical checks each non-standard quote by phone. It is the longest wait in the process and it isn't on the map.
Discount given another way :: A rep at the discount limit adds free freight, longer terms or an extra unit. The approval never fires.
Quotes built in a document :: The final version is a word-processed file edited after export. What was sent and what is in the system differ.
Supplier quotes behind yours :: Your price depends on theirs. Theirs expires first and nobody is told.
Copying last year's quote :: It is quick, and it brings back old costs, old terms and discontinued items.
```

## What you need in place

- **A validated product model**: Rules, owned with [product data](/guides/product-lifecycle-management), about what can be sold with what, so invalid configurations cannot be quoted.
- **Pricing rules**: Price lists, customer-specific pricing and volume breaks held as data, not in a spreadsheet.
- **Delegation of authority**: Discount limits configured to mirror the signed authority, with escalation above them. See [SoD and RBAC](/guides/sod-and-rbac).
- **Quote versioning**: Revisions tracked, so what the customer agreed to is unambiguous later. Lock the quote once it is issued.[^2]
- **Margin visibility**: The rep can see the margin effect of a discount at the point of offering it.

## Questions to ask

```qa
Configuration :: Can the system stop a rep quoting a combination we cannot deliver? :: Test with a deliberately invalid configuration rather than a clean one.
Approvals :: How are discount approvals enforced and escalated? :: Confirm the limits are configuration, not training, and that they match the signed authority.
Price selection :: When three prices could apply, which one wins and why? :: Test with a customer on a group price during a campaign. Some systems simply take the lowest price and the highest line discount.[^1]
Price dates :: Which date sets the price: quote, order or invoice? :: Check each document type. It can differ within one product.[^1]
Non-standard items :: How do we quote something with no item code? :: Allow it, with a cost, an owner and a step to create the item before the order.
Quote to order fidelity :: Does the order carry exactly what the quote agreed? :: Follow one quote through to a booked order and compare line by line. See [Quote to Order](/guides/quote-to-order).
```

## Scope lines this usually becomes

```scope
Invalid product combinations cannot be quoted :: configure :: Needs a rules engine only if products are genuinely configurable.
Quotes price from one set of dated price lists, with no spreadsheet :: standard :: Clean the lists before loading them.
Discounts above a person's limit route for approval showing margin :: configure :: Include freight, terms and free goods in the test.
Each quote revision is numbered and the issued version is locked :: standard :: Confirm the document can't be edited outside.
Quotes for made or bought-in items include current cost and lead time :: validate :: Depends on how current supplier and routing data is.
Expiring quotes and expiring supplier prices alert the quote owner :: configure :: Supplier price expiry is often missed.
Customers can price and order configured products online :: gap :: Usually a separate configure, price, quote product.
```

## Metrics and KPIs to track

```metrics
Quote turnaround time :: Elapsed time from opportunity to issued quote.
Quote-to-order conversion :: Share of quotes that become orders.
Average discount :: Discount given against list, by segment and by rep.
Approval cycle time :: Time quotes spend waiting on an approver.
Quote revision count :: Revisions per won deal — a proxy for how well needs were confirmed.
```

## Australian specifics

- **Fees on consumer offers, from 1 July 2027**: The Unfair Trading Practices Act 2026 requires a displayed base price for household-type goods and services to show any transaction-based charge next to it. Offers made only to companies are exempt.[^3] Web store and quote templates need a field for it.
- **Personalised pricing**: From 10 December 2026, organisations covered by the Privacy Act must say in their privacy policy when a program uses personal information to make, or largely drive, decisions that significantly affect people. The regulator's examples include personalised pricing for significant goods and credit approvals.[^4]

## Sources

```sources
Record special sales prices and discounts :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/business-central/sales-how-record-sales-price-discount-payment-agreements :: How one ERP picks between prices and discounts, and which date it uses
Create or edit quotes :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/sales/create-edit-quote-sales :: Draft and active quotes, and locking the amount on activation
Competition and Consumer Amendment (Unfair Trading Practices) Act 2026 :: Federal Register of Legislation :: https://www.legislation.gov.au/C2026A00064/asmade/2026-07-02/text/original/pdf :: Display of transaction-based charges from 1 July 2027
APP 1.7 to 1.9 transparency obligation fact sheet :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/__data/assets/pdf_file/0021/269013/APP-1.7-1.9-Transparency-Obligation-Fact-Sheet.PDF :: Automated decisions, including personalised pricing and credit
```
