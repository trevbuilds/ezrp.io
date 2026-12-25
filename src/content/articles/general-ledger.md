---
slug: general-ledger
source: authored
checked: 2026-12-25
intro: >-
  The general ledger is where every financial transaction ends up, in detail or as a sub-ledger total, organised by a chart of accounts and bounded by accounting periods.
  Its design constrains every report the business will ever run.
---

## Designing the chart of accounts

The chart is the hardest thing to change after go-live, and the thing most often designed in a hurry. The question to keep asking is what belongs in the account code and what belongs in a separate dimension.

- **Natural account**: What the transaction is — revenue, salaries, depreciation. This is the only thing the account code should carry. Keep the names plain enough that two people would pick the same account.
- **Cost centre or department**: Who is accountable for it. A dimension, not an account.
- **Legal entity**: Which balance sheet it belongs to, driving statutory reporting and [intercompany](/guides/consolidation-and-intercompany).
- **Project or activity**: What initiative consumed it, where project accounting is in scope.
- **Future-use segments**: Leave room, but do not build segments nobody has a reporting requirement for.

> A chart that needs a new account every time the business reorganises is a chart with organisational structure baked into the account code. Move it to a dimension before go-live, not after.

### Design for the new income statement

AASB 18 replaces AASB 101. For-profit entities preparing Tier 1 statements apply it to annual periods beginning on or after 1 January 2027. Not-for-profit and superannuation entities follow a year later[^1], with some relief for superannuation entities and most of the not-for-profit public sector[^2]. Check the chart against it before you load balances.

- **Categories**: Income and expenses are classified as operating, investing, financing, income taxes or discontinued operations, with set subtotals between them[^3]. An account that mixes two, such as one "interest and bank charges" line, may need splitting.
- **Nature and function**: An entity that presents operating expenses by function must still disclose totals for depreciation, amortisation, employee benefits, impairment and inventory write-downs, and show how much sits in each line[^3]. Keep nature in the account and function in a dimension so both can be reported.
- **Exchange differences**: Post them so the source can be traced to trade, borrowing or investment. One pooled gain and loss account makes classification a manual job.
- **"Other" accounts**: The label can only be used where no better one can be found[^3]. Look at what is in them now.
- **Comparatives**: Prior period amounts are reclassified when presentation changes, unless impracticable[^3]. Hold the mapping for the year before first use as well.

## Journals and posting

```steps
Entry :: Journals arrive from subledgers, integrations, spreadsheets or manual entry.
  - Every line keeps its source, preparer, date and reference.
  - Interfaced journals carry a control total, so a file that arrives short is noticed.
Validation :: Balanced debits and credits, valid account and dimension combinations, open period.
Approval :: Manual journals route for review against thresholds, with the preparer unable to approve their own.
Posting :: Balances update and the entry becomes part of the permanent record.
  - Failed and parked journals go to a list someone clears before period end.
Reversal or correction :: Posted entries are corrected by reversal, never by editing history.
```

The revised auditing standard on fraud, for periods beginning on or after 15 December 2026, has auditors check that the journal population is complete and test entries made at period end[^4]. If the system cannot export every journal with who, when and source, finance builds that list by hand.

## Period control

- **Open**: Normal transaction processing for the current period.
- **Soft close**: Restricted to finance for adjusting entries while subledgers are shut.
- **Hard close**: No further postings. Reopening requires explicit approval and leaves a trail. Check the product first: in Dynamics 365 Finance a permanently closed period cannot be reopened, and Microsoft advises using the on hold status instead[^5].
- **Year end**: Balances roll forward, income statement accounts clear to retained earnings.

The order of work around these states is in [financial close](/guides/financial-close).

## What a current-state map usually misses

```checks
Direct posting to control accounts :: Someone journals straight to receivables, payables or [GST](/guides/gst-and-bas). The sub-ledger never sees it and the difference is chased for months.
The journal upload spreadsheet :: Large journals are built in a workbook with its own lookups. Approval covers the total and nobody checks the formulas.
Who can open an account :: New accounts are created on request by email. There is no owner, no end date and no check for a duplicate.
Suspense with no owner :: Interfaces drop unmapped lines into a suspense account. One person clears it from memory.
Shadow mapping for reports :: Accounts are regrouped in a spreadsheet to make the board pack. The ledger's own structure is no longer used.
The shared or system login :: Journals post under an integration or generic user, so nobody can say who prepared them.
```

## Scope lines this usually becomes

```scope
Account codes hold natural account only, with department, project and entity as separate dimensions :: standard :: The system allows it. The redesign and remapping are your work.
Invalid account and dimension combinations are rejected at entry and on import :: configure :: Agree the rules early. They break old interfaces.
Manual journals need approval by someone other than the preparer before posting :: configure :: Some products post first and review later, so ask. See [segregation of duties](/guides/sod-and-rbac).
Control accounts accept postings only from their own sub-ledger :: standard :: List the exceptions people rely on today.
New accounts and dimension values follow a request, approval and expiry process :: gap :: Often a workflow outside the ledger. See [master data](/guides/master-data-management).
Every journal exports with preparer, approver, time, source and period :: validate :: Test completeness on a full month, including system postings.
One mapping reports the same balances by AASB 18 category, function and nature :: validate :: Depends on whether existing accounts mix categories.
```

## Metrics and KPIs to track

```metrics
Manual journal ratio :: Manual entries as a share of total journal lines.
Journal rejection rate :: Entries failing validation or approval on first submission.
Suspense account balance :: Value sitting in clearing and suspense accounts at period end.
Period reopen count :: How often a closed period was reopened.
Chart of accounts growth :: New accounts created per quarter, as a signal of design drift.
```

## Sources

```sources
New Standard AASB 18 issued :: AASB :: https://aasb.gov.au/news/new-standard-aasb-18-issued/ :: What AASB 18 replaces and when each type of entity applies it
AASB 2026-4: application of AASB 18 and AASB 107 by superannuation and not-for-profit entities :: AASB :: https://aasb.gov.au/news/application-of-aasb-18-and-aasb-107-by-superannuation-and-not-for-profit-entities-and-operating-cash-flow-reconciliation/ :: Relief for superannuation and public sector entities
AASB 18 Presentation and Disclosure in Financial Statements :: Federal Register of Legislation :: https://www.legislation.gov.au/F2024L00708/asmade/2024-06-20/text/original/epub/OEBPS/document_1/document_1.html :: Categories, subtotals, expenses by nature, labels and comparatives
ASA 240 The Auditor's Responsibilities Relating to Fraud (October 2025) :: AUASB :: https://auasb.gov.au/media/zflp5qfu/asa240-auditorsresponsibilitiesrelatingfraudoct2025.pdf :: Audit testing of journals and the date it applies from
Close the general ledger at period end :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/finance/general-ledger/close-general-ledger-at-period-end :: On hold and permanently closed period statuses
```
