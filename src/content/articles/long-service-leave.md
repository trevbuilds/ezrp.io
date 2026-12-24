---
slug: long-service-leave
source: authored
checked: 2026-12-25
intro: >-
  For most employees long service leave comes from a state or territory law, not a national one, and in several industries a portable scheme sits on top of it so the entitlement follows the worker rather than the employer.
  It is the provision most often wrong in a migrated payroll.
---

## Why it matters

Long service leave accrues quietly for a decade and then becomes a material liability and a real payment. The rules that govern it differ by state, and the service history that determines it is exactly the data most likely to be damaged in a system migration.

- **The act is usually state-based**: Qualifying period, pro-rata entitlement on termination and what counts as continuous service all vary. New South Wales works from 10 years[^1] and Victoria from 7[^2].
- **An old award or agreement can come first**: A pre-modernised federal award, or some agreements made before 2010, can set the entitlement ahead of the state law[^3]. Check before assuming the state act applies.
- **Portable schemes change the model**: In construction and, in some jurisdictions, cleaning, security and community services, returns or levies go to a scheme regardless of whether anyone takes leave.
- **It rests on service history**: Decades of it, often the least-trusted data in the legacy system.

## The workflow

```steps
Instrument check :: The source of the entitlement is confirmed for each employee group: old award, agreement, state act or portable scheme.
Service recognition :: Continuous service established, including transfers, parental leave and any recognised prior service.
  - Unpaid parental leave shows how far the rules differ. It does not add to service in New South Wales[^1]. In Victoria up to 52 weeks of it counts[^2].
Accrual :: Entitlement accrued under the rule that applies to the employee, with casual and changed hours handled by that rule.
Portable scheme return :: Where a scheme applies, service returned and levies paid on the scheme's cycle.
Taking or cashing out :: Leave taken, or paid out where the jurisdiction permits it.
  - In New South Wales and Victoria it is generally an offence to pay it out instead of giving the leave, until employment ends[^1][^2].
Termination payout :: Entitlement calculated on termination, under that jurisdiction's threshold and reasons for leaving.
  - In New South Wales, between 5 and 10 years, the reason employment ended decides whether anything is payable[^1].
  - In Victoria nothing is payable before 7 years, and the full amount is due on the last day[^2].
```

> Migrate service history before you migrate balances. A balance without the service history behind it cannot be recalculated, audited or defended, and the first termination payout is where that becomes somebody's problem.

## What a current-state map usually misses

```checks
The recalculation at the door :: Someone rebuilds the payout by hand from old payslips because nobody trusts the balance. That spreadsheet is the real process.
Service before the last system :: Start dates were reset at a previous migration or an acquisition. The true date is in a paper file or a letter of offer.
The acquired workforce :: Service came across under a sale agreement that HR has never seen. Entitlement depends on what it says.
Casuals :: Long-serving casuals are left out because they show no leave balance. Both New South Wales and Victoria cover them[^1][^2].
The scheme return :: One person logs in to a portal each quarter and types in hours and wages. It is on nobody's process map, and it stops when they leave.
Double counting :: The employer accrues leave in payroll for workers who also earn it in a portable scheme. Finance carries a provision that may not be owed.
```

## What you need in place

- **Verified service dates**: Reconstructed and checked before migration, not carried across on trust.
- **The rule per employee**: Held on the employee record with its source, and with a defined approach for people who have moved between states.
- **Continuity rules configured**: What breaks service and what does not — unpaid leave, transfers between related entities, re-employment.
- **Portable scheme registration**: Where the industry is covered, with returns automated rather than remembered.
- **An actuarial or provisioning basis**: Agreed with finance, so the liability in the ledger matches the entitlement in payroll.
- **Pro-rata termination rules**: Per jurisdiction, tested before the first termination rather than during it.

## Questions to ask

```qa
Service history :: Can we evidence continuous service for our longest-serving employees? :: If not, the liability is an estimate.
Movement :: Which rule applies to someone who has worked in three states? :: Decide it, document it, and configure it.
Portable schemes :: Is any of our work covered by a portable scheme, in each state? :: Check the list below against what your people do, not against your industry code. The obligation exists whether or not anyone has claimed.
Continuity :: What breaks continuous service in our configuration? :: Test unpaid leave, a gap between contracts and a transfer between related entities, for each state you employ in.
Leaving reason :: Does the termination reason reach the calculation? :: In New South Wales it decides the payout between 5 and 10 years[^1], so resignation codes need enough detail.
Provision :: Does the ledger provision match the payroll entitlement? :: They drift, and the difference is found at audit.
Migration :: Are we migrating balances or service? :: Balances alone cannot be recalculated later.
```

## Scope lines this usually becomes

```scope
Entitlement calculates from service history, by the rule set that applies to each employee :: configure :: State rule sets are common in Australian payroll. Old award and agreement terms usually are not.
Service history holds every start, break, transfer and hours change with dates :: validate :: Ask whether migrated history can drive a recalculation or is stored for reference only.
Unpaid leave and parental leave affect service differently by jurisdiction :: validate :: Test the same absence for a New South Wales and a Victorian employee.
Termination payout uses the leaving reason and shows its working :: configure :: The working matters as much as the amount.
Portable scheme returns are produced from payroll data in the scheme's own format :: gap :: Often a report plus a manual portal entry. Count the schemes first.
Workers in a portable scheme are flagged so leave is not accrued twice :: configure :: Needs a rule for work that is only partly covered.
Leave liability by employee reconciles to the ledger provision each month :: configure :: Agree which system holds the probability and discount assumptions.
```

## Metrics and KPIs to track

```metrics
Service data completeness :: Employees with verified continuous service dates.
Liability against provision :: Payroll entitlement reconciled to the ledger provision.
Portable scheme returns :: Lodged on time, with levies paid.
Termination payout accuracy :: Payouts requiring correction after payment.
Entitlement ageing :: Accrued entitlement by band, and the cash exposure in it.
```

## Australian specifics

Portable schemes have grown quickly, so an older configuration is likely to be missing one. Position at December 2026:

- **New South Wales**: Building and construction, contract cleaning and community services, all run by the Long Service Corporation[^15]. Community services started on 1 July 2025[^4].
- **Victoria**: Community services, contract cleaning and security through the Portable Long Service Authority, with quarterly returns and levies[^5]. Construction is separate, through LeavePlus, which was called CoINVEST until 2023[^6].
- **Queensland**: Building and construction, contract cleaning and community services, all through QLeave. The construction levy is charged on the cost of construction work above a set value. The other two are quarterly levies on employers[^7].
- **South Australia**: Construction and community services through SA Portable Long Service Leave[^8]. Community services started on 1 October 2025[^10].
- **ACT**: Building and construction, community sector, security and services through ACT Leave. Services covers contract cleaning[^16], and adds hairdressing, beauty, accommodation and food services from 1 January 2027[^9].
- **Northern Territory**: Construction through NT Build, funded by a levy on larger construction projects[^11].
- **Western Australia and Tasmania**: Construction through MyLeave[^12] and TasBuild[^14].

> The Northern Territory passed an act in 2025 to repeal its community services scheme[^13]. Older checklists still list it. Confirm a scheme is live with its own administrator before you build a return for it.

The balance and the booking sit in [leave management](/guides/leave-management), the payout runs through [offboarding](/guides/offboarding) and [payroll](/guides/payroll), and moving the history safely is a [data migration](/guides/data-migration) problem.

## Sources

```sources
Long service leave :: NSW Government :: https://www.nsw.gov.au/employment/rights-responsibilities/leave/long-service-leave :: New South Wales entitlement, pro-rata rules, parental leave and cashing out
Victoria's long service leave laws :: Victorian Government :: https://www.vic.gov.au/long-service-leave :: Victorian entitlement, service rules and payment on termination
Long service leave fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/minimum-workplace-entitlements/long-service-leave :: When an old award or agreement applies ahead of state law
Portable long service leave for community services industry workers :: NSW Government :: https://www.nsw.gov.au/departments-and-agencies/long-service-corporation/leave-that-stays-with-you :: The New South Wales community services scheme and its start date
About the Portable Long Service Benefits Scheme :: Portable Long Service Authority :: https://plsa.vic.gov.au/employer-information/about-the-portable-long-service-benefits-scheme :: Victorian industries covered and the return cycle
About us :: LeavePlus :: https://leaveplus.com.au/about-us/ :: The Victorian construction scheme and its former name
Our organisation :: QLeave :: https://www.qleave.qld.gov.au/about-us/our-organisation :: The three Queensland schemes and how each is funded
SA Portable Long Service Leave :: SA Portable Long Service Leave :: https://saplsl.org.au/ :: The two South Australian schemes
What we do :: ACT Leave :: https://actleave.act.gov.au/what-we-do/ :: The four ACT schemes and the January 2027 expansion
Portable long service leave for community services workers begins today :: Attorney-General's Department, South Australia :: https://www.agd.sa.gov.au/news/portable-long-service-leave-for-community-services-workers-begins-today :: When the South Australian community services scheme started
About NT Build :: NT Build :: https://ntbuild.com.au/about :: The Northern Territory construction scheme and its project levy
Legislation changes, Construction Industry Portable Paid Long Service Leave Act 1985 :: MyLeave :: https://www.wa.gov.au/organisation/myleave-construction-long-service-board-wa/legislation-changes-construction-industry-portable-paid-long-service-leave-act-1985 :: The Western Australian construction scheme
Portable Long Service Leave (Community Services Sector) Repeal Act 2025 :: Northern Territory Legislation :: https://legislation.nt.gov.au/Legislation/Portable-Long-Service-Leave-Community-Services-Sector-Repeal-Act-2025 :: The repeal of the community services scheme
About TasBuild :: TasBuild :: https://tasbuild.com.au/about-tasbuild/ :: The Tasmanian construction scheme
Portable long service schemes in NSW :: NSW Government :: https://www.nsw.gov.au/employment/rights-responsibilities/portable-long-service :: The three New South Wales schemes and who runs them
Learn more about the Services Industry Scheme :: ACT Leave :: https://actleave.act.gov.au/learn-more-about-the-services-industry-scheme/ :: Contract cleaning within the ACT services scheme
```
