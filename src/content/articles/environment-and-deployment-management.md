---
slug: environment-and-deployment-management
source: authored
checked: 2026-12-25
intro: >-
  Environment management decides whether a test result means anything.
  A test passed in an environment unlike production proves only that it passed there.
---

## Why it matters

Environments are usually treated as infrastructure and behave like a control. Configuration drift between them is what makes cutover unpredictable.

- **It determines test validity**: Without representative data and configuration, a pass tells you little.
- **It is the deployment path**: How a change reaches production, and how it is backed out. Auditors look here: Australia's national auditor reported nine IT change management findings across major entities at its 2025-26 interim audits.[^1]
- **It carries data risk**: Production data copied into test is production data with weaker controls.

## The workflow

```steps
Environment definition :: What each environment is for, and what it must resemble.
Refresh :: Production-like data and configuration restored on a cycle, with sensitive data masked.
  - Before anyone logs in, stop the scheduled jobs and outbound interfaces, and change email addresses. A refreshed copy can still send real remittances or bank files.
  - Repoint interfaces to test endpoints, and take out production passwords and certificates.
  - Reset user access. The copy brings production roles with it.
Change promotion :: Changes move through environments in one direction, never sideways.
Release packaging :: What is being deployed, recorded and repeatable. Tie each item to an approved [change request](/guides/change-requests).
Deployment approval :: Someone other than the developer approves and runs the release.
Deployment :: Executed with a tested rollback.
Verification :: Post-deployment checks confirming what was intended actually happened.
```

> Mask production data on refresh. A full copy of production in a test environment is the same data with fewer controls and more people able to see it.

## What a plan usually misses

```checks
Interfaces at the other end :: Your ERP has a test copy; the bank, warehouse or payroll provider may not. Ask early, or end-to-end [testing](/guides/testing) starts in production.
Who can see the test copy :: Contractors and vendors often hold wide access in test. If the data is real, that is a disclosure risk.
Configuration made by hand :: Settings typed into each environment drift. Keep a list with values, or move them as part of the release.
Environment time :: Data migration, training and user testing all want the same copy in the same week. Book them like rooms.
Vendor releases :: Cloud vendors update on their own calendar, sometimes test and production on different dates. For that window the two don't match.
Direct access for developers :: An audit of WA state entities described developers able to deploy straight into a live finance system.[^2]
```

## What you need in place

- **A defined environment set**: Development, test, training, pre-production and production, each with a purpose.
- **Refresh cadence**: Frequent enough that drift stays small.
- **Data masking**: For anything personal or commercially sensitive. The privacy regulator asks whether testing uses real personal information or dummy data. Where it is real, it asks whether a privacy impact assessment and a security risk assessment were done.[^3]
- **One-way promotion**: Changes never applied directly to production.
- **Rollback tested**: Not documented — tested.

## Questions to ask

```qa
Parity :: How close is pre-production to production, measured? :: Drift is what makes [cutover](/guides/cutover-and-go-live) surprising.
Masking :: Is personal data masked in non-production? :: Payroll, employee and supplier bank data are the first to check.
Direct change :: Can anyone change production directly? :: If yes, the other controls can be walked around. Where it has to exist for emergencies, log it and review it.
Rollback :: When did we last test a rollback? :: Untested rollback is a plan, not a capability.
Refresh :: How long since environments were refreshed? :: Stale environments produce misleading tests.
```

## Metrics and KPIs to track

```metrics
Environment drift :: Configuration differences from production.
Deployment success rate :: Deployments needing no intervention or rollback.
Refresh currency :: Time since last environment refresh.
Emergency changes :: Applied outside the normal path.
Rollback test currency :: Time since rollback was last exercised.
```

## Sources

```sources
Interim Report on Key Financial Controls of Major Entities 2025-26 :: Australian National Audit Office :: https://www.anao.gov.au/work/financial-statement-audit/interim-report-key-financial-controls-of-major-entities-2025-26 :: Number of IT change management findings at the 2025-26 interim stage
State Government 2025: Information Systems Audit Results :: Office of the Auditor General, Western Australia :: https://audit.wa.gov.au/reports-and-publications/reports/state-government-2025-information-systems-audit-results/ :: Developers able to deploy directly into a live finance system
Guide to securing personal information :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/handling-personal-information/guide-to-securing-personal-information :: Questions on using real or dummy data for testing, and the assessments expected
```
