---
slug: core-hr
source: authored
checked: 2026-12-25
intro: >-
  Core HR is the system of record for people — the employee master, the position and reporting structure, and the effective-dated history that payroll, time, access and finance all read from.
  An error entered once here is inherited by every system downstream of it.
---

## Why it matters

- **One record**: Every downstream process reads the same employee, or they disagree in public.
- **Effective dating**: Pay, access and reporting depend on what was true on a date, not what is true today.
- **Cost visibility**: Position, cost centre and assignment are how labour cost reaches the ledger.
- **Access and risk**: Joiner, mover and leaver events drive provisioning and revocation. See [security](/guides/security).
- **Compliance**: Right-to-work, qualifications and mandatory training all hang off the master record.
- **Analytics**: Headcount, turnover and capability reporting are only as good as the master.

## The core HR workflow

The sequence below is the joiner-mover-leaver spine. Every HR module is either feeding it or reading from it.

```steps
Position established :: A funded seat exists before anyone is hired into it. See [position management](/guides/org-and-position-management).
  - Legal entity, business unit and cost centre are set.
  - Grade, job family and delegation limit are attached.
  - The position is released as a vacancy, not invented at offer stage.
Candidate hired :: The accepted offer becomes a hire event with a start date.
Employee record created :: Personal, employment and payment data is captured once, with the source document retained.
Assignment and reporting line set :: The person is attached to the position, the manager and the cost centre.
Access provisioned :: Identity, role-based access and physical access are raised from the hire event, not by email.
Entitlements initialised :: Pay rate, leave accrual rules, benefits eligibility and [superannuation](/guides/superannuation) are established.
  - The employment basis is recorded: full-time, part-time or casual, permanent or temporary.
  - Fund choice, or the stapled fund, is captured before the first contribution.
Change events processed :: Promotions, transfers, rate changes and hours changes are recorded as effective-dated changes rather than overwrites.
Organisational change absorbed :: Restructures move positions and reporting lines without breaking history.
Termination and retention :: The leaver event triggers final pay, access revocation, asset return and the retention clock. See [offboarding](/guides/offboarding).
```

## What a current-state map usually misses

```checks
Who really types the hire :: The recruiter, HR and payroll may each key the same person. If only one shows on the map, the duplicate entry survives go-live.
Changes sent to payroll by email :: Rate, hours and bank changes that skip the HR record. The two systems then disagree and nobody can say which is right.
Backdated changes after payroll cut-off :: They need a recalculation and a decision on the difference. Left off, they return as manual adjustments every cycle.
Rehires and transfers between legal entities :: Often set up as new people. Service dates, leave balances and long service then start from zero.
Paper and shared-drive personnel files :: Contracts, variations and visa copies outside the system. The record cannot be produced when an inspector or a court asks for it.
The field nobody owns :: Emergency contacts, position titles or work location. Downstream systems use them and no one is told when they are wrong.
```

## How a business implements it

### For small businesses

- **One system**: Keep the employee master inside the payroll platform rather than running a spreadsheet beside it.
- **Minimum viable data**: Capture only the fields that drive pay, leave and compliance.
- **Self-service early**: Let employees maintain their own contact and bank details from day one.

### For medium-sized enterprises

- **Position management**: Move from person-based to position-based structure so vacancies and budgets are visible.
- **Manager self-service**: Push change events to the manager who owns the decision, with approval routing.
- **Integration**: Make HR the upstream source for payroll, time, identity and finance.

### For large enterprises

- **Global core model**: One global template with local extensions for country-specific legal and payroll data.
- **Effective-dated everything**: Support retrospective and future-dated changes across all downstream interfaces.
- **Data governance**: Named ownership per field, with a correction process rather than ad hoc edits.
- **Identity integration**: Drive joiner-mover-leaver into the identity platform automatically.

> Whatever the size, decide first which system is the master for people data and make every other system a subscriber. A common failure is two systems that both believe they are the source of truth.

## What solutions are out there?

Core HR is usually bought as part of a suite. The real selection criterion is how well it carries effective-dated change out to payroll, time and identity.

- **SAP SuccessFactors Employee Central**: Cloud core HR with organisational structures, self-service and absence.
- **Workday Human Capital Management**: One suite across core HR, talent, workforce management and payroll.
- **Oracle Fusion Cloud HCM**: System of record for employees, contractors and other worker types.
- **Dynamics 365 Human Resources**: Core HR delivered in Microsoft's finance and operations environments.[^1]
- **Cornerstone Galaxy**: Learning, skills, performance and recruiting platform with a core HR offering.
- **Dayforce**: Single record across HR, time and payroll, calculated continuously.
- **Employment Hero**: Combines employee records, onboarding, time and payroll in one platform.
- **ELMO**: Modular suite spanning core HR, recruitment, rostering, payroll, performance and learning.

Selection depends on headcount complexity, the number of countries and awards in scope, and what the payroll and identity platforms already are.

## Configuring the solution

Each step has questions to answer and a rough plan that follows from the answers.

```qa
Define the organisation model :: What are the legal entities, business units and cost centres, and who owns each level? :: Agree one hierarchy that finance and HR both accept, and confirm it reconciles to the general ledger structure.
Decide the employee data model :: Which fields drive a downstream outcome, and which are being collected out of habit? :: Keep fields that drive pay, entitlement, access or a legal obligation. Retire the rest rather than migrating them.
Set effective dating rules :: How far back may a change be dated, and who may do it? :: Define retrospective and future-dated limits, and confirm each downstream interface can consume both.
Design position management :: Is the structure position-based or person-based, and is a position funded before it is filled? :: Adopt position-based structure where headcount control matters, and link position to budget and delegation.
Map joiner, mover and leaver events :: What must happen automatically on each event, and what genuinely needs a human? :: Document each event end to end, including access, assets, pay and notification, then automate the deterministic parts.
Define security and data access :: Who may see and change which fields, for which population? :: Configure role-based access by population and field sensitivity, and separate the ability to change pay from the ability to approve it.
Design self-service :: Which transactions belong to the employee, the manager and HR? :: Push routine change to the person who owns the fact, with approval routing that matches the delegation of authority.
Plan integrations :: Which systems subscribe to the employee master, and how often? :: Define the interface contract per consumer, including the effective date, the change trigger and the failure path.
Plan data migration :: What history is actually required, and can it be reconciled? :: Migrate current state plus the history that pay, leave and service calculations depend on, and reconcile headcount before cutover. See [data migration](/guides/data-migration).
Test and cut over :: Have hire, change and termination been tested through to payroll and access? :: Test end to end rather than by module, and verify a retrospective change lands correctly downstream.
Govern the data :: Who owns each field after go-live, and how are errors corrected? :: Assign field ownership, publish a correction process, and report on data quality rather than assuming it.
```

## Scope lines this usually becomes

```scope
A backdated pay change recalculates affected periods and shows the difference :: configure :: Depends on the payroll engine as much as on HR. Test both together.
Rehired people keep their original identifier, service history and past records :: configure :: Agree the service rules for breaks and transfers first.
One person cannot create a hire and approve its pay rate :: configure :: Check delegates and administrators as well as standard roles.
Every downstream system receives future-dated changes on the day they take effect :: validate :: Ask each receiving system whether it can hold a future date.
Employment basis changes keep the old basis, the date and the signed variation :: standard :: Attach the signed variation to the change, and make it mandatory.
The system finds likely duplicates before a new record is saved :: configure :: Agree the matching fields and who resolves a hit.
Records are locked from deletion until their retention date, then disposed :: configure :: Retention differs by record type and by jurisdiction. Name an owner.
```

## Metrics and KPIs to track

```metrics
Record accuracy :: Share of employee records free of defects on audit.
Time to create a hire record :: Offer acceptance to a complete, payable record.
Access provisioned by day one :: New starters with correct access on their first day.
Effective-dated correction rate :: Retrospective corrections per period, by cause.
Downstream interface failure rate :: Failed employee records per integration run.
Duplicate employee records :: Duplicates found per period.
Manager self-service adoption :: Change events raised by managers versus by HR.
Headcount reconciliation variance :: Difference between HR headcount and payroll and finance.
Terminations processed on time :: Leavers with access revoked and final pay correct by the due date.
```

## Australian specifics

These points apply in Australia only.

- **What must be on the record**: Employer name and ABN, employee name, start date, and whether the job is full-time, part-time or casual, permanent or temporary. Pay, leave, super, agreements on hours and how the job ended are recorded too. These are kept for seven years, and an old employer must pass them on when a business transfers.[^2]
- **Public sector retention is longer**: Commonwealth employment files for people who started as adults are kept until 100 years after their date of birth.[^3] State and local bodies follow their own records authority. Check it before setting a disposal rule.
- **Super details**: You can ask the ATO for a stapled fund from the time a person accepts the offer until they choose a fund. The order is chosen fund, then stapled fund, then your default fund.[^4] Since 1 July 2026 the first contribution for a new employee must reach the fund within 20 business days of payday, and later ones within 7.[^5]
- **Privacy**: The employee records exemption covers private sector employers and only acts directly related to a current or former employment relationship.[^6] Do not assume it covers applicants, contractors or a shared services provider.

## Sources

```sources
Dynamics 365 Human Resources customer merge overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/human-resources/hr-customer-merge :: Human Resources capability now sits in finance and operations environments
Record-keeping and pay slips fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/rights-and-obligations/record-keeping-pay-slips :: What an employee record must contain and how long it is kept
AFDA Express Version 2: Personnel Management :: National Archives of Australia :: https://www.naa.gov.au/information-management/records-authorities/types-records-authorities/afda-express-version-2-functions/afda-express-version-2-personnel-management :: Commonwealth retention periods for personnel records
Stapled super funds for employers :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/setting-up-super-for-your-business/offer-employees-a-choice-of-super-fund/stapled-super-funds-for-employers :: When to request a stapled fund and which fund to pay
Paying super for a new employee or fund :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-on-payday/paying-super-for-a-new-employee-or-fund :: First-contribution timing and TFN timing for a new employee
Employee records exemption :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/organisations/employee-records-exemption :: Limits of the employee records exemption
```
