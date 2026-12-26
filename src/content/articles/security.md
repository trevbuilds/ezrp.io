---
slug: security
source: authored
checked: 2026-12-25
intro: >-
  Security and identity decides who can do what without supervision.
  In an ERP that is a financial control, not an IT preference: it is the structural answer to segregation of duties, and it decides how easy fraud is.
---

## Why it matters

Access in an ERP is a financial control. Someone who can create a supplier and release a payment can move money, and a policy document won't stop them.

- **It is a financial control**: Access is where [segregation of duties](/guides/sod-and-rbac) is enforced. Where access can't separate two duties, someone independent has to check the work.
- **It is evidence**: Auditors test access design and operation, not intent.
- **It decays**: Access accumulates as people move roles, unless something removes it. Western Australia's 2025 audit of state entities made 123 access management findings, and just over half were left over from the year before.[^1]

## The workflow

```steps
Role design :: Roles built from business tasks, with conflicting combinations identified.
Provisioning :: Access granted from the [HR record](/guides/core-hr), based on position.
  - Contractors, temps and vendor staff are often not in HR. Give them a sponsor and an end date.
  - Service and interface accounts need an owner too. NIST's framework covers services and hardware as well as people.[^2]
Authentication :: Single sign-on with multi-factor authentication. Check for local ERP accounts that bypass it.
Approval :: Requests approved by someone accountable, not by the requester's peer.
Review :: Periodic recertification by managers who understand what the access permits. Nobody reviews their own access.
Revocation :: Removed on role change and on exit, automatically. The privacy regulator's guide asks for the same two triggers, and how fast it happens.[^3] Tie it to [offboarding](/guides/offboarding).
Monitoring :: Privileged activity logged and reviewed. Review what was done, not only that the action type was approved; auditors have reported that gap.[^4]
```

> Access accumulates. Someone who has moved roles three times can carry the union of all three unless revocation is tied to the change, and that person is the audit finding.

## What a plan usually misses

```checks
Contractors' last day :: HR has no termination to send, so nothing triggers removal. The same WA audit described former staff accounts still enabled, some used after the person left.[^1]
Access outside the ERP :: The payment file folder, the banking portal and the reporting database reach the same money and data. Reviewing ERP roles alone misses them.
Self-approval through delegation :: A holiday delegation gives the requester their own approval step. Check what the workflow does.
Interface accounts with full rights :: Set up as administrator to get through testing and never cut back. They have no person attached and may skip multi-factor.
The first weeks after go-live :: Project team members keep wide access to fix problems. Put an end date on it in the [cutover plan](/guides/cutover-and-go-live).
Limits held in the ERP :: Approval limits need the same review as roles. The WA audit described more than 660 invoices approved above authorised limits.[^1]
```

## What you need in place

- **A segregation of duties matrix**: Which combinations are forbidden, in business terms.
- **Role-based access from position**: Provisioned from HR, not requested ad hoc.
- **Recertification**: On a cycle, by someone who understands the access.
- **Privileged access control**: Elevated rights time-bound and logged.
- **Joiner-mover-leaver automation**: Especially mover, which is easy to miss because the person still works there.

## Questions to ask

```qa
Conflicts :: Can one person create a supplier and release a payment? :: Test it. Policy answers are not evidence.
Movers :: What happens to access when someone changes role? :: Accumulation is the default unless designed otherwise.
Recertification :: Who reviews access, and do they understand it? :: A manager approving a list of role names is not a control.
Privileged :: Who has elevated access, and for how long? :: Permanent elevated access is standing risk.
Emergency :: How is break-glass access granted and reviewed? :: It should be possible, time-bound and always reviewed.
Vendors :: Who at the vendor or partner can get into our data? :: Get their access list and their control reports. The duty to check stays with you.
```

## Australian specifics

- **APRA-regulated entities**: CPS 234 applies to banks, insurers and super fund licensees. It requires defined security roles, a systematic programme that tests controls, and an assessment of third parties that manage your information. Material incidents go to APRA within 72 hours of becoming aware, and material control weaknesses you can't fix promptly within 10 business days.[^5]
- **Personal information**: The Privacy Act's security principle asks for reasonable steps. The regulator's guide sets out the questions it expects you to have asked about access, audit logs and administrators.[^3]

## Metrics and KPIs to track

```metrics
Segregation conflicts :: Users holding conflicting access.
Recertification completion :: Reviews completed within the cycle.
Orphaned accounts :: Active accounts with no current employee or sponsored contractor.
Access removal time :: Termination to revocation.
Privileged account count :: With time-bound justification.
```

## Sources

```sources
State Government 2025: Information Systems Audit Results :: Office of the Auditor General, Western Australia :: https://audit.wa.gov.au/reports-and-publications/reports/state-government-2025-information-systems-audit-results/ :: Access management findings, former staff accounts and approvals above limits
The NIST Cybersecurity Framework (CSF) 2.0 :: National Institute of Standards and Technology :: https://nvlpubs.nist.gov/nistpubs/CSWP/NIST.CSWP.29.pdf :: Managing identities and credentials for users, services and hardware; reviewing access (PR.AA)
Guide to securing personal information :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/handling-personal-information/guide-to-securing-personal-information :: Revoking access on move or exit, administrators, audit logs
Interim Report on Key Financial Controls of Major Entities 2025-26 :: Australian National Audit Office :: https://www.anao.gov.au/work/financial-statement-audit/interim-report-key-financial-controls-of-major-entities-2025-26 :: Weaknesses in how privileged activity is reviewed
Prudential Standard CPS 234 Information Security :: APRA :: https://www.apra.gov.au/standards/cps-234 :: Security roles, testing, third parties and notification deadlines for APRA-regulated entities
```
