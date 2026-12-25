---
slug: fulfil-to-invoice
source: authored
checked: 2026-12-25
intro: >-
  Fulfil to Invoice converts completed delivery into a billing document and recorded revenue.
  It is short, largely automatic when configured well, and the source of a surprising amount of leakage when it is not.
---

## The workflow

```steps
Delivery confirmation :: Delivery is confirmed, which is the event that makes most goods orders billable.
  - Record who confirmed it and on what evidence: a signature, a carrier scan or a site docket.
  - Deposits, milestones and subscriptions bill on their own triggers. Map each one separately.
Pricing check :: Price, discount, freight and customer-specific terms are confirmed before the document is raised.
  - A price that changed between order and despatch needs a rule for which one wins.
Billing document creation :: A billing document is raised from what was actually delivered, not what was ordered.
  - Part deliveries bill in part. The balance bills when it ships.
  - Customers on consolidated billing collect several deliveries onto one invoice.
Invoice generation :: The invoice is produced against agreed terms and tax treatment, then handed to [Invoice to Cash](/guides/invoice-to-cash).
  - It has to work as a tax invoice, and carry the purchase order reference the customer's payables team needs.
Revenue recording :: Revenue is posted when control passes to the customer, under the agreed recognition policy.[^1]
  - The invoice date and the recognition date can differ. Delivered but unbilled work sits in the ledger as an asset until it is invoiced.
Credit and re-bill :: Short deliveries, returns and price errors are corrected by a credit note that points at the original invoice.
  - The credit note has a reason code and an approver who did not raise the invoice.
Rebates and price support :: Amounts owed back to customers are accrued as the sales happen, then paid or credited on claim.
```

> Bill from the delivery, not the order. Billing the order is how businesses invoice for goods that were short-shipped, then spend a credit note, a phone call and a late payment putting it right.

## What a current-state map usually misses

```checks
The blocked billing list :: Deliveries that failed on price, tax or address wait in a queue nobody opens. It is usually found at month end, by value.
Freight added by hand :: Someone keys the carrier's charge onto the invoice from an email. Miss it once and it is never recovered.
The rebate spreadsheet :: Sales agreed it, finance hears at claim time. Margin has been overstated every month until then.
Credit notes used as discounts :: A credit with the reason "goodwill" is a price cut nobody approved.
Manual invoices outside the order :: Free text invoices for odd jobs skip stock, pricing and often the credit check.
Service jobs closed without billing :: The [field technician](/guides/field-service) finishes, the paperwork waits. Ask for completed jobs with no invoice, oldest first.
```

## What you need in place

- **Delivery-based billing**: The billing trigger is confirmed delivery, with partial deliveries handled.
- **Tax determination**: GST treatment derived by rule, including exports and exempt supplies. See [GST and BAS](/guides/gst-and-bas).
- **Revenue recognition rules**: Configured to the accounting policy, especially where delivery and performance differ. Bill-and-hold, rights of return and customer acceptance each have their own test.[^2] See [revenue recognition](/guides/revenue-recognition).
- **Billing exception queue**: Somewhere blocked billing goes to be worked, visible to a named owner.
- **Credit note controls**: Reasons, limits and approval, with a link back to the invoice.

## Configuring the solution

```qa
Billing trigger :: For each order type, what single event makes it billable? :: List goods, services, deposits, milestones and subscriptions, and set one trigger for each. If the answer is "when someone tells us", that is the gap.
Consolidation :: Which customers want one invoice per delivery, per order or per month? :: Hold it on the customer record. Check that part deliveries still carry their own references.
Price differences :: Does the invoice price come from the order or from today's price list? :: Default to the agreed order. Treat any re-pricing as an exception with a reason.
Returns :: How does a return reverse stock, revenue and GST together? :: Raise the return against the original invoice line so the credit matches what was charged.
Rebates :: When is the rebate recognised, and on what base? :: Accrue as sales are invoiced. Rebates, discounts and expected refunds are variable consideration and reduce the revenue you can record.[^1] Some ERPs separate the provision from the claim and let each run on its own cycle.[^3]
Tax rounding :: Is GST rounded per line or on the invoice total? :: The ATO allows either rule on an invoice with several taxable sales.[^4] Pick one and test it against a large customer's system.
```

## Scope lines this usually becomes

```scope
Confirmed deliveries become invoices without anyone keying them :: standard :: Measure on real orders, including part shipments.
Delivered-not-invoiced value reports by age and owner every day :: configure :: Reconcile it to the ledger account.
Invoices that fail price, tax or address checks queue with a reason :: configure :: Name the owner before go-live.
Credit notes reference the original invoice and need separate approval :: configure :: Set limits by value and reason.
Customer rebates accrue as sales post and settle against approved claims :: validate :: Depends on how varied the deals are. Often a separate module.
Revenue posts on transfer of control, independent of invoice date :: configure :: Complex contracts may need a revenue module.
```

## Metrics and KPIs to track

```metrics
Delivered not invoiced :: Value delivered but not yet billed, and its age.
Billing cycle time :: Time from delivery confirmation to invoice issued.
Credit note rate :: Credit notes as a share of invoices, split by cause.
Touchless billing rate :: Invoices produced with no manual intervention.
Blocked billing value :: Value stopped in the exception queue, by reason.
Rebate accrual accuracy :: Rebates paid against rebates accrued, by customer.
```

## Australian specifics

- **Tax invoice content**: It must show that it is intended as a tax invoice, the seller's identity and ABN, the issue date, what was sold with quantity and price, the GST amount, and how far each sale is taxable. Larger sales also need the buyer's identity or ABN.[^5] The ATO publishes the threshold. Putting the buyer on every invoice removes the question.
- **Mixed sales**: Show which items are taxable, the GST payable and the total.[^5]
- **On request**: A customer who asks for a tax invoice generally has to get it within 28 days.[^4]
- **Adjustment notes**: When a tax invoice was issued and the price later changes, the supplier has 28 days from becoming aware to issue an adjustment note, or 28 days from the customer's request.[^6] A credit note template that drops the ABN or the GST will not do the job.

## Sources

```sources
AASB 15 Revenue from Contracts with Customers :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/aasb-15-dec-2022 :: Recognising revenue on transfer of control, and rebates, refunds and discounts as variable consideration
AASB 15 Appendix B, application guidance :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/node/4008 :: Bill-and-hold, right of return and customer acceptance
Rebate management module overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/rebate-management/rebate-management-overview :: Rebate provisions and claims running on separate cycles
When and how to issue tax invoices :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/tax-invoices/when-and-how-to-issue-tax-invoices :: The 28-day rule and the two GST rounding rules
What your tax invoice needs to include :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/tax-invoices/what-your-invoice-needs-to-include :: Required tax invoice content and mixed sales
A New Tax System (Goods and Services Tax) Act 1999, section 29-75 :: AustLII :: https://classic.austlii.edu.au/au/legis/cth/consol_act/antsasta1999402/s29.75.html :: When a supplier must issue an adjustment note
```
