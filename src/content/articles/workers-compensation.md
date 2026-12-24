---
slug: workers-compensation
source: authored
checked: 2026-12-25
intro: >-
  Workers compensation is a separate scheme in every state and territory, with its own regulator, its own premium basis and its own claims process.
  The wage figure the premium is calculated on is almost never the one payroll reports anywhere else.
---

## Why it matters

Premium is a function of declared wages and claims history, which makes it one of the few payroll outputs where data quality has a direct and compounding financial consequence.

- **The scheme differs by jurisdiction**: Who underwrites it, how premium is set and how claims are managed are all state matters. Some schemes are publicly underwritten with centrally set rates, while Western Australia, Tasmania, the ACT and the Northern Territory work through insurers[^1].
- **The wage definition is its own**: Different from payroll tax, different from superannuation, and different from gross pay. Victoria counts super contributions and leaves out termination payments and employee share schemes[^2].
- **Classification drives rate**: Industry is one of the main inputs to the rate[^1], and a wrong or stale classification is paid for every year until it is corrected.
- **Claims feed premium**: Premium can rise or fall with claims history[^1], so return-to-work performance changes what the organisation pays.

## The workflow

```steps
Policy and registration :: Cover placed in each worker's state of connection, under that jurisdiction's scheme.
  - The tests run in order: where the worker usually works, then where they are usually based, then the employer's principal place of business in Australia[^3].
  - A temporary stint of up to six months elsewhere does not move the connection. After that it needs a review[^3].
Wage declaration :: An estimate for the coming period, declared on the scheme's own definition.
  - Super, fringe benefits and contractors who count as workers often come from three different systems.
Premium calculation :: Assessed on declared wages, industry classification and claims experience.
Claim lodgement :: Injury reported and lodged within the jurisdiction's timeframe.
  - The clock can be as short as 48 hours from when the employer becomes aware, as in New South Wales[^10] and the ACT[^11].
Weekly payments :: Where payroll pays the compensation, it is coded apart from wages and claimed back from the insurer.
Return to work :: Managed actively, with suitable duties and the obligations the scheme imposes on the employer.
Reconciliation :: Actual wages declared at the end of the period, and premium adjusted.
  - Dates differ. New South Wales wants actuals within four months of the policy ending[^5]. Queensland wants last year's actuals and this year's estimate by 31 August[^6].
```

> Check the industry classification. It is set once, usually at registration, and then never revisited — and a classification that no longer describes what the organisation does is paid for at the wrong rate every single year.

## What a current-state map usually misses

```checks
The wages spreadsheet :: Someone rebuilds the declaration by hand each year from payroll, the fringe benefits return and accounts payable. The definition lives in their formulas.
The renewal nobody links to payroll :: Insurance renewal sits with finance or a broker. The wage estimate is last year's plus a guess.
Contractors who count as workers :: They are paid through accounts payable and never reach the declaration. They surface in a wage audit or a claim.
The first two days :: The supervisor knows about the injury and payroll and HR do not. The notification clock is already running.
The remote hire :: Someone starts work from home in a state where the organisation holds no policy. Recruitment never tells whoever buys the cover.
Pay during a claim :: Payroll keys compensation, make-up pay and leave by hand, and the insurer reimbursement is chased from an inbox.
```

## What you need in place

- **Cover in every worker's state of connection**: Tested for remote staff, travelling staff and long secondments, and tested again when their work changes.
- **A wage mapping for this scheme**: Its own mapping, not a reuse of the payroll tax one.
- **Current industry classification**: Reviewed when operations change.
- **Injury reporting inside the timeframe**: Held per jurisdiction, because both the length and the trigger differ[^4]. Check each regulator's current page before you load a number.
- **Return-to-work capability**: Suitable duties identified in advance, because they cannot be invented during a claim.
- **Claims and premium visibility**: Held by someone who can act on the trend, not filed with the insurer.

## Questions to ask

```qa
Coverage :: Do we hold cover in every worker's state of connection? :: Run the state of connection tests for remote and cross-border workers. That is where the gaps are.
Classification :: When was our industry classification last reviewed? :: Usually at registration, and usually wrong by now.
Wage basis :: Which wage components are declarable under this scheme? :: It is a different list from [payroll tax](/guides/payroll-tax) and [superannuation](/guides/superannuation). Get the scheme's own wage definition and map every pay code to it.
Estimates :: Who updates the wage estimate when headcount changes mid-year? :: Victoria expects an update when the estimate is 20 per cent or more under what you expect to pay[^2]. Set a review point after any large hire or restructure.
Contractors :: Which contractors count as workers? :: Use each scheme's worker tests and keep the evidence. An ABN on the invoice is not enough by itself.
Lodgement :: How quickly is an injury lodged? :: Timeframes are set by the scheme and missing them has consequences.
Pay on a claim :: How are compensation payments coded and recovered? :: Use separate pay codes for statutory compensation and make-up pay. Payroll tax in New South Wales applies to the second and not the first[^7].
Return to work :: Do we have suitable duties identified before we need them? :: Improvised duties extend claims and premium.
Trend :: Who watches claims cost and premium impact? :: If it is the insurer, nobody inside the organisation is acting on it.
```

## Scope lines this usually becomes

```scope
Each pay code carries a declarable or excluded status per workers compensation scheme :: configure :: A separate mapping from payroll tax and super. Do not share one flag.
A declaration report lists remuneration by policy, jurisdiction and industry classification :: configure :: Check it can include fringe benefits and contractors from outside payroll.
Each employee holds a policy and state of connection with effective dates :: configure :: Usually an extra field with a rule. Ask what prompts a review when someone moves.
An incident report starts a timer set to that jurisdiction's notification period :: gap :: Normally in a safety or claims product. Decide which system owns the clock.
Compensation, make-up pay and leave during a claim are paid on separate codes :: standard :: Test what each does to super, tax and leave accrual.
Insurer reimbursements match to the payments made for each claim :: gap :: Often a spreadsheet. Ask whether receivables can carry the claim number.
Claim and medical details are visible only to named roles :: configure :: Check reports, attachments and payslip descriptions as well as screens.
```

## Metrics and KPIs to track

```metrics
Premium against declared wages :: By jurisdiction, trended.
Claims frequency and cost :: Per hundred employees, by cause.
Lost time injury frequency :: Against sector benchmark.
Return-to-work duration :: Days lost per claim, and the share returning to full duties.
Declaration accuracy :: Year-end reconciliation adjustment against declared.
Lodgement timeliness :: Claims lodged within the scheme's timeframe.
```

## Australian specifics

**Who to deal with.** Premium information comes from icare in New South Wales, WorkSafe Victoria, WorkCover Queensland, WorkCover WA and WorkSafe Tasmania[^1]. The contacts elsewhere are ReturnToWorkSA, WorkSafe ACT and NT WorkSafe, and the Office of Industrial Relations oversees the scheme in Queensland[^8].

**Paying on a claim in Western Australia.** The employer has 7 days to send a completed claim to the insurer. Once liability is accepted, payments start within 14 days, back pay included, and continue on normal paydays[^9]. That puts a statutory date on a payroll input that usually arrives by email.

**Super on the wage declaration.** Queensland also includes superannuation, salary sacrificed amounts among them, in declared wages[^6]. Now that super is calculated on qualifying earnings and paid each payday, check that the declaration report still picks up the right contribution codes.

**Keep the three wage bases apart.** An employee share scheme benefit is wages for payroll tax in New South Wales[^7] and excluded from remuneration for WorkCover in Victoria[^2]. Set up the pay codes once in [payroll](/guides/payroll), then give each code a separate answer for each obligation.

Injury and return-to-work records sit beside [leave management](/guides/leave-management) and [compliance](/guides/compliance).

## Sources

```sources
Comparison of workers' compensation arrangements 2025, 30th edition: Premiums :: Safe Work Australia :: https://www.safeworkaustralia.gov.au/book/comparison-workers-compensation-arrangements-australia-and-new-zealand-2025-30th-edition/chapter-8-scheme-administrative-and-funding-arrangements/premiums :: Who sets rates in each scheme and what drives premium
How remuneration works :: WorkSafe Victoria :: https://www.worksafe.vic.gov.au/how-remuneration-works :: What counts as rateable remuneration in Victoria and when to update an estimate
Cross border arrangements for workers compensation :: State Insurance Regulatory Authority :: https://www.sira.nsw.gov.au/resources-library/workers-compensation-resources/publications/workers-compensation-policies/cross_border_arrangements_for_workers_comp.pdf :: State of connection tests and the six month rule
Table 3.4: Prescribed time periods for injury notification, 29th edition :: Safe Work Australia :: https://www.safeworkaustralia.gov.au/book/comparison-wc-arrangements-29ed/chapter-3/table-3_4 :: Notification periods by jurisdiction
Supplying wage estimates and actuals :: State Insurance Regulatory Authority :: https://www.sira.nsw.gov.au/workers-compensation/premium-calculation/supplying-wage-estimate-and-actuals :: When New South Wales estimates and actuals are due
Renewing your accident insurance policy and declaring wages :: WorkCover Queensland :: https://www.workcoverqld.com.au/insurance-and-premium/managing-your-policy/renewing-your-accident-insurance-policy-and-declaring-wages :: The Queensland declaration date and what is included
A-Z list of liable, exempt and non-liable payments :: Revenue NSW :: https://www.revenue.nsw.gov.au/taxes-duties-levies-royalties/payroll-tax/taxable-wages/a-z-list-of-liable-exempt-and-non-liable-payments :: How payroll tax treats compensation, make-up pay and shares
Appendix 1: Jurisdictional contacts, 30th edition :: Safe Work Australia :: https://www.safeworkaustralia.gov.au/book/comparison-workers-compensation-arrangements-australia-and-new-zealand-2025-30th-edition/appendix-1-jurisdictional-contacts :: The authority in each jurisdiction
Employer Essentials: Injury Management Systems and Claims Process :: WorkCover WA :: https://www.workcover.wa.gov.au/wp-content/uploads/2026/05/Employer-Essentials-Injury-Management-Systems-and-Claims-Process-May-2026.pdf :: Western Australian claim and payment timeframes
What to do after an injury :: State Insurance Regulatory Authority :: https://www.sira.nsw.gov.au/workers-compensation/what-to-do-after-an-injury :: The 48 hour notice to the insurer in New South Wales
Who is an employer, and the employer's obligations :: WorkSafe ACT :: https://www.worksafe.act.gov.au/workers-compensation/who-is-an-employer :: The 48 hour notice to the insurer in the ACT
```
