---
slug: lease-accounting
source: authored
checked: 2026-12-25
intro: >-
  Lease accounting finds the leases inside your contracts, puts them on the balance sheet, and keeps the numbers right each time the rent, the term or the space changes.
  The first calculation is rarely what fails. The missed lease, the extension nobody told finance about and the payment coded to rent are what fail.
---

## Why it matters

- **Completeness**: A lease can sit inside a service contract that nobody calls a lease.
- **Balance sheet**: Lessees recognise an asset and a liability for leases longer than 12 months unless the asset is of low value.[^1]
- **Profit and cash flow**: Interest and depreciation replace rent in profit or loss, and principal payments move to financing cash flows.[^2]
- **Constant change**: Rent reviews, extensions and surrendered space all reach the ledger.

## The basic lease accounting workflow

The sequence below is the lessee's side, under AASB 16 and IFRS 16. Plan lessor accounting separately if you sublet.

```steps
Identify the lease :: At inception, test whether the contract gives you control of an identified asset for a period, in exchange for payment.[^2]
  - A supplier's substantive right to swap the asset means there is no identified asset.[^3]
Capture the data :: Record the parties, asset, dates, payments, options, incentives and make-good terms from the signed contract.
  - Separate the service component, or elect by class of asset to combine it with the lease.[^2]
Decide on exemptions :: Record whether the lease is short-term or low-value, and expense it if so.
  - Short-term means 12 months or less at commencement, elected by class of asset.[^3]
  - Low-value is elected lease by lease, on the value of the asset when new.[^3]
Set the term and rate :: Decide which options are reasonably certain, then the discount rate.
  - Use the rate implicit in the lease if it can be readily determined. Otherwise use the lessee's incremental borrowing rate.[^2]
Measure and recognise :: At commencement, book the liability at the present value of unpaid payments, and the right-of-use asset at cost.
  - Asset cost also takes in prepaid rent less incentives, initial direct costs and estimated restoration.[^2]
Post each period :: Unwind interest, reduce the liability with each payment and depreciate the asset.
Remeasure or modify :: Process rent reviews, option decisions and contract changes from the date they take effect.
Reconcile and disclose :: Tie schedules to the ledger, payables and the asset register, then produce the note.
  - The note includes a maturity analysis of lease liabilities, shown apart from other financial liabilities.[^2]
```

## What a current-state map usually misses

```checks
Leases inside service contracts :: Procurement files them as services, so finance never sees them. They surface at audit and prior periods get reopened.
The person who knows about the extension :: Property or fleet agrees to stay on by email. The schedule expires while the rent keeps going out.
Rent reviews that arrive as an invoice :: The landlord bills the new amount, payables approves it, and the liability is never remeasured.
Lease payments coded to rent :: The schedule reduces the liability and payables also books expense. The clearing account grows and someone fixes it by journal each month.
The spreadsheet behind the discount rate :: Treasury or an adviser supplied it once. Nobody owns the refresh, so new leases use an old rate.
Make-good estimates :: Set at signing, then left until the exit bill arrives.
Signed but not started :: The lease is agreed months ahead. No one records the commitment or the actual handover date.
```

## How a business implements it

### For small businesses

- **Check whether it applies**: Ask your accountant which reporting framework you use before buying anything.
- **One register**: List every lease with its end date, notice date and review date.
- **Use the calendar**: Set reminders ahead of each option and review.

### For medium-sized enterprises

- **Pick a home**: Choose the ERP's lease module or a specialist tool, and retire the spreadsheet.
- **Gate new contracts**: Add one lease question to the [purchase order](/guides/purchase-orders-and-receipting) or contract approval form.
- **Standard elections**: Write down the exemption and component choices once, by asset class.

### For large enterprises

- **One contract record**: Property, procurement and finance read the same lease rather than keeping three copies.
- **Second framework**: Plan parallel schedules if a parent reports under US GAAP.
- **Controlled change**: Put modifications through workflow, with a preview of the journal before posting.

> People treat this as a one-off calculation. It is a contract change process. If finance first hears of a change from the landlord's invoice, the schedule is already wrong.

## What solutions are out there?

The market splits into modules inside the ERP and specialist lease tools that send journals to it.

- **Dynamics 365 Finance, Asset leasing**: Calculates schedules and posts through accounts payable and fixed assets.[^4]
- **Oracle Lease Accounting**: Holds expense and revenue leases in one repository and passes accounting to Payables and Receivables.
- **SAP S/4HANA for contract, lease, and real estate management**: Keeps lease-in and lease-out contracts and rental objects together.
- **NetSuite Fixed Assets Management**: Includes lease records, amortisation schedules and lease assets.
- **Nomos One**: Lease management with an AASB 16 module that exports to finance systems.

The choice turns on how many property leases you hold, who maintains the contract record, and whether a second framework applies.

## Configuring the solution

Settle the policy rows first.

```qa
Find the population :: Which contracts could contain a lease, and who holds them? :: Search payables for recurring suppliers, then read the contracts behind them. Keep a list of those ruled out.
Set the elections :: Which asset classes use the short-term exemption, and which combine service components? :: Record each election by class in the policy and configure it as a default.
Set the low-value test :: What counts as low value, and who decides? :: Agree a figure with your auditor. Commonwealth entities use the one the Department of Finance sets.[^3]
Decide lease term rules :: What evidence makes an extension reasonably certain? :: List the factors, such as fit-out and relocation cost. Keep the reasoning on the lease record.
Own the discount rate :: Who sets the borrowing rate, by term, currency and entity? :: Name an owner and a refresh date, and keep the rate history.
Design the payment link :: Will the lease system raise the payable, or will the landlord's invoice? :: Pick one. Code payments to the liability through a clearing account in [accounts payable](/guides/accounts-payable).
Link the asset register :: Which system depreciates the right-of-use asset? :: Depreciate in one place only, usually the [fixed asset register](/guides/asset-management).
Handle remeasurement :: What triggers one, and who raises it? :: Route index reviews, option decisions and scope changes to a named role, with a cut-off before the [close](/guides/financial-close).
Load existing leases :: Which balances and what history come across? :: Load current terms and balances, then reproduce the last audited note.
Test the hard cases :: Have you tested a partial surrender, a rent-free period and an early exit? :: Work each by hand, then compare.
```

## Scope lines this usually becomes

```scope
Every lease record holds the signed contract, key dates, options and payment terms :: standard :: Ask whether documents attach to the record or sit elsewhere.
Schedules for liability, interest and depreciation generate from the lease record :: standard :: Check payments in advance, in arrears and rent-free periods.
Short-term and low-value leases are expensed under recorded elections :: configure :: The elections must be agreed first.
A rent review remeasures the liability and shows the journal before posting :: configure :: Ask for a demonstration using a mid-month index change.
Lease payments reduce the liability without a manual journal :: configure :: Test with the landlord's real invoice, including outgoings and GST.
Alerts reach the contract owner before each option, notice and review date :: configure :: Confirm the owner has a login.
New contracts are screened for leases before approval :: gap :: Usually a form or process change.
The lease note, including the maturity analysis, comes from the system :: validate :: Depends on your reporting tier. Ask to see the report.
```

## Metrics and KPIs to track

```metrics
Lease population coverage :: Recurring property, fleet and equipment suppliers reviewed for leases, as a share of all such suppliers.
Late lease capture :: Leases recorded after their commencement date.
Remeasurement lag :: Days from the effective date of a change to its posting.
Liability to ledger variance :: Difference between lease schedules and the ledger at period end.
Clearing account balance :: Lease payments not matched to a schedule at period end.
Leases past expiry still being paid :: Count of ended leases with a payment in the period.
```

## Australian specifics

- **Changes to a lease**: A change is a separate lease only when it adds an asset at a price that matches the stand-alone price. Otherwise the liability is remeasured at a revised discount rate.[^2]
- **Index reviews**: When an index or rate change alters the payments, remeasure at the existing discount rate, unless floating interest rates caused the change.[^2]
- **Peppercorn leases**: A not-for-profit lessee may choose, class by class, to measure the asset at fair value where terms are well below market mainly to further its objectives. If it uses cost, extra disclosure applies.[^5]
- **Commonwealth entities**: Finance limits the choice to combine lease and service components to cases where the service part is immaterial.[^3]
- **Not-for-profit income**: The other side of a below-market lease is dealt with under AASB 1058, covered in [revenue recognition](/guides/revenue-recognition).[^5]

## Sources

```sources
IFRS 16 Leases :: IFRS Foundation :: https://www.ifrs.org/issued-standards/list-of-standards/ifrs-16-leases.html :: The rule that lessees recognise leases over 12 months unless the asset is of low value
IFRS 16 Leases, 2026 issued text :: IFRS Foundation :: https://www.ifrs.org/content/dam/ifrs/publications/html-standards/english/2026/issued/ifrs16.html :: Identification, measurement, remeasurement, modification, presentation and disclosure
Identifying a lease (RMG 110) :: Department of Finance :: https://www.finance.gov.au/budget-and-financial-reporting/financial-reporting-and-accounting/technical-accounting-policy-and-guidance/rmg-110-accounting-leases/identifying-lease :: Substitution rights, exemptions and the choices Finance makes for Commonwealth entities
Asset leasing get started :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/finance/asset-leasing/asset-leasing-quick-start :: How a lease module ties to accounts payable and fixed assets
AASB 16 Leases (compiled, periods from 1 January 2024) :: AASB :: https://www.aasb.gov.au/admin/file/content105/c9/AASB16_02-16_COMPnov22_01-24.pdf :: Not-for-profit and public sector paragraphs
```
