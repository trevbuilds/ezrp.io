---
slug: project-planning
source: authored
checked: 2026-12-25
intro: >-
  Project planning is structuring a project so it can be delivered, costed and reported against.
  The structure decided here is the one every downstream report has to live with, which is why it is a joint decision rather than a delivery preference.
---

## Why it matters

A schedule is the visible output. The work breakdown structure is the consequential one: it determines what cost can be attributed to, what can be reported, and whether the project's financial position can be produced at all. The ISO guidance on work breakdown structures, ISO 21511, was reissued in December 2026, so check any project method that still cites the 2018 edition.[^1]

- **It is the reporting spine**: Cost, commitment and progress all attach to the breakdown. A structure that suits delivery but not finance produces a mapping layer, and the mapping layer becomes a spreadsheet.
- **Gates only work against a baseline**: Without one that changes formally, variance reporting is a comparison against the current opinion.
- **Progress has to be measurable**: Percent complete that is self-reported effort can sit at ninety for months.

## The workflow

```steps
Initiation :: Scope, objectives and success measures defined, with the funding source and approval path named.
Work breakdown :: Decomposed to the level work is assigned and cost is captured — and to the level external reporting needs.
  - Cost and effort sit on the lowest-level tasks and roll up. Summary tasks in many tools can't hold their own.[^2]
  - Check the lowest level is one people will book time to. Too fine and they pick the first line.
Scheduling :: Sequenced with real dependencies, resource-loaded against actual availability from [resource planning](/guides/resource-planning).
Baseline :: Scope, schedule and budget frozen, with a change route for anything after.
  - Contingency is a separate line with a named owner and a drawdown rule.
Gate approval :: Approved to proceed against criteria set in advance. For high-risk Commonwealth proposals above set values, independent Gateway reviews sit at these points.[^3]
Progress measurement :: Physical progress measured against the baseline, not estimated against the remaining effort. Earned value is the formal method, and its ISO standard, ISO 21508, had a second edition in 2026.[^4]
Re-plan :: Forecast dates and cost updated each period beside the baseline. The baseline itself moves only through approved change.
```

> Design the breakdown against both audiences at once. Delivery wants it by project and phase; finance and the funder want it by asset class, service or category. One structure has to carry both, and retrofitting the second is where the manual reporting comes from.

## What a current-state map usually misses

```checks
The schedule that isn't in the system :: The working schedule is a desktop file and the ERP holds three milestones. The map needs both, and the step that copies between them.
The mapping table :: Someone keeps a sheet that turns project codes into funder or asset categories. It is the real breakdown, and one person maintains it.
Informal re-baselining :: Dates are edited to match reality and the old ones vanish. Ask to see the first approved dates for a current project.
Contingency held out of sight :: Managers pad tasks because declared contingency gets cut. The budget is then wrong at a level no report shows.
Approval outside the meeting :: The gate paper is agreed by email before the committee sits. The map shows the meeting and misses the decision.
Reused templates :: Every new project copies an old one, including closed cost codes and last year's rates. Find who maintains the template.
```

## What you need in place

- **A breakdown that serves finance and delivery**: Agreed jointly, tested against the actual external reporting categories.
- **A baseline that only changes formally**: Otherwise there is nothing to measure against.
- **Gate criteria set in advance**: With a real option to not proceed.
- **Physical progress measures**: Milestones or quantities, not effort consumed.
- **Alignment to the chart of accounts**: The project structure has to fit the [ledger](/guides/general-ledger) it posts into.
- **Dependency mapping across projects**: Portfolio-level constraints are invisible inside a single plan.

## Questions to ask

```qa
Two audiences :: Does the breakdown produce the external report natively? :: Build last quarter's funder or board report from the proposed structure. Every manual step you need is a design fault.
Baseline :: What is the baseline, and when did it last formally change? :: Informal drift makes variance meaningless.
Progress :: How is percent complete determined? :: Some tools default to effort booked divided by effort planned. That measures hours, so set a physical measure where you can.[^2]
Gates :: Has a gate ever stopped a project here? :: If not, the gate is a reporting event.
Ledger fit :: Does the structure fit the chart of accounts? :: Establish this before design, not during build.
Resources :: Is the schedule loaded against real availability? :: A plan resourced on notional capacity is a forecast of slippage.
```

## Scope lines this usually becomes

```scope
Budget, commitment, actual and forecast all attach to the same breakdown element :: standard :: Check the level at which each one can be held.
The breakdown rolls up to delivery and external reporting categories without re-keying :: configure :: Needs attributes on each element. Test with a real external report.
An approved baseline is locked and later baselines are kept beside it :: validate :: Not every ERP work breakdown versions its baseline. Ask to see it.
A project cannot move to the next stage without its gate approval recorded :: configure :: Agree what stays open while approval is pending.
Progress is entered as quantities or milestones and separate from hours booked :: configure :: Earned value depends on this and is often switched off without it.
Dependencies between projects show in one schedule and flag when a date slips :: gap :: Usually a dedicated scheduling or portfolio tool with an integration.
New projects start from a controlled template with current codes and rates :: standard :: Name the template owner.
```

## Metrics and KPIs to track

```metrics
Schedule performance :: Milestones met on the baseline date, and cumulative slip.
Baseline changes :: Formal changes per period, with cause.
Progress measurement basis :: Share of projects measured on physical progress.
Gate outcomes :: Proceed, conditional and deferred, as a distribution.
Planning accuracy :: Estimate at initiation against final outcome, trended. Feed it back to [project costing](/guides/project-costing).
```

## Sources

```sources
ISO 21511:2026 Work breakdown structures :: ISO :: https://www.iso.org/standard/87898.html :: The current edition, published December 2026, replacing the 2018 edition
Work breakdown structures overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/project-operations/prod-pma/work-breakdown-structures :: Roll-up from lowest-level tasks and effort-based percent complete
RMG 106 Guidance on the Assurance Reviews Process :: Department of Finance :: https://www.finance.gov.au/governance-and-risk/assurance-reviews-and-risk-assessment/rmg-106-guidance-assurance-reviews-process :: Independent Gateway reviews at set points
Published standards of ISO/TC 258 :: ISO/TC 258 :: https://committee.iso.org/sites/tc258/home/projects/published/Published_projects.html :: ISO 21508:2026 on earned value management
```
