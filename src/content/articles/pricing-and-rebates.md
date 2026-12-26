---
slug: pricing-and-rebates
source: authored
checked: 2026-12-25
intro: >-
  Pricing decides what each customer pays on each order line, who may change it, and what is handed back later as a rebate or claimed from a supplier.
  A wrong price shows up as a dispute, but a forgotten rebate or an expired discount just lowers margin until somebody goes looking.
---

## Why it matters

- **Margin**: List price is the start. Discounts, free stock, freight, rebates and credits all come off before you know what a customer is worth.
- **Disputes**: When the order, invoice and customer's purchase order disagree on price, payment stalls.
- **Revenue**: Expected rebates and discounts reduce the revenue you record. Don't wait for the claim.[^1]
- **Stock cost**: Supplier trade discounts and rebates come off the cost of purchase of inventory.[^2]
- **Law**: Price display and the treatment of resellers who discount are both regulated.[^3][^4]

## The basic pricing and rebates workflow

A price is set, applied to the order, and followed through to the last claim.

```steps
Price list set :: Base prices are published by item, unit, currency and effective date.
  - Load future prices early with a start date.
Customer agreement recorded :: Negotiated prices, volume tiers, rebate terms and the end date go on the customer or group, linked to the signed [contract](/guides/contract-management).
Promotion set up :: Each offer has dates, eligible items, a budget and a rule on combining with other discounts.
Order priced :: The system finds the price, applies discounts in a set order and shows how it got there.
Exception approved :: A price below the floor waits for someone with authority. The reason and the approver stay on the line.
Price change handled :: New prices start on a date. A written rule covers quotes, open orders, back orders and standing orders.
Rebate accrued :: Customer and supplier rebates build up as qualifying sales or purchases post.
  - Check progress against tiers each period and revise the estimate.
Claim checked and settled :: The claim is matched to transactions and terms, approved, then credited, paid or collected.
Accrual cleared and reviewed :: The balance is released or explained when the deal closes. Actual margin is compared with the deal as approved.
```

## What a current-state map usually misses

```checks
The calculator outside the system :: Reps price in a spreadsheet and the order desk keys the answer as a manual override. The price list on the map is rarely what customers pay.
The expired agreement still in force :: Renewal talks drag on, so someone pushes out the end date. Costs have moved and the old price has not.
Two prices that both apply :: Some engines can be set to take the lowest price they find.[^5] A promotion nobody ended then beats the contract price.
Orders already open when prices change :: Back orders and standing orders sit across the date. Someone reprices them by hand, or credits the difference later.
The customer's own price on an electronic order :: It disagrees with yours and stops the order. The clerk accepts it to clear the queue, so the customer sets the price.
Discounts under another name :: Free stock, waived freight and goodwill credits skip discount approval. Ask for [credit notes](/guides/returns-and-credits) by reason and by rep.
The same rebate taken twice :: The customer short pays the invoice for its rebate, then lodges the claim as well. Receivables handles one and sales approves the other.
Supplier rebates only the buyer knows about :: The terms are in an email. Nobody tracks the tier, the claim date passes, and the money is never asked for.
```

## How a business implements it

### For small businesses

- **One list**: Hold prices in the system and stop emailing price files.
- **One floor**: Set a margin below which the owner has to say yes.
- **A rebate register**: List every deal, customer and supplier, with its claim date.

### For medium-sized enterprises

- **Agreements by group**: Price customer groups first and keep one-off customer prices for real negotiations.
- **Approval by margin**: Route on margin lost as well as discount per cent.
- **Monthly accruals**: Post rebates in the [month-end close](/guides/financial-close).

### For large enterprises

- **Pricing owner**: Put list, agreement and promotion rules under one team, with sales proposing changes.
- **Same price everywhere**: Web, counter, field sales and electronic orders call one pricing source.
- **Deal reviews**: Compare promised and actual volume.

> Write the price change rule before the next increase. Say whether the price is fixed at order, shipment or invoice, and get sales, the order desk and billing to agree.

## What solutions are out there?

The market splits between pricing inside the ERP, rebate modules beside it and quoting tools.

- **ERP price lists and agreements**: Hold prices by customer, item, quantity, unit and date.
- **Dynamics 365 Unified pricing management**: Arranges price components in a set sequence, simulates prices and shows the breakdown.[^6]
- **Dynamics 365 Rebate management**: Handles customer rebates, customer royalties and vendor rebates. Provisions and claims can run on different cycles.[^7]
- **Oracle Channel Revenue Management**: Accrues supplier rebates from activated programs, generates claims and passes approved ones to Payables for collection.[^8]
- **Quoting tools**: Build and approve complex offers before the [order](/guides/quote-to-order) exists.

The choice turns on how many ways a price can be set, and how much money moves after the invoice.

## Configuring the solution

Take ten awkward real orders into these decisions and price each one by hand first.

```qa
Price order :: When several prices match, which one wins? :: Write the sequence down: contract, promotion, group, list. Test overlaps on purpose.
Price date :: Which date picks the price? :: Decide between order, requested ship and receipt date. It is a system setting in some products.[^5]
Open orders :: What happens to them when a price changes? :: Hold, reprice or ask, by order type. Prove it with a part-shipped order.
Units :: Is the price per each, carton or kilogram? :: Load the price unit with the price. Test small quantities for rounding.
Stacking :: Which discounts combine? :: List the pairs that may. Block the rest.
Approval :: What makes a price an exception? :: Set a floor by product group. Stop reps approving their own, using [real roles](/guides/sod-and-rbac).
Rebate terms :: What counts towards a tier, and does a new tier apply to all volume or only the extra? :: Define period, items, returns and group companies. Put a worked example in the agreement and test against it.
Tax treatment :: Is this rebate a price reduction, or payment for a service? :: Decide deal by deal and store the answer. The GST result differs.[^9]
Migration :: Which agreements move? :: Load live ones with owners and end dates. Bring rebate progress to date, or the first claim will be wrong.
```

## Scope lines this usually becomes

```scope
Prices load ahead of time and take effect on a set date :: standard :: Check web and counter channels switch at the same moment.
Each order line shows the list price, every adjustment and the rule behind it :: validate :: Ask to see it on an overlapping promotion.
Orders priced below the margin floor cannot be released without approval :: configure :: Needs a reliable cost at order entry.
Open orders keep or change price by a rule set per order type :: validate :: Often a manual reprice. Have it shown on a back order.
Agreements nearing expiry alert the owner and never roll over silently :: configure :: Decide the fallback price.
Customer rebates accrue from posted sales, by agreement and tier :: validate :: Often a separate module or licence.
Supplier rebates accrue from receipts or invoices and produce a claim :: validate :: Ask how it reaches stock cost.
A deduction taken by a customer is matched to its rebate claim before settlement :: gap :: Usually joins receivables and rebate data.
```

## Metrics and KPIs to track

```metrics
Net price achieved :: List price less every discount, rebate, credit and allowance, by customer and product.
Override rate :: Order lines with a manual price, divided by all order lines.
Below-floor sales :: Value sold under the margin floor, split into approved and unapproved.
Rebate accrual accuracy :: Amount settled compared with amount accrued, by deal.
Supplier rebates unclaimed :: Rebate earned but not claimed by the due date.
```

## Australian specifics

- **Displayed prices**: Prices shown to consumers need one total, including tax and unavoidable fees. If two prices are displayed for an item, sell at the lower or stop selling it until fixed, with some exceptions. Prices shown only to other businesses can leave out GST.[^3]
- **Card surcharges**: Since 1 October 2026 businesses can't surcharge Visa, Mastercard, American Express or eftpos payments.[^3] Remove the old surcharge line from order and checkout set-up.
- **Reseller pricing**: A supplier may recommend a resale price. It must not set a minimum, or withdraw a discount because a reseller sold below one, unless it has the ACCC's protection through authorisation or notification.[^4]
- **Price rises under contract**: In a standard form contract with a consumer or small business, a right to raise prices is likely to be unfair if the customer cannot leave.[^10]
- **GST on rebates**: A volume rebate that lowers the price is an adjustment. A payment for advertising or promotion is treated as buying a service.[^9] Report a price adjustment in the period you become aware of it.[^11] See [GST and BAS](/guides/gst-and-bas).
- **Estimating rebates**: Under AASB 15, include variable amounts only so far as a significant reversal is highly unlikely, and update the estimate each reporting date.[^1] See [revenue recognition](/guides/revenue-recognition).
- **Supplying supermarkets**: The mandatory grocery code restricts large grocery businesses from deducting what they are owed from supplier invoices, or asking for promotion funding, unless conditions are met.[^12]

## Sources

```sources
AASB 15 Revenue from Contracts with Customers :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/aasb-15-dec-2022-0 :: Variable consideration, the limit on estimates and reassessment
AASB 102 Inventories (compiled, periods from 1 July 2021) :: Australian Accounting Standards Board :: https://www.aasb.gov.au/admin/file/content105/c9/AASB102_07-15_COMPmar20_07-21.pdf :: Trade discounts and rebates deducted from the cost of purchase
Price displays :: ACCC :: https://www.accc.gov.au/consumers/pricing/price-displays :: Total price, multiple prices, business-only prices and card surcharges
Imposing minimum resale prices :: ACCC :: https://www.accc.gov.au/business/anti-competitive-behaviour/imposing-minimum-resale-prices :: What suppliers may and may not do about resale prices
Sales trade agreement prices :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/unified-pricing-management/upm-sales-trade-agreement-prices :: The date that picks a price and the lowest-price setting
Unified pricing management module overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/unified-pricing-management/upm-pricing-management-overview :: Price structures, simulation and price breakdowns
Rebate management module overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/rebate-management/rebate-management-overview :: Deal types and separate provision and claim cycles
How supplier rebate works :: Oracle :: https://docs.oracle.com/en/cloud/saas/supply-chain-and-manufacturing/26b/facri/how-supplier-rebate-works.html :: Supplier programs, accruals, claims and collection
How GST applies to rebates :: Australian Taxation Office :: https://ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/in-detail/rules-for-specific-transactions/gst-and-rebates/how-gst-applies-to-rebates :: When a rebate changes the price and when it pays for a service
Contracts :: ACCC :: https://www.accc.gov.au/business/selling-products-and-services/contracts :: Unfair terms in standard form contracts, with a price rise example
Making an adjustment because of a rebate :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/in-detail/rules-for-specific-transactions/gst-and-rebates/making-an-adjustment-because-of-a-rebate :: Which period a rebate adjustment goes in
Grocery supply agreements :: ACCC :: https://www.accc.gov.au/business/industry-codes/food-and-grocery-code-of-conduct/grocery-supply-agreements :: Limits on deductions and promotion funding
```
