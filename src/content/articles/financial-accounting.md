---
slug: financial-accounting
source: authored
checked: 2026-12-25
intro: >-
  Financial accounting is the part of the ERP that produces the numbers the business is legally accountable for.
  Anything in the system with a financial effect eventually posts here.
---

## How the pieces fit

The general ledger is the destination. The subledgers — payables, receivables, cash, assets — are where transactions originate, carry their own detail, and then summarise into the ledger. Getting this relationship right is most of what financial accounting design actually is.

- **General ledger**: The [single chart of accounts](/guides/general-ledger), the periods, and the balances that feed statutory reporting.
- **Accounts payable**: What the business [owes suppliers](/guides/accounts-payable), and the controls around approving and paying it.
- **Accounts receivable**: What [customers owe](/guides/accounts-receivable), and the discipline of collecting it.
- **Cash management**: Where the money actually is, and what it is expected to be tomorrow.
- **Asset management**: Capitalised items, their depreciation, and their eventual disposal.
- **Tax and group reporting**: The [activity statement](/guides/gst-and-bas) and the [consolidation](/guides/consolidation-and-intercompany), both built from the same balances.

> A useful test during design: for any number on the face of the financial statements, can someone trace it back to the source transaction without leaving the system? If not, the subledger-to-ledger design has a gap in it.

## The month-end close

Close is where financial accounting design is judged. A well-designed system closes because the controls ran during the month; a poorly designed one closes because people worked a weekend. The full sequence is in [financial close](/guides/financial-close).

```steps
Cut off the subledgers :: Stop new transactions posting into the period being closed, in a defined order.
Complete subledger processing :: Finish invoice entry, receipting, depreciation runs and bank reconciliation.
Post subledgers to the ledger :: Transfer and confirm that subledger control accounts agree to the ledger balances.
Process adjusting journals :: Accruals, prepayments, provisions, reclassifications and intercompany entries.
Reconcile balance sheet accounts :: Evidence each balance against a supporting schedule, not just against last month.
  - Reconciliations should be prepared and reviewed by different people.
  - Unexplained differences get aged, not written off quietly.
Review and close the period :: Management review of the result, then hard-close so the period cannot be reopened casually.
Report :: Statutory, management and regulatory reporting from the closed position.
```

### What reporting obligations set

- **Lodgement**: Disclosing entities lodge financial reports with ASIC within three months of year end. Other companies that must lodge, including large proprietary companies without relief, have four[^1].
- **Records**: Companies must keep records that explain their transactions, for seven years after those transactions are completed[^2]. Decide how the old system's detail stays readable before it is switched off.
- **Presentation**: AASB 18 replaces AASB 101 for annual periods beginning on or after 1 January 2027 for for-profit entities preparing Tier 1 statements, and from 1 January 2028 for not-for-profit and superannuation entities[^3]. A for-profit entity with a June year end first applies it in the year starting 1 July 2027.
- **Management measures**: A profit subtotal used in public communications but not defined by the standards may have to be disclosed in a note to the statements[^4]. Its adjustments then need ledger support, not a slide.

## What a current-state map usually misses

```checks
The systems that post by spreadsheet :: Payroll, billing or a point of sale sends a monthly file that someone reshapes. It is described as an interface.
Statements built outside the ledger :: Annual accounts are assembled in a workbook or by the external accountant. Final adjustments may never be posted back.
The second set of numbers :: Management accounts and statutory accounts differ. One person knows why.
Reconciled by whom :: An account is marked reconciled because the balance was copied to a template. No outside support was checked.
The old system kept alive :: A retired ledger is still opened for history, audit requests or comparatives. Nobody has costed it.
```

## Where implementations go wrong

- **The chart of accounts carries too much**: Dimensions that belong in cost centres, projects or analysis codes get built as accounts, and the chart becomes unmaintainable.
- **Subledger detail is duplicated in the ledger**: Posting at invoice-line granularity bloats the ledger and slows every report that touches it.
- **Periods are left open**: Soft-closing forever means the prior month's numbers keep moving after they have been reported.
- **Reconciliations are manual by design**: If nobody configured automated matching, the close will always be a headcount problem.
- **Segregation of duties is retrofitted**: Roles designed for convenience during UAT become the production security model.

## Scope lines this usually becomes

```scope
Any reported balance traces to its source transaction without leaving the system :: validate :: Fails wherever a feeder system sends totals only.
Sub-ledger control accounts reconcile to the ledger automatically, with differences listed :: standard :: Confirm it runs on demand and for past dates.
Feeder systems post through a monitored interface with totals, rejects and reruns :: configure :: Count the feeders first. See [integration](/guides/integration).
Management and statutory results come from one ledger, with differences posted and labelled :: configure :: Ask how adjustment layers or separate books are handled.
Statutory financial statements and notes are produced from closed balances :: gap :: Core ledgers give balances. Notes usually need a reporting product.
Prior-year comparatives can be re-presented under a new mapping without changing history :: validate :: Needed for AASB 18. Depends how much history is migrated.
Closed records stay readable and exportable for the required retention period :: validate :: Decide between migration, archive and read-only access.
```

## Metrics and KPIs to track

```metrics
Days to close :: Working days from period end to reported result.
Manual journal volume :: Journals entered by hand as a share of all postings — a proxy for process gaps.
Reconciling items aged over 90 days :: Unresolved differences sitting in balance sheet reconciliations.
Post-close adjustments :: Entries made after the period was reported.
Audit findings :: Control deficiencies raised by internal or external audit.
```

## Sources

```sources
Company financial reports :: ASIC :: https://www.asic.gov.au/for-business-and-companies/companies/company-financial-reports :: Who lodges financial reports and by when
Corporations Act 2001, section 286 :: AustLII :: https://www5.austlii.edu.au/au/legis/cth/consol_act/ca2001172/s286.html :: Duty to keep financial records and the retention period
New Standard AASB 18 issued :: AASB :: https://aasb.gov.au/news/new-standard-aasb-18-issued/ :: What AASB 18 replaces and when each type of entity applies it
AASB 18 Presentation and Disclosure in Financial Statements :: Federal Register of Legislation :: https://www.legislation.gov.au/F2024L00708/asmade/2024-06-20/text/original/epub/OEBPS/document_1/document_1.html :: Management-defined performance measures
```
