---
slug: payroll
source: authored
checked: 2026-12-25
intro: >-
  Payroll is where every other HR and time process is settled in money.
  It is the least forgiving process in the enterprise: it runs to a fixed date, it is visible to every employee, and errors are legally, industrially and reputationally expensive.
---

## Why it matters

- **Legal obligation**: Pay, withholding and retirement contributions are statutory, not discretionary. Intentional underpayment has been a criminal offence in the national system since 1 January 2025[^1].
- **Trust**: It is the one process every employee audits personally, every cycle.
- **Cost accuracy**: Labour is usually the largest line in the ledger and the hardest to restate.
- **Cash**: The pay run is a scheduled, unavoidable cash event.
- **Compliance exposure**: Award misapplication compounds quietly across thousands of shifts.
- **Auditability**: Every calculation must be explainable years later. Employee records are kept for 7 years, and poor records can shift the burden of proof in a wage claim onto the employer[^2].

## The basic payroll workflow

A pay cycle is a fixed-date pipeline. Most failure is upstream of the calculation, not inside it.

```steps
Input cut-off :: Time, leave, new starters, terminations and permanent changes are locked for the period.
Time and leave interpreted :: Approved worked time is converted into payable hours under the applicable award, agreement or policy. See [award interpretation](/guides/award-interpretation).
  - Ordinary hours, overtime and penalties are separated.
  - Allowances and higher duties are applied.
  - Leave taken is offset against accrued balances.
Payroll calculation :: Gross pay, deductions, tax and employer obligations are calculated for every employee in the population.
  - Gross earnings by code.
  - Pre-tax and post-tax deductions.
  - Withholding under the current tax tables.
  - Employer contributions such as [superannuation](/guides/superannuation), on the earnings base the law defines.
  - State obligations such as [payroll tax](/guides/payroll-tax), classified at the same time.
Validation and variance review :: The run is compared to the prior period and to expectation, with outliers investigated before approval.
Approval :: A person with the delegation, and not the person who prepared it, approves the run.
Disbursement :: The bank file is generated and released under dual control, and super is released with it or straight after.
  - Super must reach the fund within 7 business days of payday, so it can no longer wait for the end of the quarter[^3].
General ledger posting :: Cost, liability and accrual entries post to the correct cost centres and accounts.
Statutory reporting :: The pay event is lodged on or before pay day[^4], and withholding and other obligations follow on their own dates.
Reconciliation :: Bank, ledger, sub-ledger and statutory reports are reconciled for the period.
Payslips and records :: Payslips are issued within one working day of pay day, and records are kept for 7 years[^2].
Off-cycle and corrections :: Missed pay, terminations and overpayments go through the same calculation, approval, reporting and super steps.
  - An overpayment recovered in the same financial year is repaid net. One from a previous year is repaid gross[^5].
```

## What a current-state map usually misses

```checks
The manual payment :: Someone pays a missed shift or a termination straight from the bank and fixes payroll next cycle. Approval, STP and super for that payment happen late or never.
The adjustments spreadsheet :: A file of allowances, back pay and one-offs is keyed after the interface runs. It holds rules that exist nowhere else.
The change nobody approved :: Bank detail and pay rate changes arrive by email. The run is approved carefully and the master data behind it is not.
The second run :: Executives, a small entity or a legacy agreement are paid by another person, in another product, on another day.
The late cut-off :: The published cut-off and the real one differ. Payroll absorbs late timesheets for the managers who always send them late.
The super leg :: The map ends at net pay. Fund rejections, resubmissions and their deadline sit with one person.
The journal fix :: Finance reposts or reclassifies the payroll journal every period because the cost centre mapping is stale.
The two-week absence :: One person knows how the run is put together. Ask who ran it the last time they were on leave.
```

## How a business implements it

### For small businesses

- **Buy, do not build**: Use a compliant cloud payroll that maintains tax tables and statutory reporting for you.
- **Single award**: Confirm which award or agreement applies before configuring anything.
- **Bank controls**: Keep dual authorisation on the payment file even at low headcount.

### For medium-sized enterprises

- **Automated inputs**: Interface time, leave and employee change rather than rekeying them.
- **Variance controls**: Build standard pre-approval variance reports into the cycle.
- **Segregation of duties**: Separate the roles that maintain, calculate, approve and release.

### For large enterprises

- **Multi-entity and multi-country**: Handle multiple legal employers, currencies and statutory regimes under one calendar.
- **Complex interpretation**: Configure and version award and agreement rules, and test them against real historical shifts.
- **Controls and audit**: Automate reconciliation and retain evidence of every rule change.
- **Continuous compliance**: Re-test interpretation whenever an agreement or rate schedule changes.

> Payroll accuracy is decided upstream. If time capture, award interpretation and the employee master are not right, no payroll engine will save the run — it will only calculate the wrong answer faster.

## What solutions are out there?

Payroll is either a module of the HR suite, a specialist engine interfaced to it, or an outsourced bureau service.

- **SAP SuccessFactors Employee Central Payroll**: Enterprise payroll fed by employee and time data replicated from Employee Central.
- **Oracle Fusion Cloud Payroll**: Payroll inside Fusion HCM for some countries, with an interface to another payroll for the rest. Confirm which applies to Australia.
- **Dayforce**: Time, HR and pay on a single record. The company was formerly Ceridian.
- **ADP Payforce**: Payroll for Australia and New Zealand, run in-house or as a managed service.
- **Aurion**: Australian payroll and HR software, with outsourced payroll services.
- **Frontier Software**: Australian payroll and HR vendor, with software and managed payroll.
- **Employment Hero Payroll**: Australian payroll connected to its own HR, hiring and self-service tools.
- **Xero Payroll**: Payroll inside Xero's accounting platform.
- **MYOB Acumatica Payroll**: Payroll for medium to large businesses, alone or with MYOB's ERP. It was called MYOB Advanced Payroll.

Selection turns on award complexity, number of legal entities, and whether payroll is kept in-house or run as a bureau service.

## Configuring the solution

Each step has questions to answer and a rough plan that follows from the answers.

```qa
Confirm the pay population :: Which legal employers, employment types and countries are in scope? :: List every population and confirm the rules that apply to each, including casuals, contractors and expatriates.
Define earnings and deduction codes :: What does each code mean, and how does it behave for tax, contributions and leave accrual? :: Build a code catalogue with tax treatment, contribution treatment and ledger mapping stated for every code.
Confirm award and agreement rules :: Which instruments apply, and who owns the interpretation of each clause? :: Document each rule with a named owner and a worked example, and version the rule set against its effective date.
Design the pay calendar :: What are the frequencies, cut-offs, processing days and payment dates? :: Publish a calendar covering the full year, including public holidays, and work backwards from the payment date to the cut-off.
Configure tax and statutory obligations :: Which withholding, contribution and reporting obligations apply to each population? :: Configure current rates and thresholds, and confirm who maintains them when they change. Include state obligations by work location, and the employment law system each employer sits under.
Design the ledger mapping :: How do cost, liability and accrual post, and at what level of detail? :: Map every code to accounts and cost centres, and agree the posting level with finance before the first run.
Design approvals and segregation of duties :: Who prepares, approves and releases, and can one person do two of those? :: Configure roles so preparation, approval and bank release are held by different people, and log every override.
Plan integrations :: Where do inputs come from and where do outputs go? :: Define interfaces for HR master, time, leave, banking, ledger and statutory reporting, each with a failure and reprocessing path.
Plan parallel runs :: How many cycles will run in parallel and what is the tolerance for variance? :: Run at least two full cycles in parallel, reconcile to the cent, and record the cause of every difference.
Design the off-cycle path :: What counts as urgent enough to pay outside the run, and who decides? :: Set the criteria and the approver, and make the off-cycle run produce its own payslip, pay event, super and journal.
Plan cutover :: How do year-to-date balances, leave balances and in-flight payments transfer? :: Migrate and reconcile year-to-date and entitlement balances, and agree the last run in the old system in writing.
Monitor and optimise :: What went wrong last cycle, and what caused it upstream? :: Review off-cycle payments and adjustments by root cause each period, and fix the upstream source rather than the symptom.
```

## Scope lines this usually becomes

```scope
Pay run compares every employee to the prior period and lists exceptions before approval :: configure :: The comparison is standard. The tolerances need setting and an owner.
The person who prepares a pay run cannot approve it or release the bank file :: configure :: Check that an administrator role does not quietly bypass it.
Bank detail changes need a second person before the next pay run :: configure :: Include changes made through self-service.
Payslips are available to every employee within one working day of pay day :: standard :: Cover people on leave and people without a work email address.
Off-cycle payments produce a payslip, pay event, super and journal like a normal run :: validate :: Ask to see one from start to finish.
Any past pay result can be reproduced with the rules and rates in force then :: validate :: Effective dating varies. Ask for a recalculation of a period before a rate change.
Payroll journal posts to the ledger by cost centre and project without rekeying :: configure :: Native in some suites and an interface elsewhere. Agree the posting level with finance.
Overpayments are recorded, recovered to an agreement and reported in the correct year :: gap :: Recovery is often tracked in a spreadsheet beside the system.
```

## Metrics and KPIs to track

```metrics
Payroll accuracy rate :: Payslips issued without a correction required.
Off-cycle payment rate :: Payments made outside the scheduled run, by cause.
Cost per payslip :: Total payroll operating cost divided by payslips produced.
Payroll cycle time :: Input cut-off to payment release.
Manual adjustments per run :: Interventions required after calculation.
Input interface error rate :: Failed time, leave and HR records per cycle.
Statutory lodgement on-time rate :: Pay event and contribution obligations lodged by the due date.
Ledger reconciliation variance :: Unexplained difference between payroll and the general ledger.
Payroll query volume :: Employee queries per hundred payslips.
Overpayment recovery rate :: Value recovered against value overpaid.
```

## Australian specifics

**Underpayment.** Since 1 January 2025 it has been a criminal offence to intentionally underpay wages or entitlements. Honest mistakes are not caught. A small business that followed the Voluntary Small Business Wage Compliance Code cannot be referred for prosecution over that underpayment[^1]. A documented award decision, a tested rule and a prompt correction are the evidence that an error was an error.

**Records and payslips.** A payslip shows the super contributions made or due and the fund, as well as gross, net and separately identifiable loadings and allowances. Paid family and domestic violence leave must not be named as such on a payslip, although the leave and its balance are still recorded[^2]. Test that before go-live.

**Super and STP.** Both now run to the pay calendar. Super reaches the fund within 7 business days of payday, with longer periods for cases such as a new starter[^3]. [Single Touch Payroll](/guides/single-touch-payroll) carries year-to-date qualifying earnings and super liability[^6].

**Which employment law system.** Western Australia has its own industrial relations system. It covers sole traders, partnerships and trusts with no trading or financial corporation in them, all WA local government and most of the state public sector[^7]. Settle this per legal employer before configuring any award.

**State obligations.** Payroll tax, [long service leave](/guides/long-service-leave) and [workers compensation](/guides/workers-compensation) are set state by state, each with its own rules on which earnings count.

## Sources

```sources
New criminal underpayment laws start 1 January 2025 :: Fair Work Ombudsman :: https://www.fairwork.gov.au/newsroom/news/new-criminal-underpayment-laws-start-1-january-2025 :: The intentional underpayment offence and the small business code
Record-keeping and pay slips fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/rights-and-obligations/record-keeping-pay-slips :: Payslip timing and content, 7 year retention and the reverse onus
Payment deadlines for Payday Super :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-on-payday/payment-deadlines-for-payday-super :: The 7 business day rule and its extensions
Rules of reporting through STP :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/single-touch-payroll/rules-of-reporting-through-stp :: Lodging the pay event on or before pay day
Correcting information reported through STP :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/single-touch-payroll/correcting-information-reported-through-stp :: Net and gross recovery of overpayments
Single Touch Payroll reporting under Payday Super :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-on-payday/single-touch-payroll-reporting-under-payday-super :: Super amounts carried in the pay event
Which system of employment laws applies :: Government of Western Australia :: https://www.wa.gov.au/organisation/private-sector-labour-relations/which-system-of-employment-laws-applies :: Employers covered by the WA state system
```
