---
slug: bcp
source: authored
checked: 2026-12-25
intro: >-
  Business continuity is the business half of resilience: how the organisation keeps operating when a system, a site or a supplier is unavailable.
  Disaster recovery restores the system; continuity is what people do in the meantime.
---

## Why it matters

An outage is far easier to ride out when someone has decided in advance how the work continues. Making that decision during the outage is what turns it into a crisis.

- **It is about people and process**: Manual workarounds, alternate sites, delegated authority. NIST draws the same line: the continuity plan sustains business processes, while other plans recover the system.[^1] For that half, see [disaster recovery](/guides/disaster-recovery).
- **It has to be practised**: A plan nobody has rehearsed is a document. Western Australia's 2025 audit of state entities found plans often out of date and untested, and 63% of its continuity findings carried over from earlier years.[^2]
- **It covers suppliers too**: A critical supplier's outage is your outage.

## The workflow

```steps
Impact analysis :: Critical processes identified, with maximum tolerable outage for each. Set it with the process owner, and set it for the worst day: pay day, month end, peak season.
Dependency mapping :: What each process needs — systems, people, sites, suppliers.
Strategy :: How each process continues: manual, alternate site, alternate supplier, or deferral. Decide the lowest service level you can live with while it runs that way.
Plan documentation :: Written so someone unfamiliar can follow it.
Exercise :: Rehearsed, including the decision-making, not just the logistics.
Return to normal :: Work done by hand is entered, checked and reconciled once the system is back.
  - Say who enters it, in what order, and how you stop a payment or receipt going in twice.
  - Keep the paper until the reconciliation is signed.
Review :: Updated as processes and dependencies change.
```

> Rehearse the decision, not only the procedure. People can often do the workaround. What stalls them is not knowing who has authority to invoke the plan.

## What a plan usually misses

```checks
Catching up afterwards :: Plans stop when the system comes back. The WA audit described a week-long finance system outage that put data at risk through missed or backdated transactions.[^2]
The ERP going down with everything else :: Email, single sign-on and the ERP may share one identity service. Plan for losing them together.
Forms and lists that live in the ERP :: Blank forms, price lists, supplier bank details and phone numbers need a copy somewhere else, kept current and secured.
Approvals during the outage :: Workarounds drop [segregation of duties](/guides/sod-and-rbac) first. Say who approves a manual payment, and review them all afterwards.
Single people :: One person knows how to build the payment file by hand. Ask what happens if they are on leave that week.
The cloud vendor's outage :: You can't fix it and may not get a time. Decide how long you wait before you switch to manual.
```

## What you need in place

- **Criticality assessment**: Agreed by the business, not assumed by IT.
- **Manual workarounds documented**: For processes that must continue regardless.
- **Delegated authority**: Who can invoke, and who decides to return to normal.
- **Communications plan**: Including how to reach people when the usual channel is the thing that is down.
- **Supplier continuity**: For critical dependencies, evidenced rather than assumed.

## Questions to ask

```qa
Invocation :: Who decides to invoke, and does everyone know? :: Ambiguity here costs hours.
Workarounds :: Can payroll run if the system is unavailable? :: For pay and safety-critical processes the answer must be yes.
Exercises :: When did we last rehearse, and what failed? :: An exercise where nothing fails was not an exercise.
Suppliers :: Have critical suppliers evidenced their own continuity? :: Contractual assurance is not evidence.
Communications :: How do we reach people if the usual systems are down? :: Contact lists inside the affected system are useless.
Backlog :: How long can we run by hand before we can't catch up? :: That limit may be shorter than the tolerable outage. Use the smaller number.
```

## Australian specifics

- **Pay still falls due**: Employees must be paid at least monthly, and most awards and agreements set the cycle.[^3] Keep a tested way to run [payroll](/guides/payroll), such as repeating the last bank file and correcting it later.
- **APRA-regulated entities**: CPS 230 has banks, insurers and super fund licensees set three tolerances for each critical operation: longest disruption, most data lost and lowest service level. It also requires a yearly continuity exercise. A disruption beyond tolerance is notified to APRA within 24 hours.[^4] The current version applies from 1 July 2026.
- **Ransomware payments**: Since 30 May 2025, businesses over a turnover threshold and responsible entities for some critical infrastructure must report a ransomware payment within 72 hours of making it, or of learning it was made for them.[^5] Put the name of the person who reports it in the plan. Home Affairs publishes the threshold.

## Metrics and KPIs to track

```metrics
Plan coverage :: Critical processes with a current documented plan.
Exercise currency :: Time since the last exercise, by process.
Findings closed :: Actions from exercises completed.
Supplier assurance :: Critical suppliers with evidenced continuity.
```

## Sources

```sources
SP 800-34 Rev. 1, Contingency Planning Guide for Federal Information Systems :: National Institute of Standards and Technology :: https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-34r1.pdf :: What a continuity plan covers compared with system recovery plans
State Government 2025: Information Systems Audit Results :: Office of the Auditor General, Western Australia :: https://audit.wa.gov.au/reports-and-publications/reports/state-government-2025-information-systems-audit-results/ :: Out-of-date and untested plans, unresolved findings, and a week-long finance outage
Frequency of pay :: Fair Work Ombudsman :: https://www.fairwork.gov.au/pay-and-wages/paying-wages/frequency-of-pay :: Employees must be paid at least monthly; awards and agreements often set the cycle
Prudential Standard CPS 230 Operational Risk Management (July 2026) :: APRA :: https://www.apra.gov.au/system/files/2026-05/Prudential%20Standard%20-%20CPS%20230%20Operational%20Risk%20Management%20-%20clean.pdf :: Tolerance levels, yearly exercise and notification for critical operations
Ransomware Payment Reporting factsheet :: Department of Home Affairs :: https://www.homeaffairs.gov.au/cyber-security-subsite/files/factsheet-ransomware-payment-reporting.pdf :: Who must report a ransomware payment, from when, and the 72-hour deadline
```
