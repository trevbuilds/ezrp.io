---
slug: cutover-and-go-live
source: authored
checked: 2026-12-25
intro: >-
  Cutover is the execution of the switch: a sequenced plan run against the clock, with checkpoints, a command structure and a defined point beyond which there is no going back.
  Many cutover failures are logistics: unreachable people, unsequenced dependencies, decisions with no owner at 3am. The weeks after release then decide whether the business trusts the result.
---

## Why it matters

Many cutover failures are not technical. They are a task that took three times as long, a dependency nobody sequenced, a person who was unreachable, or a decision nobody had the authority to make at 3am on a Sunday.

- **Sequence is the whole design**: Data cannot load before configuration, interfaces cannot run before data, users cannot be released before validation.
- **The window is fixed**: Contingency has to be in the plan, not in hope.
- **People are the constraint**: A forty-hour weekend needs shifts, handovers and someone awake.

## The workflow

```steps
Freeze :: Changes to the legacy system stop; the cut-off is communicated and enforced.
  - Freeze in layers: configuration and code first, then master data, then transactions.
  - Say what happens to work in flight: part-received orders, unapproved invoices, open timesheets.
Final extract :: Data taken from source at a known point, with counts and control totals.
Configuration confirmed :: Production set-up checked against the signed-off build before any data goes in.
Load and reconcile :: Data loaded to target and reconciled against those totals before proceeding.
  - Finance signs the balances. IT signs the counts. See [data migration](/guides/data-migration).
Access provisioned :: Roles assigned from the position data and held until release.
Interface enablement :: Feeds switched to the new system in dependency order.
  - Hold outbound payment files, tax lodgements and supplier messages until the go decision.
Business validation :: Scripted transactions run by the business, and signed.
Go/no-go :: One meeting, criteria agreed beforehand, a named person who decides[^1].
Release :: Users given access, legacy access removed, hypercare begins.
Hypercare and stabilisation :: Extra support to agreed exit criteria, then a formal handover to the people who will run it.
```

> Set the point of no return explicitly, with a time and an owner. The worst position in a cutover is discovering a problem when rollback is no longer viable and nobody had decided that it had passed.

## What a plan usually misses

```checks
Late code fixes :: Moving fixes into production just before Queensland Health's 2010 payroll cutover left little time to test them, and the auditor called it poor practice[^2]. Set a last date for code and list every defect deferred past it, with the workaround and who does it.
The first live pay was the first real test :: On that project production pays were not tested before the first live run, and no contingency plans were prepared for the business cutover[^2].
Severity ratings that moved :: Defects were downgraded and exit criteria changed so the gate could be passed[^2]. Keep the original rating beside the new one.
Exception reports missing on day one :: The people checking the output did not get them for the first payroll[^2]. A changed bank account nobody sees is the expensive version.
Transactions during the gap :: Goods still arrive and people still work shifts while both systems are down. Someone keys that backlog, in order, from paper.
Who owns the system now :: A Queensland health department believed the programme team owned its new finance system until handover, and control documentation was inadequate for the first four months[^3]. Name the owner from the minute of release.
Legacy still open :: Read-only access needs setting up on the plan. Otherwise it stays writable, or it disappears before anyone can look up last month's invoice.
```

## What you need in place

- **A minute-level plan for the critical path**: Everything else can be hourly. Build it in the [cutover checklist](/guides/cutover-checklist).
- **Control totals agreed before extract**: Reconciliation needs a number both sides accept.
- **A command centre and a contact tree**: Including escalation to someone who can decide.
- **Shift cover**: Nobody makes good decisions at hour thirty.
- **Legacy access removal**: Dual running by accident is how two ledgers diverge.
- **A communication plan**: Users told what is unavailable, when, and what to do instead.

## Hypercare and stabilisation

Hypercare is a short period of extra people and attention straight after go-live, with an exit strategy built on criteria, an end date and an action plan to get there[^4]. Stabilisation is what follows: running full cycles until the numbers are normal without the project team. Plan both before cutover, because the project team and partner will already be booked on something else.

```steps
First days :: A floor presence, a daily triage call and one ticket queue. Rank by what stops pay, payments, shipping or statutory lodgement.
First transactions :: Watch the first receipt, invoice, payment file, stock movement and bank reconciliation right through to the ledger.
First pay run :: Compare every person's pay with the last legacy pay and explain each difference before release. See [payroll](/guides/payroll).
First close :: Run the calendar with finance and the project team in the same room. Reconcile every subledger. See [financial close](/guides/financial-close).
Backlog burn-down :: Count unpaid invoices, unmatched receipts, unapproved timesheets and unreconciled bank lines daily until they return to normal.
Workaround register :: Every manual step invented since go-live, with an owner and a removal date.
Exit review :: Test each criterion with evidence. Extend by area if one is failing.
Handover :: Support team, business owner and programme sign over open defects, documentation, access and the change queue.
```

Set exit criteria in numbers before go-live:

- **Defects**: No critical ones open, and every major one with an accepted workaround and a fix date.
- **Cycles**: At least one pay run, payment run and period close completed to the normal calendar.
- **Backlogs**: Back to the level measured before go-live.
- **Support**: The permanent team resolves most tickets without the project[^4].
- **Controls**: Access reviewed, temporary privileges removed, production locked and exception reports running.

> Watch the backlog as closely as the ticket count. On a Queensland Health finance system, late supplier payments peaked in October 2019 at $335 million. Hypercare ended that same month, and some staff had given up raising issues that kept being closed without a fix[^3].

## Questions to ask

```qa
Critical path :: What is on it, and what is the contingency? :: If contingency is zero, the plan is a forecast.
Reconciliation :: What totals must agree before we proceed? :: Agreed beforehand, or the argument happens at 2am.
Point of no return :: When is it, and who declares it? :: It should be a scheduled decision, not a realisation.
Authority :: Who can make a call during cutover without convening anything? :: Someone must, and everyone must know who.
Legacy :: When does legacy access stop? :: Leaving it open guarantees transactions in the wrong system.
Failure :: What is the plan if a load fails halfway? :: Restart points should be designed into the sequence.
Hypercare exit :: What has to be true before the project team leaves? :: Agree it in numbers before go-live, and name who signs.
Support team :: Who takes over, and have they worked on real tickets yet? :: Put them on [test](/guides/testing) defects early. Meeting the system at handover is too late.
```

## Metrics and KPIs to track

```metrics
Plan adherence :: Tasks completed within their planned window.
Critical path slip :: Cumulative variance against the window.
Reconciliation exceptions :: Items not agreeing between source and target, and their value.
Defects at go-live :: By severity, raised during the cutover window.
Time to first transaction :: Release to first successful business transaction.
Ticket trend :: New, closed and reopened per day by severity and process. Reopened tickets show fixes that did not hold.
Backlog against normal :: Unpaid invoices, unmatched receipts and unreconciled items compared with the count before go-live.
Workarounds open :: Manual steps in use since go-live, and their age.
```

## Sources

```sources
Cutover strategy :: Microsoft Learn :: https://learn.microsoft.com/dynamics365/guidance/implementation-guide/prepare-go-live-cutover-strategy :: Cutover plan contents, entrance criteria, rehearsal and the go/no-go decision
Information systems governance and control, including the Queensland Health Implementation of Continuity Project, Report 7 for 2010 :: Queensland Audit Office :: https://www.qao.qld.gov.au/sites/default/files/2019-12/FY%202010%20-%207%20Information%20systems%20governance%20and%20control%2Cincluding%20the%20Queensland%20Health%20Implementation%20of%20Continuity%20Project.pdf :: Late code fixes, untested first pay, missing contingency plans, changed exit criteria and missing exception reports
Queensland Health's new finance and supply chain management system, Report 4 of 2020-21 :: Queensland Audit Office :: https://www.qao.qld.gov.au/reports-resources/reports-parliament/queensland-healths-new-finance-supply-chain-management-system :: Ownership confusion, support volumes, unresolved tickets and late supplier payments after go-live
Transition to support :: Microsoft Learn :: https://learn.microsoft.com/en-za/Dynamics365/guidance/implementation-guide/transition-to-support-operations :: What hypercare is, exit criteria, end date and preparing the support team
```
