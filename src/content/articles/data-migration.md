---
slug: data-migration
source: authored
checked: 2026-12-25
intro: >-
  Migration moves data from the system being replaced into the one replacing it, and decides what history survives.
  It is easy to under-estimate, it usually sits on the critical path, and a load that will not reconcile is reason enough to move a go-live.
---

## Why it matters

Migration is where the quality of twenty years of data becomes everyone's problem at once. It is also where the cutover either works or does not.

- **It is the critical path**: Every dress rehearsal depends on it. A state audit of one public-sector ERP listed cleansing and migration among the critical-path work that ran late.[^1]
- **It exposes quality**: Data that was tolerable in the old system fails validation in the new one.
- **It sets the opening position**: The new ledger opens on these numbers, and they have to reconcile to the old one.

## The workflow

```steps
Scope :: What migrates, what is archived, and what is deliberately left behind.
  - Decide per object: master data, open transactions, balances, history, attachments.
  - List every source, including the spreadsheets, and who signs for each object.
Extraction :: Data pulled from each source the same way every time, with counts and control totals taken at the source.
  - Extracts hold pay, bank and personal data, so control where the files sit and delete them after use.
Profiling :: The real state of source data assessed, not assumed.
  - Blanks in mandatory fields, duplicates, invalid codes, orphans, records unused for years.
Cleansing :: Issues fixed at source where possible, because fixing in transit hides the problem.
Mapping :: Source fields mapped to target, with transformation rules recorded.
  - Value lists need mapping too: payment terms, units of measure, tax codes, cost centres.
  - The business owner approves the value mappings and every default.
Trial loads :: Repeated, timed, with results reconciled.
  - Load in dependency order: configuration, then master data, then transactions and balances.
Reconciliation :: Balances and counts agreed between source and target, signed off.
Cutover load :: The real load, within the cutover window.
Archive and retire :: Records that did not move are kept readable, and the old system is switched off on a date.
```

> Decide what history you are not taking, early and explicitly. The instinct is to take everything, and the cost of that turns up in rehearsal, when it is hard to reverse.

## What moves and what stays

Microsoft's guidance describes migration data as master data plus open transactions, and says to move only what is relevant and useful.[^2] Start there and make each addition argue its case.

- **Master data**: Active suppliers, customers, items, assets and employees. Write the "active" rule down, and name who owns the records [afterwards](/guides/master-data-management).
- **Open transactions**: Unpaid invoices, open orders, goods received but not invoiced, unapplied cash. Clear what you can in the old system first.
- **Balances**: [Ledger](/guides/general-ledger), sub-ledgers and bank at the cut-off date, plus the comparative periods reporting needs.
- **Fixed assets**: Cost, accumulated depreciation and remaining life, for both the accounting and the tax book.
- **Payroll and leave**: Year-to-date amounts, leave balances and the service dates behind them.
- **Closed history**: Archive by default. If a report needs it, look at summary balances or a [warehouse](/guides/data-warehousing) load before converting documents.
- **Attachments**: Contracts, invoices and approvals. Often held in a separate store, so easy to leave out of scope.

## Trial loads

- **Do more than one**: Test migration at least once in both system integration and user acceptance testing, and keep it away from other test activity, which it disrupts.[^2]
- **Use a dry run**: If the load tool can simulate before it posts, do that first. Fix the cause at source or in the mapping, never in the load file alone.
- **Rehearse as if it were real**: Same data, tools, people, steps and timing as the real [cutover](/guides/cutover-and-go-live), repeated until it runs cleanly.[^3]
- **Test with the loaded data**: Pay a migrated supplier, receipt a migrated order, run a pay for a migrated employee. A row count will not find a wrong payment term.

## Reconciliation and sign-off

For each object, record the source total, the target total, every rejected record and the reason for each difference.

- **Ledger**: Trial balance by entity and account, to the cent.
- **Payables and receivables**: Open items by party and due date, agreed to the control accounts on both sides.
- **Inventory and assets**: Quantity and value by location or class, with units of measure checked by someone who handles the stock.
- **People**: Headcount, leave balances and year-to-date amounts, by employee.
- **Bank details**: Every supplier and employee account compared with the source, field by field.
- **Duplicates across the two systems**: Check invoices entered after go-live against invoices already paid in the old system. The audit above found this check had not been run, and duplicate payments had to be recovered.[^1]

The person who owns the data signs, by object, against evidence. A project manager's signature on a defect count is not sign-off.

## What you need in place

- **Profiling before estimating**: Scope set on what the data actually looks like.
- **Cleansing owned by the business**: IT cannot decide which duplicate customer is real.
- **Reconciliation criteria agreed in advance**: What "successfully migrated" means, numerically.
- **Repeatable, timed loads**: The cutover window is finite.
- **A rollback position**: What happens if the load fails at hour six, rehearsed and timed.

## Questions to ask

```qa
History :: How much history are we taking, and why that much? :: The answer should be a decision, not a default.
Profiling :: Have we profiled the actual data, or assumed? :: An estimate built on assumed data is a guess.
Cleansing :: Who owns fixing data quality? :: If it is IT, it tends to get transformed instead of fixed.
Reconciliation :: What are the sign-off criteria, and who signs? :: Agree before the first trial load.
Timing :: How long does a full load take, measured? :: It has to fit the window, with contingency.
Catch-up :: What happens to transactions raised after the final extract? :: Freeze, log and re-key, or run a rehearsed delta load.
Legacy access :: Who will need the old records, for what, and for how long? :: Keep a searchable read-only archive, and remove the ability to post in the old system.
Decommissioning :: When does the old licence end? :: Test retrieval of real records from the archive before it lapses.
```

## Australian specifics

Retention rules apply whether or not a record was migrated.

- **Tax**: Most business records must be kept for five years from when they were prepared or obtained, or the transaction was completed, whichever is later. Some must be kept longer.[^4]
- **Changing systems**: The ATO expects the original data to be capable of being reconstructed after a system change. Keep documentation of the old system, and any encryption keys needed to read its records.[^5]
- **Companies**: Financial records must be kept for at least seven years. Electronic records are allowed if hard copy can be produced in a reasonable time.[^6]
- **Employee records**: Seven years, legible, in English and readily accessible to a Fair Work Inspector. They cannot be altered except to correct an error, so a conversion that rewrites pay or hours history is a problem.[^7]
- **Payroll reporting**: Moving year-to-date amounts to new [payroll](/guides/payroll) software affects Single Touch Payroll. If the amounts are carried over and the software or employee identifiers in the report change, the ATO has to be told. One method, zeroing out, needs access to the old software, so settle it before switching off.[^8]
- **Personal information**: Where the Australian Privacy Principles apply, information no longer needed has to be destroyed or de-identified, archives and back-ups included, unless a law requires it to be kept.[^9]

Set one retention schedule by record type, take the longest rule that applies, and give the archive an owner and an end date.

## Metrics and KPIs to track

```metrics
Trial load success :: Loads completing without manual intervention.
Load duration :: Measured against the cutover window.
Reconciliation variance :: Source against target, by object.
Data quality defects :: Open, by severity and owner.
Records rejected :: Per load, with reasons.
Objects signed off :: Objects accepted by their business owner, out of all objects in scope.
Post-go-live corrections :: Migrated records changed in the first month because they were wrong, by object.
```

## Sources

```sources
Queensland Health's new finance and supply chain management system :: Queensland Audit Office :: https://www.qao.qld.gov.au/reports-resources/reports-parliament/queensland-healths-new-finance-supply-chain-management-system :: Migration on the critical path, and duplicate payments across old and new systems
Manage configuration and migration data for Dynamics 365 projects :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/data-management-configuration-data-migration :: Migration scope, and testing migration in more than one cycle
Transition to new solutions successfully with the cutover process :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/prepare-go-live-cutover-strategy :: What a cutover rehearsal should copy from the real one
Overview of record-keeping rules for business :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/preparing-lodging-and-paying/record-keeping-for-business/overview-of-record-keeping-rules-for-business :: Five-year rule and when the period starts
TR 2018/2 Income tax: record keeping and access - electronic records :: Australian Taxation Office :: https://www.ato.gov.au/law/view/document?docid=TXR%2FTR20182%2FNAT%2FATO%2F00001 :: Reconstructing original data, system documentation and encryption keys
Company record keeping :: Australian Securities and Investments Commission :: https://www.asic.gov.au/for-business-and-companies/companies/company-building-blocks/company-record-keeping :: Seven-year rule for company financial records
Record-keeping and pay slips fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/rights-and-obligations/record-keeping-pay-slips :: Employee record retention, form and alteration
Changing your payroll solution or employees' Payroll IDs :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/single-touch-payroll/in-detail/single-touch-payroll-phase-2-employer-reporting-guidelines/changing-your-payroll-solution-or-employees-payroll-ids :: Year-to-date amounts when payroll software changes
Chapter 11: APP 11 Security of personal information :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/privacy/australian-privacy-principles/australian-privacy-principles-guidelines/chapter-11-app-11-security-of-personal-information :: Destroying or de-identifying information no longer needed
```
