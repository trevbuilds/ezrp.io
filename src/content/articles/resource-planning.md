---
slug: resource-planning
source: authored
checked: 2026-12-25
intro: >-
  Resource planning is matching the people and plant a portfolio needs against what it actually has.
  A portfolio can be fully funded and still stall on a handful of people everything depends on.
---

## Why it matters

Projects are approved individually and resourced from a common pool. Without a view across the portfolio, the same specialist is committed to four projects and the fourth one finds out last.

- **Capacity is the real constraint**: Approving work the organisation cannot staff produces delay, not delivery.
- **Key people are single points of failure**: The scarce skills are usually known informally and never modelled.
- **Utilisation cuts both ways**: Too low is waste; consistently too high means no capacity to absorb anything, including the change programme. It also has a legal edge: employees generally can't be required to work more than 38 hours a week plus reasonable additional hours.[^1]

## The workflow

```steps
Demand forecast :: What the approved and pipeline portfolio will need, by role and by period.
  - Weight pipeline work by likelihood and keep it separate from approved work.
  - Include plant and equipment where a crane or a crew truck is the constraint.
Capacity assessment :: What exists — accounting for leave, part-time arrangements and business-as-usual load.
  - Start from the work calendar, take off leave and public holidays, then take off the day job.[^1]
  - Leave comes from [leave management](/guides/leave-management), not from what people remember to tell a planner.
Assignment :: Named people to named work, with the conflicts made visible rather than discovered.
  - Request, tentative booking and confirmed booking are three states. Say who can move work between them.
  - Check licences, tickets and site inductions before confirming.
Conflict resolution :: Two projects want one person. A named role decides against the portfolio order, and the loser's dates move the same day.
Utilisation tracking :: Actual against planned, by role and by person, from [approved time](/guides/time-and-attendance).
Reforecast :: Revisited as projects move, because they always move. Gaps that won't close go to hiring, contractors or a later start.
```

> Include business-as-usual load in capacity. A model that treats everyone as fully available to projects will always say there is room, and the people it commits are the ones already doing another job.

## What a current-state map usually misses

```checks
The phone call :: Real allocation happens between two managers who trust each other. The system is updated afterwards, or not.
The operations roster :: Field and shift staff are planned in another tool. Projects book them without seeing the roster.
Contractors and labour hire :: They fill the gaps, yet sit in procurement and never in the capacity view. Their end dates are known only to the buyer.
Leave approved elsewhere :: Leave is approved in HR and reaches the project plan when the person doesn't turn up.
Generic names in the plan :: "Engineer 2" is booked for months with nobody behind it. Count how many bookings have no person.
The person who really decides :: One coordinator settles clashes from a private spreadsheet. Lose them and the process goes too.
```

## What you need in place

- **A role and rate model**: Consistent enough to plan and cost with.
- **Real capacity, not headcount**: Net of leave, part-time arrangements and operational duties.
- **Visibility across the portfolio**: One view, or each project optimises for itself. Priority order comes from the [portfolio](/guides/portfolio-and-investment).
- **Timesheet discipline**: Actuals are how the model gets corrected.
- **Named scarce skills**: Identified deliberately, with a succession or sourcing position.
- **A reforecast cadence**: Monthly is usually enough; never is common.

## Questions to ask

```qa
Constraint :: Which roles is the portfolio actually constrained by? :: Name them, person by person. List what each is booked on for the next quarter.
BAU load :: Does the capacity model include the day job? :: If not, the model will overcommit every time.
Conflicts :: How are competing claims on one person resolved? :: By policy, or by whoever escalates loudest.
Actuals :: Do we know where time actually went? :: Without it the plan cannot be corrected, only repeated.
Utilisation :: What target, and what does exceeding it mean? :: Write the formula down first. One vendor's is approved chargeable hours divided by work hours less time out of office and non-working days, and another tool may count it differently.[^2]
Change capacity :: Who is also committed to the change programme? :: Usually the same people, and usually uncounted.
```

## Scope lines this usually becomes

```scope
Demand by role from approved and pipeline work shows against net capacity by month :: configure :: Needs a role list shared by HR and projects.
Approved leave and public holidays reduce a person's capacity without re-entry :: configure :: An integration if HR and projects are on separate platforms.
Bookings move from requested to tentative to confirmed with a named approver :: configure :: Check whether a tentative booking uses up capacity in reports.
Over-booked people are flagged across all projects at the time of booking :: standard :: Only works if everyone books in the same tool.
A person cannot be confirmed without the licence or ticket the task needs :: validate :: Depends on where competencies are held and how current they are.
Contractors and plant appear in the same capacity view as employees :: configure :: Agree who creates and ends the contractor record.
Utilisation uses one published formula and target per role :: standard :: Settle the formula before the reports are built.
```

## Metrics and KPIs to track

```metrics
Utilisation :: Actual against planned, by role.
Demand against capacity :: By role and period, showing the gap ahead.
Overallocation :: People committed beyond available capacity.
Key person concentration :: Projects dependent on a single named individual.
Forecast accuracy :: Planned resource need against actual consumption.
Unfilled bookings :: Confirmed work with a role and no named person, by weeks to start.
```

## Sources

```sources
Introduction to the National Employment Standards :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/minimum-workplace-entitlements/introduction-to-the-national-employment-standards :: Maximum weekly hours, leave and public holidays that set real capacity
Resource utilization overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/project-operations/resource-management/resource-utilization-overview :: A worked utilisation and capacity formula, and targets by role
```
