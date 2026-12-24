---
slug: leave-management
source: authored
checked: 2026-12-25
intro: >-
  Leave management holds entitlements that accrue, balances that carry a liability, and rules that differ by leave type and by instrument.
  It looks administrative and behaves like an accounting problem.
---

## Why it matters

Leave is a balance sheet item. Accrued annual leave and long service leave are liabilities that have to be provisioned, valued and paid out correctly on termination.

- **It accrues continuously**: Wrong accrual rules understate or overstate a liability every cycle.
- **It is paid at today's rate**: A balance accrued years ago is generally paid at the current rate, sometimes with loading.
- **It varies by type**: Annual, personal, compassionate, parental, family and domestic violence, long service and unpaid leave each have their own rules.

## The workflow

```steps
Entitlement setup :: Accrual rules are configured per leave type, employment type and instrument.
Accrual :: Entitlement builds as service accrues, on the right basis — hours worked or ordinary hours.
  - Some leave accrues through the year and some is available in full from the first day.
  - Some absences stop accrual. List which ones for each leave type.
Request and approval :: The employee requests, the manager approves against balance and operational need.
  - Sick leave and emergencies arrive as notice after the event, on a different route.
  - Sensitive leave goes to a small, named group instead of the line manager.
Absence recording :: Approved leave flows into [time and attendance](/guides/time-and-attendance) and then [payroll](/guides/payroll).
Payment :: Leave is paid at the correct rate, with loading where it applies.
Balance and liability reporting :: Balances are reported to managers and the liability is valued for finance.
```

> Leave loading is easy to miss in configuration. Where it applies to leave taken, it also applies to annual leave paid out at the end of employment.[^1] Test both cases.

## What a current-state map usually misses

```checks
Leave taken and never entered :: Common for salaried staff and senior managers. Balances grow, the liability is overstated and the payout is wrong.
The team calendar or wall chart :: Where approval really happens. The system request comes later, if at all, so coverage is decided on data the system never sees.
Leave approved before the balance exists :: Leave in advance with no signed agreement. Recovering it at exit then turns into an argument.
Sick leave reported by text :: Goes to a supervisor who tells payroll. Evidence, return dates and patterns are lost.
Part-days, rostered days off and public holidays inside leave :: Corrected by hand in payroll each run. If they stay off the map, the new rules are built for whole days only.
Who gets told about sensitive leave :: Family and domestic violence leave and some personal leave are visible to more people than anyone intended.
```

## What you need in place

- **Accrual rules per type and instrument**: Including what happens for part-time, casual and shift workers.
- **Long service leave rules by jurisdiction**: State-based in Australia, and materially different between them. See [long service leave](/guides/long-service-leave).
- **Termination handling**: Which balances pay out, at what rate, and how they are taxed. See [offboarding](/guides/offboarding).
- **Balance visibility**: For employees and managers, so requests are made against real balances.
- **Liability valuation**: A report finance trusts, at the rates it expects to pay.

## Questions to ask

```qa
Accrual basis :: Do entitlements accrue on ordinary hours or hours worked? :: Under the National Employment Standards, annual leave builds on ordinary hours of work.[^2] Check what each agreement adds.
Loading :: Where does leave loading apply, and does it apply on termination? :: Configure it deliberately; it is a common source of underpayment.
Long service :: Which state's rules apply for each employee? :: Most employees are covered by their state or territory's law, unless a pre-modern award or registered agreement sets the entitlement.[^3] Multi-state employers carry several rule sets.
Negative balances :: Can leave be taken in advance, and what happens on termination? :: Decide before it happens, not during a final pay.
Liability :: Does finance's provision match payroll's balances? :: If the two reports disagree, one of them is wrong and both are used.
```

## Scope lines this usually becomes

```scope
Balances are shown at the leave date, including leave already approved :: standard :: Check it projects accrual and handles changes in hours.
Each leave type accrues on its own basis for each instrument and employment type :: configure :: Collect the rules first. This is where most of the effort goes.
Long service leave uses the right state's rules, with service across transfers :: validate :: Ask which states and portable schemes the vendor maintains.
Paid family and domestic violence leave is available in full from day one :: configure :: It also needs its own privacy treatment on screens and payslips.
Leave in advance needs a signed agreement stored with the request :: configure :: The agreement is itself a record you have to keep.
Part-day leave and public holidays deduct only the hours that would be worked :: configure :: Needs the roster or work pattern to be accurate.
Changing hours from full-time to part-time leaves the accrued balance correct :: validate :: Ask how balances are held: in hours, days or weeks.
The leave liability report reconciles to the general ledger every month :: configure :: Agree rates, on-costs and discounting with finance.
```

## Metrics and KPIs to track

```metrics
Leave liability :: Value of accrued leave, by type, at the rates expected when it is paid.
Excess balances :: Employees above the threshold where balances should be actively managed.
Unapproved absence :: Time recorded without an approved leave request.
Termination payout accuracy :: Final payments requiring correction after the event.
```

## Australian specifics

These points apply in Australia only.

- **Annual leave accrual**: Full-time and part-time employees accrue four weeks a year on ordinary hours, from the first day. Some shiftworkers get more. Accrual continues through paid leave. It stops during unpaid annual, personal and parental leave. Casuals do not get paid annual leave.[^2]
- **Liability**: AASB 119 measures short-term paid leave at the undiscounted amount the employer expects to pay, including unused leave that carries forward.[^4] It lists long service leave separately, among other long-term benefits.[^8] Agree with finance which balances fall in each group before building the report.
- **Family and domestic violence leave**: 10 days of paid leave a year for full-time, part-time and casual employees. It is available in full from the first day, renews on the work anniversary and does not carry over. Payslips must not mention it.[^5] It breaks two common assumptions in leave engines: that casuals have no paid leave, and that balances build up.
- **Unpaid parental leave**: Available after 12 months of continuous service, including for casuals who work regular and systematic hours and expect to continue. An employee can ask to extend beyond 12 months, and the employer must answer in writing within 21 days.[^6] A set number of days can be taken flexibly. The number depends on the date of birth or placement, so hold it as a dated rule.
- **Employer-funded paid parental leave**: Where a child is stillborn or dies on or after 7 November 2025, the employer cannot refuse or cancel the leave for that reason unless a listed exception applies.[^7] Remove any automatic step that ends the leave when a birth record changes.

## Sources

```sources
Final pay :: Fair Work Ombudsman :: https://www.fairwork.gov.au/ending-employment/final-pay :: Leave loading and leave paid out at the end of employment
Annual leave :: Fair Work Ombudsman :: https://www.fairwork.gov.au/leave/annual-leave :: Accrual on ordinary hours, casuals, and absences that stop accrual
Long service leave :: Fair Work Ombudsman :: https://www.fairwork.gov.au/leave/long-service-leave :: Where long service leave comes from, and portable schemes
AASB 119 Employee Benefits :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/aasb-119-dec-2022 :: How paid leave obligations are measured and classified
Family and domestic violence leave fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/minimum-workplace-entitlements/family-and-domestic-violence-leave :: Entitlement, renewal, casual pay rate, payslips and confidentiality
Parental leave and related entitlements fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/minimum-workplace-entitlements/parental-leave-and-related-entitlements :: Eligibility, extension requests, flexible days and return to work
Stillbirth, premature birth or death of a child :: Fair Work Ombudsman :: https://www.fairwork.gov.au/leave/parental-leave/during-parental-leave/stillbirth-premature-birth-or-death-of-a-child :: Protection of employer-funded paid parental leave from 7 November 2025
AASB 119 Employee Benefits: Other long-term employee benefits (from July 2026) :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/node/4074 :: Long service leave as an other long-term benefit
```
