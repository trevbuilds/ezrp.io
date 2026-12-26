---
slug: offboarding
source: authored
checked: 2026-12-25
intro: >-
  Offboarding settles what is owed and removes what was granted.
  It is often left informal, and a missed step can leave a security exposure open long after the person has gone.
---

## Why it matters

A leaver who keeps their access is an open door with no owner. A leaver paid incorrectly is a dispute with a statutory dimension. Neither is discovered quickly, because nobody is watching a person who has gone.

- **Access removal is time-critical**: Particularly for involuntary exits.
- **Final pay is legally specific**: Accrued [leave](/guides/leave-management), [long service](/guides/long-service-leave) where it applies, notice and any redundancy entitlement, each taxed correctly.
- **It is the last impression**: People remember how they were paid out and how they were treated.

## The workflow

```steps
Notification :: Resignation, termination or end of contract is recorded with an effective date and reason.
Access revocation :: Identity and system access removed, timed to the circumstances. See [security](/guides/security).
  - Shared passwords, tokens, mobile apps and supplier portals are removed separately.
  - Workflow approvals, reports and direct reports are reassigned first.
Asset recovery :: Equipment, keys, cards and credentials returned and recorded.
Final pay calculation :: Notice, accrued leave, long service and any redundancy computed and taxed correctly.
  - The last timesheet, allowances and outstanding expense claims are collected.
  - A second person checks the calculation before release.
Reporting :: Termination reported through [Single Touch Payroll](/guides/single-touch-payroll) (Australia) with the leaving date and correct reason code.
Knowledge and handover :: Work reassigned, documentation captured.
Exit feedback :: Collected and, more importantly, read.
```

> For an involuntary exit, access removal should be simultaneous with the conversation, not a ticket raised after it. That requires the process to be prepared in advance, because the moment is not the time to design it.

## What a current-state map usually misses

```checks
The manager who tells payroll after the last day :: Final pay is late, and someone may be overpaid for days not worked. Measure notice received against the leaving date.
Accounts outside single sign-on :: Supplier portals, social media, bank tokens and shared mailboxes. The main account closes and these stay open.
People who move instead of leaving :: Transfers and ended secondments keep their old access. It is the same exposure with no leaver event to trigger the clean-up.
Payments that arise after the final pay :: Late timesheets, bonuses and back pay. There is no route for them once the record is closed.
Approvals and tasks still pointing at the leaver :: Purchase orders and leave requests queue with someone who has gone. Nobody notices until a supplier or an employee complains.
Money or property the leaver owes :: Purchased leave, study support, equipment. Deductions are taken without anyone checking they are allowed.
```

## What you need in place

- **Identity integration**: HR termination drives access removal automatically.
- **Final pay rules**: Configured per entitlement type and tested, including redundancy.
- **Termination reason codes**: Correct, because they go to the ATO and can stand in for a separate certificate.
- **Asset register**: Something to reconcile returns against.
- **An involuntary path**: Designed separately, with different timing.

## Questions to ask

```qa
Access :: How long between termination and access removal, in practice? :: Measure it. The gap is usually longer than anyone believes.
Involuntary :: Is there a separate, prepared path for involuntary exits? :: Write it down, name who calls whom, and rehearse it once.
Final pay :: Who checks a final pay before release? :: Have a second person check every one. Each is a one-off calculation, and there is no later pay run to fix it quietly.
Reason codes :: Are termination reasons recorded accurately? :: Map your own reasons to the seven ATO codes once, and test each.[^1]
Contractors :: Does the process cover non-employees? :: Give every contractor account a sponsor and an end date. Review the ones that have passed it.
```

## Scope lines this usually becomes

```scope
A leaver's access ends at the time set on the leaving record :: configure :: Time of day matters for involuntary exits. Test it to the hour.
An urgent exit removes access immediately, before the paperwork :: configure :: Design it as a separate route, with few people able to use it.
Final pay shows each component, rate and rule used :: standard :: Check annual leave loading and long service rules by state.
Final pay needs approval from someone who did not calculate it :: configure :: Apply it to off-cycle payments too.
Open approvals and direct reports move to a named person at exit :: configure :: Often missed. Test purchasing and expenses as well as HR.
A payment can be made to a closed employee record :: standard :: Ask how it is reported to the ATO.
Contractor accounts expire on a set date unless their sponsor renews them :: configure :: Needs non-employees held somewhere with an owner.
```

## Metrics and KPIs to track

```metrics
Access removal time :: Termination effective date to access revoked.
Final pay accuracy :: Final payments requiring correction.
Asset recovery rate :: Issued assets returned.
Exit interview completion :: And whether themes are acted on.
```

## Australian specifics

These points apply in Australia only.

- **Timing**: The award or agreement sets when final pay is due. Most awards say within 7 days of the last day of employment. Pay in lieu of notice must be made on or before the day of termination. Where no instrument sets a time, pay is due at least monthly.[^2] Many pay cycles are longer than 7 days, so an off-cycle run needs to exist.
- **What it includes**: Wages owed, accrued annual leave, and where they apply pay in lieu of notice, redundancy and long service leave. Annual leave loading is paid out where the person would have received it on leave, even if an award, agreement or contract says otherwise. Personal leave is not paid out.[^2]
- **Single Touch Payroll**: The report carries the leaving date and one of seven reasons: voluntary, ill health, deceased, redundancy, dismissal, contract cessation or transfer. Unused leave is reported under different codes depending on the reason and when it accrued. A later payment, such as an employment termination payment, does not change the leaving date. Reporting this properly reduces the need for a separate employment separation certificate.[^1]
- **Records**: Record whether the job ended by consent, notice, summary dismissal or another way, the notice given and who ended it. Keep it for seven years.[^3] Commonwealth agencies hold employment files, including separation records, far longer.[^4]

## Sources

```sources
When an employee transfers or leaves :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/single-touch-payroll/when-an-employee-transfers-or-leaves :: Leaving date, reason codes, unused leave types and separation certificates
Final pay :: Fair Work Ombudsman :: https://www.fairwork.gov.au/ending-employment/final-pay :: When final pay is due and what it includes
Record-keeping and pay slips fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/rights-and-obligations/record-keeping-pay-slips :: Records of how employment ended, and the retention period
AFDA Express Version 2: Personnel Management :: National Archives of Australia :: https://www.naa.gov.au/information-management/records-authorities/types-records-authorities/afda-express-version-2-functions/afda-express-version-2-personnel-management :: Commonwealth retention of separation records and other personnel classes
```
