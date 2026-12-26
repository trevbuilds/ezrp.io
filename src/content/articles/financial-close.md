---
slug: financial-close
source: authored
checked: 2026-12-25
intro: >-
  The financial close turns a month or a year of transactions into a set of numbers someone is prepared to sign.
  It runs to a calendar nobody can move, and every weakness upstream arrives on the same three days.
---

## Why it matters

- **Decisions**: Managers act on the result as soon as they see it, so a late correction costs more than a late report.
- **Statutory dates**: Companies that must lodge financial reports with ASIC have three or four months from year end, depending on the type of entity[^3].
- **Audit effort**: The revised auditing standard on fraud, for periods beginning on or after 15 December 2026, has auditors check the journal population is complete and test entries made at period end[^4].
- **Records**: Companies must keep records that explain their transactions, for seven years after those transactions are completed[^5].

## The basic financial close workflow

Close is a chain of dependencies. Look for the waiting between steps.

```steps
Calendar and task list :: Publish due dates by working day, each task with an owner, a reviewer and the task it waits on.
  - Count from period end, so the calendar rolls forward each month.
  - Mark the tasks that block others. Those are the ones to chase.
Cut-off :: Record goods, services, time and sales in the period they belong to, then stop sub-ledger entry.
  - Match late receipts and despatches to their dates, not to the day someone keyed them.
  - Tell the business the date before the month starts.
Sub-ledger close :: Shut sub-ledgers in the order they feed each other.
  - Inventory and receipting before payables.
  - Projects and time before billing, billing before receivables.
  - Payroll, assets and [leases](/guides/lease-accounting) before the ledger.
Accruals and prepayments :: Post what has been received but not invoiced, and carry forward what has been paid but not used.
  - Start with the [goods received not invoiced](/guides/purchase-orders-and-receipting) list, then ask budget holders about services.
  - Set accruals to reverse on day one of the next period.
Revaluation and allocations :: Revalue foreign currency balances, then run cost allocations once the pools have stopped moving.
Reconciliations :: Prove each balance sheet account to something outside the ledger, with a second person reviewing.
Review and late journals :: Compare result to budget, forecast and prior period. Post corrections above an agreed size and list the rest.
Group and tax :: Release entity balances for [consolidation](/guides/consolidation-and-intercompany) and for the [activity statement](/guides/gst-and-bas).
Report and lock :: Issue the pack, lock the period, and record who may reopen it and why.
```

Year end adds stocktakes, asset verification, provisions, tax balances, disclosures and the audit file. Audit adjustments come later, and must reach both the year being closed and the new year's opening balances.

## What a current-state map usually misses

```checks
The accruals spreadsheet :: Interviews say "we post accruals". The list, its thresholds and last month's reversals sit in one person's file.
Reversals that did not reverse :: Nobody owns checking them, so the cost lands twice and is explained as timing.
The unposted batch hunt :: Someone runs a query on day one to find stuck invoices, receipts and interface files. A map without this step hides an integration fault.
The quiet reopen :: A period is opened for one journal and left open. Reported numbers then move without anyone deciding they should.
The pack is rebuilt by hand :: Balances are exported and rekeyed into slides. Corrections made in the slides never return to the ledger.
Approval after posting :: The reviewer signs journals in a batch on day four, although the system posted them on day two.
Waiting on another team :: The bank file, the payroll journal or the stock count arrives late. The delay is outside finance, so it is left off.
```

## How a business implements it

### For small businesses

- **Short list**: Reconcile bank, receivables, payables, payroll and GST every month, and review the rest quarterly.
- **Lock date**: Set one after each month is reviewed. It is the cheapest control available.
- **Recurring journals**: Automate the standard ones such as depreciation, insurance and rent.

### For medium-sized enterprises

- **One calendar**: Put every task, owner and dependency in one tracker, including tasks outside finance.
- **Reconciliation policy**: Rate accounts by risk. High-risk accounts monthly, stable ones less often.
- **Accrual threshold**: Agree an amount below which nobody accrues, and publish it.

### For large enterprises

- **Shared templates**: One task list and one close order for all entities, with local tasks added rather than substituted.
- **Continuous work**: Move matching, intercompany agreement and [bank reconciliation](/guides/bank-reconciliation) into the month.
- **Journal controls**: Route by risk as well as value: who posted, when, and to which accounts. [Role design](/guides/sod-and-rbac) decides whether this holds.

> A faster close comes from work moved out of the close. Buying a close tool while receipting, matching and coding stay late gives you a clearer view of the same delay.

## What solutions are out there?

Close support comes from the ERP's own period controls, from separate close products, or from a shared tracker.

- **Dynamics 365 Finance**: A close workspace tracks tasks, owners, due dates and dependencies across companies[^1]. Periods can be put on hold or limited to a user group[^2].
- **Close task managers**: Hold the calendar, evidence and sign-off outside the ledger. Useful when entities run different systems.
- **Reconciliation tools**: Match high-volume accounts and hold the support for each balance. They need a reliable daily feed.
- **Reporting tools**: Build the pack from ledger data. Ask what happens to a report when a period reopens.
- **Shared tracker**: A controlled list can run a small close. It cannot stop anyone posting.

The choice turns on the number of entities and reconciliations, and on whether evidence must be held in one place for audit.

## Configuring the solution

Settle the calendar and the ownership first. The settings follow from them.

```qa
Set the calendar :: Which working day is the result needed, and by whom? :: Work backwards from that day. Load tasks with relative due dates, owners and dependencies.
Define period states :: Who may post after sub-ledgers shut, and who after finance has finished? :: Set open, restricted and locked states by module and user group. Check which can be undone: in Dynamics 365 Finance a permanently closed period cannot be reopened[^2].
Order the sub-ledgers :: Which module feeds which, and which interfaces must land first? :: Write the close order down and make each step check for unposted items before it can finish.
Design accruals :: Which accruals can come from receipts, contracts or time records? :: Generate those from the source. Keep manual accruals for the remainder, with automatic reversal.
Classify journals :: Which journals are recurring, interfaced, manual or top-side? :: Give each a type, a source and an approval route. Require support to be attached before approval.
Agree materiality :: What size of late item reopens a sub-ledger, a period or a report? :: Write three amounts and who may override them. Log every override.
Build the pack :: Which reports go to whom, and what commentary do they need? :: Build them on ledger data with drill-down, and hold commentary with the report.
Plan the first close :: What will be different in the first month on the new system? :: Rehearse a full close before go-live and allow extra days for the first two.
```

## Scope lines this usually becomes

```scope
Close tasks carry owners, relative due dates and dependencies, and roll forward each period :: standard :: Ask whether it covers tasks done outside finance.
Each sub-ledger can be shut separately while the general ledger stays open :: standard :: Confirm which modules, including any not being replaced.
Unposted transactions are listed by module before a period can be closed :: configure :: Include interface files that failed and never arrived.
Accruals are proposed from goods and services received but not invoiced :: configure :: Services need receipting discipline or this list will be short.
Accrual journals reverse automatically on the first day of the next period :: standard :: Test across a year end.
Reconciliations hold balance, support, preparer, reviewer and aged open items per account :: validate :: Core ERP cover varies. See it done for one real account.
Manual journals route by risk, and the preparer cannot approve their own :: configure :: Decide the rules for system administrators too.
Reopening a period needs approval, a reason and an automatic relock :: gap :: Reopening is common. Reason capture and relock often are not, so ask.
Management reports drill from a reported figure to the source transaction :: validate :: Depends on which sub-ledgers and history move across.
```

## Metrics and KPIs to track

```metrics
Days to close :: Working days from period end to the result being issued. State which result, because entity and group dates differ.
Tasks completed on time :: Close tasks finished by their due date as a share of all tasks.
Aged reconciling items :: Count and value of open differences by age.
Accrual accuracy :: Accrued amount against the invoice that later arrived, by budget holder.
Post-close adjustments :: Entries made to a period after it was reported.
Period reopens :: Times a locked period was opened, with the reason recorded.
```

## Australian specifics

- **Lodgement**: Disclosing entities lodge financial reports with ASIC within three months of year end. Other companies that must lodge have four[^3]. The audit has to fit inside that.
- **New income statement**: AASB 18 replaces AASB 101. It applies to for-profit entities preparing Tier 1 statements for annual periods beginning on or after 1 January 2027, and to not-for-profit and superannuation entities a year later[^6]. The pack, account mapping and budget comparison need to follow it. See [financial accounting](/guides/financial-accounting).
- **Year end and payroll**: With a 30 June year end, the close and payroll finalisation compete for the same people. Put both on one calendar.

## Sources

```sources
Financial period close workspace :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/finance/general-ledger/financial-period-close-workspace :: Close tasks, owners, dependencies and status across companies
Close the general ledger at period end :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/finance/general-ledger/close-general-ledger-at-period-end :: Period statuses and why a permanent close cannot be undone
Company financial reports :: ASIC :: https://www.asic.gov.au/for-business-and-companies/companies/company-financial-reports :: Lodgement deadlines after year end
ASA 240 The Auditor's Responsibilities Relating to Fraud (October 2025) :: AUASB :: https://auasb.gov.au/media/zflp5qfu/asa240-auditorsresponsibilitiesrelatingfraudoct2025.pdf :: Audit testing of period-end journals and the date it applies from
Corporations Act 2001, section 286 :: AustLII :: https://www5.austlii.edu.au/au/legis/cth/consol_act/ca2001172/s286.html :: Duty to keep financial records and the retention period
New Standard AASB 18 issued :: AASB :: https://aasb.gov.au/news/new-standard-aasb-18-issued/ :: Replacement of AASB 101 and application dates by entity type
```
