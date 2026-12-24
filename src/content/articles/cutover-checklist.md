---
slug: cutover-checklist
source: authored
checked: 2026-12-25
intro: >-
  The cutover checklist is the plan in executable form: every task, its owner, its duration, its dependency and its verification, in the order it must happen.
  During the window it is the only document anyone uses.
---

## Why it matters

A checklist built from rehearsal is a schedule. A checklist built from assumption is a wish list, and the difference shows up at hour twelve.

- **It sequences the dependencies**: The order is the design, and it is where errors are cheapest to find.
- **It assigns the people**: Each task has one owner who is rostered and reachable.
- **It carries the verification**: How you know a task succeeded, not that someone ticked it.

## The workflow

```steps
Task capture :: Every task from every workstream, at the level someone can execute.
  - Include the business tasks: count stock, clear approvals, bank the last cheques, tell suppliers.
  - Attach the instructions and tools each task needs[^1].
Sequencing :: Dependencies mapped; the critical path identified and shortened where possible.
Duration :: Timings taken from rehearsal, with contingency at the task level.
Ownership :: One named person per task, with a named backup[^1].
Verification :: Each task's completion evidence defined, with sign-off where the next task depends on it[^1].
Rollback :: The steps back, timed and rehearsed like the steps forward, with the latest moment each one still works.
Rehearsal :: Executed end to end, then corrected — the checklist is the rehearsal's output.
  - Run the [data migration](/guides/data-migration) several times before cutover, until it fits the window[^3].
Execution :: Run against the clock, with status visible to the command centre.
```

> A task that says "load data" is not a task. If two people could disagree about whether it is finished, it needs to be split until they cannot.

## What a plan usually misses

```checks
The tasks before the weekend :: Backups, certificate renewals, bank file tests, licence activation and the freeze notice all fall days or weeks earlier. Start the checklist there.
Batch jobs and schedules :: Legacy jobs still run on Sunday night unless someone turns them off. The new ones don't run unless someone turns them on.
Business tasks :: Stocktakes, final receipts and approval clear-outs belong to people who never attend cutover meetings. Get their names on the list.
Data checks with a number :: "Data verified" hides the question. Write the count, the control total and the tolerance.
Waiting time :: Handovers, approvals and a queue for one database specialist use up hours no task shows.
Tasks after release :: Turn on alerts, remove temporary access, lock production, start the backup routine. Queensland's auditor found one finance system not locked into production mode months after go-live[^2].
Rollback for the interfaces :: Restoring a database is half the job. The bank, the payroll bureau and the warehouse have moved on.
```

## What you need in place

- **Task-level granularity**: An hour or less on the critical path.
- **Rehearsal-derived durations**: Estimates made at a desk tend to run short.
- **A named owner and backup per task**: Availability confirmed, not assumed.
- **Verification per task**: Counts, totals or a specific check.
- **Live status**: Everyone can see where the plan is without asking.
- **Decision points marked**: Including go/no-go checkpoints and the point of no return. [Cutover and go-live](/guides/cutover-and-go-live) covers who decides.
- **Interfaces listed one by one**: Off, on and tested, taken from the [integration catalogue](/guides/integration-catalogue).

## Questions to ask

```qa
Granularity :: Could a different person execute this task from the checklist alone? :: If not, it is a heading rather than a task.
Durations :: Where did the timings come from? :: Rehearsal, or someone's confidence.
Availability :: Is every owner rostered and contactable for their window? :: Including overnight and across time zones.
Verification :: How do we know each task actually worked? :: A tick is not evidence.
Contingency :: Where is the slack, and how much? :: Slack at the end is not contingency; it is the end.
```

## Metrics and KPIs to track

```metrics
Task completion against plan :: Started and finished within window.
Rehearsal convergence :: Variance between successive rehearsals.
Owner coverage :: Tasks with a confirmed owner and backup.
Verification coverage :: Tasks with defined completion evidence.
Checklist changes :: Made during execution, which indicate planning gaps.
```

## Sources

```sources
Cutover strategy :: Microsoft Learn :: https://learn.microsoft.com/dynamics365/guidance/implementation-guide/prepare-go-live-cutover-strategy :: What a cutover plan must hold: order, owners, backups, instructions, verification, sign-off and rollback
Queensland Health's new finance and supply chain management system, Report 4 of 2020-21 :: Queensland Audit Office :: https://www.qao.qld.gov.au/reports-resources/reports-parliament/queensland-healths-new-finance-supply-chain-management-system :: Production mode left unlocked after go-live
Go-live checklist :: Microsoft Learn :: https://learn.microsoft.com/dynamics365/guidance/implementation-guide/prepare-go-live-checklist :: Rehearsed migration, external dependencies and support readiness before go-live
```
