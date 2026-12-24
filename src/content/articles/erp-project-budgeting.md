---
slug: erp-project-budgeting
source: authored
checked: 2026-12-25
intro: >-
  ERP budgeting is the discipline of funding a programme whose costs run well past the licence quote: internal people, data work, integration, change and the year after go-live.
  A budget that covers only the implementation runs out just as hypercare starts.
---

## Why it matters

Software and implementation partner fees are the visible costs because someone sends an invoice. Internal effort, data work and backfill arrive without one, so they are easy to leave out and hard to see overrunning.

- **Internal effort goes missing**: An ACT payroll and HR programme did not reliably track staff time across its directorates, so its true cost is unknown[^1]. Backfill for borrowed experts is the usual omission.
- **Data work is easy to underestimate**: Cleansing is a business activity, not a technical one, and its size is unknown until someone profiles the data.
- **The run cost changes permanently**: Subscription, support, and the capability to operate it.

## The workflow

```steps
Scope definition :: What is in, and explicitly what is not, before any number is produced.
Cost modelling :: Software, implementation, internal effort, backfill, data, integration, change, training and infrastructure.
  - Price each interface in the [integration catalogue](/guides/integration-catalogue). A business case for the ACT programme had not fully accounted for connecting about 28 business systems[^1].
  - Give a range early and say when it will narrow.
Contingency :: Sized against assessed risk, held centrally, released against evidence, and reassessed at each decision point[^2].
Business case :: Costs against benefits, with named benefit owners and a baseline.
Approval :: Through the organisation's own capital or investment process.
Tracking :: Actuals and commitments against baseline, with forecast to complete.
  - Move the baseline only through an approved [change request](/guides/change-requests).
Benefit realisation :: Tracked after go-live by the owners, not by the programme. See [benefits realisation](/guides/benefits-realisation).
```

> Budget the year after go-live. Hypercare, defect remediation, the deferred scope and the first period-end problems all land after the implementation budget was assumed to have closed.

## What a plan usually misses

```checks
The months after go-live :: Going live and running four months of heightened support cost Queensland Health a further $33.5 million on its finance system[^4]. That figure excludes staff downtime and other costs it could not measure.
Costs in other budgets :: Twelve Queensland hospital services estimated $3.1 million of their own post-go-live costs[^4]. Ask every business unit what it will spend.
Cloud costs booked as assets :: In 2025 New South Wales agencies' software adjustments came to $95 million, mainly cloud computing costs wrongly capitalised and discontinued projects written off[^5].
Two systems at once :: Legacy licences, support and hosting run until the last site moves and the archive is ready. Count every month.
Price movements :: Subscription uplifts, user growth, storage and test environments all sit in the contract's small print.
Partner delay costs :: When your decisions or data are late, the partner's team is still on the clock. Know the daily rate.
Scope that was deferred :: It still has to be built, by people who have left, on a budget nobody approved.
```

## What you need in place

- **A cost model including internal effort**: Priced at a real rate, with backfill.
- **Contingency held centrally**: Contingency distributed into workstreams is spent.
- **Capital and operating split**: Determined early, with finance, because it changes the approval path and the accounting. With software as a service, the customer often has no asset to recognise, so configuration and customisation are generally expensed[^3].
- **A benefits baseline**: Measured before, or the benefit cannot be evidenced after.
- **Forecast to complete, refreshed**: Spend to date tells you nothing on its own.
- **Post-go-live funding**: Explicitly in the envelope.

## Questions to ask

```qa
Internal cost :: Is internal effort in the budget, at a real rate? :: Ask to see the line. If it is missing, the total is wrong before the first risk lands.
Backfill :: Who does the day job while the expert is on the programme? :: If the answer is nobody, expect both to suffer.
Data :: What is budgeted for cleansing? :: It is business effort. Profile a sample before approving the number.
Capitalisation :: What can be capitalised, and who decided? :: It changes the approval route and the reported result. Code that you control and can identify separately may qualify; access to a supplier's software does not[^3]. Get the auditor's view before approval.
Contingency :: How much, held by whom, released on what? :: Contingency inside workstream budgets is not contingency.
After go-live :: What is funded for the twelve months after? :: If nothing, the programme ends when the problems start.
Benefits :: Who owns each benefit, and what is the baseline? :: Unowned benefits are not realised, and unbaselined ones cannot be proven.
```

## Metrics and KPIs to track

```metrics
Spend against baseline :: Actual and committed, by category.
Forecast to complete :: Refreshed on a cadence, with variance explained.
Contingency drawdown :: Consumed against elapsed schedule.
Internal effort :: Days consumed against planned, by business area.
Benefit realisation :: Measured against baseline, by owner, after go-live.
Run cost :: Ongoing cost against the business case assumption.
```

## Sources

```sources
Human Resources Information Management System (HRIMS) Program, Report 10 of 2023 :: ACT Auditor-General :: https://www.audit.act.gov.au/__data/assets/pdf_file/0009/2358126/Report-No.-10-of-2023-Human-Resources-Information-Management-System-HRIMS-Program.pdf :: Untracked internal time and integration costs missing from the business case
Framework to review programmes, April 2021 :: UK National Audit Office :: https://www.nao.org.uk/wp-content/uploads/2021/04/Framework-to-review-programmes-update-April-2021.pdf :: Contingency matched to risk and estimates reassessed at decision points
IFRIC Update March 2021: configuration or customisation costs in a cloud computing arrangement :: IFRS Foundation :: https://www.ifrs.org/news-and-events/updates/ifric/2021/ifric-update-march-2021/ :: When cloud configuration and customisation costs can be an asset
Queensland Health's new finance and supply chain management system, Report 4 of 2020-21 :: Queensland Audit Office :: https://www.qao.qld.gov.au/reports-resources/reports-parliament/queensland-healths-new-finance-supply-chain-management-system :: Extra cost of go-live, hypercare and local support
State agencies 2025 :: Audit Office of New South Wales :: https://www.audit.nsw.gov.au/our-work/reports/state-agencies-2025 :: Adjustments for wrongly capitalised cloud costs
```
