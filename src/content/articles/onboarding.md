---
slug: onboarding
source: authored
checked: 2026-12-25
intro: >-
  Onboarding is the first thing a new employee experiences and the first test of whether the systems agree with each other.
  A starter with no access, no equipment and no pay record is not an administrative inconvenience; it is a retention risk on day one.
---

## Why it matters

Onboarding crosses many systems — HR, payroll, identity, facilities, learning — and each hand-off is a place it can stall.

- **It is visible**: Every failure is experienced personally by someone forming their first impression.
- **It is time-bound**: Day one arrives whether the provisioning finished or not.
- **It sets up compliance**: Right to work, qualifications and mandatory training are captured here or not at all.

## The workflow

```steps
Offer acceptance :: The candidate accepts and becomes a pending employee. See [talent acquisition](/guides/talent-acquisition).
Record creation :: The [employee record](/guides/core-hr) is created against an approved position.
Pre-boarding :: Documents, right to work, bank and super details, and mandatory forms collected before day one.
  - In Australia: tax file number declaration, super fund choice and the required information statements.
  - Bank details confirmed with the person, by a route other than the email they arrived in.
Provisioning :: Identity, access, equipment and workspace prepared, triggered by the HR record.
Day one :: Induction, safety, systems access, and a manager who knows they are coming.
Probation and follow-up :: Check-ins scheduled, [mandatory training](/guides/learning-and-development) tracked to completion, and the probation decision made before the date passes.
```

> Provisioning should be triggered by the HR record, not by an email to IT. Where it is an email, some proportion never gets sent, and nobody finds out until the person arrives.

## What a current-state map usually misses

```checks
Starters who begin before the paperwork is done :: The urgent hire who works from Monday and gets a record on Thursday. Pay, access and site induction all lag behind.
The equipment and access request form :: A separate form or email chain run by IT or facilities. If it is missing, provisioning looks automatic when it is not.
Rehires, transfers and conversions :: They skip parts of the process and nobody has written down which. Old access and old super details carry over.
Contractors and labour hire :: Onboarded by the hiring team with no HR step. They get access with no end date and no record of induction.
The probation date :: Kept in a manager's calendar. It passes without a decision, and the options that depended on it go too.
Copies of identity documents :: Passports and licences in inboxes and shared folders. Nobody is assigned to delete them.
```

## What you need in place

- **Right to work verification**: Captured and re-checked where visas expire.
- **Automated provisioning**: Access derived from the position, not requested ad hoc.
- **Pre-boarding collection**: Bank, super choice and tax declaration before the first [pay run](/guides/payroll).
- **Mandatory training tracking**: With a consequence for non-completion.
- **Manager preparation**: The receiving manager prompted before, not on, day one.

## Questions to ask

```qa
Trigger :: What starts provisioning — a record or a request? :: A request is a step that can be skipped.
Day-one readiness :: What share of starters have pay, access and equipment on day one? :: Measure it; assumptions here are usually generous.
Right to work :: How are expiring work rights monitored? :: Hold the end date as a field and re-check before it passes. The employer must check that a person can legally work in Australia.[^1]
First pay :: Does the starter make the first pay run after their start date? :: Compare start dates with the payroll cut-off. Agree what happens to someone who starts the day after it.
Training :: Is mandatory training tracked to completion or just assigned? :: Assignment is not evidence.
```

## Scope lines this usually becomes

```scope
Accepted offers create the employee record with no rekeying :: configure :: Easy inside one suite. An interface is needed if recruitment is separate.
New starters complete tax, super and bank details online before day one :: standard :: Check it handles choice, stapled and default funds in that order.
Access and equipment requests are raised from the hire record automatically :: configure :: Needs role-to-access rules that someone maintains.
Nobody can be paid or rostered until work rights evidence is recorded :: configure :: Decide who can override it, and log each override.
Visa end dates trigger a re-check before they pass :: configure :: Set the lead time and name who acts on the alert.
The right information statement is issued and its date recorded :: configure :: Casual employees need repeat issues. Test the later ones as well.
Payroll requests a stapled fund when no choice is made :: validate :: Ask whether the software supports it or someone uses ATO online services.
Probation end dates prompt the manager for a decision beforehand :: standard :: Agree what happens when there is no reply.
```

## Metrics and KPIs to track

```metrics
Day-one readiness :: Starters with pay, access and equipment ready.
Time to productivity :: Start to independent performance, by role family.
Mandatory training completion :: Within the required window.
Early attrition :: Leavers within the first six months.
```

## Australian specifics

These points apply in Australia only.

- **Tax file number**: Each employee completes a TFN declaration, or the online commencement forms. Someone who has applied for a TFN has 28 days to supply it. Without a TFN, an exemption or a pending application, you withhold at the top rate plus Medicare.[^2] Put a timer on it, because the change of rate is easy to miss.
- **Work rights**: The check is on you as the employer. Citizens and permanent residents can work without limits. Some visa holders can work only a limited amount, and some cannot work at all.[^1] Record the condition as well as the end date, so that rostering can respect a limit on hours.
- **Super**: Offer a choice of fund. You can request the stapled fund from the time the offer is accepted until the person chooses. The default fund is used only when there is neither.[^3] Since 1 July 2026 the first contribution must reach the fund within 20 business days of payday.[^4]
- **Information statements**: Every new employee gets the Fair Work Information Statement before they start or as soon as possible after. Casuals also get the casual statement, and fixed term employees get the fixed term one when they enter the contract.[^5]
- **Casuals**: The Casual Employment Information Statement goes to new casuals before they start or as soon as possible after. Employers with 15 or more employees give it again at 6 and 12 months, then every 12 months. Smaller employers give it again at 12 months.[^6]

## Sources

```sources
Hiring someone in Australia :: Department of Home Affairs :: https://immi.homeaffairs.gov.au/visas/employing-and-sponsoring-someone/hire-someone-in-australia :: The employer's duty to check work rights
Tax file number and withholding declarations :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/payg-withholding/payments-you-need-to-withhold-from/payments-to-employees/tax-file-number-and-withholding-declarations :: TFN declaration, the 28-day window and withholding without a TFN
Stapled super funds for employers :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/setting-up-super-for-your-business/offer-employees-a-choice-of-super-fund/stapled-super-funds-for-employers :: When to request a stapled fund, and the order of funds
Paying super for a new employee or fund :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-on-payday/paying-super-for-a-new-employee-or-fund :: The 20 business day window for a first contribution
Before starting employment :: Fair Work Ombudsman :: https://www.fairwork.gov.au/starting-employment/before-starting-employment :: Which information statement goes to which new employee, and when
Casual employment changes :: Fair Work Ombudsman :: https://www.fairwork.gov.au/about-us/workplace-laws/legislation-changes/closing-loopholes/casual-employment-changes :: When the Casual Employment Information Statement must be given
```
