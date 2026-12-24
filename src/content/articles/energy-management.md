---
slug: energy-management
source: authored
checked: 2026-12-25
intro: >-
  Energy management is monitoring and controlling what the organisation consumes — and increasingly, evidencing it.
  For asset-intensive organisations it can be a large operating cost and a reported emissions number at the same time.
---

## Why it matters

Energy sits in three places at once: an operating cost, an asset performance signal, and a disclosure obligation. Treating it only as a bill misses the other two.

- **It is a controllable cost**: Consumption follows how assets are operated, and somebody decides that.
- **It is a condition signal**: A pump drawing more power for the same duty is telling you something before it fails.
- **It is reportable**: Corporations registered under the National Greenhouse and Energy Reporting (NGER) scheme report emissions, energy production and energy consumption by 31 October each year.[^1] Where a figure is estimated, the regulator expects the method and criteria to be on record.[^2]

## The workflow

```steps
Metering :: Consumption measured at a level where a decision can act on it, not just at the site boundary.
  - List fuel, gas and on-site generation as well as grid electricity.
  - Give each meter an ID, a location, an owner and the asset it serves.
Baseline :: Normal consumption established against output, weather and operating pattern. US Department of Energy guidance recommends a regression on those variables wherever the data supports it.[^3]
Monitoring :: Actual against baseline, with variance investigated rather than noted.
  - Missing and failed meter reads are flagged and filled by a stated rule.
  - A confirmed variance raises a request in [maintenance and work management](/guides/maintenance-scheduling).
Bill validation :: Invoiced consumption, demand and tariff checked against the meter and the contract before the bill goes to [accounts payable](/guides/accounts-payable).
Analysis :: Consumption attributed to assets, processes and sites.
Action :: Operating changes, maintenance or capital investment prioritised on return.
Reporting :: Cost, consumption and emissions reported on the same data.
  - Activity data, method and evidence are kept together. NGER records are held for five years from the end of the reporting year.[^2]
```

> Normalise before you compare. Consumption that rose ten percent while output rose fifteen is an improvement, and a report that shows only the rise will be argued with rather than acted on.

## What a current-state map usually misses

```checks
Fuel and gas outside the electricity report :: Fuel cards, bulk tanks and bottled gas sit with fleet or depots. Leave them off and the emissions total is short.
Sites on someone else's bill :: Leased, shared and tenant-metered sites are charged through outgoings. The consumption exists and nobody receives the meter data.
Estimated reads :: A retailer or operator estimates when a read fails, then corrects it later. Without that loop on the map, last month's variance is noise.
The spreadsheet between bill and report :: Someone keys invoices into a workbook and applies emission factors. That person, file and factor set are a control point.
The tariff nobody reviewed :: A site changes use and stays on the old tariff. Ask who owns the tariff decision and when they last made it.
Two versions of the same number :: Finance reports from bills and operations from meters. The reconciliation is either missing or done once a year in a hurry.
```

## What you need in place

- **Sub-metering where decisions are made**: Site-level data tells you there is a problem without telling you where. Meter the few loads that matter first.
- **A normalised baseline**: Against production, occupancy or weather as appropriate. ISO 50001 is the management-system standard to work to if you want a recognised frame.[^4]
- **Attribution to assets**: So energy joins maintenance and performance data.
- **Tariff awareness**: Read the bill structure per site. Where demand is charged separately, moving load off the peak can cut cost with no drop in consumption.
- **An audit trail for reported figures**: Entities that prepare an annual financial report under the Corporations Act may also owe a sustainability report, phased in by group for financial years starting from 1 January 2025, 1 July 2026 and 1 July 2027.[^5] Higher size thresholds for proprietary companies apply to years starting on or after 1 July 2027, so some entities that expected to join in the last group no longer will.[^6]

## Questions to ask

```qa
Granularity :: Can we attribute consumption to an asset or process? :: If only to a site, pick the largest loads and meter those before buying analytics.
Baseline :: Normalised against what? :: Raw comparison invites dispute and inaction.
Demand charges :: What share of cost is peak demand rather than consumption? :: Split twelve months of bills into consumption, demand and fixed charges before choosing a project.
Reporting :: Would our disclosed figures survive audit? :: Pick one published number and trace it back to meter reads or invoices, the method used and who approved it.
Action :: What changed as a result of last year's data? :: Monitoring without action is a reporting exercise.
```

## Scope lines this usually becomes

```scope
Every meter is a record with a location, an asset and an owner :: configure :: Meters are often held as equipment. Agree the numbering before loading.
Interval meter data loads automatically and gaps are flagged within a day :: gap :: Usually an integration or a specialist energy platform. Ask who supplies the data file.
Energy bills are checked against metered use and contract rates before payment :: gap :: Few finance systems hold tariff logic. Decide whether a bureau does it.
Consumption is compared with a baseline adjusted for output and weather :: gap :: This is analytics work. Confirm the production and weather data exists first.
A threshold breach on a meter creates a maintenance request automatically :: configure :: Set thresholds on a few assets first, or planners will ignore them.
Reported energy and emissions trace back to source records and method :: validate :: Depends on the reporting regime and the level of assurance expected.
Energy cost posts to cost centres and assets by an agreed allocation rule :: standard :: The rule is the work. The posting is ordinary.
```

## Metrics and KPIs to track

```metrics
Energy intensity :: Consumption per unit of output or per square metre.
Variance to baseline :: Actual against normalised expectation.
Peak demand :: Against contracted capacity and charge thresholds.
Cost per unit :: Blended rate, trended against market.
Emissions :: Reported against target, on auditable data.
Data completeness :: Share of reported consumption from actual reads or invoices rather than estimates.
```

## Australian specifics

- **NGER reports are annual and continue until you are deregistered**: A controlling corporation still reports in a year when its group falls below the threshold.[^1] The Clean Energy Regulator publishes the current thresholds.
- **The two regimes connect**: Having NGER reporting obligations can bring an entity into the sustainability reporting rules if it also prepares a financial report under Chapter 2M of the Corporations Act.[^5] Check this with finance before you scope the data as an operations-only job. See [compliance](/guides/compliance).

## Sources

```sources
Report emissions and energy :: Clean Energy Regulator :: https://cer.gov.au/schemes/national-greenhouse-and-energy-reporting-scheme/report-emissions-and-energy :: Who reports under NGER, what is reported and the 31 October due date
Record keeping and voluntary audits :: Clean Energy Regulator :: https://cer.gov.au/schemes/national-greenhouse-and-energy-reporting-scheme/record-keeping-and-compliance-greenhouse-and-energy-reporting :: Five-year retention and recording the methods behind estimates
Energy intensity baselining and tracking guidance :: US Department of Energy :: https://www.energy.gov/sites/prod/files/2015/02/f20/Energy%20Intensity%20Baselining%20and%20Tracking%20Guidance.pdf :: Normalising for production and weather with regression
ISO 50001:2018 Energy management systems :: ISO :: https://www.iso.org/standard/69426.html :: The current management-system standard, confirmed in 2024
Who must prepare a sustainability report? :: ASIC :: https://www.asic.gov.au/regulatory-resources/sustainability-reporting/for-preparers-of-sustainability-reports/who-must-prepare-a-sustainability-report :: Reporting groups, start dates and the NGER link
Updated guidance to reflect new reporting thresholds :: ASIC :: https://www.asic.gov.au/about-asic/news-centre/news-items/asic-updates-guidance-for-financial-and-sustainability-reporting-to-reflect-new-thresholds :: Which years the higher thresholds apply to, and the effect on the last reporting group
```
