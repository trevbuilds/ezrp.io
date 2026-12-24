---
slug: org-and-position-management
source: authored
checked: 2026-12-25
intro: >-
  Position management models the organisation as a set of roles that exist independently of whoever occupies them.
  It is the difference between an org chart that survives a restructure and one that has to be rebuilt after every change.
---

## Why it matters

A position carries the cost centre, the grade, the reporting line and the budget. When people are modelled without positions, all of that attaches to individuals — and moving a person becomes an exercise in moving the structure with them.

- **It is the cost structure**: Labour budget is held against positions, which is what makes vacancy visible.
- **It is the approval hierarchy**: Delegation usually follows the position, not the person. See [segregation of duties and access](/guides/sod-and-rbac).
- **It survives people**: A vacancy is a position with nobody in it, which is a meaningful concept only if positions exist.

## The workflow

```steps
Position creation :: A role is defined with grade, cost centre, reporting line and budget.
Approval :: The position is approved against establishment and budget before it is filled.
Fill :: An employee is assigned to the position, with an effective date.
  - Acting, secondment and job share are recorded as their own kind of assignment.
  - A person on long leave stays attached to their position while someone else covers it.
Change :: Reporting line, grade or cost centre changes are made to the position, with effect from a date.
Vacancy :: The occupant leaves; the position persists and its budget remains visible.
Abolition :: The position is closed deliberately, not left dormant.
```

> Dormant positions are how establishment control quietly fails. A position nobody abolished is budget nobody released.

## What a current-state map usually misses

```checks
Two people in one position :: Parental leave cover, handover overlap and job share. If the map says one seat, one person, the design will block all three.
The position held for someone on leave :: Covered by a temporary hire. If it is closed or refilled as permanent, the returning employee has nowhere to go back to.
The finance establishment and the HR establishment :: Two counts kept in two places with different cut-off dates. Every budget round starts with an argument about which is right.
Workflow that follows the position while it is vacant :: Approvals route to an empty seat and stop. Ask who approves today when a manager has left.
The restructure workbook :: Proposed structures modelled in a spreadsheet, then typed in over a weekend. Old and new cost centres overlap and history breaks.
Pooled and casual roles :: One position with many holders. Vacancy and establishment reports are wrong unless these are treated separately.
```

## What you need in place

- **Establishment control**: An approved count of positions, and a process to change it.
- **Effective dating**: On every structural change, so history holds.
- **Reporting line integrity**: No orphans, no cycles, one manager per position unless matrix is modelled deliberately.
- **Cost centre alignment**: Positions map to the finance structure, or labour cost reporting will not reconcile to the [general ledger](/guides/general-ledger).
- **Vacancy visibility**: Reported as a number people act on.

## Questions to ask

```qa
Establishment :: Do we control the number of positions, or only the number of people? :: Without establishment control, vacancy and budget drift apart.
History :: Can we produce the structure as at a past date? :: Restructure analysis and audit both need it.
Matrix :: Do we have dual reporting, and is it modelled or worked around? :: Worked around means it lives in a spreadsheet.
Cost centres :: Do position cost centres match finance's structure exactly? :: Any divergence shows up as unexplained labour cost variance.
Abolition :: Who closes a position, and when? :: Name a role. Review positions vacant past an agreed age, and either fund and fill them or close them.
```

## Scope lines this usually becomes

```scope
A position can hold a substantive employee on leave and a temporary cover together :: configure :: Decide whether establishment control counts one or two.
Approvals route past a vacant position to the next filled one :: configure :: Check what each workflow does, including purchasing and expenses.
Recruitment cannot start without an approved, funded position :: configure :: Needs the budget check to sit in HR or an interface to finance.
A proposed structure can be modelled and costed before it takes effect :: validate :: Native modelling varies widely. See it done with your own structure.
A restructure loads in bulk with one effective date and an error report :: standard :: Rehearse the load, including reporting lines and cost centres.
Positions with no manager, a loop or a closed cost centre are reported :: configure :: Agree who fixes them and how fast.
Positions vacant beyond an agreed age are listed for closure or funding :: standard :: A report is easy. The decision needs a named owner.
```

## Metrics and KPIs to track

```metrics
Vacancy rate :: Approved positions unfilled, by area.
Establishment variance :: Positions against approved establishment.
Structural changes per period :: Reporting line and grade changes, a measure of churn.
Orphaned positions :: Positions with no valid manager or cost centre.
```

## Australian specifics

These points apply in Australia only.

- **Returning from parental leave**: An employee is entitled to return to the position they held before unpaid parental leave. If it no longer exists, they return to an available position they are qualified and suited for, nearest in status and pay.[^1] The structure has to remember the substantive position, and abolishing it needs a check for who is on leave from it. See [leave management](/guides/leave-management).
- **Counting by legal entity**: WGEA counts employees across a corporate group to decide who reports. The 500-employee test that brings in gender equality targets is applied to each employing entity on its own.[^2] Every position should therefore carry its legal employer as well as its business unit. The counts feed [workforce analytics](/guides/workforce-analytics).

## Sources

```sources
Parental leave and related entitlements fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/minimum-workplace-entitlements/parental-leave-and-related-entitlements :: Return-to-work guarantee after unpaid parental leave
Who needs to report? :: Workplace Gender Equality Agency :: https://www.wgea.gov.au/reporting/reporting-guide/eligibility :: How employees are counted by entity and by corporate group
```
