---
slug: superannuation
source: authored
checked: 2026-12-25
intro: >-
  Superannuation is a statutory obligation that now falls due every payday, with a deadline measured in days and a charge when it is missed.
  It is the payroll output most likely to be quietly wrong for years, because nothing in the pay run fails when it is.
---

## Why it matters

Payday Super replaced quarterly super for earnings paid from 1 July 2026. Contributions now have to be in the employee's fund, with enough information to allocate them, within 7 business days after each payday[^1]. Unpaid super still does not bounce. The pay run completes, staff are paid, and the shortfall surfaces later as an assessment from the ATO.

- **It is calculated, not entered**: On qualifying earnings, which is a defined term and not the same as gross pay[^2].
- **It is time-bound**: The test is when the fund receives the money, not when it leaves the organisation or reaches a clearing house[^1].
- **It is assessed for you**: The ATO works out the super guarantee charge for each payday and issues the assessment. The employer no longer lodges a charge statement for paydays from 1 July 2026[^3].
- **It is visible**: Year-to-date qualifying earnings and super liability go to the ATO with every pay event, so the ATO can compare what was owed with what funds received[^4].
- **It compounds**: A pay code classified wrongly is a new shortfall every payday until somebody checks.

> Qualifying earnings is where the errors live. It covers ordinary time earnings, all commissions and salary sacrificed amounts that would have counted if paid as salary. Overtime is generally out, and expense allowances are out[^2]. Record each decision against the pay code, with the reason.

## The workflow

One payday starts one clock. The same steps now run every pay cycle, so anything done by hand once a quarter has to be automated or resourced.

```steps
Earnings classification :: Each pay code is marked as qualifying earnings or not, deliberately and with a recorded reason.
  - Commission for work wholly outside ordinary hours was outside ordinary time earnings and is inside qualifying earnings[^2].
  - Super that an award or agreement requires on other amounts, such as paid parental leave, is flagged separately[^4].
Contribution calculation :: The guarantee rate is applied to qualifying earnings for the payday, alongside salary sacrifice and any additional employer contribution.
  - The maximum contribution base is tracked across the financial year, per employee[^4].
Fund and member matching :: Contributions are matched to the employee's chosen fund, their stapled fund if they made no choice, or the default fund if there is neither[^5].
  - A member verification request goes to the fund before the first contribution, after a change of employee details and after a rejection, where the software supports it[^5].
SuperStream submission :: Payment and data are sent electronically in the required format, on the same day as each other[^6].
Fund receipt :: The fund allocates or rejects the contribution within 3 business days, not counting the day of receipt[^7].
Rejection handling :: Errors are fixed and the contribution is resubmitted inside the original deadline, because a rejection does not restart the clock[^6].
Reconciliation :: Amounts calculated, paid, accepted by funds and reported through STP are agreed for every payday.
Shortfall response :: A missed amount is paid to the fund first, then a voluntary disclosure is considered before the ATO assesses[^3].
```

## Which deadline applies

The standard is 7 business days after payday. A business day excludes weekends and any day that is a public holiday across the whole of any state or territory, even one where you have no staff. A local show day still counts as a business day[^1].

- **New employee or new fund**: The first contribution has 20 business days after payday. This covers a new starter, a rehire under a new arrangement, and an existing employee moving to a new fund after you stop paying the old one[^1].
- **Out-of-cycle payment**: A bonus, commission, back payment or advance paid outside the regular schedule is due with the next regular payday's super, 7 business days after that payday[^1]. If no regular payday follows, as with a leaver, it is not out-of-cycle[^10] and the 7 business days run from the payment itself.
- **Exceptional circumstances**: Where the ATO makes a determination for a class of employers, such as for a natural disaster or a widespread outage, the due date is the later of 20 business days after payday or 20 business days after the determination. It cannot be made for one employer's own system failure[^1].
- **Overlapping dates**: If an extended date runs past the due date for the next payday, that next payday takes the same extended date[^1].

> Calculate the due date per employee and per payday. One date per pay run is wrong as soon as the run contains a new starter.

## What a current-state map usually misses

```checks
The clearing house leg :: The map ends when payroll sends the file. Clearing house and bank processing time comes out of the 7 business days, and nobody has measured it.
The rejection inbox :: Fund error messages land in a shared mailbox or a provider portal that one person checks. The deadline keeps running while they sit there.
The off-cycle run :: Terminations, bonuses and corrections go out by a manual payment, and the super waits for someone to remember it.
Contractors in accounts payable :: Contractors paid mainly for their labour are employees for super guarantee[^1], yet they are paid through AP and payroll never sees them.
The onboarding gap :: Fund details arrive after the first payday. The choice form, stapled fund request and verification need an owner on the HR side as well as the payroll side.
Funding the payment :: Super used to be a quarterly cash event. Treasury approval limits and the bank release roster may still assume that it is.
The second super obligation :: Agreements can require super on amounts that are not qualifying earnings. It often lives in a spreadsheet and gets reported in the wrong STP field.
```

## What you need in place

- **Pay code classification**: Every code marked for qualifying earnings treatment, reviewed when a new code is added.
- **Choice and stapled fund handling**: A standard choice form offered to new starters, a stapled fund request where there is no choice, and a default fund as the last resort[^5]. This belongs in [onboarding](/guides/onboarding).
- **SuperStream capability**: Through the payroll provider, a commercial clearing house or a gateway. The ATO's Small Business Superannuation Clearing House has closed[^8], so any process that used it needs a replacement.
- **Payment speed**: Know how long the provider takes from release to fund. Funds must accept New Payments Platform payments from 1 July 2026[^7], but a provider may still take longer[^1].
- **Deadline monitoring**: Alerts before the due date for each payday, not a report after it.
- **Rejection queue**: Owned by a named person with a backup, because a rejected contribution is an unpaid one.
- **Records**: The amount, date, period and fund for each contribution, and the basis for paying it, including the employee's choice of fund. Keep them for 7 years[^9].

## Questions to ask

```qa
Classification :: Which pay codes are qualifying earnings, and who decided? :: Ask to see the list with reasons. If it is still the old ordinary time earnings list, test commissions first.
Timing :: Does our deadline mean leaving us, or reaching the fund? :: Reaching the fund. Clearing house lag is the employer's problem, so measure it and set the release day from it.
Due dates :: Can the system hold a different due date for a new starter, a changed fund and an off-cycle payment? :: If it holds one date per run, decide whether to pay everyone to the shortest date instead. That is usually simpler.
Rejections :: Who works rejected contributions, and how fast? :: Funds have 3 business days to respond[^7], which leaves little of the 7. Set a same-day target.
Late contributions :: Do we know which payday a late payment is applied to? :: The employer cannot choose. It goes to the earliest payday still short[^6], so one miss can leave later paydays short as well.
Choice of fund :: How do we handle an employee who makes no choice? :: Request the stapled fund through ATO online services. The default fund applies only when there is neither a choice nor a stapled fund[^5].
Back pay :: When we correct an underpayment, does super follow? :: Yes. From 1 July 2026 super is worked out on when qualifying earnings are paid, even if the work was done earlier[^8]. Paid off-cycle, it is due with the next regular payday, if there is one.
Contribution base :: Does the system stop at the maximum contribution base, and should it? :: The base is an annual figure. Super that an award or agreement requires can continue past it[^6], so set this per population.
Shortfall process :: Who decides on a voluntary disclosure, and how quickly? :: Pay the fund first. Agree the decision path in advance, because a disclosure only helps before the assessment is issued[^3].
```

## Scope lines this usually becomes

```scope
Each pay code carries a qualifying earnings flag with an effective date and a recorded reason :: configure :: The flag is standard. The classification is your work.
Super due date is calculated per employee and payday, including the 20 business day cases :: validate :: Ask to see a new starter and an off-cycle bonus in one demonstration.
Super payment and SuperStream data leave with the pay run, without a separate file upload :: configure :: Depends on the gateway or clearing house behind the product.
Member verification runs before the first contribution to any fund :: validate :: Only where the software supports the message. Ask for the release that does.
Fund rejections return to a work queue with the reason, owner and days left :: gap :: Many products stop at a provider portal or an email. Ask to see the queue.
Contributions calculated, paid, accepted and reported in STP reconcile for every payday :: gap :: Acceptance data often sits with the provider. Check what comes back and in what form.
Year-to-date qualifying earnings and super liability are held as separate balances for STP :: standard :: Expected in current Australian payroll. Confirm the live version, not the roadmap.
Contractors treated as employees for super are identified and paid on the payday timetable :: gap :: Usually needs a process between accounts payable and payroll.
```

## Metrics and KPIs to track

```metrics
On-time contribution rate :: Contributions received by the fund by the due date for that employee and payday, divided by contributions due.
Release-to-receipt time :: Business days from payment release to fund receipt, by provider. Track the slowest as well as the average.
Rejection rate :: Contributions rejected by a fund, by cause.
Rejection clearance time :: Business hours from rejection notice to resubmission.
Classification changes :: Pay codes reclassified per period, a proxy for how settled the rules are.
Guarantee charge exposure :: Value of any identified shortfall, with an estimate of notional earnings and uplift.
```

## Australian specifics

**What the charge contains.** For paydays from 1 July 2026 the super guarantee charge has four parts: the shortfall still unpaid, notional earnings compounding daily, an administrative uplift that starts at 60 per cent of the first two and can be reduced, and a choice loading where the choice of fund rules were not followed. A clean two-year history and an early voluntary disclosure both reduce the uplift[^3].

**Deductibility.** The charge itself is now deductible when paid. Interest on paying the charge late is not, and nor is the late payment penalty[^3].

**Older periods.** Earnings paid up to 30 June 2026 stay under the quarterly rules. The final quarter was due in funds by 28 July 2026, and money received from 29 July 2026 can only be applied to paydays from 1 July 2026[^8]. Remediation work that spans the change needs both rule sets, so keep the ordinary time earnings classification and its history when you reconfigure.

**STP.** Pay events carry year-to-date qualifying earnings and super liability from 1 July 2026. Reports without both are rejected from 1 July 2027[^4]. See [Single Touch Payroll](/guides/single-touch-payroll).

**Not the net pay file.** Super travels through SuperStream with its own data message, separate from the [ABA file](/guides/aba) used for net pay.

The ATO publishes the guarantee rate and the maximum contribution base. Read them from there each year. The surrounding process is in [payroll](/guides/payroll), and the cash effect of paying each payday belongs in [cash management](/guides/cash-management).

## Sources

```sources
Payment deadlines for Payday Super :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-on-payday/payment-deadlines-for-payday-super :: The 7 business day rule, what a business day is, and each extended timeframe
Explaining qualifying earnings :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/payday-super-resources/explaining-qualifying-earnings :: What counts as qualifying earnings and how it differs from ordinary time earnings
What happens if you don't pay super correctly :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/payday-super/missed-or-late-payday-super-payments/the-new-super-guarantee-charge :: Who assesses the charge, its four components and what is deductible
Single Touch Payroll reporting under Payday Super :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-on-payday/single-touch-payroll-reporting-under-payday-super :: What each pay event reports, the contribution base and the July 2027 cut-off
Paying super for a new employee or fund :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-on-payday/paying-super-for-a-new-employee-or-fund :: Choice, stapled and default funds, and member verification requests
Paying super on payday (whole section) :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-on-payday :: Data sent the same day as payment, rejections and the order in which contributions are allocated
Payday Super and SuperStream for super funds :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/managing-superstream/payday-super-and-superstream-for-super-funds :: The fund's 3 business days and New Payments Platform acceptance
How to manage super during the changeover :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/payday-super/payday-super-how-to-manage-super-during-the-changeover :: The last quarter, how changeover payments are applied and the clearing house closure
Record-keeping and pay slips fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/rights-and-obligations/record-keeping-pay-slips :: Super records and the 7 year retention period
LI 2026/20: Out-of-Cycle Qualifying Earnings Determination 2026 :: Australian Taxation Office :: https://www.ato.gov.au/law/view/pdf/ldt/li2026-020.pdf :: When a payment counts as out-of-cycle, and when it does not
```
