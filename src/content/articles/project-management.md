---
slug: project-management
source: authored
checked: 2026-12-25
intro: >-
  Project and portfolio management (PPM) connects the investment decision to the work, the resources, the cost and eventually the revenue.
  In project-based organisations it is not a support module; it is where the business is run.
---

## Why it matters

PPM is where the organisation decides what to do and finds out whether it worked. It spans strategy and the ledger, so it needs decisions from people who rarely sit in the same design workshop. ISO keeps the two disciplines in separate guidance: ISO 21502 for projects and ISO 21504 for portfolios.[^1]

- **It carries the portfolio decision**: What is funded, what is stopped, and what competes. The [portfolio and investment planning](/guides/portfolio-and-investment) guide covers that decision.
- **It meets finance**: Work in progress, revenue recognition and capitalisation all originate here.
- **It holds the resource picture**: Utilisation, capacity and who is actually available.

## The workflow

```steps
Idea and investment :: Demand captured, assessed, and funded or declined against portfolio criteria.
  - The project type is chosen here. It decides whether cost is expensed, held for capitalisation or billed, and it is hard to change once postings exist.[^2]
Planning :: Scope, schedule, resources and budget set as a baseline. See [project planning](/guides/project-planning).
Resourcing :: People assigned against capacity, not against optimism.
Execution :: Time, cost and progress recorded as the work happens.
Cost control :: Actuals and commitments against baseline, with variance explained, as [project costing](/guides/project-costing) sets out.
Billing and recognition :: Billable work [invoiced](/guides/billing) on the contract terms; revenue recognised under the accounting policy.
Change control :: Changes to scope, time or cost assessed, approved and carried into the baseline and the contract together.
  - Small variations agreed on site need a route too, or they turn up at final account.
Closure and benefit :: Project closed, benefits owned by someone operational. Commonwealth Gateway reviews carry benefits as a thread from the business need through to a benefits realisation gate.[^3]
```

> Two systems will often give two utilisation numbers, because one counts leave and internal work and the other doesn't. Agree the definition before the reports exist.

## What a current-state map usually misses

```checks
Work that started before approval :: Someone is already spending time on it under an old project code. The approval step on the map comes after the first cost.
The project manager's own tracker :: The real schedule and forecast live in a file on their drive. The system gets a monthly summary, typed in.
Timesheet correction :: Hours land on the wrong task and are journalled later by finance. The fix is a process with an owner, and it is rarely drawn.
Site-agreed variations :: The work is agreed verbally and the paperwork follows weeks later. Cost arrives with no budget and no claim.
Projects that never close :: Codes stay open so late cost has somewhere to go. New cost then lands on finished work.
Shared staff outside the project system :: Operations people give a day a week and nobody books it. Cost and capacity are both understated.
```

## What you need in place

- **Portfolio criteria**: Explicit, so funding decisions are comparable.
- **Resource capacity as data**: Including leave and non-project commitments.
- **Timesheet discipline**: Late timesheets make cost control retrospective.
- **Cost breakdown aligned to finance**: Or project cost and ledger cost never agree.
- **Revenue recognition rules**: Configured to the accounting policy, especially for fixed-price work. AASB 15 looks at whether control passes over time or at a point in time.[^4]

## Questions to ask

```qa
Capacity :: Does resourcing account for leave and business-as-usual? :: Plans built on gross availability slip. Start from net hours, as [resource planning](/guides/resource-planning) describes.
Utilisation :: How is it defined, and does everyone use the same definition? :: Expect divergence; resolve it before reporting.
WIP :: How does work in progress reach the ledger? :: Trace one project from timesheet to balance sheet and count the manual steps.
Baselines :: Are baselines held, or overwritten by replanning? :: Without a held baseline, variance is unmeasurable.
Closure :: Who owns the benefit after the project closes? :: Name them at approval, not at closure.
```

## Scope lines this usually becomes

```scope
Project type sets whether cost is expensed, capitalised or billed, with no manual journal :: configure :: Agree the types with finance before the first project is created.
Time, supplier invoices, stock issues and expenses all post to the project task :: standard :: Check plant and equipment hours too. They are often left out.
Actual plus committed cost shows against budget on one screen :: standard :: Ask how soon a new purchase order appears.
An approved change updates budget, schedule and customer contract value together :: configure :: Many products update the budget only. See the full path in a demo.
The original baseline stays readable after every re-plan :: validate :: Some tools hold one live plan. Ask to see baseline one beside baseline three.
A project cannot close with open commitments, unbilled work or uncapitalised cost :: configure :: Decide who can override it.
Project managers update forecast and progress in the system that produces the report :: validate :: If they keep a second file, this line has failed whatever the software does.
```

## Metrics and KPIs to track

```metrics
Schedule variance :: Against the held baseline.
Cost variance :: Actual against budget, with estimate at completion.
Resource utilisation :: Billable and total, by team.
Work in progress :: Value unbilled, and its age.
Benefit realisation :: Against the approved case.
```

## Sources

```sources
Published standards of ISO/TC 258 :: ISO/TC 258 :: https://committee.iso.org/sites/tc258/home/projects/published/Published_projects.html :: Separate guidance for project and portfolio management
Project management and accounting overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/project-operations/prod-pma/overview-project-management-accounting :: How project type drives expensing, capitalisation and invoicing
RMG 106 Guidance on the Assurance Reviews Process :: Department of Finance :: https://www.finance.gov.au/governance-and-risk/assurance-reviews-and-risk-assessment/rmg-106-guidance-assurance-reviews-process :: Benefits checked at Gateway reviews from business need to realisation
AASB 15, recognition paragraphs :: AASB :: https://standards.aasb.gov.au/node/4000 :: Over-time and point-in-time recognition
```
