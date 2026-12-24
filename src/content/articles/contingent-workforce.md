---
slug: contingent-workforce
source: authored
checked: 2026-12-25
intro: >-
  A contingent workforce is everyone who works for you without being on your payroll: independent contractors, labour hire workers and agency staff.
  Procurement, managers, IT and accounts payable each see part of them, so often nobody knows how many there are.
---

## Why it matters

- **Wrong label**: An ABN and an invoice do not make someone a contractor.[^1]
- **Super missed**: Contractors paid mainly for their labour are generally owed super, even with an ABN.[^4]
- **Unlicensed supply**: Victoria, Queensland and South Australia penalise businesses that use an unlicensed labour hire provider.[^7][^8][^9]
- **Paying for nothing**: At one NSW department, internal audit found contingent workers paid after their contracts had ended.[^11]
- **Open doors**: Accounts and passes with no end date stay live after the person has gone.

## The basic contingent workforce workflow

The engagement needs its own record, with a start, an end and an owner, before the person arrives.

```steps
Need defined :: The manager states the work, the expected length and why an employee will not do.
  - Choose the route: independent contractor, labour hire or a statement of work.
Status assessed :: A trained reviewer assesses the real working arrangement, records why, and repeats it when duties change.
  - Assess employment status and super separately. The tests differ.
Provider checked :: The supplier is approved, insured and, for labour hire, licensed where the work is done.
Engagement approved :: Rate, margin, maximum hours or value, end date and cost code are agreed on an order.
Worker onboarded :: The person is identified, inducted and given only the access the work needs.
  - Every account and pass carries the engagement end date.
  - Agree with the provider who covers which [safety](/guides/health-and-safety) training and supervision.
Time approved :: The person who saw the work approves the hours, overtime and expenses each period.
Invoice matched and paid :: Billed hours and rates are tested against approved time and the agreed rate card.
  - Super and contractor reporting are picked up from the same record.
Extended or ended :: An extension goes back through approval. At the end, [close off](/guides/offboarding) access, equipment, handover and final invoices.
```

## What a current-state map usually misses

```checks
The headcount nobody holds :: HR counts employees and accounts payable counts invoices. Ask who can produce a list of names with end dates.
The rolling extension :: A three-month engagement is in its third year, extended by email. A 2017 NSW audit cited public service data showing nearly 60 per cent of contingent workers had contracts longer than the recommended six months.[^11]
Three end dates :: Contract, purchase order and login each hold a date. Extending one leaves the others behind.
Hours approved in the agency's system :: Often by a cost centre manager who was not on site. The invoice arrives as one total, and accounts payable cannot see the hours behind it.
The provider behind the provider :: Your agency is short, so it borrows workers from another. The licence check stopped at the first name.
The statement of work that is really hours :: The order says deliverables and the invoice says days. It dodges the headcount and the classification check.
The sole trader in accounts payable :: The invoice is mostly labour. It is paid on supplier terms and never reaches the person who works out super.
The login passed to the next person :: A new agency worker uses the last one's account because set-up takes longer than the shift.
```

## How a business implements it

### For small businesses

- **One list**: Keep name, provider, end date, rate and supervisor in one place.
- **Ask first**: Settle status and super before the first job, and keep the reasoning.
- **Register check**: Look up the labour hire licence yourself, and save the result.

### For medium-sized enterprises

- **Order per engagement**: Stop invoices that pass its end date or ceiling.
- **Record in HR**: Hold non-employees as their own worker type.
- **Monthly review**: Have managers confirm, extend or end each person.

### For large enterprises

- **One intake**: Use the same request for contractors, labour hire and statements of work.
- **Tenure limits**: Flag long engagements to someone other than the hiring manager.
- **Provider reviews**: Compare rates, fill times, safety and billing errors under proper [contract management](/guides/contract-management).

> Employment status and super are separate questions. Someone can be a contractor under workplace law and still be owed super, so record both answers.[^3]

## What solutions are out there?

The market splits by who owns the problem: procurement, HR or the site.

- **SAP Fieldglass Contingent Workforce Management**: Covers finding, engaging, paying and exiting external workers, with work orders and time tracking.
- **Workday VNDLY**: A vendor management system for contingent workers and statement of work engagements.
- **Managed service providers**: Run the agencies, and often the system, for you.
- **HR system with a non-employee type**: Gives each person a record, manager and end date.
- **Contractor compliance and site access tools**: Hold licences, inductions and gate records.

The choice turns on how many people and providers you have, and whether the trouble is cost, access or classification.

## Configuring the solution

Settle these with HR, procurement, payroll and IT together.

```qa
Worker types :: Which categories do you need? :: Separate independent contractor, labour hire, agency temp and statement of work. Each drives different checks.
Master record :: Which system creates the person? :: Pick one. Feed access, sites and [time capture](/guides/time-and-attendance) from it.
Classification :: Who decides, and on what evidence? :: A stored questionnaire and a named reviewer who is not the hiring manager.
Licence check :: When is it tested? :: At [supplier set-up](/guides/supplier-onboarding), at each engagement and on a cycle. Store the register result and date.
End dates :: Which date controls? :: The engagement date drives the order, account and pass. One extension updates all three.
Rate card :: How are overtime and margin tested? :: Load rates by role, day type and provider. Hold any line that differs.
Super :: How does the payables team know super is due? :: Flag the engagement, split labour from materials and pass it to [super processing](/guides/superannuation) when the invoice is paid.
Payroll tax :: Do these payments belong in the return? :: Ask whoever prepares [payroll tax](/guides/payroll-tax) and record why.
```

## Scope lines this usually becomes

```scope
Every non-employee has a record with provider, supervisor, start date and end date :: configure :: Check the licence cost of holding non-employees in HR.
No access or order is created until the status assessment is complete :: configure :: Needs a mandatory step across HR, procurement and IT.
Accounts and site passes switch off on the engagement end date unless extended :: gap :: Usually an integration with identity and gate systems.
Labour hire licences are checked against the state register before each engagement :: gap :: Usually a manual look-up. Ask what evidence is stored.
Approved hours, by person and day, are visible to whoever pays the invoice :: validate :: Depends on whether hours live in your system or the provider's.
Invoice lines that differ from approved hours or the rate card are held :: configure :: Needs line detail from the provider.
Contractors owed super are flagged, with the labour part calculated and paid on time :: gap :: Crosses payables and payroll.
Contractor payments needed for the annual ATO report are flagged by service type :: configure :: Confirm labour hire and materials-only invoices can be left out.
```

## Metrics and KPIs to track

```metrics
Active contingent headcount :: People with an open engagement, by type, provider and manager.
Past end date :: Engagements beyond their end date with access, hours or invoices still running.
Tenure :: Months since first engagement, counting every extension and change of provider.
Billing accuracy :: Share of invoice lines matching approved hours and rate.
Access removal time :: Hours from last day to the last account and pass closed.
Super timeliness :: Contractor super reaching the fund within the deadline, divided by payments due.
```

## Australian specifics

- **Contractor or employee**: Since 26 August 2024, constitutionally covered businesses look at the real substance of the relationship, including how it works in practice. Higher-earning contractors can opt out.[^1]
- **Sham contracting**: A business must not dismiss an employee to re-engage them as a contractor for the same or mostly the same work. It must also reasonably believe someone is a contractor before saying so.[^2]
- **Super test**: Super applies when a person is paid mainly for their own labour, must do the work themselves and is not paid for a result. Contract with a company, trust or partnership and you do not owe super for the person it employs.[^3]
- **Super timing**: Since 1 July 2026 the money must reach the fund within seven business days of payday. For invoiced work, payday is the day you pay the invoice.[^4]
- **Contractor payments report**: Businesses supplying building and construction, cleaning, courier and road freight, IT, or security services may have to lodge by 28 August. Outside building and construction, it depends on how much of your income those services earn.[^5]
- **What goes in it**: Report the full payment where an invoice mixes labour and materials, unless the labour is incidental. Materials-only payments and labour hire workers are left out.[^6]
- **Labour hire licensing**: South Australia extended licensing to all industries from 29 January 2026, and the grace period for newly covered providers ended on 29 July. Providers with an accepted application still pending have temporary exemptions.[^9] Queensland's scheme covers interstate and overseas providers who supply workers there.[^8] Victoria tells hosts to check the register and keep a record. Its definition of labour hire was set to change from 1 October 2026, so check its current guidance.[^7]
- **Host pay orders**: The Fair Work Commission can order that labour hire employees get at least what the host's own employees would be paid. A host must supply pay information when the provider asks in writing, and tell tenderers about the order. Hosts with fewer than 15 employees are outside it.[^10]

## Sources

```sources
Whole of relationship test :: Fair Work Ombudsman :: https://www.fairwork.gov.au/find-help-for/independent-contractors/whole-of-relationship-test :: How contractor status is decided and who can opt out
Sham contracting :: Fair Work Ombudsman :: https://www.fairwork.gov.au/find-help-for/independent-contractors/sham-contracting :: What a business must not do
Super for independent contractors :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/work-out-if-you-have-to-pay-super/super-for-independent-contractors :: When super applies, and the labour part
When to pay contractors super under Payday Super :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/business-bulletins-newsroom/when-to-pay-contractors-super-under-payday-super :: Timing for invoiced work since July 2026
Work out if you need to lodge a TPAR :: Australian Taxation Office :: https://www.ato.gov.au/Business/Reports-and-returns/Taxable-payments-annual-report/Work-out-if-you-need-to-lodge-a-TPAR/ :: Services covered, income test and due date
Payments businesses need to report in their TPAR :: Australian Taxation Office :: https://www.ato.gov.au/Business/Reports-and-returns/Taxable-payments-annual-report/Work-out-if-you-need-to-lodge-a-TPAR/Payments-businesses-need-to-report-in-their-TPAR/ :: What to include and leave out
Labour hire hosts :: Labour Hire Authority (Victoria) :: https://www.labourhireauthority.vic.gov.au/host/ :: Register checks and penalties for hosts
About the licensing scheme :: Labour Hire Licensing Queensland :: https://www.labourhire.qld.gov.au/about-licensing-scheme :: Who needs a licence and what users must do
Labour hire licensing reforms :: Consumer and Business Services (South Australia) :: https://cbs.sa.gov.au/campaigns/labour-hire-licensing-reforms :: The 2026 extension to all industries
Protected pay rates for labour hire employees :: Fair Work Ombudsman :: https://fairwork.gov.au/find-help-for/labour-hire-and-supply-chains/protected-pay-rates-for-labour-hire-employees :: Host duties under pay orders
Contingent workforce: management and procurement :: Audit Office of New South Wales :: https://www.audit.nsw.gov.au/our-work/reports/contingent-workforce---management-and-procurement :: Tenure, visibility and payments after contract end
```
