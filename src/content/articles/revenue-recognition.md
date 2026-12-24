---
slug: revenue-recognition
source: authored
checked: 2026-12-25
intro: >-
  Revenue recognition decides how much revenue to book, and when, from what was promised to the customer and what has been delivered.
  Billing follows the contract's payment terms, so the two drift apart, and the gap usually ends up in a spreadsheet at month end.
---

## Why it matters

- **Timing**: An invoice is a request for payment. It does not show that anything was delivered.
- **Bundles**: A discount on one line can belong to every line in the deal.
- **Estimates**: Rebates, bonuses and penalties change revenue before the final amount is known.
- **Contract change**: A variation can restate revenue already booked.
- **Audit**: Each number needs a trail back to the contract, the delivery evidence and the judgement.

## The basic revenue recognition workflow

AASB 15 and IFRS 15 work through five steps.

```steps
Identify the contract :: Confirm there is an approved contract with clear rights, payment terms and probable collection.[^1]
  - Combine contracts signed at about the same time with the same customer when they were negotiated as one package.[^1]
Identify the performance obligations :: List each distinct good or service promised, including promises implied by usual practice.[^1]
  - Set-up work counts only if it transfers something to the customer.[^1]
Determine the transaction price :: Estimate what you expect to be entitled to, including rebates, bonuses and penalties.
  - Include a variable amount only to the extent that a significant reversal is highly unlikely.[^2]
Allocate the price :: Spread the price across the obligations in proportion to stand-alone selling prices.[^2]
Recognise revenue :: Book revenue as control passes, over time or at a point in time.[^1]
  - Capture the evidence: delivery, acceptance, hours, milestone or elapsed term.
Process contract changes :: Decide whether each variation is a separate contract, a replacement or a catch-up adjustment.[^1]
Post contract balances :: Record contract assets, contract liabilities and receivables separately.
Reconcile and report :: Agree the revenue schedules to billing and the ledger, and refresh estimates each period end.
```

## What a current-state map usually misses

```checks
Side letters and emails :: Sales agrees an extra service or a right to cancel. It is an obligation or a price change that finance never sees.
The deferred revenue spreadsheet :: One person releases balances by journal each month. The logic leaves when they do.
Delivery evidence :: Billing is triggered by a date and nobody records acceptance, so revenue has no support.
Variations agreed on site :: Work starts before the price is settled, and revenue is late or guessed.
Credit notes used to fix revenue :: Billing credits and rebills to move a period, which distorts [receivables](/guides/accounts-receivable).
Stand-alone prices nobody maintains :: The price list was set for one launch. Every later bundle is allocated on stale numbers.
Grant income kept elsewhere :: The grants team tracks conditions in its own file, and finance books the cash on receipt.
```

## How a business implements it

### For small businesses

- **Sort your contracts**: Separate simple sales from anything paid ahead, staged or bundled.
- **Use deferral schedules**: Release prepaid income over the term with the accounting package's schedule, not a journal.
- **Write the policy**: One page per type of sale.

### For medium-sized enterprises

- **Fix the item master**: Give every product a default obligation, timing rule and stand-alone price.
- **Capture terms at order**: Start date, end date, acceptance and cancellation rights belong on the order.
- **Review the odd ones**: Send non-standard contracts to finance before signature.

### For large enterprises

- **A revenue sub-ledger**: Take orders, billing and fulfilment from every source into one engine.
- **Portfolio rules**: Automate the standard contracts and keep people for the exceptions.
- **Second book**: Check whether group reporting needs its own allocation.

> The usual mistake is to buy a revenue engine to fix contract data. If the start date, the promise and the acceptance are not captured when the deal is signed, the engine will spread the wrong number evenly.

## What solutions are out there?

Some products are part of the ERP's order and billing flow. Others are sub-ledgers that take data from many systems.

- **SAP Revenue Accounting and Reporting**: Turns orders into revenue contracts and separates revenue from billing.
- **Oracle Revenue Management**: Groups imported order, billing and fulfilment lines into contracts and obligations.
- **NetSuite Advanced Revenue Management**: Builds revenue arrangements and recognition plans from sales transactions.
- **Dynamics 365 Finance subscription billing**: Covers recurring billing, deferrals and multiple element allocation.[^3]
- **Zuora Revenue**: Recognises revenue for subscriptions, products and usage-based services.

The choice turns on how many systems create contracts, how often bundles and changes occur, and whether revenue can follow the invoice for most of your sales.

## Configuring the solution

Work contract type by contract type.

```qa
Group the contracts :: Which contract types share the same promises and timing? :: Sample signed contracts, not templates. Rank types by revenue and by how often terms change.
Define obligations :: Which items are distinct, and which only make sense together? :: Map each item to an obligation and record the reasoning for bundles.
Set timing rules :: Is each obligation met over time or at a point in time, and what proves it? :: Name the system event that triggers revenue, such as shipment, timesheet or sign-off.
Maintain stand-alone prices :: Where do they come from, and how often are they refreshed? :: Use observed separate sales where they exist. Give the list an owner and effective dates.
Estimate variable amounts :: Which rebates, bonuses and penalties apply? :: Choose expected value or most likely amount by type, and record how each estimate is revised.
Treat contract costs :: Which commissions and set-up costs are assets? :: List cost types, test each one, and decide whether to use the one-year expedient.
Handle changes :: Who tells finance about a variation, and what do they need to know? :: Send scope and price changes through the order, with a type that drives the accounting.
Design the accounts :: Which accounts hold contract assets, contract liabilities and receivables? :: Keep them separate in the [general ledger](/guides/general-ledger) and reconcile each by contract.
Load open contracts :: What has been billed and recognised so far on each? :: Migrate by contract, and agree totals to the last closed period.
Test end to end :: Have you run a bundle, a variation, a refund and an early termination? :: Work each case by hand, then through order, [billing](/guides/billing), revenue and ledger.
```

## Scope lines this usually becomes

```scope
Revenue posts from its own schedule, independent of invoice date :: standard :: Confirm for every billing source, including outside systems.
Each order line carries an obligation and a timing rule by default :: configure :: Depends on a clean item master.
Bundle price allocates across obligations using dated stand-alone prices :: configure :: Often a separately licensed feature. Ask.
A contract variation recalculates remaining revenue and keeps the earlier version :: configure :: Ask to see both a replacement and a catch-up case.
Acceptance recorded in delivery triggers revenue without rekeying :: configure :: Check project, field service and warehouse events.
Contract assets and liabilities reconcile to the ledger by contract :: standard :: Ask for the report, not the inquiry screen.
Commissions on long contracts are capitalised and amortised automatically :: gap :: Often a separate product or a manual schedule.
Grant conditions and their status are held against the funding agreement :: gap :: Usually a grants module or an extension.
Rebate estimates update revenue each period with an approval :: validate :: Depends on where rebates are calculated today.
```

## Metrics and KPIs to track

```metrics
Manual revenue journals :: Number and value posted outside the revenue schedules each period.
Unbilled contract asset ageing :: Contract assets by time since the work was done.
Contract liability roll-forward variance :: Unexplained movement between opening, billed, recognised and closing balances.
Non-standard contracts :: Share of signed contracts needing manual review.
Variation lag :: Days from an agreed change to its appearance in the revenue schedule.
Estimate accuracy :: Variable consideration estimated, compared with the final amount.
```

## Contract balances and costs

- **Contract asset**: You have performed, but payment depends on something besides time.[^2]
- **Receivable**: Your right to payment is unconditional and only time has to pass.[^2]
- **Contract liability**: The customer has paid, or payment is due, before you have performed.[^2]
- **Costs to obtain**: Incremental costs you expect to recover, such as a sales commission, are an asset. You may expense them if they would amortise within a year.[^2]

These lines need clear ownership in the [financial close](/guides/financial-close), because billing, sales and finance each hold part of the answer. For staged work, agree the measure of progress with whoever runs [project costing](/guides/project-costing).

## Australian specifics

- **Not-for-profits use two standards**: Appendix F of AASB 15 asks for an enforceable agreement with promises specific enough to tell when they have been met.[^4] AASB 1058 covers assets received well below fair value to further the entity's objectives.[^5]
- **Enforceable**: A funder's ability to withhold future funding is not enough. A refund for non-performance is good evidence.[^4]
- **Capital grants**: Money to buy or build an asset the entity will control starts as a liability. Income follows as the obligation is met.[^5]
- **The rest**: Under AASB 1058, what remains after related liabilities is income straight away.[^5]
- **Under review**: In June 2026 the AASB added no new projects to its work plan and said it would keep monitoring what its reviews of these standards for not-for-profits raised.[^6]

## Sources

```sources
IFRS 15 Revenue from Contracts with Customers, 2026 issued text :: IFRS Foundation :: https://www.ifrs.org/content/dam/ifrs/publications/html-standards/english/2026/issued/ifrs15.html :: Contract tests, performance obligations, timing and modifications
AASB 15 Revenue from Contracts with Customers (compiled, periods from 1 July 2026) :: AASB :: https://standards.aasb.gov.au/aasb-15-dec-2022-0 :: Variable consideration, allocation, contract balances and contract costs
Subscription billing overview :: Microsoft Learn :: https://learn.microsoft.com/en-au/dynamics365/finance/accounts-receivable/subscription-billing-summary :: How one ERP splits recurring billing, deferral and allocation
AASB 15 Appendix F, guidance for not-for-profit entities :: AASB :: https://standards.aasb.gov.au/node/133 :: Enforceability and sufficiently specific promises
AASB 1058 Income of Not-for-Profit Entities (compiled, periods from 1 July 2021) :: AASB :: https://standards.aasb.gov.au/node/112 :: Capital grants, residual income and scope
Approved minutes, 18 to 19 June 2026 :: AASB :: https://www.aasb.gov.au/media/zfxclbc1/approvedaasbminutesm221_18-19june2026.pdf :: Status of the not-for-profit revenue and income reviews
```
