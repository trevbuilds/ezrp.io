---
slug: single-touch-payroll
source: authored
checked: 2026-12-25
intro: >-
  Single Touch Payroll reports payroll to the ATO on or before each pay day, replacing the annual payment summary with an event that fires every cycle.
  It moves payroll compliance from a yearly reconciliation to something that has to be right every pay day.
---

## Why it matters

Under STP the ATO sees what an employer pays as it happens, and employees see it in their income statement. Since 1 July 2026 the same report also tells the ATO how much super each payday created[^1].

- **It is per pay run**: On or before pay day, not at year end[^2].
- **It is visible to employees**: The income statement in myGov takes the place of a payment summary once the data is finalised[^3], so an error becomes a question from staff.
- **It is cumulative**: Employee amounts are reported year to date, so a correction restates the figure rather than appending to it.
- **It drives super compliance**: The rise in year-to-date qualifying earnings between pay events is what the ATO uses to work out the super due for that payday[^1].

## The workflow

```steps
Pay run completion :: The pay run is finalised and net pay is ready to release.
Event construction :: A pay event is assembled from year-to-date balances for each employee.
  - Gross, split into its components, and tax withheld.
  - Income type, employment details and, for leavers, a cessation date and reason[^4].
  - Year-to-date qualifying earnings and year-to-date super liability, from 1 July 2026[^1].
Submission :: The event is lodged through a compliant channel, on or before pay day[^2].
Response handling :: The ATO response is read, and employee-level errors are worked. It is checked, not assumed.
Correction :: Errors are fixed by restating year-to-date figures in the next pay event, or with an update event.
  - The usual limit is 14 days from finding the error. The next regular pay event in the same financial year is also accepted for a continuing employee[^5].
Finalisation :: A finalisation indicator for each employee marks the data as complete for income statements, by 14 July[^3].
```

> An unacknowledged submission is an unlodged one. The failure mode is silent: the pay run worked, people were paid, and nothing tells the payroll team the event never landed.

## What Payday Super changed

- **Two mandatory amounts**: Qualifying earnings and super liability, both year to date, for every eligible employee[^1].
- **They are different numbers**: Super liability can include extra super that an award or agreement requires on amounts that are not qualifying earnings. Those amounts stay out of qualifying earnings[^1].
- **At the maximum contribution base**: Once an employee reaches it, the year-to-date qualifying earnings figure can stay at the base but must still be reported for the rest of the year[^1].
- **A soft first year, then a hard stop**: Ordinary time earnings with super liability is still accepted until 30 June 2027. Once an employer starts reporting qualifying earnings, ordinary time earnings is no longer accepted. From 1 July 2027 a report without both new amounts is rejected[^1].
- **Contractors**: Reporting independent contractors paid mainly for their labour is optional. If they are reported, both new amounts apply[^1].

The super rules themselves are in [superannuation](/guides/superannuation).

## What a current-state map usually misses

```checks
The off-cycle payment :: Someone pays a termination or a correction straight from the bank. It has to be reported on the payment date or in the next regular pay event[^2], and the map shows neither.
The second payroll :: Executives, a small acquired entity or a branch run in another product under the same ABN. Their events, corrections and finalisation are separate, and nobody owns them.
The error report nobody reads :: The event is accepted as a whole while individual employees carry errors. The status screen says lodged, so the detail is never opened.
The BAS tie-up :: Withholding on the activity statement and withholding reported through STP are prepared by different teams. The difference is found at year end.
The leaver paid again :: A back payment to someone already finalised needs a new finalisation[^3]. It is usually found when the employee's tax return does not match.
Year-to-date balances edited outside the pay run :: Balance adjustments change what STP reports without a payment behind them. Ask who can do it and what is logged.
```

## What you need in place

- **Disaggregated reporting**: An STP report carries the components that make up pay, such as paid leave, allowances and overtime[^9]. The split has to follow from how pay codes are configured.
- **Employment and income type coding**: Each employee is given the right income type. Closely held payees, working holiday makers, inbound assignees and labour mobility workers each have their own[^6].
- **A compliant channel**: Through the payroll system or an intermediary.
- **Response monitoring**: Someone checking that each event was accepted, and that no employee inside it was not.
- **A correction process**: Understood before it is needed, because the first correction always happens under time pressure. Keep evidence for every qualifying earnings amount a correction touches[^7].
- **Child support handling**: Corrections to child support amounts follow their own rules, and an overstated amount under a notice needs the Child Support Registrar's authorisation first[^5].

## Questions to ask

```qa
Super fields :: Are we reporting year-to-date qualifying earnings yet, or still ordinary time earnings? :: Get the release and date from the provider. The old field stops working on 1 July 2027.
Phase 2 :: Does each pay code map to the right STP component? :: Walk the pay code list against the mapping. A wrong map reports the wrong split every payday with no error.
Responses :: Who confirms each event was accepted? :: If the answer is nobody, assume some were not. Name the person and the evidence.
Corrections :: How do we restate a prior period? :: Year-to-date restatement, not an adjusting entry. Full file replacement is not a correction tool, and it only works on the latest pay event[^5].
Overpayments :: What do we recover, and how is it reported? :: Net if repaid in the same financial year. Gross if it relates to a previous year, with an update event for each affected year[^5].
Terminations :: Does a final pay report the date and the right reason code? :: The reason affects how unused leave and termination payments are reported[^4]. Test one redundancy and one resignation.
Closely held payees :: Do we have any, and are they reported on the right cycle? :: Employers with 19 or fewer payees can report them quarterly. With 20 or more they are reported like everyone else[^8]. The concession covers STP. The super deadline still applies to every worker owed super, directors included[^10].
System change :: What happens to year-to-date figures when payroll moves mid-year? :: Employees moved between payroll solutions are reported with a transfer cessation reason in the old one[^4]. Agree which system finalises which months before [cutover](/guides/cutover-and-go-live).
```

## Scope lines this usually becomes

```scope
Pay event is lodged from the finalised pay run without rekeying or file handling :: standard :: Expected in Australian payroll. Check whether the lodgement service is a separate subscription.
Every pay code maps to an STP component, with unmapped codes blocking the run :: configure :: The mapping is standard. The block on unmapped codes often is not.
Year-to-date qualifying earnings and super liability are reported for each eligible employee :: standard :: Confirm the live release and test an employee over the maximum contribution base.
ATO responses return to payroll with employee-level errors listed and assigned :: validate :: Ask to see a partly accepted event, not a clean one.
Off-cycle and manual payments generate their own pay event or join the next one :: configure :: Agree which, and apply it every time.
Update events can correct one employee without reprocessing the pay run :: standard :: Ask what approval and log sit behind it.
Withholding in STP reconciles to the activity statement and the ledger each period :: configure :: The report may exist. Someone still has to own the difference.
Finalisation can run for one leaver, one group or everyone, and be reversed :: validate :: Reversal and re-finalisation is the part to see working.
```

## Metrics and KPIs to track

```metrics
On-time lodgement rate :: Pay events lodged on or before pay day.
Response failures :: Events rejected, and employees in error inside accepted events, by cause.
Correction events :: Update events per period, a measure of first-time accuracy.
Correction age :: Days from finding an error to the event that fixed it, against the 14-day limit.
Finalisation timeliness :: Days from year end to finalisation declaration.
STP to ledger variance :: Unexplained difference in gross and withholding between STP, the activity statement and the ledger.
```

## Australian specifics

**Finalisation dates.** The general date is 14 July. Where an employer has both, closely held payees can be finalised by 30 September, and inbound assignees reported under their concession by 14 August[^8]. Finalised data can be amended for up to 5 years after the year ends[^3].

**Reporting before the money moves.** The pay event is due on or before pay day even when the super behind it is paid later in its own window. Pay event, contribution and [payroll](/guides/payroll) journal should all come from the same run. [Payroll automation](/guides/payroll-automation) covers how, and [offboarding](/guides/offboarding) covers the leaver data STP needs.

## Sources

```sources
Single Touch Payroll reporting under Payday Super :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-on-payday/single-touch-payroll-reporting-under-payday-super :: Qualifying earnings and super liability reporting, and the July 2027 cut-off
Rules of reporting through STP :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/single-touch-payroll/rules-of-reporting-through-stp :: Reporting on or before pay day, and out-of-cycle payments
Finalising your STP data :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/single-touch-payroll/finalising-your-stp-data :: Finalisation dates, amendments and income statements
When an employee transfers or leaves :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/single-touch-payroll/when-an-employee-transfers-or-leaves :: Cessation dates, reasons and moves between payroll systems
Correcting information reported through STP :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/single-touch-payroll/correcting-information-reported-through-stp :: Correction time limits, overpayments, child support and full file replacement
Income types :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/single-touch-payroll/reporting-the-amounts-you-have-paid/income-types :: The income type assigned to each payment
Fixing Single Touch Payroll errors in Payday Super :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-on-payday/single-touch-payroll-reporting-under-payday-super/fixing-single-touch-payroll-errors-in-payday-super :: Correcting qualifying earnings and the evidence to keep
Concessional reporting :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/single-touch-payroll/concessional-reporting :: Closely held payees, micro employers and inbound assignees
Expansion of STP (Phase 2) :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/single-touch-payroll/in-detail/single-touch-payroll-phase-2-employer-reporting-guidelines/expansion-of-stp-phase-2 :: Reporting the components that make up gross
Payment deadlines for Payday Super :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-on-payday/payment-deadlines-for-payday-super :: Which workers the super deadline covers
```
