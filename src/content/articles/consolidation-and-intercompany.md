---
slug: consolidation-and-intercompany
source: authored
checked: 2026-12-25
intro: >-
  Consolidation presents a parent and the entities it controls as if they were one business, which means removing everything they did with each other.
  The arithmetic is simple. Getting two entities to agree what they traded, and when, is the work.
---

## Why it matters

- **Obligation**: A parent presents consolidated financial statements unless an exemption applies, and in Australia the ultimate Australian parent has its own rule[^1].
- **Overstatement**: Trade left in the result inflates revenue and cost together, so profit can look right while the statements are wrong.
- **Tax**: The price one entity charges another decides where profit falls. Tax needs the policy and the evidence behind it.
- **Time**: Group close waits for the slowest entity and the oldest dispute.

## The basic consolidation and intercompany workflow

The first three steps run all month. The rest belong to the [close](/guides/financial-close).

```steps
Agree the trade :: Record who supplies whom, at what price, in which currency, and under which agreement.
  - Cover goods, shared services, recharges, loans, interest and dividends.
Post both sides :: Create the receivable in one entity and the payable in the other from one transaction.
  - Tag the counterparty entity on every line. Matching depends on it.
  - Decide who carries goods in transit at period end.
Match and settle :: Compare the two sides weekly, resolve differences, then pay or net the balances.
Collect entity results :: Load trial balances once each entity has closed, and check they balance and match the locked ledger.
  - Use the same reporting date. Where that is impracticable, the gap cannot exceed three months and significant events are adjusted[^1].
Map and align :: Map local accounts to the group chart, then adjust any entity that uses a different accounting policy[^1].
Translate :: Translate foreign entities into the presentation currency.
  - Assets and liabilities at the closing rate, income and expenses at transaction-date rates or a suitable average[^2].
  - Resulting differences go to other comprehensive income[^2].
Eliminate :: Remove the investment against equity, then intragroup balances, income, expenses and cash flows in full[^1].
  - Remove profit still sitting in inventory or assets bought from another group entity[^1].
Attribute ownership :: Split profit and other comprehensive income between the parent's owners and non-controlling interests[^1].
Review and report :: Explain each top-side journal, prove opening equity to last year's closing equity, and lock the group period.
```

## What a current-state map usually misses

```checks
The month-end phone call :: Two accountants agree an intercompany difference by message and one posts a plug. The cause returns next month.
Entities outside the system :: A small overseas company or a newly bought business sends a spreadsheet. Someone rekeys it, and nobody mentions it.
Top-side journals :: Group posts adjustments that no entity ever sees. They must be repeated each period and are easily lost at rollover.
The mapping file :: Account mapping lives in a workbook. A new local account falls out of the group result until someone checks the total.
Loans without paperwork :: Funds move between entities as "intercompany". Terms, interest and repayment were never written down.
Exchange differences left over :: An intragroup loan in a foreign currency leaves a gain or loss that does not eliminate[^2]. People hunt it as an error every month.
Ownership history :: Percentages and dates sit in legal files. Consolidation uses whatever was typed at set-up.
```

## How a business implements it

### For small businesses

- **Fewer entities**: Close dormant companies before buying software to consolidate them.
- **Paired accounts**: Hold one due-to and one due-from account per counterparty, never one shared pool.
- **Quarterly settlement**: Clear balances in [cash](/guides/cash-management) or by documented loan so they cannot build for years.

### For medium-sized enterprises

- **One chart**: Use a common [chart of accounts](/guides/general-ledger) for all entities, with local detail in dimensions.
- **Paired posting**: Turn on intercompany posting so one entry creates both sides.
- **Cut-off date**: Stop new intercompany invoices a few days before period end. Accrue centrally after that.

### For large enterprises

- **Matching by transaction**: Match lines during the month with tolerances, reason codes and an owner for each dispute.
- **Layered groups**: Handle sub-groups, part-year ownership and more than one reporting currency.
- **Statutory and management views**: Run both from one data set, with differences posted as visible adjustments. Agree the [entity and account master](/guides/master-data-management) first.

> Eliminations are not where groups lose time. Agreement is. If two entities can post to each other without a shared reference, no consolidation tool will tell you which one is right.

## What solutions are out there?

Consolidation runs inside the ERP, in a reporting layer over it, or in a separate product fed by every ledger.

- **Dynamics 365 Finance, Consolidate online**: Copies balances into a separate consolidation company, with elimination rules or journals. It must be rerun after any source change[^4].
- **Dynamics 365 Finance, Financial reporting**: Consolidates companies when the report is run, and translates to any reporting currency[^4].
- **Separate consolidation products**: Suit groups with several ledgers or changing ownership. They add a load, a mapping and a second place to reconcile.
- **Intercompany matching tools**: Compare transactions between entities before close. They depend on a shared reference.
- **Workbooks**: Workable for two or three simple entities. Eliminations and rates need a reviewer and version control.

The choice turns on the number of ledgers, currencies and ownership changes, and on how much entity data comes from outside the ERP.

## Configuring the solution

Structure and mapping decide the result, so settle them before anyone builds an elimination rule.

```qa
Record the group structure :: Which entities, what ownership, from what date and in what functional currency? :: Load it with effective dates from legal records, and name who updates it when a deal settles.
Design the group chart :: What detail does group reporting need that entities do not hold? :: Map every local account to one group account. Block posting to an unmapped account.
Set up counterparties :: How will each line identify the other entity? :: Make the counterparty mandatory on intercompany accounts, and block those accounts for manual posting.
Set trading rules :: Who raises the invoice, at what price, and who approves it on the other side? :: Agree pricing with tax and hold it centrally with the agreements. Send the receiving entity a proposal it can dispute.
Set matching tolerance :: What difference is ignored, and who decides at the deadline? :: Set tolerances for value and exchange rate. Post remaining differences to a named account with an owner.
Set translation rates :: Which source, which date and which average? :: Load closing, average and historical rates once, centrally, and lock them with the period.
Choose where it runs :: In the ERP, a reporting tool or a separate product? :: Test your hardest entity: another ledger, another currency, part ownership. Ask how a two-step translation is done, as it can need an extra consolidation company[^4].
Build eliminations :: Which can be rules and which need judgement? :: Automate balances and trade. Handle unrealised profit and acquisitions with documented recurring journals.
Handle taxes :: Which entities share a GST group or a tax group? :: Set the tax code on intercompany lines from the pair of entities.
Prove it :: Which past period will you reproduce? :: Rebuild one closed year, explain every difference, and keep the reconciliation as the test record.
```

## Scope lines this usually becomes

```scope
One intercompany entry creates matching postings in both entities with a shared reference :: standard :: Only when both entities are on the same system.
Intercompany lines cannot post without a valid counterparty entity :: configure :: Check imported and interfaced journals follow the same rule.
Unmatched intercompany items are listed by pair, age, reason and owner during the month :: validate :: Depends on whether all entities share one ledger.
Balances from entities on other systems load with completeness and mapping checks :: configure :: Count these entities first. Each needs a file owner.
Foreign entities translate at closing, average and historical rates by account type :: configure :: Ask to see the translation reserve proved, not only calculated.
Intragroup balances and trade eliminate by rule, with each elimination traceable to its source :: configure :: Traceability is where tools differ.
Unrealised profit in inventory bought from group entities is calculated and eliminated :: gap :: Needs stock on hand by supplying entity. Often stays a journal.
Non-controlling interest calculates from ownership percentages held by effective date :: validate :: Some ERP consolidations leave this to manual entry[^4]. Test a mid-year part purchase.
Group adjustments are held apart from entity ledgers and roll forward with approval :: configure :: Ask how recurring and one-off adjustments are told apart.
```

## Metrics and KPIs to track

```metrics
Days to group result :: Working days from period end to the consolidated result.
Intercompany match rate :: Lines matched without manual help as a share of all intercompany lines.
Unmatched value at cut-off :: Total difference between entity pairs when the group period is shut.
Aged disputes :: Unresolved intercompany items by age and by pair.
Top-side journals :: Count and value of group adjustments, split between recurring and one-off.
Unmapped balance :: Value loaded with no group account, which should be nil.
```

## Australian specifics

- **GST groups**: Transactions between members of the same GST group are ignored for GST, and the representative member reports for all of them[^3]. A sale to a related company outside the group is not covered by this. See [GST and BAS](/guides/gst-and-bas).
- **Same basis**: Members of a GST group need the same tax periods and the same accounting basis[^3]. Check this before adding an acquired company.
- **Ultimate Australian parent**: The exemption for intermediate parents does not release the ultimate Australian parent where it must prepare statements under Australian Accounting Standards[^1]. Confirm which entity that is before designing the group.

## Sources

```sources
AASB 10 Consolidated Financial Statements (compiled) :: AASB :: https://standards.aasb.gov.au/sites/default/files/2026-03/AASB10_07-15_ACOMPnov24_01-26.pdf :: Who consolidates, uniform policies, reporting dates, eliminations and non-controlling interests
AASB 121 The Effects of Changes in Foreign Exchange Rates (compiled) :: AASB :: https://standards.aasb.gov.au/sites/default/files/2025-03/AASB121_08-15_COMPoct23_01-25.pdf :: Translation rates and exchange differences on intragroup items
GST groups :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/registering-for-gst/gst-groups-and-branches/gst-groups :: Treatment of trade between members and the conditions of membership
Financial consolidations and currency translation overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/finance/general-ledger/financial-consolidations-currency-translation :: How one ERP consolidates, eliminates and handles minority interest
```
