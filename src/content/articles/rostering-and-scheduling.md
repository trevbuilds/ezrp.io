---
slug: rostering-and-scheduling
source: authored
checked: 2026-12-25
intro: >-
  Rostering decides who works when, and in doing so decides most of what payroll will cost before a single hour is worked.
  In award-covered and shift-based organisations, few other systems have as direct an effect on cost and on people's lives.
---

## Why it matters

A roster is a cost commitment. Penalty rates, overtime and allowances are largely determined at the point the roster is published, not at the point pay is calculated. See [award interpretation](/guides/award-interpretation).

- **It sets cost in advance**: A shift pattern that crosses a penalty boundary costs more, and the roster is where that choice is made.
- **It carries obligations**: Minimum breaks, maximum consecutive shifts, notice of change and fatigue rules are roster constraints, not payroll ones.
- **It affects people directly**: A late change moves someone's childcare, second job and sleep.

## The workflow

```steps
Demand forecast :: Required coverage is estimated by time, place and skill.
Availability and constraints :: Employee availability, [approved leave](/guides/leave-management), qualifications, fatigue rules and instrument limits are gathered.
Roster construction :: Shifts are assigned against demand, cost and constraint.
Publication :: The roster is issued with the notice the instrument requires.
Variation :: Changes are handled with the right notice and approval, and recorded.
  - Swaps between employees are checked for skill, fatigue and cost before approval.
  - Unplanned absence is filled in a set order: own staff, casuals, then agency.
Actual against roster :: [Worked time](/guides/time-and-attendance) is compared with the roster, and the variance explained.
```

> The variance between rostered and actual is where cost leaks. If nobody reviews it weekly, the roster stops being a control and becomes a suggestion.

## What a current-state map usually misses

```checks
The draft roster in a spreadsheet :: Built offline and typed in later. The rule checks run after the decisions have been made, so breaches are waved through.
Shift swaps arranged by text :: Agreed between employees and told to the supervisor afterwards. The wrong person is paid, and fatigue limits are never checked.
How a sick call gets filled at 5 am :: One person with a phone list. Ask what order they ring in, because that order decides cost and fairness.
Agency and labour hire shifts :: Filled outside the roster and seen again on an invoice. Coverage looks short on paper and the cost is late.
Work for another site or a second job :: Hours in one system are invisible to the other. Rest breaks look fine in both.
The informal arrangement :: School-hours starts and fixed days off that live in the roster writer's head. They vanish with the first automated roster.
```

## What you need in place

- **Skills and qualifications**: Held as data, including expiry — an expired ticket should block an assignment. See [workforce compliance](/guides/compliance).
- **Fatigue and instrument rules**: Encoded as constraints, not left to the roster writer's memory.
- **Cost visibility at build time**: The roster writer sees the cost of a pattern before publishing it.
- **Notice rules**: Publication and change notice per the instrument.
- **Integration with time capture**: So actual against rostered is measurable rather than anecdotal.

## Questions to ask

```qa
Cost visibility :: Does the person building the roster see what it will cost? :: If not, cost control happens after the money is committed.
Constraints :: Are fatigue and break rules enforced by the system or by the roster writer? :: Memory is not a control.
Qualifications :: Can someone be rostered to a task they are not qualified for? :: Test it with an expired ticket. The system should refuse, and an override should leave a name and a reason.
Notice :: What notice does the instrument require, and does the system enforce it? :: Look up the notice and what a late change costs under each instrument you use, then test one late change.
Variance :: Who reviews rostered against actual, and how often? :: Weekly, or the roster is decorative.
```

## Scope lines this usually becomes

```scope
The roster shows its cost, including penalties and overtime, before publishing :: validate :: The estimate must use the same rules as payroll. Compare the two.
Rest breaks and maximum hours block a shift, including swaps :: configure :: Rules come from the award, agreement and fatigue policy. Collect them first.
Expired qualifications prevent assignment to work that needs them :: configure :: Relies on clean expiry data from HR or learning.
Employees receive published rosters and changes, with the time each was sent :: standard :: The time sent is your evidence of notice.
Changes inside the notice period are flagged and priced :: configure :: Notice rules differ by award. Some agreements add more.
Open shifts are offered in an agreed order to qualified people :: configure :: Write the order down and have it agreed first.
Agency shifts sit on the roster and match to the supplier invoice :: gap :: Usually needs a labour hire portal or an interface to payables.
Rostered hours across all sites count towards one person's limits :: validate :: Fails where sites run separate systems or legal entities.
```

## Metrics and KPIs to track

```metrics
Rostered against actual hours :: Variance by area, with reasons.
Overtime share :: Hours paid at overtime rates as a share of total.
Roster change rate :: Changes after publication, and how many were short notice.
Unfilled shifts :: Coverage gaps, and how they were resolved.
Qualification breaches :: Assignments blocked or overridden.
```

## Australian specifics

These points apply in Australia only.

- **Contact outside hours**: Employees can refuse to answer a call or message outside working hours unless the refusal is unreasonable. The reason for contact, how disruptive it is, and any extra pay for being available all count.[^1] A shift offer sent at night needs a design decision: who gets it, how, and whether silence is treated as a no.
- **Roster design is a safety control**: Under the model WHS laws, employers must consider how long, how often and how severely people are exposed to psychosocial hazards, along with how work is designed. They must consult workers who are likely to be affected.[^2] Keep a record that the roster pattern was assessed and discussed.
- **Fatigue limits**: Safe Work Australia suggests limiting successive night shifts, ideally to no more than three or four, and keeping safety-critical work away from 2 am to 6 am and 2 pm to 4 pm. It also advises trialling a new roster and asking for feedback.[^3] Turn each limit you adopt into a rule the system can check.
- **Rostered hours can set pay**: A casual who takes paid family and domestic violence leave is paid at their full rate for the hours they were rostered to work.[^4] The published roster has to be kept after the shift is removed from it.

## Sources

```sources
Right to disconnect :: Fair Work Ombudsman :: https://www.fairwork.gov.au/employment-conditions/hours-of-work-breaks-and-rosters/right-to-disconnect :: Out-of-hours contact about shifts, and the factors that make refusal unreasonable
PCBU duties: mental health :: Safe Work Australia :: https://www.safeworkaustralia.gov.au/safety-topic/managing-health-and-safety/mental-health/whs-duties/pcbu-duties :: Factors to consider when controlling psychosocial risk, and consultation
Fatigue: Managing risks :: Safe Work Australia :: https://www.safeworkaustralia.gov.au/safety-topic/hazards/fatigue/managing-risks :: Limits on successive night shifts and timing of safety-critical work
Family and domestic violence leave fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/minimum-workplace-entitlements/family-and-domestic-violence-leave :: Casuals paid for the hours they were rostered to work
```
