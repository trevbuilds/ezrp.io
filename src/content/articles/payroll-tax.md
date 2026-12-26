---
slug: payroll-tax
source: authored
checked: 2026-12-25
intro: >-
  Payroll tax is a state tax on wages, and it is the clearest case of why "applies in Australia" is not precise enough to configure anything.
  Every jurisdiction sets its own threshold and its own rate, and each one looks at the whole business group rather than the entity in front of it.
---

## Why it matters

An organisation that operates in more than one state does not have a payroll tax obligation. It has several, each registered, lodged and paid separately.

- **It is state by state**: Rates, thresholds and deductions differ. Many of the surrounding rules were aligned from 2007, including grouping, allowances and work across borders, so the same concepts recur with different numbers[^1].
- **Grouping catches people out**: Related businesses are assessed as one group with one threshold between them, and the test is broader than a corporate group[^2].
- **Interstate wages shrink the threshold**: Wages paid in other states count when working out how much of a state's threshold you can claim[^2].
- **The wage definition is wider than pay**: Superannuation, fringe benefits, share schemes and many contractor payments are wages for this purpose, even when payroll does not treat them that way[^3].
- **Large employers pay more**: Victoria and Queensland add further charges for them[^4][^5]. The ACT sets its general rate by the group's Australia-wide wages[^9], and the Northern Territory has had a higher rate for its largest employers since 1 July 2026[^10].

## The workflow

```steps
Liability assessment :: Wages measured against each jurisdiction's threshold, with grouping and interstate wages considered before registration.
Registration :: Registered in every jurisdiction where the threshold is exceeded.
  - Group members are identified and one is nominated where the jurisdiction uses a designated group employer.
Wage allocation :: Each employee's wages are assigned to one jurisdiction per month.
  - Work wholly in one state is taxed there.
  - Work across states goes first to the employee's principal place of residence, then to the employer's address[^6].
Contractor review :: Payments through accounts payable are tested against the contractor rules of each jurisdiction.
Monthly return :: Lodged and paid per jurisdiction, on that jurisdiction's cycle.
Annual reconciliation :: Full-year wages reconciled and the position trued up.
  - The annual return stands in for the June monthly return, and due dates are not the same everywhere[^1].
Grouping review :: Revisited whenever the corporate structure, ownership or contracting arrangements change.
```

> The taxable wage base rarely matches gross pay in the payroll system. Build the mapping as a reportable classification on the wage type rather than as a spreadsheet adjustment at lodgement, or the reconciliation becomes an annual archaeology exercise.

## What a current-state map usually misses

```checks
The return spreadsheet :: Payroll exports wages and someone in finance adds super, fringe benefits and contractors by hand. The real taxable wage definition lives in that file.
Contractor payments :: They are in accounts payable, coded to an expense account, with no record of days worked or labour content.
Another entity's staff :: People employed by one company who mainly work for another can create a group[^2]. Nobody on the payroll side is asked.
The remote worker who moved :: An employee moves interstate and updates their address. No step asks whether their work location or tax state changed.
Fringe benefits timing :: The figure comes from the annual fringe benefits return, prepared by a different team on a different year end.
The second payroll :: Executive or acquired-entity payrolls are added at year end, if someone remembers.
```

## What you need in place

- **Wages classified by jurisdiction**: Driven by where the work is performed and, for people who work across states, by where they live. Where they are paid from comes late in the test, not first[^6].
- **Residential address kept current**: It is a payroll tax input for mobile staff, so an old address is a tax error.
- **A taxable wage mapping**: Every wage type, benefit and contractor payment flagged as taxable or not, per jurisdiction. It is a separate mapping from [superannuation](/guides/superannuation).
- **Grouping documented**: Who is grouped with whom, on what basis, reviewed on a cycle.
- **Contractor assessment**: The contractor provisions catch arrangements that are not employment. Exemptions depend on facts you have to be able to prove.
- **Reconciliation evidence**: Payroll to return to ledger, retained for the audit that eventually comes.

## Questions to ask

```qa
Jurisdictions :: In which states do we exceed the threshold? :: Answer it per state and per group, including wages in other states, not for the organisation as a whole.
Allocation :: How do we decide which state a wage belongs to? :: Apply the nexus test each calendar month: where the work was done, then the employee's residence, then the employer's address, then where wages are paid[^6].
Grouping :: Who are we grouped with, and when was that last reviewed? :: Test related corporations, shared employees, common control and traced interests above 50 per cent. Businesses that share a member can be pulled into one larger group[^2].
Exclusion :: Can a member be left out of the group? :: Sometimes, if its business is substantially independent. Related corporations cannot be excluded under the NSW rules[^2].
Contractors :: Have contractor payments been assessed against the contractor provisions? :: Take the accounts payable list, remove clear goods purchases, and test the rest contract by contract.
Day counts :: Can we evidence the days a contractor worked? :: In NSW one exemption covers up to 90 days in a financial year, any part day counts as a day, and going over makes the whole year's payments taxable[^7].
Wage types :: Is every wage type mapped to a taxable status? :: If the mapping is a spreadsheet, it is already out of date.
Surcharges :: Do we cross a surcharge or higher rate line in any state? :: Queensland's mental health levy is tested on the group's Australian taxable wages, then charged on Queensland wages[^5]. The ACT and the Northern Territory also look at Australia-wide wages[^9][^10].
Currency :: When did we last check thresholds and rates? :: They change, and not in step across states. Name an owner and take the figures from each revenue office.
```

## Scope lines this usually becomes

```scope
Every pay code carries a taxable or exempt status for each jurisdiction :: configure :: Check the table allows a different answer per state for the same code.
Each employee's wages fall to one jurisdiction per month, using work location and residence :: validate :: Many products use a static state on the employee record. Test someone who worked in two states.
Contractor payments in accounts payable are flagged for payroll tax review at supplier set-up :: gap :: Needs a field on the supplier and a review step. Rarely standard.
Contractor days and labour content are recorded against the contract :: gap :: Usually a separate register. Decide who keeps it.
A monthly return report lists taxable wages by jurisdiction, entity and wage category :: configure :: Lodgement itself is normally on each revenue office's portal.
Group threshold and deduction are shared across entities in the calculation :: validate :: Often done outside payroll. Ask where the group position is held.
Taxable wages per return reconcile to payroll results and the ledger :: configure :: Include super, fringe benefits and contractors, or it will not reconcile.
Rates, thresholds and surcharges are held by effective date :: standard :: Confirm whether the vendor or your team loads them.
```

## Metrics and KPIs to track

```metrics
Registered jurisdictions :: Against jurisdictions where the threshold is exceeded.
Lodgement timeliness :: Returns lodged and paid by the due date, per jurisdiction.
Annual reconciliation variance :: Adjustment at reconciliation against monthly lodgements.
Wage type mapping coverage :: Wage types with a confirmed taxable status.
Contractor review coverage :: Contractor spend assessed against the provisions, as a share of all contractor spend.
Assessment adjustments :: Raised by a revenue office, with cause.
```

## Australian specifics

**Western Australia treats contractors differently.** Its published ruling works from the common law tests of employment and the whole working relationship, with separate rules for employment agents and for arrangements that reduce tax[^8]. The NSW rules start from the contract and deem many contractors to be employees unless an exemption applies[^7]. One national contractor rule in the system will be wrong somewhere.

**Working overseas.** In NSW, wages for work in another country are exempt where the person works overseas for more than six continuous months[^6]. Secondments need a start date the system can count from.

**Where the figures are.** The state and territory revenue offices keep a joint site with current rates, thresholds and harmonised rulings[^1]. Load from there, or from the individual office.

The wages come from [payroll](/guides/payroll), the contractor data from [accounts payable](/guides/accounts-payable), and the group structure from [consolidation and intercompany](/guides/consolidation-and-intercompany).

## Sources

```sources
Harmonised payroll tax overview :: Australian Revenue Offices :: https://payrolltax.gov.au/node/4 :: What is aligned across states, what differs, and annual return timing
Commissioner's Practice Note 009: Payroll tax grouping :: Revenue NSW :: https://www.revenue.nsw.gov.au/help-centre/resources-library/cpn/cpn009 :: How groups form, the shared threshold and exclusion
A-Z list of liable, exempt and non-liable payments :: Revenue NSW :: https://www.revenue.nsw.gov.au/taxes-duties-levies-royalties/payroll-tax/taxable-wages/a-z-list-of-liable-exempt-and-non-liable-payments :: Payments that count as wages beyond gross pay
Understanding payroll tax :: State Revenue Office Victoria :: https://www.sro.vic.gov.au/businesses-and-organisations/payroll-tax/understanding-payroll-tax :: Victorian surcharges for large employers
Calculating the mental health levy :: Queensland Revenue Office :: https://qro.qld.gov.au/payroll-tax/mental-health-levy/calculating/ :: Who pays the Queensland levy and how groups are tested
Nexus provisions for payroll tax :: Revenue NSW :: https://www.revenue.nsw.gov.au/taxes-duties-levies-royalties/payroll-tax/taxable-wages/nexus-provisions :: Which state wages belong to, and work overseas
Contractors: 90-day exemption (PTA035) :: Revenue NSW :: https://www.revenue.nsw.gov.au/help-centre/resources-library/rulings/payroll/pta035v2 :: Relevant contracts and how days are counted
Revenue Ruling PT 6.1 :: RevenueWA :: https://www.wa.gov.au/system/files/2025-07/ruling-pt6.pdf :: How Western Australia decides whether a contractor is an employee
Calculating payroll tax :: ACT Revenue Office :: https://www.revenue.act.gov.au/business-taxes-and-levies/payroll-tax/calculating-payroll-tax :: How Australia-wide and group wages set the ACT rate
Payroll tax rates and thresholds :: Territory Revenue Office :: https://treasury.nt.gov.au/dtf/territory-revenue-office/payroll-tax/payroll-tax-rates-and-thresholds :: The Northern Territory's higher rate for large employers
```
