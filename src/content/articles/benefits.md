---
slug: benefits
source: authored
checked: 2026-12-25
intro: >-
  Benefits administration handles what employees receive beyond salary — and in Australia that means salary packaging, novated leases, insurances and the fringe benefits tax that follows them.
  It is small in volume and disproportionate in complexity.
---

## Why it matters

Benefits carry tax consequences that fall on the employer, and eligibility rules that vary by employment type. Getting them wrong produces an FBT liability nobody budgeted for.

- **FBT reporting is the employer's job**: Its year runs from 1 April to 31 March.[^1]
- **Eligibility varies**: Full-time, part-time, casual and fixed-term employees may be treated differently.
- **Packaging affects pay**: Salary sacrifice changes taxable pay. It must not reduce the earnings used to work out the employer's super guarantee.[^2]

## The workflow

```steps
Plan design :: What is offered, to whom, and on what terms.
Eligibility :: Employees matched to the benefits their employment type and tenure allow.
Enrolment :: Elections captured, with effective dates and any waiting periods.
  - The salary sacrifice agreement is signed before the work is performed, and usually in writing.
  - Backdated elections are refused or sent for tax advice.
Payroll integration :: Deductions and packaging applied to the [pay run](/guides/payroll) correctly.
FBT tracking :: Reportable benefits accumulated through the FBT year.
  - Benefits paid through [expense claims](/guides/expense-management) or accounts payable are picked up as well as packaged ones.
Reporting :: FBT return prepared, and reportable fringe benefits amounts reported on income statements.
```

> Salary sacrifice into superannuation is treated differently from packaging a car. Both reduce take-home pay. Contributions for the employee to a complying super fund are not fringe benefits, while a car may attract FBT.[^2] Configure them separately and label them clearly.

## What a current-state map usually misses

```checks
Benefits that never touch payroll :: Gym memberships, gifts and tickets bought on a card or paid by invoice. FBT is then rebuilt from the ledger every autumn.
Changes made directly with the provider :: The employee calls the packaging company and payroll hears later. A pay run goes out on the old amount.
Unpaid leave and packaged items :: Deductions stop and the lease payment does not. Someone has to decide who pays the shortfall.
Private use of vehicles and pool cars :: Odometer readings and logbooks on paper or in a glovebox. They are needed for FBT and nobody owns collecting them.
The FBT workbook :: One person in tax or an adviser holds the categories and rates. The mapping from payroll and ledger codes exists nowhere else.
Leavers with a package :: Someone who leaves between 1 April and 30 June may still need a reportable amount the following year.
```

## What you need in place

- **Eligibility rules as data**: Not as a policy document someone interprets.
- **Effective-dated elections**: So mid-year changes calculate correctly.
- **FBT categorisation**: Each benefit type mapped to its treatment.
- **Reportable benefits tracking**: Feeding income statements at year end.
- **A provider integration**: Where packaging is outsourced, a reconciliation between their records and payroll.

## Questions to ask

```qa
FBT exposure :: Which benefits create FBT, and is anyone tracking the running total? :: Discovering it at year end is the expensive way.
Eligibility :: Are rules enforced by the system or by whoever processes the form? :: Put the rule in the system. Inconsistent decisions are hard to explain to the person who missed out.
Packaging :: Does salary sacrifice calculate correctly against super and leave? :: Test a payslip with and without the sacrifice. The [super guarantee](/guides/superannuation) should be the same on both.
Provider :: If packaging is outsourced, how do their records reconcile to ours? :: Match deductions sent, amounts received and balances held, by employee, every month.
Termination :: What happens to a novated lease or packaged benefit when someone leaves? :: Decide before [someone leaves](/guides/offboarding): who tells the provider, who pays the residual, and what is taken from the final pay.
```

## Scope lines this usually becomes

```scope
Eligibility is decided by rules on employment type, grade and service :: configure :: Write the rules out first. Policies often leave gaps.
A sacrifice election cannot start before the date the agreement was signed :: configure :: Ask your tax adviser how strict to make it.
Super guarantee is unchanged when an employee sacrifices salary into super :: standard :: Prove it with a payslip comparison in testing.
Every benefit code carries its FBT and reporting treatment :: configure :: Tax owns the mapping. Review it each FBT year.
Reportable fringe benefits flow to the year-end payroll report without rekeying :: validate :: Depends whether FBT is worked out in payroll, a tax tool or a workbook.
Provider deductions reconcile by employee each pay, with exceptions listed :: validate :: Ask the provider what file formats and timing they support.
Benefits bought through payables or cards are tagged to an employee :: gap :: Needs coding at the point of purchase, and people to do it.
```

## Metrics and KPIs to track

```metrics
Benefit uptake :: Enrolment by benefit and employment type.
FBT liability :: Accumulated through the year, against budget.
Payroll deduction errors :: Corrections to benefit deductions per period.
Provider reconciliation variance :: Differences between provider and payroll records.
```

## Australian specifics

Salary packaging and FBT as described here are Australian.

- **Order matters**: A salary sacrifice arrangement has to be in place before the employee does the work it relates to.[^2]
- **Super**: Salary sacrificed into super does not reduce the earnings base for the super guarantee, and it does not count towards the guarantee.[^2]
- **Reporting**: Fringe benefits above the ATO's reporting threshold go on the income statement for the income year that ends just after the FBT year. For someone who leaves between 1 April and 30 June, benefits from those months are reported in the following income year, even if no wages were paid in it.[^1] Keep leavers' records open to a year-end adjustment.
- **Electric cars**: Private use of an eligible electric car is exempt from FBT and still reportable. Plug-in hybrids stopped counting as zero or low emissions vehicles on 1 April 2025, though some earlier arrangements can continue. The ATO says further changes to the electric car discount have been proposed and are not yet law.[^3]
- **Work-related items**: The ATO says that from 1 April 2027, portable devices, tools and similar items provided through salary sacrifice will lose their FBT exemption.[^2] Check any packaging menu that offers them.

## Sources

```sources
Reportable fringe benefits :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/fringe-benefits-tax/fbt-registration-lodgment-payment-and-reporting/reportable-fringe-benefits :: FBT year, reporting of fringe benefits and the leaver rule
Salary sacrificing :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/fringe-benefits-tax/salary-sacrificing :: Effective arrangements, super treatment and the April 2027 change
Electric cars exemption :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/fringe-benefits-tax/types-of-fringe-benefits/fbt-on-cars-other-vehicles-parking-and-tolls/electric-cars-exemption :: Electric car exemption, plug-in hybrids and reportable status
```
