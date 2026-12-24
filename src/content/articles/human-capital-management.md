---
slug: human-capital-management
source: authored
checked: 2026-12-25
intro: >-
  HCM is the system of record for the workforce — every event with a financial, contractual or compliance dimension, from hire to exit.
  Its defining decision is made early and lived with for a decade: whether the organisation is modelled around positions or around people.
---

## Why it matters

More than any other module, HCM encodes how the organisation describes itself. The position structure becomes the cost structure, the approval hierarchy and the reporting line, and changing it later means restating history.

- **It is the source of identity**: Downstream systems provision access from it, so a wrong record is a security problem as well as a pay problem.
- **It carries obligations**: Award interpretation, superannuation, leave entitlements and statutory reporting all run off it.
- **It is personal**: Errors here are felt by individuals, immediately, and trust is slow to come back.

> Position management or employee-centric is the foundational call. Position management gives you a stable org and cost structure that survives people moving; employee-centric is simpler and quietly makes reorganisation a data migration.

## The workflow

```steps
Requisition :: An approved need for capacity or capability.
Recruit and hire :: Sourcing, assessment, offer and acceptance.
Onboard :: Record created, access provisioned, induction completed. See [onboarding](/guides/onboarding).
Manage :: Changes to role, pay, hours and reporting line through their lifetime.
Develop :: Performance, capability and learning against the role.
Offboard :: Exit processed, access removed, final pay and entitlements settled.
```

## What a current-state map usually misses

```checks
The spreadsheet HR keeps beside the system :: Usually headcount, acting arrangements or probation dates. If it is left off, the new system goes live without the fields people actually use.
Acting and higher duties :: Often agreed by email and told to payroll late. The map shows one job per person, so approvals and pay follow the wrong role.
People who are not employees :: Contractors, labour hire, volunteers and board members need access and inductions but have no HR record. Nobody owns the end date.
People with two jobs :: A second assignment, often at a different rate. Miss it and the design allows one position, one manager and one cost centre per person.
The correction path :: A backdated change after payroll has closed. Ask who re-runs what, because the manual fix is where history and pay drift apart.
```

## What you need in place

- **Position and org structure**: Decided deliberately, with an owner for changes.
- **Effective dating**: Every change carries the date it takes effect, so history is reconstructable.
- **One employee identity**: Reused by payroll, access management and every downstream system.
- **Delegation of authority**: For approving hires, changes and terminations.
- **Privacy controls**: Treat person data as sensitive by default, and scope access to the population someone looks after.

## Questions to ask

```qa
Structure :: Position-based or employee-based, and who decided? See [position management](/guides/org-and-position-management). :: This is the decision that is expensive to reverse. It should be a written choice, not a default.
Effective dating :: Can we reconstruct the org chart as it was last financial year? :: Needed for audit, restructure analysis and any pay dispute.
Identity :: Is HCM the source of identity for access provisioning? :: If not, removing a leaver's access depends on somebody remembering to ask for it.
Data access :: Who can see pay and personal data, and how is that reviewed? :: List every role that can see pay, then ask each owner to justify it. Review the list on a set cycle.
Integration :: How do changes reach payroll and access management? :: A manual step here is where starters go unpaid and leavers stay active.
```

## Scope lines this usually becomes

```scope
Any change can be future-dated or backdated, and history stays readable :: standard :: Agree how far back a change may go once payroll has closed.
The organisation chart can be reproduced for any past date :: standard :: Only as good as the history migrated. Decide how far back to load.
Non-employees hold a record with a sponsor and an end date :: configure :: Decide early whether they sit in HR or in the identity platform.
One person can hold two assignments with different rates and managers :: configure :: Test it through to payroll, time and approvals.
Hire, move and leave events create or remove access without an email :: configure :: Needs an identity platform to receive them. Without one this is a gap.
Pay fields are visible only to named roles, and access is logged :: configure :: Check reports and exports as well as screens.
Employee records can be produced for an inspector for seven years :: validate :: Depends whether old payroll and time records are migrated or archived.
```

## Metrics and KPIs to track

```metrics
Time to hire :: Requisition approved to offer accepted.
Data accuracy :: Records with incomplete or invalid mandatory fields.
Starter readiness :: New starters with pay and access correct on day one.
Leaver closure :: Time from termination to access removal and final pay.
Turnover :: Voluntary and involuntary, by area and tenure.
```

## Australian specifics

These points apply in Australia only.

- **Records**: Employee records must be kept for seven years, be readable and be available to a Fair Work Inspector. They may be altered only to correct an error.[^1] Plan for the old system's records before you switch it off.
- **Privacy**: The employee records exemption in the Privacy Act covers private sector employers handling records about current and former employees, where the handling relates directly to that employment. Unsuccessful applicants, volunteers, and service providers handling another organisation's employees are outside it.[^2]
- **Gender equality reporting**: Employers with 100 or more employees in Australia report to WGEA, for a period running 1 April to 31 March. Commonwealth public sector employers are included and state and territory entities are excluded.[^3] Build the data set into the core record instead of assembling it each year.
- **Casuals**: Employers must give the Casual Employment Information Statement at the start and again at set points in service.[^4] HCM is where that clock should run. See [workforce compliance](/guides/compliance).

## Sources

```sources
Record-keeping and pay slips fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/rights-and-obligations/record-keeping-pay-slips :: Seven-year retention, what records must hold, and access by inspectors
Employee records exemption :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/organisations/employee-records-exemption :: What the private sector employee records exemption covers and leaves out
Who needs to report? :: Workplace Gender Equality Agency :: https://www.wgea.gov.au/reporting/reporting-guide/eligibility :: Who must report to WGEA and the reporting period
Casual employment changes :: Fair Work Ombudsman :: https://www.fairwork.gov.au/about-us/workplace-laws/legislation-changes/closing-loopholes/casual-employment-changes :: When the Casual Employment Information Statement falls due
```
