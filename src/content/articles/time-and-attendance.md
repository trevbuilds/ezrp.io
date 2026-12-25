---
slug: time-and-attendance
source: authored
checked: 2026-12-25
intro: >-
  Time and attendance is the bridge between what people actually did and what the organisation pays and books for it.
  In award-driven environments, errors made here become payroll errors and underpayment exposure.
---

## Why it matters

- **Pay accuracy**: Payroll pays what time capture sends it. A wrong hour here is a wrong payslip later.
- **Compliance**: Award and agreement conditions are applied here, at shift level, thousands of times a period.
- **Cost control**: Overtime, penalties and agency use are visible before they are paid, not after.
- **Coverage and safety**: Fatigue rules, minimum breaks and skill coverage are enforceable only if time is captured.
- **Costing**: Worked time is how labour reaches projects, work orders and assets.
- **Evidence**: A defensible record of hours worked is the first thing asked for in a dispute.

## The basic time and attendance workflow

The chain runs from planned demand to payable hours. Each hand-off is a place where accuracy is either preserved or lost.

```steps
Roster built and published :: Shifts are planned against demand, availability, skills and rule constraints, then published to employees. See [rostering](/guides/rostering-and-scheduling).
Time captured :: Actual attendance is recorded at the point of work rather than reconstructed later.
  - Clock, kiosk or biometric terminal on site.
  - Mobile capture, often with geofencing, for field work.
  - Timesheet entry for salaried and project-based populations.
Exceptions raised :: Missed punches, unplanned absence, early and late starts and unapproved overtime are flagged automatically.
Correction :: The employee or manager resolves exceptions against the roster and the actual event.
Manager approval :: The person accountable for the cost approves the time before it becomes payable.
Award interpretation :: Approved raw time is converted into payable hours under the applicable rule set. See [award interpretation](/guides/award-interpretation).
  - Ordinary hours separated from overtime.
  - Penalties applied by day, time of day and shift pattern.
  - Allowances, higher duties and on-call applied.
Leave reconciled :: Absence is matched to [approved leave](/guides/leave-management) and offset against balances.
Payroll export :: Payable hours are transferred to [payroll](/guides/payroll) before the input cut-off, with a reconciliation of what was sent.
Cost allocation and reporting :: Hours and cost are allocated to cost centres, [projects](/guides/project-costing) or work orders and reported.
```

## What a current-state map usually misses

```checks
The timesheet someone fills in for the crew :: A supervisor enters hours from memory or from the roster. The record shows planned time and calls it worked time.
Time approved by default at cut-off :: Unapproved shifts are pushed through so people get paid. If it is not on the map, nobody owns the correction the week after.
Rounding and auto-deducted breaks :: Set years ago in the clock. Someone who works through a break is underpaid every time, and no one sees the rule.
Call-outs, on-call and work done from home at night :: Texted to a manager and paid as a note. Hours are missing from fatigue checks and from the record.
The second timesheet for costing :: Project or work order hours kept apart from payroll hours. The two never agree, and month end is spent explaining why.
Changes made after approval :: Edits by an administrator with no reason recorded. They are hard to defend in a dispute.
```

## How a business implements it

### For small businesses

- **Simple capture**: Use a mobile or kiosk app that feeds payroll directly rather than paper timesheets.
- **One rule set**: Configure the single applicable award properly before adding anything else.
- **Approve weekly**: Keep approval close to the work so memory is still reliable.

### For medium-sized enterprises

- **Rostering and time together**: Plan and capture in the same system so variance to roster is visible.
- **Exception-based management**: Only differences should reach a manager's queue.
- **Interface to payroll**: Automate the export and reconcile it every cycle.

### For large enterprises

- **Multiple instruments**: Support several awards, agreements and local policies with versioned effective dates.
- **Fatigue and safety rules**: Enforce break, rest and maximum-hours constraints at roster and approval time.
- **Costing integration**: Allocate time to projects, work orders and assets, not just cost centres.
- **Assurance**: Re-test interpretation against real historical shifts whenever rules change.

> Treat interpretation as a controlled asset. Rules are configuration that determines legal payment outcomes, so they need version control, a named owner and regression tests against known shift patterns — the same discipline as any other financial calculation.

## What solutions are out there?

Solutions range from lightweight capture apps to full workforce management platforms that roster, interpret and cost.

- **UKG Pro Workforce Management**: Scheduling and time and attendance for large workforces. Formerly UKG Dimensions.
- **Humanforce**: Rostering, time capture and modern award interpretation for frontline and flexible teams.
- **Deputy**: Rostering, mobile time capture and timesheets, with modern award calculations.
- **Tanda**: Time clock, rostering and maintained award templates for hourly employees in Australia.
- **WorkForce Software**: Time, scheduling and absence for large employers. Owned by ADP since October 2024.
- **Oracle Time and Labor**: Time reporting and approval inside Oracle Fusion Cloud HR, sending time to payroll and project costing.
- **SAP SuccessFactors Time Tracking**: Time and attendance recording that integrates with SAP payroll.
- **Dayforce**: Time and pay calculated continuously on one record.

Selection depends on how complex the rules are, whether the workforce is shift-based, and what the payroll engine can already consume.

## Configuring the solution

Each step has questions to answer and a rough plan that follows from the answers.

```qa
Confirm the population and capture method :: Who must capture time, and where are they physically when they work? :: Segment the workforce by work location and employment type, and choose a capture method per segment rather than one for all.
Define the rule set :: Which awards, agreements and policies apply, and who owns each interpretation? :: Document every rule with a worked example and a named owner, and version each rule set by effective date.
Design rosters against demand :: What drives demand, and what constrains who can fill a shift? :: Model demand drivers, then configure skill, availability, fatigue and cost constraints into the roster build.
Set exception tolerances :: What variance is acceptable without a manager decision? :: Configure rounding and grace tolerances explicitly, and confirm they are lawful under the applicable instrument.
Design approval :: Who approves time, and what happens when they do not? :: Route approval to the cost owner, with escalation and a defined default that never silently pays unapproved hours.
Configure interpretation :: How are ordinary hours, overtime, penalties and allowances derived? :: Build and test the rule engine against real historical shifts, including edge cases like shift crossing midnight and public holidays.
Handle the leave interaction :: How does absence interact with rostered hours and accrual? :: Define how each leave type consumes rostered time and accrues, and test part-day and part-time cases.
Map cost allocation :: Where must hours land beyond the cost centre? :: Configure allocation to projects, work orders or assets and confirm the receiving system can accept it.
Integrate with payroll and HR :: What is the interface contract and the cut-off? :: Define the export format, timing, reconciliation report and reprocessing path for late or corrected time.
Test with real pay scenarios :: Have the hardest shift patterns been tested end to end into a payslip? :: Build a scenario library from actual rosters and verify the payslip outcome, not just the interpreted hours.
Monitor and optimise :: Which exceptions recur, and why? :: Report exceptions by cause and site each period, and fix the roster, the rule or the behaviour that generates them.
```

## Scope lines this usually becomes

```scope
Every edit to a recorded time keeps the original, editor and reason :: standard :: Check that administrators cannot bypass it.
Unapproved time is escalated before cut-off and never paid silently :: configure :: Agree the fallback in writing. People still need to be paid.
Rounding and break rules are set per award and can be audited :: configure :: Confirm each rule is lawful under the instrument first.
Call-outs are recorded from a phone at the time they happen :: configure :: Test it with no signal.
Changed time after pay closes produces a costed adjustment in the next run :: configure :: Test it across a rate change and a public holiday.
One entry feeds both pay and project or work order cost :: validate :: Depends on whether one screen can serve both. See it with real codes.
Hours sent to payroll are reconciled to hours approved, every run :: configure :: Ask for the report by name in the demonstration.
Award rules can be re-run over past shifts to test a change :: validate :: Few buyers ask. Request it with your own shift data.
```

## Metrics and KPIs to track

```metrics
Timesheet on-time rate :: Time submitted and approved before the payroll cut-off.
Exception rate :: Shifts requiring manual intervention before they can be paid.
Manual edit rate :: Captured records changed after the fact, by reason.
Interpretation defect rate :: Shifts paid incorrectly under the applicable rule set.
Approval cycle time :: Shift end to manager approval.
Roster-to-actual variance :: Hours worked against hours rostered.
Overtime ratio :: Overtime hours as a share of ordinary hours.
Unplanned absence rate :: Rostered shifts lost to unplanned absence.
Agency and backfill cost :: Cost of covering unfilled shifts.
```

## Australian specifics

These points apply in Australia only.

- **Whose hours must be recorded**: Hours worked are recorded for casuals and irregular part-timers paid by time. For other employees, record overtime hours or their start and finish times where a penalty rate or loading applies. Some awards ask for more where wages are annualised.[^1] Capture actual start and finish times for everyone who can earn overtime, including salaried people under an award.
- **What poor records cost**: Records are kept for seven years. Where they are missing and there is no reasonable excuse, a court can require the employer to disprove the wage claim.[^1]
- **Family and domestic violence leave**: It must not be named on the payslip. It is usually shown as ordinary hours, or as another leave type if the employee asks.[^2] Give it a pay code that prints as something else, and check every report that lists codes.
- **Out-of-hours work**: Extra pay for being available is one of the things weighed when deciding whether refusing contact is unreasonable.[^3] Record on-call as its own type of time.

## Sources

```sources
Record-keeping and pay slips fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/rights-and-obligations/record-keeping-pay-slips :: Which hours must be recorded, retention and the reverse onus
Family and domestic violence leave fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/minimum-workplace-entitlements/family-and-domestic-violence-leave :: How family and domestic violence leave is shown on a payslip
Right to disconnect :: Fair Work Ombudsman :: https://www.fairwork.gov.au/employment-conditions/hours-of-work-breaks-and-rosters/right-to-disconnect :: Extra pay for being available as a factor in the right to disconnect
```
