---
slug: project-costing
source: authored
checked: 2026-12-25
intro: >-
  Project costing brings every cost that belongs to a project onto it — contractor, internal labour, materials and plant — and forecasts what it will finish at.
  In a capital-intensive organisation it is the difference between reporting the largest thing you do and reconstructing it afterwards.
---

## Why it matters

Project cost arrives from several directions and joins in only one place. If it does not join in the system, somebody joins it in a spreadsheet, and that spreadsheet becomes the organisation's capital reporting.

- **Commitment matters more than spend**: A contract awarded is money committed, and the invoices can trail it by months. A programme reported on invoiced spend is reported on the wrong number.
- **Internal labour is real cost**: Leave it off a capital project and the asset is understated while operating expense is overstated.
- **It feeds capitalisation**: Project cost is what becomes an asset, so its accuracy is the asset register's accuracy.

## The workflow

```steps
Budget allocation :: Funding assigned to the breakdown at the level it will be controlled.
Commitment capture :: Contracts and [purchase orders](/guides/purchase-orders-and-receipting) recorded at award, against the project.
  - Contract variations raise the commitment too. An approved variation with no order change hides an overrun.
Actual cost capture :: Contractor invoices, timesheet labour, materials and plant, all landing on the project.
  - Expenses, plant hire hours and stock issued from the store come through separate doors. Check each one.
  - Costs in the wrong place are transferred with a reason, and the original posting stays visible.
Accrual :: Work performed but not yet invoiced recognised in the period it happened, ready for the [financial close](/guides/financial-close).
Forecast to complete :: Produced from commitment, actuals and a method — not from asking delivery managers.
  - Check the system default. Where cost to complete is planned cost less actual cost, the forecast equals the plan until someone changes it.[^1]
Capitalisation or closure :: Eligible cost moved from work in progress to the finished asset, the rest expensed, and the project financially closed.
  - Capitalising stops once the asset is in the location and condition it needs to operate. Depreciation starts when it is available for use.[^2]
```

> Financial closure is a different event from practical completion, and the gap between them is where work in progress ages. Give closure a rule, a threshold and an owner, or projects stay open for years and depreciation starts late.

## What a current-state map usually misses

```checks
Commitments outside the purchasing system :: Letters of award, call-offs and verbal instructions commit money before an order exists. The budget looks healthy until the invoice.
Journals between projects :: Finance moves cost at month end to fix coding. If the map stops at the first posting, the reported number can't be explained.
Internal plant and stores :: Own plant and yard stock get used on a project and charged to nobody. Unit cost comparisons with contractors are then unfair.
The forecast workbook :: Managers forecast in a file and one total is typed in. The method, and its history, sit outside the system.
Retention held :: Money kept back from a contractor is still owed. If only net payments are recorded, both commitment and liability are short.
The capitalisation review :: Someone goes through project lines at year end deciding what is capital. That is a control step with a queue.
```

## What you need in place

- **Commitment recorded at award**: Not at invoice, which is the lagging indicator. Look for a cost view that adds actual and committed cost together.[^3]
- **A capitalisation policy in writing**: Including overheads, internal labour and the renewal-versus-maintenance boundary. AASB 116 includes employee costs and professional fees that arise directly from building the asset. It excludes administration and general overheads, staff training and abnormal waste.[^2]
- **Timesheet discipline**: Labour cannot be costed to projects nobody books time against.
- **Accrual process**: For work delivered and not yet billed, so the period is right.
- **Work in progress ageing**: Reported every period, with an owner and a threshold.
- **A forecast method**: Documented, so the number is defensible rather than optimistic.

## Questions to ask

```qa
Commitment :: Do we know committed cost before the invoice arrives? :: If not, overruns surface after they are locked in.
Completeness :: Which cost types do not reach the project? :: Check internal labour, plant and materials first.
Forecast :: Where does forecast to complete come from? :: A method, or a conversation. An auditor can only test the first.
WIP ageing :: How old is the oldest item in work in progress? :: The answer is usually uncomfortable and always informative.
Closure :: What closes a project financially, and who does it? :: Without a rule, nothing does.
Capitalisation :: When does cost become an asset? :: Cost can sit in assets under construction while work continues. The transfer and the start of depreciation follow the date the asset is available for use, not the month somebody notices.[^2]
```

## Scope lines this usually becomes

```scope
A contract shows as committed cost against its project on the day it is awarded :: configure :: Depends on contracts being raised as orders at award.
Timesheet hours post to projects at an approved internal rate :: standard :: Ask who sets the rate and how the recovery reconciles to payroll.
Stock, plant and expenses reach the project without a manual journal :: configure :: Plant charging usually needs its own rate set-up.
Forecast at completion keeps each period's version for comparison :: configure :: Ask to see last quarter's forecast beside this one.
Budget overruns warn or block at commitment, with a rule per project type :: standard :: Decide where a hard stop would halt urgent work.
Capital cost settles to one or more assets from the project, split by component :: configure :: Test one project that creates several assets.
Internal labour rates hold direct cost and overhead separately, so only eligible cost is capitalised :: validate :: Depends on the capitalisation policy and how rates are built.
Projects past completion with open work in progress appear on an exception report :: standard :: It needs a reliable available-for-use date.
```

## Metrics and KPIs to track

```metrics
Committed against budget :: The leading indicator, by project and portfolio.
Cost variance :: Actual and committed against baseline.
Forecast accuracy :: Forecast to complete against final cost, trended.
Work in progress ageing :: Value by age band, and the share practically complete.
Capitalisation lag :: Date available for use to the asset being live in the [asset register](/guides/asset-lifecycle-management).
Cost completeness :: Share of projects carrying internal labour and plant.
```

## Sources

```sources
Work breakdown structures overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/project-operations/prod-pma/work-breakdown-structures :: Default cost-to-complete and estimate-at-complete arithmetic
AASB 116 Property, Plant and Equipment (2015 text) :: Federal Register of Legislation :: https://legislation.gov.au/F2015L01572/asmade/2015-09-30/text/original/epub/OEBPS/document_1/document_1.html :: Costs included and excluded, when capitalising stops and when depreciation starts
Project management and accounting overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/project-operations/prod-pma/overview-project-management-accounting :: Committed cost in cost control and capitalising from work in progress
```
