---
slug: sod-and-rbac
source: authored
checked: 2026-12-25
intro: >-
  Segregation of duties and role-based access are how an ERP prevents one person completing a whole risky transaction alone.
  The design work is business analysis, not technical configuration.
---

## Why it matters

The conflicts that matter are business conflicts: creating a supplier and paying one, raising a purchase order and receipting it, changing a bank account and releasing a payment run. Technology enforces them; someone who knows the process has to identify them.

- **It is preventive**: It stops the transaction before it happens. Reviews and reconciliations find it afterwards.
- **It is testable**: A conflict report shows who holds what. Expect auditors to ask for it or run their own.
- **Small teams strain it**: Where separation is impossible, compensating controls must be designed deliberately.

## The workflow

```steps
Risk identification :: The transactions that matter, and which combinations create exposure. Tag each activity with one of four duties: authorising, recording, custody or verifying.[^1] One person should not hold conflicting duties over the same asset.[^1]
Conflict matrix :: Documented in business language, owned by finance and risk. List activities down and across, and mark each pair that conflicts.[^1] The same two duties over different assets are often fine, so judge the asset as well as the person.
Role design :: Roles built so a single role never contains a conflict. In role-based access, permissions attach to roles and people get them only through a role.[^2] A permission granted straight to a user breaks the model.
Assignment rules :: Which roles can be held together, and which cannot. The standard model has two kinds: static rules limit which roles a person can be given, dynamic rules limit which they can use in one session.[^2]
Detection :: Conflict reporting run regularly, not only at audit. Check what your tool skips. Dynamics 365 finance, for example, does not verify conflicts for users who get roles through Active Directory domain groups.[^3]
Mitigation :: Where a conflict is unavoidable, a documented compensating control. If the system lets you override the rule, record the reason. Dynamics 365 finance makes you enter one.[^3]
```

> In a small finance team some conflicts cannot be separated. That is a legitimate position only if it is identified, documented and compensated — for example by independent review of the transactions.[^5] Silence is not a mitigation.

## What a current-state map usually misses

```checks
The same person in two boxes :: Swimlanes are drawn by role, so the map looks separated. Write names against the lanes and see who appears twice.
Conflicts across systems :: Someone raises the bill in the ERP and approves the payment in the bank's portal. An ERP conflict report shows neither half.
Leave cover :: The approver's stand-in is often the person who prepares the batch. Ask who did it last January.
The administrator who can do all of it :: An audit of WA state entities described one administrator account able to both start and approve financial transactions.[^4]
Shared logins :: One warehouse or accounts login used by several people makes every separation on the map unprovable.
Changes to bank details :: The map shows supplier set-up and leaves out later edits. The edit is where the money gets redirected. See [supplier onboarding](/guides/supplier-onboarding).
Spreadsheet approvals :: Approval happens by email and is keyed in afterwards by the preparer, so the system shows one person doing both.
```

## What you need in place

- **A conflict matrix in business language**: Owned by the business, not by IT.
- **Roles designed against it**: Conflicts prevented at design, not detected later.
- **Regular conflict reporting**: With an owner for resolution.
- **Documented mitigations**: Where separation is impossible.
- **Change control on roles**: A role change can introduce a conflict silently.

## Questions to ask

```qa
Matrix :: Do we have a conflict matrix, and who owns it? :: If IT owns it, it describes system objects rather than business risk.
Detection :: How often is conflict reporting run? :: Run only at audit, a conflict can sit there for a year.
Mitigation :: Where separation is impossible, what compensates? :: It should be specific, documented and evidenced.
Role change :: Can a role change introduce a conflict without review? :: If yes, add the conflict check to the role change approval.
Privileged :: Do administrators bypass the matrix entirely? :: Often they can. Decide whether that is acceptable, and who reviews what they did. More in [security and identity](/guides/security).
```

## Scope lines this usually becomes

```scope
No one can create a supplier and release a payment to it :: configure :: Needs role design and a rule. Check payment release in the bank portal too.
Supplier and employee bank changes need a second person before payment :: configure :: Ask whether it covers uploads and interfaces as well as the screen.
Requesters cannot approve their own requisitions, claims or journals :: configure :: Test it with a delegation switched on.
Role assignments that break a conflict rule are blocked or need a recorded override :: configure :: Some ERPs include it. Others need a third-party access governance product.
Conflict reports cover every system in the payment process :: gap :: ERP reports usually see only the ERP.
Compensating reviews are evidenced against the specific transactions reviewed :: gap :: Usually a report plus sign-off you design. Decide where the evidence is kept.
Access rights change when a person changes position :: configure :: Needs a reliable [position record](/guides/org-and-position-management) in HR.
Administrator actions on master data and payments are logged and reviewed independently :: validate :: Logging is common, but may be off by default. Ask who can switch it off.
```

## Metrics and KPIs to track

```metrics
Open conflicts :: Users with unmitigated conflicting access.
Mitigation coverage :: Accepted conflicts with a documented compensating control.
Detection frequency :: Conflict reporting run per period.
New conflicts introduced :: Per role change cycle.
```

## Sources

```sources
A Step-by-Step SoD Implementation Guide :: ISACA Journal, 2022 volume 5 :: https://www.isaca.org/resources/isaca-journal/issues/2022/volume-5/a-step-by-step-sod-implementation-guide :: The four duties, conflicts judged per asset, building the matrix
Role Based Access Control: FAQs :: National Institute of Standards and Technology :: https://csrc.nist.gov/projects/role-based-access-control/faqs :: Permissions attach to roles; static and dynamic separation of duty
Identify and resolve conflicts in segregation of duties :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/fin-ops-core/fin-ops/sysadmin/identify-resolve-conflicts-segregation-duties :: How one ERP enforces rules, records overrides, and what it does not check
State Government 2025: Information Systems Audit Results :: Office of the Auditor General, Western Australia :: https://audit.wa.gov.au/reports-and-publications/reports/state-government-2025-information-systems-audit-results/ :: An administrator account able to initiate and approve transactions
Implementing Segregation of Duties: A Practical Experience Based on Best Practices :: ISACA Journal, 2016 volume 3 :: https://www.isaca.org/resources/isaca-journal/issues/2016/volume-3/implementing-segregation-of-duties-a-practical-experience-based-on-best-practices :: Compensating controls where separation is impossible
```
