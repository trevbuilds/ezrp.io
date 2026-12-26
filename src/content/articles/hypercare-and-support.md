---
slug: hypercare-and-support
source: authored
checked: 2026-12-25
intro: >-
  Hypercare is the few weeks after go-live when extra people clear problems quickly and the business runs its first real cycles. Support is the standing team that takes over.
  Leave the join between them unplanned and the experts go home while the tickets are still open.
---

## Why it matters

- **Volume**: Queensland Health's finance system drew more than 17,000 support requests over four months of hypercare and transition, and 782 were still open at the end.[^1]
- **First cycles**: The first pay, payment run and close turn up combinations the test scripts missed.
- **Capacity**: Canada planned its new federal pay centre on 400 files for each pay advisor. In July 2015, seven months before go-live, it knew its advisors could handle only about 150 each.[^2]
- **Knowledge**: The people who know why it was built that way are booked on their next project.

## The basic hypercare and support workflow

It starts before [cutover](/guides/cutover-and-go-live), because you cannot measure normal afterwards.

```steps
Measure normal :: Count tickets, unpaid invoices, unmatched receipts, pay corrections and days to close on the old system.
Stand up the command centre :: One room or call, one queue, one board and a named lead with authority to decide.
  - Seat process owners, technical leads, the implementer and someone from each large site.
Triage each ticket :: Set the type, severity and owner before anyone starts fixing.
Fix under control :: Even an urgent fix is tested, approved and recorded.
Watch the first cycles :: Put project people beside the staff running the first pay, payment run, stocktake and close.
Transfer the knowledge :: The support team takes the lead on tickets while the implementer watches, then the implementer steps back.
Test the exit :: Check each criterion against evidence, by process and by site.
Hand over :: Support accepts the open list, documents, access and release calendar in writing.
Take the first vendor release :: Run it as the proof that support can test and deploy without the project.
```

## Severity and type

Set severity by what stops, and by when. Seniority of the caller does not count.

- **Critical**: Pay, supplier payments, shipping, safety or a statutory lodgement will be missed, with no workaround.
- **High**: A process has stopped for a site or team, or the workaround will not survive the next cycle.
- **Medium**: The work gets done with extra effort. Name who does it and for how long. Anything less is low.

Type decides who pays and who fixes:

- **Defect**: It does not do what was signed off. Fix it, under the implementer's warranty if the contract gives you one.
- **Request**: It does what was signed off, and someone wants something else. It joins the [change queue](/guides/change-requests).
- **Training**: It works and the user did not know how. Three of these on one screen mean the guide or the screen is wrong.
- **Data or access**: Correct the record or the role, then look for others from the same load or in the same job.

## What a current-state map usually misses

```checks
The help that happens off the queue :: Super users answer in corridors and chat, so the ticket count looks lower than the need.
The question that used to have a local answer :: When a Queensland payroll moved to new software in 2010, processing duties were re-allocated at the same time.[^3] Ask who people used to ring.
Severity lowered without a fix :: The same audit found severity 2 defects downgraded to 3 after the project board revised the definitions.[^3] Log every change of rating, with who and why.
Jobs only one person watches :: Someone at the implementer checks the overnight run each morning. It is in no document.
Accounts opened for go-live week :: Broad access given to clear blockages is still there months later.
Fixes made only in production :: A setting changed at 11pm is absent from the test copy, so the next release test passes against the wrong system.
Work parked until after go-live :: Deferred scope, workarounds and low defects sit in three lists. Support inherits all three with no budget.
```

## How a business implements it

### For small businesses

- **One list**: A shared ticket list beats email. Give each line a type and an owner.
- **Book the partner**: Reserve their time for the first pay and the first month end before you sign.

### For medium-sized enterprises

- **Bring support in early**: Put the support team on design, [testing](/guides/testing) and defect fixing during the build.[^4]
- **Free up super users**: Cover their usual work for the first two cycles.
- **Leave by process**: Release the project from purchasing while payroll cover continues.

### For large enterprises

- **Tiers with a clock**: Write down escalation criteria, response times and support levels, inside and outside the business.[^5]
- **One board across vendors**: Interface faults bounce between suppliers unless one person owns the ticket to the end.

> Ending hypercare on a date alone hands the problem to people who did not create it. Set the date, set the criteria, and agree beforehand who pays if the criteria are not met.

## What solutions are out there?

The market splits between the tool that holds the tickets and the people who answer them.

- **IT service management tools**: Hold tickets, severities, response clocks and known fixes.
- **Vendor support portals**: The route for product faults. Check who in your business may log a case.
- **Managed service**: From the implementer or an independent partner. Ask which named people stay, or how the handover works.
- **Job and interface monitoring**: Reports failed or late runs before users do.
- **Regression testing tools**: Replay key transactions against each release.

The choice turns on how much you have customised, your hours of operation and how many people you can keep trained.

## Configuring the solution

Settle these before the go-live decision.

```qa
Authority :: Who is on hand and can approve an emergency fix on a night shift or pay day? :: Name two people and record the approval afterwards.
First pay :: Who compares results, and what difference stops the pay? :: Set tolerances and keep time to correct before the bank cut-off. See [payroll](/guides/payroll).
First close :: What gets reconciled daily so that month end holds no surprises? :: Start with bank, payables control and goods received not invoiced. See [financial close](/guides/financial-close).
Exit criteria :: What must be true, and who signs? :: Microsoft's examples: no critical issues, key processes running well, service levels met, or support solving most issues alone.[^4] Put your own numbers on them.
Knowledge transfer :: How will we know it worked? :: Have support fix a planted fault and restart a failed feed, using only the documents left behind.
Implementer access :: When does it end? :: Remove it at handover and reopen it by request, with an expiry. See [access roles](/guides/sod-and-rbac).
Vendor releases :: Who reads the notes, tests and decides? :: Put release dates on the calendar beside pay days and closes.
```

## Vendor releases

Releases continue through hypercare, so ask the vendor for the dates before you fix your own. Dynamics 365 finance and operations is one example: customers take between two and four updates a year, may pause one, and get the latest applied automatically if the pause ends and they are not on a supported update.[^6] Give each release an owner, a [test environment](/guides/environment-and-deployment-management), a regression pack and a note to users.

## Scope lines this usually becomes

```scope
Every ticket records process, site, type, severity and each change of severity :: configure :: Usually in the service tool. Agree the lists before go-live.
Support is alerted when an interface or overnight job fails or runs late :: configure :: Ask to see a late job, as well as a failed one.
A production change needs a recorded test and an approver :: configure :: Check that settings changed on screen are covered too.
Backlogs of invoices, receipts and timesheets show daily by site :: configure :: Build them before go-live, with the old system's normal level beside them.
Temporary access ends on a set date without a reminder :: configure :: Test it with a real account that expires.
An invoice already paid in the old system is stopped in the new one :: gap :: Usually needs paid invoice numbers loaded for the check.
Support can reproduce a fault in a recent copy with pay and bank details masked :: validate :: Depends on refresh limits and masking tools in your licence.
```

## Metrics and KPIs to track

```metrics
Tickets opened and closed :: Per day by process and type. The gap between the two is the trend that matters.
Reopened tickets :: Share of closed tickets that come back for the same fault.
Age of open tickets :: Days open by severity, with the oldest named.
Solved without the project :: Share of tickets closed by the permanent team alone.
Pay corrections :: Corrections per hundred people paid, each cycle, against the old system.
Backlog against normal :: Unpaid invoices and unmatched receipts divided by the count before go-live.
Release readiness :: Share of the regression pack passed before the vendor's date.
```

## Australian specifics

- **Pay reporting**: A wrong year-to-date amount reported through [Single Touch Payroll](/guides/single-touch-payroll) can be corrected within 14 days of finding it (or by the 14 July after year end, if sooner), or in the next regular pay event of the same financial year if the person is still employed. The ATO says not to use a full file replacement for corrections.[^7]
- **Overpayments**: An employer can take an overpayment out of later pay only in limited circumstances. Agree the repayment in writing, with the reason, amount, method and frequency.[^8] Decide who has those conversations before the first pay.
- **Pay slips**: They are due within one working day of pay day, so a failed pay slip run is an urgent ticket.[^9]

## Sources

```sources
Queensland Health's new finance and supply chain management system, Report 4 of 2020-21 :: Queensland Audit Office :: https://www.qao.qld.gov.au/reports-resources/reports-parliament/queensland-healths-new-finance-supply-chain-management-system :: Support volumes and unresolved requests after go-live
Building and Implementing the Phoenix Pay System :: Office of the Auditor General of Canada :: https://www.oag-bvg.gc.ca/internet/English/parl_oag_201805_01_e_43033.html :: Planned and actual workload for pay advisors
Information systems governance and control, including the Queensland Health Implementation of Continuity Project, Report 7 for 2010 :: Queensland Audit Office :: https://www.qao.qld.gov.au/sites/default/files/2019-12/FY%202010%20-%207%20Information%20systems%20governance%20and%20control%2Cincluding%20the%20Queensland%20Health%20Implementation%20of%20Continuity%20Project.pdf :: Process changes at go-live and downgraded defects
Plan your support operations :: Microsoft Learn :: https://learn.microsoft.com/en-za/Dynamics365/guidance/implementation-guide/transition-to-support-operations :: Hypercare exit criteria and preparing the support team
Checklist for transitioning to support :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/transition-to-support-checklist :: Escalation criteria, service levels and tiers
Stay current with Dynamics 365 service updates :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/service-solution-service-updates :: Update frequency, pausing and automatic application
Correcting information reported through STP :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/single-touch-payroll/correcting-information-reported-through-stp :: When and how to correct pay reporting
Overpayments :: Fair Work Ombudsman :: https://www.fairwork.gov.au/pay-and-wages/deductions-and-related-issues/overpayments :: Limits on recovery and what a repayment agreement holds
Record-keeping and pay slips fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/rights-and-obligations/record-keeping-pay-slips :: When pay slips are due
```
