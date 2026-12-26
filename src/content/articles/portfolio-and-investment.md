---
slug: portfolio-and-investment
source: authored
checked: 2026-12-25
intro: >-
  Portfolio and investment planning decides which work gets money and people, in what order, and when to stop it.
  It goes wrong when the list is approved once a year and nobody can say what was turned down to make room.
---

## Why it matters

- **Money**: Every approved project spends funds another one wanted. The comparison should be visible.
- **Capacity**: Funding is easier to find than the six people every project needs.
- **Stopping**: A portfolio with no way to pause or end work fills up with projects that nobody would approve today.
- **Assets**: Renewal, growth and compliance work compete for the same capital. For asset work, ISO 55001:2024 asks for a decision-making framework with defined criteria.[^4]
- **Accountability**: Benefits get promised at approval. Someone has to be asked about them later.

ISO 21504 gives guidance on the principles of project and programme portfolio management for any type or size of organisation. Financial portfolio management is outside it.[^1]

## The basic portfolio and investment workflow

The path runs from an idea to a funded project and back again, because the portfolio is reviewed long after the first approval.

```steps
Idea intake :: Every request enters one register with a sponsor, a problem, a rough cost and a needed-by date.
  - Compliance and end-of-life work enters here too. "Mandatory" is a claim to be checked.
Screening :: A small group rejects, parks or sends ideas forward against a few published tests.
Business case :: Options, cost, benefits, risk and delivery capacity are set out in proportion to the size of the request.
  - One option is doing nothing, with its consequence stated.
  - Whole-of-life cost includes running the thing after the project ends.
Scoring and prioritisation :: Cases are ranked on common criteria by people who don't sponsor them.
  - Scores inform the ranking. The final order is a decision, recorded with its reasons.
Funding envelopes :: The ranked list is cut to fit the money and the people, by year and by category.
  - Capital, operating and grant money have different rules and often different approvers.
Capital plan approval :: The multi-year plan is approved, with year one released and later years indicative.
Stage gates :: Each project draws down funding in steps and can be stopped at any of them.
  - Commonwealth Gateway reviews run from business need (gate 0) to benefits realisation (gate 5).[^2]
Portfolio reporting :: Cost, time, risk, capacity and benefits are reported on the same basis across all projects.
Change and re-prioritisation :: New demand, overruns and savings go back through the same ranking on a set cycle.
Benefits hand-off :: A named operational owner takes the measures, the baseline and the review dates at closure. ISO published guidance in 2026 on evaluating projects and programmes after they finish, ISO 21513.[^3]
```

## What a current-state map usually misses

```checks
Work that skipped the queue :: An executive's project is already running with no case. Count them, because they use the same people and money.
The pre-meeting :: Priorities are settled between two directors before the committee sits. If the map shows only the committee, it shows the ceremony.
The carry-over :: Unspent money from last year is rolled forward and quietly funds something else. Find who approves that and where it is recorded.
Two lists :: Finance holds the capital budget and the project office holds the project list. Match them. Lines on one and missing from the other are your findings.
Operating cost after go-live :: The case funds the build. Licences, support and staff turn up in next year's operating budget as a surprise.
Small works :: Hundreds of jobs under the approval limit are bundled into a programme line. Nobody ranks them, and together they can outweigh the big projects.
```

## How a business implements it

### For small businesses

- **One page per idea**: Problem, cost, benefit, owner and what happens if you wait.
- **Rank by hand**: A short list and an honest conversation beat a scoring model.
- **Cap the number running**: Set how many projects can be active at once and hold to it.

### For medium-sized enterprises

- **One register, two audiences**: Finance and the [project office](/guides/pmo) work from the same project identifiers.
- **Quarterly re-ranking**: Annual budgets are too slow for work that changes monthly.
- **Capacity beside cost**: Put [resource planning](/guides/resource-planning) figures in the approval pack.

### For large enterprises

- **Envelopes by category**: Renewal, growth, compliance and technology compete within their own money first.
- **Tiered governance**: Small cases get a light path with real limits, so the committee sees only what needs it. Tie it to [governance](/guides/governance).

> A scoring model does not make the decision. Sponsors learn the weights within a cycle and write to them. Keep the criteria few, have someone independent score them, and publish what was declined.

## What solutions are out there?

The market splits into portfolio modules beside an ERP, stand-alone portfolio suites, and investment planning tools built for physical assets.

- **SAP Portfolio and Project Management for SAP S/4HANA**: Portfolio buckets, scoring models and decision points linked to SAP projects.
- **Planview Portfolios**: Demand, funding, capacity and scenario planning across business and technology work. Formerly Planview Enterprise One.
- **Clarity (Broadcom)**: Digital and strategic portfolio management.
- **IFS Copperleaf**: Asset investment planning, with capital plans, scenarios and a value framework for infrastructure decisions.
- **Dynamics 365 Project Operations**: Project budgets, cost control and investment projects once work is approved. Check separately how you would rank demand.

If your register or schedules sat in Microsoft Project Online, that service had a retirement date of 30 September 2026.[^5] Confirm where the history went before you map the current state.

The choice turns on what you are ranking. Technology projects, capital renewals and grants need different criteria, and few tools suit all three.

## Configuring the solution

Answer these before choosing a product. Most are policy.

```qa
Define what counts :: Which work must come through this process: capital, technology, change, maintenance renewals? :: Set the boundary by value and type. Write down what is exempt and who checks.
Set the categories :: How is the money split, and can it move between buckets? :: Match the categories to the way funds are approved in [budgeting and forecasting](/guides/budgeting-and-forecasting).
Design the intake form :: What is the least you need to say yes to a next look? :: Keep it under ten fields. Ask for the full case only after screening.
Choose the criteria :: Which four to six tests would change the order? :: Cover strategic fit, value, risk of not acting, deliverability and obligation. Weight them once a year, before cases arrive.
Set gates and release rules :: What evidence releases the next stage of funding? :: Define evidence per gate and link the approval to budget release, so money cannot move first.
Agree the link to projects :: What happens in the ERP when a case is approved? :: Create the project, budget and [cost structure](/guides/project-costing) from the approved record. Avoid keying it again.
Set the review cycle :: How often is the ranking reopened, and what triggers it early? :: Fix a cycle and a trigger, such as a forecast breach or a new legal duty.
Define benefits data :: Who measures each benefit, from what source, starting when? :: Record owner, baseline and review dates in the case, then carry them to [benefits realisation](/guides/benefits-realisation).
Load the opening position :: Which current projects would not pass today? :: Run everything in flight through the same criteria before launch. Expect to stop some.
```

## Scope lines this usually becomes

```scope
Every request is held in one register with a sponsor, category and status :: standard :: Check that declined requests stay searchable.
Requests are scored on weighted criteria and the scores keep their history :: configure :: Ask to see last year's weights beside this year's.
The ranked list can be cut to a funding limit and a capacity limit together :: validate :: Cost limits are common. Role capacity is harder and needs good demand data.
Two or more funding scenarios can be saved and compared side by side :: gap :: Usually a portfolio or asset investment product beside the ERP.
Funding is released by gate, and spend beyond the released amount is blocked :: configure :: Needs budget control at project stage level.
An approved case creates the project, budget and owner without re-keying :: configure :: An integration if the portfolio tool is separate.
The multi-year capital plan reconciles to the approved budget by category :: validate :: Depends on one set of categories and project identifiers.
Each benefit has an owner, baseline and review date that survives project closure :: gap :: Many products stop at closure. A register and a person may be enough.
```

## Metrics and KPIs to track

```metrics
Intake to decision time :: Days from a request entering the register to a yes, no or not yet.
Share of spend approved through the process :: Project spend with an approved case divided by all project spend.
Capital plan delivery :: Actual capital spend divided by the plan approved at the start of the year, by category.
Carry-over :: Budget moved to the next year as a share of the approved plan.
Projects stopped or paused :: Count and value per year, with the stage they had reached.
Scarce role demand :: Booked and proposed days for each limiting role divided by days available.
Benefits reviewed on time :: Reviews held by their due date divided by reviews due.
```

## Australian specifics

- **Commonwealth entities**: Gateway applies to proposals that need government approval, are assessed as high risk and exceed set cost values. The Department of Finance publishes the current values and the gate-by-gate guidance.[^2] If you answer to a state treasury, check its assurance rules before you design gates.

## Sources

```sources
ISO 21504:2022 Guidance on portfolio management :: ISO :: https://www.iso.org/standard/82867.html :: Scope of the portfolio management guidance
RMG 106 Guidance on the Assurance Reviews Process :: Department of Finance :: https://www.finance.gov.au/governance-and-risk/assurance-reviews-and-risk-assessment/rmg-106-guidance-assurance-reviews-process :: Gateway stages and when Gateway applies
Published standards of ISO/TC 258 :: ISO/TC 258 :: https://committee.iso.org/sites/tc258/home/projects/published/Published_projects.html :: ISO 21513:2026 on evaluating work after it finishes
ISO 55001:2024 updated guidance on requirements :: ISO/TC 251 :: https://committee.iso.org/files/live/sites/tc251/files/guidance/ISO%20TC251%20ISO55001%20Rev3.pdf :: Decision-making framework and criteria for asset investment
Microsoft Project Online is retiring :: Microsoft Community Hub :: https://techcommunity.microsoft.com/blog/plannerblog/microsoft-project-online-is-retiring-what-you-need-to-know/4450558 :: The 30 September 2026 retirement date
```
