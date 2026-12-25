---
slug: compliance
source: authored
checked: 2026-12-25
intro: >-
  Workforce compliance is the set of obligations that apply whether or not anyone is tracking them — licences, qualifications, mandatory training, right to work, and the record-keeping that proves it.
  The system's job is to make an expiring obligation visible before it expires.
---

## Why it matters

Many workforce compliance failures begin as an expiry nobody was watching: a ticket that lapsed, a visa that ended, training that was assigned and never completed.

- **Expiry is silent**: Nothing fails on the day a licence lapses except the legal position.
- **Evidence matters as much as compliance**: If you cannot prove it, an auditor will treat it as not done.
- **It can stop operations**: In regulated and safety-critical work, one expired document can halt a site.

## The workflow

```steps
Obligation register :: What applies, to which roles, under which instrument or regulation.
  - Licences, tickets, checks and clearances.
  - Mandatory [training](/guides/learning-and-development) and refreshers.
  - Notices and statements the employer owes the employee.
  - Hazards that arise from how work is designed, including psychosocial ones.
Capture :: Evidence collected at [onboarding](/guides/onboarding) and on renewal — certificate, licence number, expiry.
Monitoring :: Expiry dates tracked with lead time, not on the day.
Escalation :: Approaching expiry notifies the person, then the manager, then blocks assignment.
Verification :: Evidence checked against the issuing authority where that matters.
Reporting :: Compliance position reportable by area, role and obligation.
```

> The control that actually works is blocking assignment on expiry. Reminders inform; the block prevents. In safety-critical work, treat the block as the control and the reminder as a courtesy.

## What a current-state map usually misses

```checks
The site or depot register :: A spreadsheet on a local drive that supervisors trust more than the system. Leave it off and two versions of the truth go live.
What happens on the day something expires :: Usually a phone call and a quiet extension. Without that route on the map, the block is switched off in week one.
Who checks with the issuing body :: A photo of a card is filed and nobody confirms it. Fakes and cancelled licences pass through.
Obligations the employer owes :: Information statements, consultation and responses to written requests have deadlines too. They sit in someone's email.
Contractor evidence held by procurement :: Insurance and tickets collected at contract award and never refreshed. The site relies on it daily.
Changes of role :: The person moves and the requirements do not. New obligations are missed and old ones keep nagging.
```

## What you need in place

- **Role-based obligation mapping**: Which roles need what, maintained as roles change.
- **Expiry tracking with lead time**: Enough notice to renew, not enough to forget.
- **Integration with rostering**: An expired qualification should prevent the [shift assignment](/guides/rostering-and-scheduling).
- **Evidence storage**: The document, not just a tick box.
- **Right to work re-checks**: Where visas have end dates.

## Questions to ask

```qa
Blocking :: Does an expired qualification prevent assignment, or only warn? :: Block it, with a logged override by a named role. People stop reading warnings when there are many of them.
Coverage :: Do we know which obligations apply to each role? :: If this lives in someone's head, it is not a register.
Evidence :: Can we produce the certificate, not just the record that one existed? :: Auditors ask for the document.
Right to work :: How are expiring visas monitored? :: Hold the visa end date as a field, re-check before it passes, and stop rostering if the re-check fails.
Contractors :: Are non-employees covered by the same checks? :: Ask the contract owner for the evidence, and hold it in the same register.
```

## Scope lines this usually becomes

```scope
Required licences and training are set by role and follow a change :: configure :: The hard part is agreeing the list. Allow time for it.
A person with an expired requirement cannot be rostered to that work :: validate :: Needs HR, learning and rostering to share one record.
Overrides need a named approver, a reason and an end date :: configure :: Report overrides monthly to someone who did not approve them.
Alerts reach the person, then the manager, on set days before expiry :: standard :: Set the lead time by how long the renewal takes.
The certificate itself is stored and can be opened from the register :: standard :: Check file limits, retention and who can see it.
Licence numbers are checked against the issuing register :: gap :: Usually a manual check or a third-party service.
Written employee requests show the date received and the date due :: configure :: Covers casual change, flexible work and parental leave extension requests.
Contractor evidence sits in the same register as employee evidence :: validate :: Depends whether contractors have a record in HR at all.
```

## Metrics and KPIs to track

```metrics
Compliance rate :: Employees current against all applicable obligations.
Approaching expiry :: Obligations expiring within the notice window.
Expired and still assigned :: The number that should be zero.
Evidence completeness :: Obligations with retrievable supporting documents.
```

## Australian specifics

These points apply in Australia only.

- **Records shift the burden**: Employee records are kept for seven years. If an employer has not kept them or issued payslips, and has no reasonable excuse, a court can require it to disprove an employee's wage claim.[^1]
- **Work rights**: An employer must check that a person can legally work in Australia. Some visas limit hours or conditions, and some allow no work.[^2] Track the condition as well as the end date.
- **Psychosocial hazards**: Under the model WHS laws a business must identify reasonably foreseeable psychosocial hazards, eliminate the risks or minimise them so far as is reasonably practicable, and consult workers.[^3] Each state and territory has its own law and regulator, so check what applies where you work. Put overtime, roster changes, overdue leave and complaints in front of whoever owns these risks.
- **Casuals asking to become permanent**: A casual can give written notice after 6 months, or 12 months in a small business, if they believe they no longer fit the definition of a casual. The employer must talk with them, then answer in writing within 21 days. A refusal needs reasons from the permitted grounds.[^4] The clock starts when the notice arrives, often in a supervisor's inbox.
- **High risk work licences**: They last 5 years, and the work cannot be done on an expired one. Someone who has not renewed within 12 months of expiry must train and be assessed again.[^5]
- **Right to disconnect**: Employees can refuse out-of-hours contact unless the refusal is unreasonable. It has covered small businesses since 26 August 2025, and every modern award has a term about it.[^6] Check on-call rosters, paging rules and automatic alerts against it.

## Sources

```sources
Record-keeping and pay slips fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/rights-and-obligations/record-keeping-pay-slips :: Seven-year retention and what follows when records are missing
Hiring someone in Australia :: Department of Home Affairs :: https://immi.homeaffairs.gov.au/visas/employing-and-sponsoring-someone/hire-someone-in-australia :: The employer's duty to check work rights, and the range of visa conditions
PCBU duties: mental health :: Safe Work Australia :: https://www.safeworkaustralia.gov.au/safety-topic/managing-health-and-safety/mental-health/whs-duties/pcbu-duties :: Duties to identify, control and consult on psychosocial risks
Becoming a permanent employee :: Fair Work Ombudsman :: https://www.fairwork.gov.au/starting-employment/types-of-employees/casual-employees/becoming-a-permanent-employee :: The employee choice pathway and the 21-day written response
High risk work licences :: Safe Work Australia :: https://www.safeworkaustralia.gov.au/safety-topic/managing-health-and-safety/licences :: High risk work licence term, renewal window and what lapses
Right to disconnect :: Fair Work Ombudsman :: https://www.fairwork.gov.au/employment-conditions/hours-of-work-breaks-and-rosters/right-to-disconnect :: Who the right to disconnect covers, and from when
```
