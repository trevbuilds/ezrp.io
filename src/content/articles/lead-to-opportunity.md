---
slug: lead-to-opportunity
source: authored
checked: 2026-12-25
intro: >-
  The second stage is a handover.
  The lead moves from marketing to sales, is assessed on whether it is genuinely worth pursuing, and becomes a tracked opportunity with a value and a date against it.
---

## Why it matters

This is an easy place to lose leads without noticing. Nothing breaks and no error is logged — the lead simply sits unactioned until it goes cold, because the handover was a notification rather than an accepted obligation.

- **Speed**: The person asked today. Interest fades while the lead waits for a territory decision.
- **Forecast quality**: Every opportunity created here carries a value and a date that operations and finance will plan on.
- **Clean records**: Converting a lead creates or links an account and a contact.[^1] Done carelessly, this is where duplicate customers are born.

## The workflow

```steps
Assignment :: The lead goes to a named person by rule: territory, segment, product or rotation.
  - A lead for an existing customer goes to the account manager.
  - An unaccepted lead moves on after the agreed window. It does not wait for someone to return from leave.
Lead review :: A named person reviews the lead within an agreed time, not when they get to it.
Qualification assessment :: Budget, authority, need and timing are tested against what is known.
  - Add the checks your business needs: can we supply it, do we serve that area, would we give them credit.
  - Record what is not known. A blank is more useful than a guess.
Acceptance or return :: The lead is accepted or returned with a reason — both outcomes are recorded.
  - Not now goes back to nurture with a date. Not ever is disqualified and kept, so it can be reopened with its notes.[^1]
Opportunity creation :: An accepted lead becomes an opportunity with an estimated value, stage and close date.
  - Match to an existing account before creating one.
  - Carry the lead source across, or campaign return can never be measured.
Pipeline entry :: The opportunity enters the pipeline and starts being forecast.
  - It starts in an early category and earns its way up. An untested opportunity doesn't belong in the committed number.
```

> Make rejection a first-class outcome. A lead returned to marketing with a reason improves the scoring model; a lead silently ignored teaches the business nothing and damages trust between the two teams.

## What a current-state map usually misses

```checks
Leads that never touch the system :: A referral rings a director, who rings a rep. It appears as a won deal with no lead, and the channel gets no credit.
The rep's private list :: Leads they doubt are kept in a spreadsheet and entered once they look good. Conversion rates look excellent and mean nothing.
Two reps on one customer :: Territory rules clash with product rules. The customer hears from both, and the argument is settled by whoever logged it first.
Opportunities created to meet a target :: Records with no next step and a close date on the last day of the quarter.
The date that keeps moving :: Close dates are pushed each month with no reason. Ask for the number of times each open deal has moved.
Tenders and panels :: Formal bids have a bid or no-bid decision, a deadline and approvals. They rarely fit the lead process and are usually left off.
```

## What you need in place

- **A service level on review**: An agreed window for first contact, measured and visible.
- **Assignment rules**: Territory, segment or round-robin — anything but a shared inbox.
- **Rejection reasons**: A short, fixed list, so the feedback is analysable rather than free text.
- **Stage definitions**: What each pipeline stage means, written down, so forecasts are comparable between reps.
- **Exit criteria**: What must be true to move a stage. Base it on something the customer did, not on how the rep feels.

## Configuring the solution

```qa
Conversion :: What should be created when a lead qualifies: account, contact, opportunity, or a choice? :: Systems can do this automatically or ask the user.[^1] Ask, until your duplicate rate is low.
Required fields :: What must be filled before a lead can convert? :: Keep it to what the next person uses. Source, need, rough value and next step are enough to start.
Stages and forecast :: Do stage and forecast category mean different things here? :: Stage says where the deal is. Category says how sure you are, such as pipeline, best case, committed or omitted.[^2] Set both, and define committed in writing.
Scoring :: Will reps act on a score they can't explain? :: Show the reasons beside it. Check how much history the model needs before promising it for go-live.[^3]
Lapsed leads :: What happens when nobody acts in time? :: Reassign and tell a manager. A reminder to the same person changes nothing.
Closing :: What do we record when a deal is lost? :: Outcome, competitor and one reason from a fixed list. Close stray quotes at the same time. Some systems require it.[^4]
```

## Scope lines this usually becomes

```scope
New leads assign by rule within minutes and reassign if not accepted :: configure :: Write the rules down first, including existing customers and leave cover.
Leads return to marketing with a reason from a fixed list :: configure :: Keep the list under ten.
Converting a lead matches existing accounts and contacts before creating new ones :: standard :: Match rules need tuning on your own data.
Opportunities cannot reach committed without agreed evidence :: configure :: Decide the evidence per stage.
Lead source and campaign carry through to the won order :: validate :: Often lost at the CRM to ERP boundary. Test it end to end.
Forecast history shows what changed since last week and who changed it :: validate :: Ask to see snapshots, not only the current view.
```

## Metrics and KPIs to track

```metrics
Lead acceptance rate :: Share of handed-over leads that sales accepts.
Time to first contact :: Elapsed time from qualification to a sales approach.
Lead-to-opportunity conversion :: Share of qualified leads that become opportunities.
Ageing unactioned leads :: Leads past the review window, by owner.
Rejection reasons :: Returned leads by reason and source.
Close date slippage :: Average number of times an open opportunity's close date has moved.
Forecast accuracy :: Committed value at the start of the period against value won.
```

## Where to go next

The lead comes from [Contact to Lead](/guides/contact-to-lead) and the opportunity goes on to [Opportunity to Quote](/guides/opportunity-to-quote). Stages, forecasting and rep adoption are covered in [sales force automation](/guides/sales-force-automation). Demand planners will want the forecast too, so agree with [resource planning](/guides/resource-planning) which category they may plan on.

## Sources

```sources
Qualify and convert a lead to opportunity :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/sales/qualify-lead-convert-opportunity-sales :: Records created on conversion, duplicate prompts, and keeping disqualified leads
Capture forecast category for opportunity :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/sales/capture-forecast-category-opportunity :: Forecast categories and what each one means
Lead and opportunity scoring :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/sales/digital-selling-scoring :: Minimum history for predictive scoring
Close opportunities as won or lost :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/sales/close-opportunity-won-lost-sales :: What is captured at close, and closing quotes first
```
