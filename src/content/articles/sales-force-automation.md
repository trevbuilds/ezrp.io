---
slug: sales-force-automation
source: dx-guides
checked: 2026-12-25
intro: >-
  Sales force automation covers the middle of Lead-to-Cash — Lead to Opportunity, Opportunity to Quote, and Quote to Order.
  It is the part of CRM that turns a qualified lead into a priced, agreed, bookable order.
---

## Why it matters in an ERP context

Integrating sales automation into the ERP makes sales activity visible across the whole organisation, and keeps information flowing between sales, finance, inventory and service. Without it, the sales pipeline is a forecast nobody else can verify. The three stages have their own guides: [Lead to Opportunity](/guides/lead-to-opportunity), [Opportunity to Quote](/guides/opportunity-to-quote) and [Quote to Order](/guides/quote-to-order).

## The workflow

```steps
Lead management :: Capture leads from their various sources, track activity, and manage qualification.
Contact and account management :: Hold detailed contact and account records, including communication history and related opportunities.
Opportunity management :: Track opportunities from creation to closure, with stages, activities and probabilities.
  - Close every one as won or lost, with the value, date and competitor recorded.[^1]
Quote and order management :: Generate quotes against customer requirements and convert them to orders once approved.
Sales forecasting :: Use historical data and predictive analysis to forecast, which drives planning and resourcing.
  - Keep forecast category apart from stage: pipeline, best case, committed, or left out of the number.[^2]
  - A weekly review of what moved is worth more than the total.
Task and activity management :: Organise sales activity, schedule tasks and set follow-up reminders.
Performance management :: Monitor performance against target and report on it.
```

> Pricing rules, discount authority and approval limits all land on quoting, so give it more design time than lead capture.

## What a current-state map usually misses

```checks
The manager's shadow forecast :: The number that goes to the board is the CRM total cut by a figure in someone's head. Ask how the adjustment is made.
Deals entered after they are won :: Reps load the opportunity on the day it closes. Win rate is near perfect and pipeline is useless for planning.
Split credit :: Two reps, a partner and a referral fee on one deal. The split is agreed by email and settled at commission time.
The commission spreadsheet :: Commission is worked out outside the system from exported sales, then keyed into payroll. Returns and unpaid invoices are argued about later.
Reassignment :: A rep leaves and their open deals, tasks and promises go to no one for a month.
Renewals and repeat orders :: They bypass the pipeline completely, so account growth can't be seen.
```

## What you need in place

- **Marketing automation integration**: So leads transition from marketing to sales without a manual rekey.
- **Customisation and configuration**: Match the system to the sales process, workflows and reporting the business runs.
- **Data management and migration**: Clean, accurate and complete data moved from the existing system. See [data migration](/guides/data-migration).
- **User training and adoption**: Sales teams need to see the system pay them back, or they will keep their own spreadsheet.
- **Security and access controls**: Access rights that protect commercially sensitive pipeline information.

## Implementing it

```steps
Requirement analysis :: Define the sales process requirements, reporting needs and integration points.
Solution selection :: Choose against those requirements, weighing scale and customisation.
System design and customisation :: Design layout, customise fields and configure workflows.
Data migration :: Move existing sales data with integrity checks.
Integration :: Connect to the other ERP modules and any external systems.
Training and go-live :: Train users and go live with support in place for the first weeks.
```

## Questions to ask

```qa
Stages :: What must the customer have done for a deal to move to the next stage? :: Write one observable event per stage. If two reps would answer differently, rewrite it.
Forecast use :: Who outside sales acts on the forecast, and which part of it? :: Agree with operations which category they may buy stock or hire against.
Scoring :: Do we have enough won and lost history to predict from? :: Products set a minimum number of closed records before a model will build.[^3] Deals logged only after winning won't help.
Commission :: Is commission calculated on orders, invoices or cash received? :: Decide before choosing a tool. Clawback on returns and bad debts is the hard part.
Mobile use :: What will a rep really enter from a car park? :: Three fields and a voice note. Design for that.
```

## Scope lines this usually becomes

```scope
Opportunities move stage only when the agreed exit criteria are met :: configure :: Keep the criteria few, or reps will invent answers.
The forecast rolls up by team and shows changes since the last review :: configure :: Ask to see week-on-week movement in the demo.
A won opportunity carries its products, prices and customer into the order :: standard :: Validate where CRM and ERP are separate products.
Open deals and tasks reassign in one step when someone leaves :: configure :: Tie it to the offboarding process.
Commission calculates from invoiced or paid sales, with splits and clawback :: gap :: Usually a separate product or a payroll extension.
Reps can work offline and sync later :: validate :: Test with your own custom fields.
```

## Metrics and KPIs to track

```metrics
Sales cycle length :: Average time from lead capture to closed deal. Some teams count from opportunity creation, so state which.
Conversion rate :: Share of leads that convert to sales.
Average deal size :: Average revenue per closed deal.
Pipeline health :: Total value of opportunities by stage.
Forecast accuracy :: Committed value at the start of the period against value won in it.
Stale opportunities :: Open deals with no activity or a close date in the past.
Sales rep performance :: Individual performance against target.
```

## Sources

```sources
Close opportunities as won or lost :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/sales/close-opportunity-won-lost-sales :: What is recorded when an opportunity closes
Capture forecast category for opportunity :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/sales/capture-forecast-category-opportunity :: Forecast categories, their meaning and the omitted category
Lead and opportunity scoring :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/sales/digital-selling-scoring :: Minimum won and lost history for predictive scoring
```
