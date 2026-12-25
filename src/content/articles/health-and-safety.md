---
slug: health-and-safety
source: authored
checked: 2026-12-25
intro: >-
  Health and safety in an ERP is the thread from a reported hazard or injury to the job that fixes it, the people cleared to do the work, and the pay and claim that follow.
  Most businesses run it in a separate system, so the gaps sit in the hand-offs to maintenance, HR, purchasing and payroll.
---

## Why it matters

- **The clock**: Serious incidents have to reach the regulator immediately. The person who knows is often on site at night.[^1][^2]
- **Contractors**: Under the Commonwealth Act, safety duties can't be contracted out, and contractors count as workers.[^3]
- **Work orders**: A job released without its permit or isolation can put someone inside live plant.
- **Stalled fixes**: Corrective actions need labour, parts and money approved elsewhere.
- **Pay**: An injury soon changes leave, pay and rosters, and may start a claim.

## The basic health and safety workflow

A report starts it. It ends when the fix is proven and the person is supported.

```steps
Hazard or incident reported :: Anyone on site can report, including contractors and visitors, from a phone and without a login where possible.
  - Capture place, asset, time, people and a photo.
Made safe and triaged :: A supervisor controls the danger and rates how bad it was, and how bad it could have been.
  - Decide if it is notifiable, and record who decided.
Regulator notified :: The authorised person contacts the regulator and records the time and reference number.
  - Until an inspector arrives or releases it, depending on the law, the site is disturbed only for reasons such as helping people or making it safe.[^1][^2]
Investigated and risk assessed :: Find what allowed it to happen, and review the risk assessment for that task or plant.
Corrective actions raised :: Each action has an owner and a due date. Physical fixes become [work orders](/guides/maintenance-scheduling).
Work controlled :: Permits, isolations and method statements are in place before the job starts, and closed when it ends.
People cleared for the task :: Induction, training and licences are checked for employees and contractors when the work is assigned.
Claim and pay handled :: Injury details go to the insurer, HR and payroll, each seeing only what it needs.
Action verified and trend reviewed :: Someone other than the owner checks the fix worked. Repeat events reopen the assessment.
```

## What a current-state map usually misses

```checks
The near miss that stays in the toolbox talk :: It goes on a whiteboard or in a group chat. The register shows none, so nobody sees the pattern.
Who makes the call after hours :: The procedure says "notify the regulator". The supervisor waits for a manager to decide while the site is cleaned up.
The contractor's own incident system :: They log it on their form and tell your project manager in passing. Contractor hours are missing from your injury rates too.
People with no employee number :: [Labour hire](/guides/contingent-workforce) and visitors can't be picked from the list, so they are typed as free text. Repeat injuries never link up.
The swap at shift start :: The rostered person held the licence. The person who came in instead was never checked.
The permit and the work order disagree :: The job runs over or changes scope. One closes, the other stays open, and the next shift can't tell whether plant is still isolated.
Actions closed when the request is raised :: Safety marks it done because maintenance has a ticket. The ticket sits in the backlog or waits for a budget.
Absence that nobody told safety about :: Payroll sees three weeks of leave after an injury. The safety record still says first aid.
```

## How a business implements it

### For small businesses

- **One reporting form**: Use a phone form that alerts the owner at once.
- **One page on the wall**: What is notifiable, who calls, and the number.
- **One expiry list**: Licences, tickets and insurances, with dates.

### For medium-sized enterprises

- **Link the work order**: Raise corrective work from the incident and send its completion back.
- **Contractor register**: Record who is inducted, who is on site and when it lapses.
- **Shared asset list**: Report hazards against the assets maintenance uses.

### For large enterprises

- **One incident model, local rules**: Share severity ratings and set notification rules by jurisdiction.
- **Hard stops where they count**: Block a missing high-risk licence. Warn on a lapsed refresher.
- **Single worker identity**: Give contractors a record beside [employee data](/guides/core-hr), so checks work the same way.

> Notifying the regulator and lodging a workers compensation claim are separate duties with separate clocks. One form can feed both. Give each its own owner.

## What solutions are out there?

The market splits between HR modules that record injuries, safety platforms, and contractor or permit tools.

- **Dynamics 365 Human Resources**: Records injury and illness cases with severity, corrective action, days away, costs and treatments.[^4]
- **Oracle Workforce Health and Safety**: Creates and manages incidents within Oracle's HR cloud.[^5]
- **Safety platforms**: Cover hazards, inspections, investigations and actions, usually with a field app.
- **Contractor and permit tools**: Check people before arrival, issue permits and track isolations.

The choice turns on how dangerous the work is, how many contractors you use, and which system holds the work order.

## Configuring the solution

Decide which system owns each record first.

```qa
System of record :: Where do incidents, permits, licences and claims each live? :: Name one owner per record. Send references between systems and avoid copying.
Reporting access :: Can someone without a login report a hazard? :: Test with a new labour hire worker and no signal.
Notification rules :: What is notifiable where this site operates? :: Set questions by jurisdiction, with a named decision maker and backup.
Clearance :: Which roles and tasks need which licence or induction? :: Build the matrix with supervisors and feed it from [training records](/guides/learning-and-development). Block or warn on lapses by risk.
Risk assessments :: Can the crew find the current one from the job? :: Attach it to the asset or task template, with an owner and a review date.
Permit link :: What stops work starting without a permit? :: Make the permit a condition on the order. Agree what happens when either system is down.
Privacy :: Who can see the injury and medical details? :: Split them from the incident description. Check exports and email alerts.
Absence link :: What tells safety that someone is still off work? :: Send leave after an injury back to the incident each pay period.
Retention :: How long is each record kept? :: Set it by record type and trigger. A notifiable incident extends some of them.[^6]
```

## Scope lines this usually becomes

```scope
Anyone on site can report a hazard from a phone without an ERP licence :: validate :: Ask about per-user pricing and anonymous reports.
A possible notifiable incident alerts the decision maker at once, with a backup :: configure :: Test it at night and during leave.
Notification time, reference number and decision maker are stored on the incident :: configure :: Include decisions not to notify.
Corrective actions create work orders and close only when the fix is verified :: gap :: Usually an integration. Agree who may close.
A permit job cannot start until its permit is issued and isolations are confirmed :: gap :: Permit systems are often separate.
People without a current licence or induction cannot be assigned to restricted work :: configure :: Include late swaps and contractors.
Contractors have a record with induction, licences, insurance and employer :: validate :: Depends on where non-employees are held.
Injury absence in payroll updates days lost on the incident :: gap :: Agree the case number that links them.
```

## Metrics and KPIs to track

```metrics
Hazards and near misses reported :: Reports per hundred workers, by site. Visit the quiet ones.
Actions overdue :: Corrective actions past their due date, by risk rating.
Lapsed clearances :: People assigned to work with an expired licence or induction.
Permit match :: Share of permit jobs where permit and work order closed together.
Lost time injury rate :: Lost time injuries against hours worked, with contractor hours included.
```

## Australian specifics

- **Which law applies**: The Commonwealth and every state and territory except Victoria have implemented the model WHS laws. Changes to the model apply only once a jurisdiction adopts them.[^7]
- **Victoria**: It has its own Occupational Health and Safety Act 2004. Employers and self-employed people phone WorkSafe immediately about a notifiable incident at a workplace they control. Written notice follows within 48 hours, with a copy kept for at least five years. A self-employed person who is the only one hurt or exposed doesn't have to notify.[^2]
- **Model law**: The business notifies immediately, by the fastest means, and keeps the record for at least five years.[^1]
- **New categories**: The model Act was updated in 2025. The updated version covers violent incidents, and work-related absences of 15 or more calendar days in a row, notified within 14 days of becoming aware. It counts only where local law has adopted it.[^1] Where it applies, leave data becomes a trigger.
- **ACT**: Its wider definition of serious injury and clearer list of dangerous incidents started on 19 November 2025.[^8]
- **Construction**: Under the model code, workers need a white card or proof they have applied. Someone who trained over two years ago and hasn't done recent construction work must train again.[^9] Hold the training date as well as the card number.
- **Confined spaces**: Queensland's code says permits are written by a competent person, for one space each. Keep them until the job is done, or for at least two years after it if there was a notifiable incident. Training records are kept for two years.[^6]
- **Claims**: Extended absence notices are separate from the compensation process.[^1] Use the [workers compensation](/guides/workers-compensation) guide for scheme rules, and code the pay separately in [payroll](/guides/payroll).

## Sources

```sources
WHS notifications: incidents, extended absences and suicides, fact sheet (December 2025) :: Safe Work Australia :: https://www.safeworkaustralia.gov.au/sites/default/files/2026-03/whs_notifications_incidents_extended_absences_suicides_factsheet_dec2025_update.pdf :: Model law notification, site preservation, records and the 2025 update
Notifiable incidents under the Occupational Health and Safety Act 2004 :: WorkSafe Victoria :: https://www.worksafe.vic.gov.au/notifiable-incidents-under-occupational-health-and-safety-act-2004 :: Victorian notification, written notice and record keeping
Contractor management guidance for PCBUs :: Comcare :: https://www.comcare.gov.au/about/forms-pubs/docs/pubs/safety/contractor-management-guidance-for-pcbus.pdf :: Commonwealth duties to contractors, registers and inductions
Maintain employee injury and illness information :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/human-resources/hr-personnel-maintain-employee-injury-illness-information :: What an injury case can hold
Using Workforce Health and Safety :: Oracle :: https://docs.oracle.com/en/cloud/saas/human-resources/21d/fawhs/managing-safety-incidents.html :: Creating and managing incidents in Oracle's HR cloud
Confined spaces code of practice 2021 :: WorkSafe Queensland :: https://www.worksafe.qld.gov.au/__data/assets/pdf_file/0025/72628/confined-spaces-cop-2021.pdf :: Entry permits and how long permits, assessments and training records are kept
Legislation :: Safe Work Australia :: https://www.safeworkaustralia.gov.au/law-and-regulation/legislation :: Which jurisdictions have implemented the model laws
Incident notification amendments :: WorkSafe ACT :: https://www.worksafe.act.gov.au/health-and-safety-portal/safety-alerts/incident-notification-amendments :: ACT changes and their start date
Model Code of Practice: Construction work (November 2024) :: Safe Work Australia :: https://www.safeworkaustralia.gov.au/sites/default/files/2024-11/model_code_of_practice-construction_work-nov24.pdf :: White cards and lapsed training
```
