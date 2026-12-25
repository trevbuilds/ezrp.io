---
slug: go-live-toolkit
source: authored
checked: 2026-12-25
intro: >-
  Cutover and go-live is the sub-module holding everything needed to move from the old system to the new one in a defined window, with a way back.
  It is the most rehearsed part of a programme because it is the least forgiving.
---

## Why it matters

Every other part of the programme can slip a week. Cutover rarely can: the window is usually fixed by a period end, a payroll date or a contract expiry, and the organisation has to keep operating through it.

- **It is time-boxed and irreversible in practice**: Rollback is technically possible and organisationally awful.
- **It is where everything converges**: Data, interfaces, access, training and the business calendar all land in the same weekend.
- **It is what users experience**: The programme is judged on the first week, regardless of the eighteen months before it.

## The workflow

```steps
Strategy :: Big bang or phased, decided on risk and on what the business can absorb.
  - Avoid month end, year end and busy trading, and check who is on leave[^1].
  - Phasing means running old and new together. Budget the temporary interfaces and reconciliations.
Planning :: Every task, in sequence, with duration, owner and dependency, held in the [cutover checklist](/guides/cutover-checklist).
Rehearsal :: The plan executed end to end against production-like data, more than once.
  - Same people, tools, steps and timing as the real weekend[^1].
Readiness assessment :: Objective criteria assessed at a gate, with a genuine no-go option.
  - The board sees the options of proceeding, delaying and cancelling, and who is accountable for the call is settled beforehand[^2].
  - Read the caveats as well as the signatures.
Execution :: The plan run to the clock, with a command structure and fixed checkpoints.
Verification :: Business validation before the system is released to users.
Hypercare :: Elevated support until the first full cycle — including the first period close — has run.
  - Exit on criteria. The [cutover and go-live](/guides/cutover-and-go-live) guide sets out the stages.
```

> Rehearse until the timings stop changing. The purpose of a dress rehearsal is not to prove it works; it is to find the tasks that take four hours when the plan said one.

## What a plan usually misses

```checks
Conditional yeses :: Before Queensland Health's finance system went live, 17 of 19 entities endorsed readiness with conditions, producing 128 caveats[^3]. Count them, group them and close them with dates.
Readiness that is really a forecast :: Three days before that go-live, 26 of 50 final readiness activities were complete[^3]. Report done and on track as separate numbers.
Shared services :: When its readiness certificate was approved, accounts payable had none of its activities marked complete, and the hospitals were shown only a summary[^3]. Ask to see the certificates of the teams you depend on.
Delegations and role mapping :: Approval workflows fail when positions, limits or whole units are missing. Test with the real organisation structure, days before.
Outside parties :: Banks, clearing houses, bureaus, freight carriers and big suppliers have their own change windows and freeze dates.
The extra months :: Going live and four months of heightened support cost that programme a further $33.5 million[^3]. Fund the tail before the gate.
The support team :: Named on the plan, never trained, and meeting the system on the same day as the users.
```

## What you need in place

- **A task-level plan**: With durations from rehearsal, not from estimation.
- **Go/no-go criteria agreed in advance**: Set while nobody is under pressure to say yes.
- **Trained people with the right access**: Checked by name from the [training](/guides/change-impact-and-training) record.
- **A rollback plan with a decision point**: And the last time at which it can still be taken.
- **A command structure**: Who directs, who decides, and how people are contacted.
- **Business validation scripts**: Real transactions the business runs before accepting.
- **Hypercare cover through the first close**: Not through the first week.

## Questions to ask

```qa
Window :: What fixes the date, and what is the cost of moving it? :: Dates set for convenience should move; dates set by a statutory deadline should not.
Rehearsal :: How many full rehearsals, and did the timings converge? :: Diverging timings mean the plan is not ready.
No-go :: Who can say no, and what would make them? :: If nobody can, the gate is decorative.
Rollback :: Until when can we go back, and who decides? :: The point of no return should be on the plan.
Validation :: What must the business confirm before users get access? :: Technical success is not business acceptance.
Hypercare :: Does cover extend through the first period close? :: The first pay run, payment run and close each find defects that testing did not.
```

## Metrics and KPIs to track

```metrics
Rehearsal variance :: Planned against actual task durations, by rehearsal.
Critical path duration :: Against the available window, with contingency.
Readiness criteria met :: At each gate, by workstream.
Data reconciliation :: Balances and counts agreed between source and target.
Hypercare volume :: Tickets per day, by severity, trending.
Business validation pass rate :: Scripts passed before release to users.
```

## Sources

```sources
Cutover strategy :: Microsoft Learn :: https://learn.microsoft.com/dynamics365/guidance/implementation-guide/prepare-go-live-cutover-strategy :: Timing, rehearsals, go/no-go roles and rollback plan
Gate 4 review: readiness for service :: UK Government :: https://www.gov.uk/government/publications/gate-review-4-readiness-for-service/gate-4-review-readiness-for-service :: Accountability for the go-live decision, options put to the board and tested contingency plans
Queensland Health's new finance and supply chain management system, Report 4 of 2020-21 :: Queensland Audit Office :: https://www.qao.qld.gov.au/reports-resources/reports-parliament/queensland-healths-new-finance-supply-chain-management-system :: Conditional readiness, incomplete activities and the cost of extended support
```
