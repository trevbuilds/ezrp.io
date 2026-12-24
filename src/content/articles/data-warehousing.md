---
slug: data-warehousing
source: authored
checked: 2026-12-25
intro: >-
  The warehouse consolidates data from systems that were never designed to agree with each other.
  Its hard problems are conformance and history: making a customer mean one thing everywhere, and keeping what things looked like before they changed.
---

## Why it matters

Operational systems answer what is true now. Reporting needs what was true then, across sources, on consistent definitions. That is a different job and it needs its own structure.

- **Conformance is the work**: The same customer, product and cost centre across every source.
- **History has to be deliberate**: Operational systems often overwrite; the warehouse decides what to keep.
- **It is a dependency**: When it is late, every report downstream is stale.

## The workflow

```steps
Extraction :: Data pulled from sources on a defined cycle.
  - Take only what changed where the source can say so. Reloading everything is costly and makes history harder to keep.[^1]
  - Decide how a record deleted at source is shown. Flag it in the warehouse instead of removing it.[^1]
Landing :: Raw data retained as received, before any transformation.
Conformance :: Keys and reference data reconciled to shared dimensions, using the [master data](/guides/master-data-management) owners' rules.
  - Load dimensions before facts, so every transaction has something to point to.[^1]
  - When a transaction arrives before its supplier or customer, load it against an "unknown" or placeholder member and correct it later. Dropping it loses the value.[^1]
Transformation :: Business rules applied to produce the reporting model.
Historisation :: Changes captured so past states are reconstructable.
Publication :: Made available with lineage and an as-at date.
```

> Keep the raw landing layer. When a number is disputed, being able to show exactly what the source sent — before any transformation — is the quickest way to settle it. Check your design does this: staging tables are commonly emptied at the start of every run.[^1]

## Deciding how history is kept

The choice is made per dimension, sometimes per attribute, and it should be the business's choice.

- **Overwrite (type 1)**: The new value replaces the old one. Last year's reports change when a customer changes region. Right for corrections and spelling.
- **Add a row (type 2)**: The old row gets an end date and a new current row starts.[^1] Last year's reports stay as they were. Right for cost centre, region, manager and grade.
- **Ask with an example**: "When this person moves teams in March, where should February's cost show?" The answer picks the type.

## What you need in place

- **Conformed dimensions**: Customer, product, employee, cost centre, agreed once.
- **Slowly changing dimension handling**: Decided per dimension, deliberately.
- **Lineage**: Where a number came from and what was applied.
- **Load monitoring**: Failures visible before users notice. Log each run's start, end, status and row counts by table.[^1]
- **Control totals back to source**: Reconcile each feed, and explain the variances.[^2] The [general ledger](/guides/general-ledger) comes first.
- **Retention policy**: What is kept, how long, and under what obligation.

## Questions to ask

```qa
Conformance :: Does customer mean the same thing across sources? :: If not, cross-source reporting is fiction.
History :: Which dimensions track change, and which overwrite? :: Decide before, because you cannot recover history not kept.
Lineage :: Can we trace a reported number to its source record? :: Required for any dispute.
Failure :: How do we know a load failed? :: Silent failure means confident reporting on stale data.
Retention :: What are we obliged to keep, and for how long? :: Both over- and under-retention carry risk. Where the Australian Privacy Principles apply, the duty to take reasonable steps to destroy or de-identify personal information no longer needed covers every copy held, including back-ups, unless a law requires it to be kept.[^3]
Legacy history :: Is the warehouse also the archive for a system being retired? :: Decide it in the [migration](/guides/data-migration) scope. Reporting tables are seldom a full record of the original documents.
Replacement :: What happens to the feeds when the ERP changes? :: Budget for rebuilding them, and for joining old and new history. See [integration](/guides/integration).
```

## Metrics and KPIs to track

```metrics
Load success rate :: Scheduled loads completing without intervention.
Load latency :: Source event to availability.
Conformance rate :: Records matching a conformed dimension.
Reconciliation variance :: Warehouse against source system.
```

## Sources

```sources
Load tables in a dimensional model :: Microsoft Learn :: https://learn.microsoft.com/en-us/fabric/data-warehouse/dimensional-modeling-load-tables :: Staging, load order, history types, late records and logging
CPG 235 Managing Data Risk :: APRA :: https://www.apra.gov.au/sites/default/files/Prudential-Practice-Guide-CPG-235-Managing-Data-Risk_1.pdf :: Control totals and reconciliation
Chapter 11: APP 11 Security of personal information :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/privacy/australian-privacy-principles/australian-privacy-principles-guidelines/chapter-11-app-11-security-of-personal-information :: Destroying or de-identifying every copy
```
