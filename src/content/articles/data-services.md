---
slug: data-services
source: authored
checked: 2026-12-25
intro: >-
  Data and analytics is where operational activity becomes evidence someone decides on.
  Its defining problem is not technology — it is two reports of the same measure that disagree, and nobody who owns which one is right.
---

## Why it matters

Every other module produces data. This one decides what it means. Without ownership and definitions, an organisation ends up with several versions of its own performance and an argument at every meeting.

- **Definitions are the product**: A metric without an agreed calculation is a source of dispute.
- **Trust is hard to win back**: A report caught being wrong once gets checked against somebody's spreadsheet from then on.
- **It outlives projects**: Data work pays back across programmes, which also makes it easy for any one programme to cut.

## The workflow

```steps
Source contract :: Owner, meaning, frequency and quality promise agreed for each source.
Ingestion :: Data received on a controlled cycle, with failures visible.
Quality rules :: Data tested as close to the point of entry as possible, with failures going to a worked queue.
  - APRA's core dimensions are a usable checklist: accuracy, completeness, consistency, timeliness, availability and fitness for use.[^1]
  - Format, type, range and completeness checks catch single records. Control totals and reconciliation catch whole feeds.[^1]
Issue management :: Failures contained, traced to a root cause and fixed at source, with escalation when they wait too long.
Modelling :: A [shared model](/guides/data-models) the business recognises.
Metric definition :: Calculation and meaning agreed and recorded.
Publication :: Presented where the decision happens, with the as-at date visible.
```

> Put the as-at date on every report. Many disputes about whether a number is wrong turn out to be disputes about when it was taken.

## What you need in place

- **Domain ownership**: A named owner per data domain, accountable for quality, and a steward who does the daily work. ISO 8000-150 is the standard for setting up these roles.[^2]
- **Someone senior behind it**: The National Archives has agencies assign a data champion, who appoints stewards to the valuable data sets.[^3] Any size of organisation needs that person.
- **Governed master records**: Reports group by supplier, item and cost centre, so [master data](/guides/master-data-management) comes first.
- **A metric register**: Definition, calculation and owner, visible to anyone using the number.
- **A worked exception queue**: Quality failures that someone actually resolves.
- **Reconciliation to source**: Particularly finance, where the [ledger](/guides/general-ledger) is the arbiter.
- **Access control**: Especially for person and customer data.

## Questions to ask

```qa
Ownership :: Who owns each data domain? :: If the answer is IT, nobody owns meaning.
Definitions :: Where is the metric register, and who maintains it? :: Without one, every report is a new negotiation.
Reconciliation :: Does reporting reconcile to the ledger? :: If not, two numbers circulate and one is wrong.
Quality :: What happens when a quality rule fails? :: A queue nobody works is a rule that does not exist.
Spreadsheets :: Which decisions rest on a file somebody built and maintains alone? :: List them and assess the risk. End-user tools often sit outside normal technology controls.[^1]
Timeliness :: How stale is the data when decisions are made on it? :: Daily reporting on a weekly feed is a trap.
```

## Metrics and KPIs to track

```metrics
Quality rule pass rate :: By domain and source.
Exception queue age :: How long failures wait to be resolved.
Metric register coverage :: Reported measures with an agreed definition and owner.
Reconciliation variance :: Reporting against the ledger.
Report usage :: Which reports are actually opened.
```

## Sources

```sources
CPG 235 Managing Data Risk :: APRA :: https://www.apra.gov.au/sites/default/files/Prudential-Practice-Guide-CPG-235-Managing-Data-Risk_1.pdf :: Quality dimensions, validation methods and the risk in end-user tools
ISO 8000-150:2022 Data quality management: Roles and responsibilities :: ISO :: https://www.iso.org/standard/80753.html :: The standard for data quality roles
Data governance and management :: National Archives of Australia :: https://www.naa.gov.au/information-management/build-data-interoperability/interoperability-development-phases/data-governance-and-management :: Data champion and data stewards
```
