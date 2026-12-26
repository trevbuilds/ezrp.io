---
slug: workforce-analytics
source: authored
checked: 2026-12-25
intro: >-
  Workforce analytics turns HR and payroll records into something leaders act on — cost, capacity, capability and risk.
  Its hard part is not the reporting; it is agreeing what a headcount is.
---

## Why it matters

Workforce numbers are quoted constantly and defined rarely. Headcount, FTE, active employees, paid employees and people on the roster are five different numbers, and they are often used as if they were one.

- **Definitions drive decisions**: A vacancy rate means nothing without an agreed establishment.
- **It is the most sensitive data set**: Pay and person data, aggregated, with real privacy obligations.
- **It is where compound problems surface**: Turnover concentrated in one area, or leave liability growing quietly.

## The workflow

```steps
Definition :: Agree the measures — headcount, FTE, turnover basis, vacancy — in writing.
  - ISO 30414:2025 sets out 11 areas for human capital reporting, which is a useful list to check yours against.[^1]
Extraction :: Data pulled from [HR](/guides/core-hr), payroll, [time](/guides/time-and-attendance) and rostering on a defined cycle.
Reconciliation :: Measures reconciled against the source, particularly cost against the ledger.
Analysis :: Trends, concentrations and outliers identified.
Distribution :: Reported at the level each audience can act on, with access controlled. See [business intelligence](/guides/business-intelligence).
Action :: Findings owned by someone with the ability to change them.
```

> If workforce cost in the analytics does not reconcile to labour cost in the ledger, both numbers will be used and one of them is wrong. Reconcile first, analyse second.

## What a current-state map usually misses

```checks
The monthly headcount workbook :: One analyst joins three extracts by hand and fixes known errors. The fixes are the real specification, and they are not written down.
Numbers restated after month end :: Late starters and backdated leavers change last month's figure. Without a rule, two reports with the same title disagree.
Agency and contractor labour :: Paid through accounts payable and left out of workforce cost. A hiring freeze then looks like a saving.
Extracts that leave the system :: Named pay data emailed to finance or a consultant. The access controls end where the file begins.
The statutory return :: Built once a year from scratch with its own definitions. It then contradicts the dashboard.
```

## What you need in place

- **Agreed definitions**: Written, dated and owned.
- **A consistent cycle**: Point-in-time versus period-average decided and applied consistently.
- **Reconciliation to finance**: Workforce cost matching the [ledger](/guides/general-ledger).
- **Access control**: Aggregate widely, individual narrowly, with small-cohort suppression.
- **Trend history**: Retained, so a change has something to be compared against.

## Questions to ask

```qa
Definitions :: What exactly is a headcount here, and who agreed it? :: Expect several answers, which is the finding. Write one definition for each number and retire the rest.
Reconciliation :: Does workforce cost match the ledger? :: Reconcile them before either is published, and list the known differences.
Privacy :: Can a small team's report identify individuals? :: Set a minimum group size, and apply it to filters and downloads as well as to the page.
Turnover basis :: Which denominator, and does it include internal moves? :: Small choices, very different numbers.
Action :: Who owns each measure? :: Unowned measures get reported forever and change nothing.
```

## Scope lines this usually becomes

```scope
Headcount and FTE have one definition used in every standard report :: configure :: The agreement takes longer than the build.
Month-end figures are frozen, and later changes appear as adjustments :: configure :: Many tools report live only. Ask how a snapshot is taken.
Workforce cost reconciles to the ledger with differences listed :: configure :: Include on-costs, accruals and agency labour.
Groups below a set size are hidden in reports, filters and exports :: validate :: Test it by filtering two reports and subtracting.
Contractor and agency labour is reported beside employees :: gap :: Usually needs data from procurement or a labour hire system.
Gender equality reporting data comes from the core record without manual joining :: validate :: Compare the current WGEA fields with what is held.
Trend history from the old system stays available after go-live :: validate :: Definitions may differ. Decide what is comparable first.
```

## Metrics and KPIs to track

```metrics
Headcount and FTE :: Against establishment, by area.
Turnover :: Voluntary and involuntary, with tenure breakdown.
Workforce cost :: Against budget, reconciled to the ledger.
Leave liability :: Value and trend. See [leave management](/guides/leave-management).
Span of control :: Distribution across managers.
```

## Australian specifics

These points apply in Australia only.

- **Gender equality reporting**: Employers with 100 or more employees report to WGEA for the period 1 April to 31 March. An employer that has reported before keeps reporting until it falls below 80. Full-time, part-time, casual and fixed-term employees all count, across the corporate group. Independent contractors and agency placements do not.[^2] That is one more definition of headcount, so document it beside the others.
- **Targets**: An employer with 500 or more direct employees must also choose gender equality targets, and meet them or show improvement.[^2] Report progress through the year.
- **Privacy**: The private sector employee records exemption covers handling that relates directly to the employment relationship. Volunteers and applicants are outside it, and so are uses unrelated to employment.[^3] Check a new analysis against its purpose before joining data sets.
- **Small groups**: Taking names off may not de-identify a report. Unusual traits, or a combination of ordinary ones, can still point to one person.[^4] Band the values, merge small groups and limit who can filter.
- **What the source must hold**: Employers already have to record pay, leave, employment basis and certain hours.[^5] Start with those fields. They are the ones most likely to be complete.

## Sources

```sources
ISO 30414:2025 Human capital reporting and disclosure :: ISO :: https://www.iso.org/standard/30414 :: The eleven areas of human capital reporting
Who needs to report? :: Workplace Gender Equality Agency :: https://www.wgea.gov.au/reporting/reporting-guide/eligibility :: Who reports, who is counted, and the reporting period
Employee records exemption :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/organisations/employee-records-exemption :: When use of employee data falls outside the exemption
De-identification and the Privacy Act :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/handling-personal-information/de-identification-and-the-privacy-act :: Why removing names is not enough, and techniques that help
Record-keeping and pay slips fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/rights-and-obligations/record-keeping-pay-slips :: Records an employer must hold, which analytics can rely on
```
