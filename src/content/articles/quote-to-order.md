---
slug: quote-to-order
source: authored
checked: 2026-12-25
intro: >-
  The fourth stage closes the commercial agreement and turns it into an order the rest of the business can execute.
  It is the handover point from CRM into supply chain and finance.
---

## Why it matters

This is one of the leakiest joins in Lead-to-Cash. If the order that lands in the ERP does not match the quote the customer accepted, the damage surfaces later as a delivery dispute, a credit note, or an argument about revenue.

- **It fixes the deal**: Price, scope, terms and dates stop being negotiable and start being data.
- **It takes on credit risk**: Accepting an order on account is a decision to lend.
- **It sets revenue up**: The accounting standard needs approved terms, identifiable rights, payment terms and probable collection before there is a contract to recognise revenue on.[^1]

## The workflow

```steps
Quote presentation :: The quote is put to the customer through whichever channel they buy in.
  - It carries a number, a version, a validity date, the terms and what is excluded.
Negotiation :: Terms, price and scope are worked until agreed, with each revision tracked.
  - Revise the quote. A concession agreed in an email and never quoted becomes the invoice dispute.
Approval :: Internal approval is obtained where the final position sits outside standard terms.
  - Discount, payment terms, liability, delivery promises and rebates may each need a different approver.
Acceptance :: The customer accepts, by signature, portal confirmation or purchase order.
  - Compare their purchase order with the quote line by line. It may carry different quantities, prices or conditions.
Account and credit :: A new customer is set up and credit is checked before the order is confirmed.
  - Verify the legal name and ABN, and agree the limit, terms and any security.
Order creation :: The accepted quote is converted into an order — converted, not rekeyed.
  - One quote may become several orders: staged deliveries, several sites, or a contract with call-offs.
Handover :: Delivery, billing and service get what was promised, including anything the order lines can't show.
```

> If anyone retypes the quote to create the order, the process has a defect regardless of how careful they are. Conversion should carry the agreed lines, prices and terms across untouched.

## What a current-state map usually misses

```checks
Side letters :: An email promises free training, a price hold or a return right. Nobody downstream knows until the customer mentions it.
Whose terms won :: Your quote says one thing and their purchase order says another. If nobody compares them, nobody can say which applies.
Verbal go-aheads :: Work starts to hold a date and the purchase order follows weeks later. Cost builds up with no order to charge it to.
Expired quotes honoured quietly :: The customer accepts a quote from last year. Someone decides whether to hold the price, and that decision is not recorded.
Account set-up as the hidden queue :: The deal is won, then waits while finance opens the account. Sales counts it as an order and operations can't see it.
Quote items with no item code :: Lines typed as free text have to be translated into real stock or services by someone in order entry.
```

## What you need in place

- **Quote-to-order conversion**: A system path from accepted quote to order with no manual re-entry.
- **Terms and conditions control**: Which terms applied to this deal, recorded against it.
- **Credit check**: Customer credit assessed before the order is accepted, not after delivery.
- **Acceptance evidence**: The signed document or purchase order stored against the order.
- **Authority to accept**: Who may bind the business, at what value. Match it to your delegation in [governance](/guides/governance).

## Configuring the solution

```qa
Price carry-over :: Does the order keep the quoted price, or look up today's? :: Test it. In at least one product the default depends on whether order integration is switched on, and prices can arrive unlocked.[^2]
Quote status :: Can an active or accepted quote be edited? :: Lock it. Changes make a new version, and only the accepted version can convert.[^2][^3]
Acceptance :: What counts as a yes, by customer type and value? :: Agree it with your lawyer: signature, portal click, purchase order or email. Store the evidence on the order.
Credit at acceptance :: What happens to a won deal that fails the credit check? :: Decide the options in advance: deposit, prepayment, lower limit, security or decline. Route it with a deadline.
Order types :: Which deals need something other than a one-off order? :: Blanket orders, subscriptions and projects each need their own conversion path.
Customer creation :: Who creates the account, and is it checked against existing ones? :: Sales requests and finance approves. Treat it as [master data](/guides/master-data-management), not admin.
System boundary :: If CRM and ERP are separate, which one owns the order after conversion? :: One owner. Changes after that point happen there and flow back.
```

## Scope lines this usually becomes

```scope
An accepted quote converts to an order with lines, prices and terms unchanged :: standard :: Harder where CRM and ERP come from different vendors.
Only the current, unexpired version of a quote can convert :: configure :: Decide who can extend validity.
Orders outside standard terms route to the right approver before confirmation :: configure :: List the terms that matter, not only discount.
New accounts cannot receive goods until credit and tax details are approved :: configure :: Set a target time so sales will use it.
The customer's purchase order and signed quote attach to the order :: standard :: Check they are visible from the invoice too.
Customer purchase orders compare to the quote and flag differences :: gap :: Usually a manual check or a document capture product.
Won deals create projects, subscriptions or call-off orders where needed :: validate :: Depends on how many non-standard deal types you have.
```

## Metrics and KPIs to track

```metrics
Win rate :: Share of presented quotes accepted.
Negotiation cycle time :: Time from quote issued to customer acceptance.
Acceptance to confirmed order :: Time from the customer's yes to an order operations can see.
Order accuracy :: Orders matching their accepted quote without amendment.
Credit hold rate :: Orders stopped at credit check, and why.
Work started without an order :: Jobs or shipments with no accepted order behind them.
```

## Australian specifics

- **Standard terms can be unlawful**: Unfair contract term rules cover standard form contracts with consumers and small businesses made or renewed since 9 November 2023, and penalties apply for using or relying on an unfair term. One-sided rights to vary price or terminate are the usual suspects.[^4] Have the template reviewed before you load it.
- **Subscriptions from 1 July 2027**: The Unfair Trading Practices Act 2026 brings disclosure, notice and easy-exit rules for subscription contracts, covering consumers and small businesses on standard form contracts.[^5] Scope renewal notices and online cancellation now if you sell on renewal.
- **Retention of title**: If your terms keep title until payment, the interest can be registered on the PPSR. For goods the customer holds as inventory, register before they take possession.[^6]

After conversion, the work moves to [order processing](/guides/order-processing) and [Order to Cash](/guides/order-to-cash).

## Sources

```sources
AASB 15 Revenue from Contracts with Customers :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/aasb-15-dec-2022 :: The criteria a contract must meet before revenue is recognised
Create sales orders from quotes or customer requests :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/sales/create-edit-order-sales :: What converts from quote to order and how the price lock is set
Create or edit quotes :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/sales/create-edit-quote-sales :: Draft, active and closed quotes, and when prices are fixed
Advertising and selling guide: unfair contract terms :: ACCC :: https://www.accc.gov.au/publications/advertising-and-selling-guide/advertising-and-selling-guide/other-prohibited-sales-practices/unfair-contract-terms :: Which contracts are covered and what makes a term unfair
Competition and Consumer Amendment (Unfair Trading Practices) Act 2026 :: Federal Register of Legislation :: https://www.legislation.gov.au/C2026A00064/asmade/2026-07-02/text/original/pdf :: Commencement on 1 July 2027 and the subscription contract rules
Do you have a purchase money security interest (PMSI)? :: Personal Property Securities Register :: https://www.ppsr.gov.au/registering/you-create-registration/do-you-have-purchase-money-security :: Registering retention of title before inventory is handed over
```
