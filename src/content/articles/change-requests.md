---
slug: change-requests
source: authored
checked: 2026-12-25
intro: >-
  A change request is how scope, schedule or cost moves deliberately rather than by accumulation.
  The big change gets argued over properly. The forty small ones go through one at a time, and nobody adds them up.
---

## Why it matters

Scope creep is not a single event. It is a series of reasonable-sounding accommodations, each individually affordable, which together consume the contingency and the schedule.

- **It makes cost visible**: Each change carries its own schedule and cost impact, assessed before acceptance.
- **It protects the baseline**: Without a baseline that only changes formally, there is nothing to measure against.
- **It forces prioritisation**: If everything can be added, nothing is traded off.

## The workflow

```steps
Raise :: Anyone may raise; the request states the need, not the solution. It is logged in a change register before anyone assesses it[^1].
Impact assessment :: Cost, schedule, resource, risk and downstream effect, assessed by delivery.
  - Include quality, the business case and the [benefits](/guides/benefits-realisation) it touches[^1].
  - Include the run cost: who supports it, and what each upgrade will ask of it.
Options :: Including the option of not doing it, and doing it after go-live.
Decision :: At the forum holding the relevant authority, on the assessment: approve, decline or defer[^1].
  - Record why, and who approved. The reason is what the next request gets compared with.
Baseline update :: Approved changes update the plan and the budget, immediately.
Communication :: Everyone affected told, including the people who asked for something else instead.
```

> Assess the cumulative impact, not just the individual one. Forty approved changes of three days each is 120 working days. If they land on the critical path, that is close to six months nobody ever approved.

## What a plan usually misses

```checks
Approvals with no evidence :: The ACT Auditor-General found evidence of approval for only 19 of 51 approved requests on a payroll and HR programme, every one from the program director[^2]. Sample your own register.
Deliverables deferred by change request :: Some of those requests pushed out contracted deliverables[^2]. That is a contract decision and needs the forum that holds the contract.
Approval before the paperwork :: On Queensland Health's payroll project a $9 million change was approved on 30 June 2009. The supporting scope documents arrived on 17 July[^3].
The running total :: The prime contract there grew from $6.19 million to about $24 million, with more than 47 change requests submitted in two years[^3]. Put the cumulative figure on every request.
Assumptions that were never scope :: "Like for like" was a key assumption there and proved wrong[^3]. List the assumptions with the baseline, so a broken one triggers a request.
Build decisions in workshops :: A design choice adds a report, an interface and a test cycle, and nobody calls it a change.
Downstream rework :: Test scripts, training guides, role mapping and migration mappings all need updating. The estimate usually covers build only.
```

## What you need in place

- **A baseline worth protecting**: Scope, schedule and cost agreed and frozen at a point.
- **Impact assessment by delivery**: Not by the requester, who is rarely disinterested.
- **Approval thresholds**: Small changes decided quickly, material ones escalated, in line with the programme's [governance](/guides/governance).
- **A frozen budget to measure against**: Approved changes draw down contingency visibly. See [ERP project budgeting](/guides/erp-project-budgeting).
- **A deferral path**: Post-go-live is a legitimate answer and should be an easy one.
- **Cumulative tracking**: Aggregate impact reported, not just individual requests[^4].

## Questions to ask

```qa
Baseline :: What is the baseline, and when was it last formally changed? :: If it drifts informally, variance reporting is meaningless.
Assessment :: Who assesses impact? :: The requester's estimate is an advocate's estimate.
Cumulative :: What is the aggregate impact of approved changes? :: Report it every time, or it stays invisible.
Deferral :: How often do we defer to post-go-live? :: If never, ask whether anything is being traded off.
Informal change :: Can scope change without a request? :: Through design decisions, usually yes. That is the leak.
```

## Metrics and KPIs to track

```metrics
Change requests raised :: By source and by workstream.
Approval rate :: Approved, deferred and rejected.
Cumulative impact :: Total cost and schedule effect of approved changes against contingency.
Assessment turnaround :: Time from raised to assessed.
Post-baseline scope growth :: Scope added since the last formal baseline.
```

## Sources

```sources
What is change control? :: Association for Project Management :: https://www.apm.org.uk/resources/what-is-project-management/what-is-change-control/ :: Definition of change control, the change register, what to assess and the three outcomes
Human Resources Information Management System (HRIMS) Program, Report 10 of 2023 :: ACT Auditor-General :: https://www.audit.act.gov.au/__data/assets/pdf_file/0009/2358126/Report-No.-10-of-2023-Human-Resources-Information-Management-System-HRIMS-Program.pdf :: Missing approval evidence and contracted deliverables deferred by change request
Information systems governance and control, including the Queensland Health Implementation of Continuity Project, Report 7 for 2010 :: Queensland Audit Office :: https://www.qao.qld.gov.au/sites/default/files/2019-12/FY%202010%20-%207%20Information%20systems%20governance%20and%20control%2Cincluding%20the%20Queensland%20Health%20Implementation%20of%20Continuity%20Project.pdf :: Growth in contract value, the late justification and the failed assumptions
Framework to review programmes, April 2021 :: UK National Audit Office :: https://www.nao.org.uk/wp-content/uploads/2021/04/Framework-to-review-programmes-update-April-2021.pdf :: Recording why changes were made and their cumulative effect
```
