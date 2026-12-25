---
slug: business-intelligence
source: authored
checked: 2026-12-25
intro: >-
  Business intelligence is the layer people actually see: the dashboards, the reports, the numbers quoted in meetings.
  Its quality is judged by whether the numbers are believed, which depends far more on definitions than on visualisation.
---

## Why it matters

BI is where data either earns trust or loses it. It is also where the same measure turns up with different values, because each report was built by someone solving their own problem.

- **It is the visible surface**: Everything upstream, including the [warehouse](/guides/data-warehousing), is judged by it.
- **Duplication is the failure mode**: Six dashboards with five definitions of revenue.
- **Adoption is the measure**: An unopened report is an unrealised cost.

## The workflow

```steps
Question definition :: What decision the report supports, and who makes it.
Measure selection :: Metrics chosen from the [register](/guides/data-services) rather than invented.
Build :: The report or dashboard constructed against the [shared model](/guides/data-models).
  - Calculate a measure once, in the model. A formula inside a single report is where the second definition starts.
  - Decide who may see which rows, especially for pay, people and customer data.
Validation :: Numbers checked against the source of truth before release.
  - Financial measures tie to the [general ledger](/guides/general-ledger) for a closed period.
  - Someone other than the builder checks them.
Publication :: Released with owner, definitions and as-at date visible.
Review :: Usage monitored; unused reports retired rather than accumulated.
```

> Retire reports. A BI estate that only grows becomes a maintenance burden where nobody knows which of the four similar dashboards is current.

## What you need in place

- **Definitions from the register**: Not re-derived per report.
- **A certified layer**: Reports that have been validated, distinguished from ad hoc exploration. Microsoft Fabric and Power BI, for example, separate "promoted" (the maker thinks it is ready) from "certified" (an authorised reviewer has confirmed it meets the organisation's standard).[^1]
- **Self-service with guard rails**: People can explore, but certified numbers stay certified.
- **Usage telemetry**: So retirement is evidence-based.
- **An owner per report**: Named, and asked annually whether it is still needed.
- **Quality shown with the number**: APRA's data risk guide allows for quality metrics to accompany published data.[^2] A completeness figure and an as-at date answer the first two questions anyone asks.

## Questions to ask

```qa
Certification :: Can a user tell a validated report from someone's experiment? :: If not, all of them get quoted as fact.
Duplication :: How many reports show revenue, and do they agree? :: Check before trusting any.
Usage :: Which reports are opened, and by whom? :: Expect a long tail nobody uses, and check with the owner before removing a report that only runs at year end.
Exports :: Which reports exist only to be exported to a spreadsheet? :: Find out what happens next. The spreadsheet may be the real report.
Reviewers :: Who may certify, and do they know the business rule? :: Name reviewers per subject area. Fabric lets each domain have its own.[^1]
Definitions :: Do report measures come from the register? :: Otherwise the register is decorative.
Freshness :: How fresh is the data behind the dashboard? :: Users assume live unless told otherwise.
```

## Metrics and KPIs to track

```metrics
Certified coverage :: Key measures available in a validated report.
Report usage :: Opens per report, with the unused tail identified.
Definition conformance :: Reports using register definitions.
Data freshness :: Lag between event and availability.
Reports retired :: Removed or merged per period, against new ones released.
```

## Sources

```sources
Endorsement overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/fabric/governance/endorsement-overview :: Promoted and certified content, and who may certify
CPG 235 Managing Data Risk :: APRA :: https://www.apra.gov.au/sites/default/files/Prudential-Practice-Guide-CPG-235-Managing-Data-Risk_1.pdf :: Publishing quality metrics with data
```
