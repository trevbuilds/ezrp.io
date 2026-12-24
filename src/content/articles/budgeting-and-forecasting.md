---
slug: budgeting-and-forecasting
source: authored
checked: 2026-12-25
intro: >-
  Budgeting turns the plan into numbers that people are accountable for, and forecasting keeps those numbers honest as the year moves.
  It fails when the approved budget, the version in the ledger and the spreadsheet the manager works from are three different sets of figures.
---

## Why it matters

- **Direction**: The budget is where strategy has to compete for money.
- **Accountability**: Every line needs a person who agreed to it.
- **Early warning**: A forecast is worth having only if it changes a decision.
- **Spending control**: Checks at requisition stop an overspend that a month-end report can only describe.
- **Connection to the plan**: The Australian National Audit Office describes budgeting as something to tie closely to business planning, with input from across the organisation.[^1]

## The basic budgeting and forecasting workflow

Plan to perform is a loop. The forecast at the end of one cycle is the starting point for the next.

```steps
Set targets and assumptions :: Agree the financial targets, then the shared assumptions for volume, price, wages and inflation.
Choose the drivers :: Link major lines to something operational, such as headcount, customers, sites or service hours.
Issue the templates :: Send each budget holder last year's actuals, the assumptions and a deadline.
Build the budget :: Budget holders enter operating plans while finance builds the shared lines.
  - Workforce: positions, vacancies, start dates and on-costs.
  - Capital: projects, timing, and the depreciation that follows.
  - Allocations, interest and tax stay with finance.
Review and challenge :: Run review rounds against the target, keeping a version for each round.
Approve :: The board, council or executive approves one named version.
Load to the ledger :: Post the approved version by account, cost centre and period, and lock it.
Control commitments :: Check requisitions and orders against what remains.
Report variances :: Compare actuals with budget and forecast, and record a cause and an action.
Reforecast :: Update the outlook on a fixed rhythm, leaving the approved budget untouched.
```

## What a current-state map usually misses

```checks
The manager's shadow budget :: Budget holders keep their own spreadsheet because the ledger shows neither commitments nor names. Two versions are argued over each month.
The top-down cut :: Finance reduces totals after submission and nobody updates the detail, so line budgets no longer add up to real plans.
The mapping between model and ledger :: Someone converts planning lines to accounts by hand at load. New cost centres fall out without an error.
Vacancy savings :: A central reduction assumes unfilled positions. Managers do not know about it, and it reappears as an overspend.
Budget transfers by email :: Money moves between cost centres during the year with no register, so original and current budget cannot be reconciled.
Commitments outside purchasing :: Contracts, contractors and card spend never become orders, so the available balance looks better than it is.
Carry-forwards :: Unspent project money rolls over by habit. No one records who approved it.
The forecast that is really the budget :: Managers enter actuals plus remaining budget, and a problem known in October shows up in May.
```

## How a business implements it

### For small businesses

- **Budget the few lines that matter**: Revenue, wages, rent and stock usually carry the risk.
- **Load it**: Put the budget in the accounting package so reports show it beside actuals.
- **Forecast cash too**: Profit on plan can still leave you short, so tie it to [cash management](/guides/cash-management).

### For medium-sized enterprises

- **Replace emailed workbooks**: Use one planning model with input by cost centre and a visible status.
- **Plan by position**: Build wages from positions in HR rather than last year plus a percentage.
- **Fix the rhythm**: Hold reforecasts to set months, with a short template.

### For large enterprises

- **Connect the plans**: Link sales, workforce, capital and financial plans so that a changed driver moves all four.
- **Different grain**: Forecast at a higher level than you budget.
- **Manage master data**: Feed entities, accounts and cost centres to the planning tool from the ERP.

> The most common mistake is budgeting in too much detail. A budget with a value for every account, cost centre and month looks precise, takes months to build and is ignored by the second quarter.

## What solutions are out there?

Some ERPs hold budgets and run the spending checks. Planning tools hold the model, versions and scenarios, then feed the ERP.

- **Dynamics 365 Finance budgeting**: Budget plans, register entries and budget control inside the ERP.[^2]
- **Oracle Planning Modules**: Predefined planning for financials, workforce, capital and projects.[^3]
- **SAP Analytics Cloud planning**: Planning with content packages for S/4HANA and SuccessFactors.
- **Workday Adaptive Planning**: Financial and workforce planning, including headcount, pay and hiring timing.
- **NetSuite Planning and Budgeting**: Driver, trend and direct-input planning synchronised with the NetSuite ledger.
- **TechnologyOne Enterprise Budgeting**: Budget templates, approvals and scenarios tied to TechnologyOne Financials.

The choice turns on whether you need commitment control, how much is driver-based, and how the approved version gets back into the ledger.

## Configuring the solution

Decide the level of detail and the approval path before anyone builds a template.

```qa
Set the grain :: At what level of account, cost centre and period is money really managed? :: Budget at the level a person can control. Spread to months with a profile.
Define versions :: Which versions exist, and which one is the budget? :: Name original, current and forecast, and lock each on approval.
Choose drivers :: Which lines follow volume, headcount or contracts? :: Start with the largest lines. Keep the driver value visible beside the dollar result.
Plan the workforce :: Do positions, pay and on-costs come from HR? :: Import from [position management](/guides/org-and-position-management), with vacancies flagged. Restrict who sees individual pay.
Plan capital :: How do projects become cash, depreciation and running costs? :: Take approved projects from the [investment portfolio](/guides/portfolio-and-investment) and calculate depreciation by asset class.
Design the review rounds :: Who submits, who challenges and who can change a number? :: Build the rounds as workflow, with status by cost centre and comments kept.
Load the ledger :: How does the approved version reach the ERP? :: Use a controlled interface and agree totals by account and cost centre.
Set budget control :: Which documents are checked, and does a breach warn or stop? :: Start with warnings. Add hard stops only where the budget is reliable and someone can release them quickly.
Manage changes :: Who can transfer, supplement or carry forward budget? :: Enter each as its own transaction type with an approver.
Agree variance rules :: What size of variance needs an explanation, and by when? :: Set the rule by value and percentage, with a cause, an owner and a next step.
```

## Commitments and control

Budget control can stop a transaction or only warn the user.[^2] In Dynamics 365, for example, a purchase requisition can hold budget as a pre-encumbrance and a purchase order as an encumbrance, before any invoice arrives.[^4]

Two design points decide whether it works. The available balance has to include draft and committed spend in a way managers understand. Control also has to start with the budget cycle: in that product, transactions posted before it is switched on are not considered.[^4]

## Scope lines this usually becomes

```scope
Budget holders enter and submit budgets online, with status visible to finance :: standard :: In smaller ERPs this may need the planning product.
Original budget, current budget and forecast are stored and reported separately :: standard :: Ask how many forecast versions are kept.
Wages budget is built from positions, including vacancies and on-costs :: configure :: Needs clean position data from HR.
Changing a driver recalculates every dependent line in the model :: configure :: Usually in the planning tool rather than the ledger.
The approved budget loads to the ledger and agrees by cost centre :: configure :: Ask what happens when a cost centre is missing.
Requisitions are checked against remaining budget, including open orders :: configure :: Check where contracts and card spend sit.
Budget transfers need approval and leave a dated trail :: standard :: Confirm approval limits follow the delegation.
Variance commentary is captured beside the number, with an owner :: gap :: Often lives in slides. Ask for it in the report.
Multi-year project budgets carry forward with approval :: validate :: Depends on how projects and funding are set up.
```

## Metrics and KPIs to track

```metrics
Budget cycle time :: Days from issuing assumptions to an approved budget. APQC lists this and the forecast cycle time as finance measures.[^5]
Forecast accuracy :: Forecast compared with actual, measured at the same lead time each cycle.
Forecast bias :: Share of periods in which the forecast erred in the same direction.
Review rounds :: Number of versions before approval.
Budget transfers :: Number and value of movements between cost centres in the year.
Unbudgeted commitments :: Orders raised over the available balance, by reason.
Variance explanations closed :: Actions from variance reports finished by their due date.
```

## Australian specifics

- **Statement layout**: AASB 18 replaces AASB 101. Its amendments for for-profit entities start with annual periods beginning on or after 1 January 2027, and not-for-profit public sector entities follow from 1 January 2028.[^6] Agree the new layout with whoever owns the [general ledger](/guides/general-ledger) before you build budget reports on the old one.
- **Leases**: Plan depreciation and interest for leases on the balance sheet, not rent. See [lease accounting](/guides/lease-accounting).

## Sources

```sources
Internal Budgeting :: Australian National Audit Office :: https://anao.gov.au/work/performance-audit/internal-budgeting :: Linking budgets to business planning
Budgeting home page :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/finance/budgeting/budgeting-overview :: Budget plans, register entries, and hard and soft control
Planning Modules :: Oracle :: https://docs.oracle.com/en/cloud/saas/enterprise-performance-management-common/cgsad/1_epm_cloud_overview_epbcs.html :: Financial, workforce, capital and project planning as one set
Budget control overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/finance/budgeting/budget-control-overview-configuration :: Commitment checks, reservations and when control starts
Manage Financial Resources, process definitions and measures :: APQC :: https://www.apqc.org/sites/default/files/K04087_8.0_Manage_Financial_Resources.pdf :: Budget and forecast cycle time as measures
Changes to standards relevant to 2025-26 financial statements :: Department of Finance :: https://www.finance.gov.au/sites/default/files/2026-07/Changes_to_standards_relevant_to_2025-26_financial_statements.pdf :: AASB 18 start dates
```
