---
slug: erp-health-check
source: authored
checked: 2026-12-25
intro: >-
  An ERP health check establishes where the current estate actually stands before anyone proposes replacing it.
  Sometimes it finds that the system is not the problem, which is the most valuable outcome it can produce.
---

## Why it matters

Replacement is usually the most expensive answer available. It is the right answer often enough that it gets chosen before the question has been asked properly. Queensland's auditor found one replacement business case had significantly overstated the urgency and overestimated the financial benefits[^1].

- **The symptom may not be the cause**: "The system can't do it" can mean unconfigured, untrained, or a process the system was never told about.
- **A replacement inherits the data**: Bad master data moves across unless it is fixed, and fixing it is business work either way.
- **It sizes the real problem**: Customisation, integration count and support model tell you what any replacement is actually up against.

## The workflow

```steps
Scope :: Which systems, processes and sites are in the assessment.
Functional assessment :: Process by process, what is supported, what is worked around and why.
Data assessment :: [Master data](/guides/master-data-management) quality, duplication, completeness and ownership, measured.
Technical assessment :: Version currency, customisation, integration count and infrastructure.
  - Age alone proves nothing. The UK's 2026 definition turns on burden and risk: support ended, contracts lapsed, too few skilled people, unmet needs, failing hardware, persistent security weaknesses, or reliance on another legacy system[^2].
Cost and support :: Total cost of ownership, support model, and key-person dependency.
Risk :: Security, continuity, compliance and end-of-support exposure, each scored for likelihood and impact[^3].
Controls :: Who can change master data, pay people and approve payments, tested on live records. See [segregation of duties](/guides/sod-and-rbac).
Findings :: Options — fix, upgrade or replace — with cost and time for each.
  - Give each complaint one label: configuration, training, process, data, or a real limit of the product.
```

> Count the spreadsheets. The number of spreadsheets between two systems shows where the estate is failing people, and it is easier to count than to argue about.

## What a plan usually misses

```checks
Modules paid for and unused :: Compare the licence with what people open. Some requirements are already bought.
Configuration nobody revisited :: Approval limits, tolerances and posting rules still reflect the go-live year.
People who left :: In 2024-25 one New South Wales agency was found to have paid 481 terminated employees, some gone since 2018[^4]. Late termination notices and processing errors were among the causes, so run the leaver test before blaming software.
The shadow estate :: Access databases, macros and a form builder on somebody's personal account keep the process alive. Ask what breaks when that person is on leave.
Contracts and support dates :: Check vendor end dates for the database, middleware and reporting tool as well as the ERP.
The last upgrade :: Find out what it cost and what broke. It is the best evidence for what the next one will do.
Other projects already running :: A half-built replacement for one piece changes the answer. Get the list from finance as well as IT.
```

## What you need in place

- **Access to the people who do the work**: Not just to the people who own the systems.
- **Measured data quality**: Duplicate rates and completeness, sampled, not estimated.
- **A customisation inventory**: With reasons where they are still known.
- **An [integration catalogue](/guides/integration-catalogue)**: Including the undocumented ones.
- **Real total cost of ownership**: Licence, support, infrastructure and internal effort. The lines are in [ERP project budgeting](/guides/erp-project-budgeting).
- **Three options costed**: Fix, upgrade, replace — so replacement is chosen, not defaulted to.

## Questions to ask

```qa
Workarounds :: Where does work leave the system and come back? :: Each one is a requirement nobody wrote down.
Data :: What is our duplicate rate on customer and supplier master? :: Measure it. Estimates tend to come in low.
Customisation :: How much, and does anyone know why? :: Unexplained customisation is the upgrade blocker.
Support :: How many people can support this, and what is the bus factor? :: Key-person dependency is a risk that reads as stability until that person takes leave.
Cost :: What does this actually cost per year, all in? :: Including internal effort, which is rarely counted.
Fixability :: Which complaints could be fixed without replacement? :: List them with a price. It is the cheapest page in the report.
```

## Metrics and KPIs to track

```metrics
Process coverage :: Processes fully supported against worked around.
Master data quality :: Duplicate and completeness rates by domain.
Customisation count :: By type, and share blocking upgrade.
Interface count :: Documented against discovered.
Total cost of ownership :: Per year, all components.
Support concentration :: Systems with a single capable supporter.
```

## Sources

```sources
Delivering successful technology projects, Report 7 of 2020-21 :: Queensland Audit Office :: https://www.qao.qld.gov.au/reports-resources/reports-parliament/delivering-successful-technology-projects :: A replacement case that overstated urgency and benefits
Updated definition of legacy IT :: UK Government :: https://www.gov.uk/government/publications/guidance-on-the-legacy-it-risk-assessment-framework/updated-definition-of-legacy-it :: The seven tests for whether a system is legacy, published in 2026
Legacy IT Risk Assessment Framework :: UK Government :: https://www.gov.uk/government/publications/guidance-on-the-legacy-it-risk-assessment-framework/guidance-on-the-legacy-it-risk-assessment-framework :: Scoring likelihood and impact. The page says it is being revised to match the new definition
State agencies 2025 :: Audit Office of New South Wales :: https://www.audit.nsw.gov.au/our-work/reports/state-agencies-2025 :: Payments to terminated employees and their causes
```
