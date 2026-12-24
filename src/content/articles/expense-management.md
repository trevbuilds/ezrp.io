---
slug: expense-management
source: authored
checked: 2026-12-25
intro: >-
  Expense management covers what staff spend on the organisation's behalf: claims paid back to them, and corporate cards the organisation settles.
  The amounts are small, the volume is high, and each line carries a GST question, a fringe benefits question and a chance to pay for something twice.
---

## Why it matters

- **Spend without a purchase order**: The money is gone before anyone approves it, so approval is a check after the fact.
- **GST**: A credit needs evidence, and the evidence sits in someone's pocket.
- **Fringe benefits tax**: Paying a private cost can create a taxable benefit.[^1] The facts that settle it are known on the day and forgotten by FBT time.
- **Card risk**: Auditors keep finding missing receipts, split transactions and approvers junior to the cardholder.[^2]
- **Goodwill**: A late reimbursement is an interest-free loan from an employee.

## The basic expense management workflow

A claim starts with a receipt. A card line starts with a bank transaction that already happened. Both should meet at coding.

```steps
Policy and limits set :: Who may spend, on what, up to how much, and what needs approval first.
Card issued or access given :: Bank limits and blocked merchant types match the delegation, and the holder signs the terms.
  - The terms cover recovery of personal spend.
  - The card is tied to the employee record, so leaving triggers cancellation.
Spend captured :: The receipt is photographed at the time, or the card feed drops in the line for the holder to complete.
Transaction coded :: Expense type, cost centre or project, purpose and tax treatment are recorded.
  - GST comes from the evidence, never assumed as one eleventh.
  - Attendees are recorded for entertainment.
  - Private portions are split out.
Policy checks run :: Missing receipts, duplicates and split purchases are flagged before the approver sees them.
Approval :: Someone with the delegation, senior to the spender and not a beneficiary, approves.
Card reconciled :: Completed lines, the statement and the card liability account are agreed, and overdue lines chased.
Reimbursement and settlement :: Employees are paid. The card issuer is paid on its due date, whether or not every line is complete.
Tax and ledger posting :: GST, FBT and project recharges post to the right accounts, with the evidence attached.
```

## What a current-state map usually misses

```checks
The executive assistant :: They hold the logins and submit for the executive. The system shows the executive certifying spend they have never looked at.
Approval upwards :: The chief executive's card is approved by someone who reports to them. Find out who really reviews it.
The shared card :: One card sits in a drawer at a depot or site office. Nobody can say who made a given purchase.
Paid on the card and claimed as well :: The same receipt goes through both routes, or accounts payable pays the invoice too. The checks sit in separate systems.
The FBT spreadsheet :: Once a year someone rereads twelve months of descriptions and guesses who attended each lunch.
Uncoded at month end :: The issuer is paid but the lines have no coding. Finance parks them in suspense and the balance grows.
The leaver's card :: Transactions land after the last day, and nobody owns the uncoded lines or the personal spend not yet repaid.
```

## How a business implements it

### For small businesses

- **Cards over claims**: A few cards with low limits leave fewer reimbursements.
- **Receipt on the spot**: Use the capture app that comes with your accounting package.
- **Private spend**: Keep it off the business card. If it happens, repay it that week.

### For medium-sized enterprises

- **Direct card feeds**: Staff complete lines instead of creating them.
- **Expense types that carry tax**: Set GST and FBT treatment on the type. Let the traveller pick "client lunch".
- **Deadlines with a consequence**: Remind, tell the manager, then suspend the card.

### For large enterprises

- **One policy, many entities**: Hold rules once, with local tax and allowance variations.
- **Risk-based audit**: Pass low-risk lines, sample them, and put people on the exceptions.
- **Connect travel**: Match bookings, cards and claims for the same trip.

> Teams argue about receipt capture and overlook coding. If staff see forty expense types in finance language, they pick the first plausible one, and GST and FBT are wrong from there on.

## What solutions are out there?

The options are an expense module in the ERP, a specialist product, or a card whose software comes with it.

- **SAP Concur Expense**: Expense reports, receipt capture and card matching.
- **Oracle Fusion Expenses**: Expense module in Oracle's financials, with three ways to settle cards.[^3]
- **Dynamics 365 expense management**: Claims, card import and policy checks in Microsoft's suite.
- **ProSpend Expense Manager**: Australian and New Zealand product with FBT classification at entry.
- **Zoho Expense**: Claims and approvals over the corporate cards you already have.
- **Expensify**: Receipt capture, reimbursement and its own card.
- **Hubdoc from Xero**: Receipt and bill capture for small business accounting.

The choice turns on whether your bank's card feed is supported and how well GST and FBT coding reach the ledger.

## Configuring the solution

Agree the policy before anyone configures a rule.

```qa
Scope :: Which spend belongs on a card, a claim or a purchase order? :: Write the boundary in one table. Send repeat suppliers back to [procurement](/guides/procurement).
Card liability :: Who pays the issuer, and who pays for personal items? :: Choose company pay, individual pay or a mix. In one common design, personal items on a company-paid card reduce the next reimbursement.[^3]
Card feed :: How do transactions arrive and find the right person? :: Settle format and frequency with the issuer first.[^3] Name who fixes rejected lines. Do not store full card numbers.
GST evidence :: What must be held before a credit is claimed? :: A tax invoice or receipt, and above the ATO's threshold a tax invoice.[^4] When it is missing, block the credit and still pay the employee.
Card statements :: Can the statement stand in for a tax invoice? :: Only with the detail the ATO instrument lists, and policies on private use and double claiming.[^5] The instrument dates from 2017, so check it is still in force, then ask the issuer.
Allowances :: Is this a reimbursement or an allowance? :: A fixed amount is an allowance, with no GST credit. A rate per kilometre earns none either.[^4] Route it to [payroll](/guides/payroll).
FBT capture :: Which facts are needed at entry? :: Private portion and any declaration. For entertainment: date, cost, kind, place, and whether each recipient is staff, an associate or someone else.[^6]
Personal spend :: How is it repaid, and on what authority? :: A pay deduction usually needs the employee's genuine written agreement.[^7] Prefer direct repayment, and track the balance as a receivable.
Reimbursement route :: Payables or payroll? :: Pick one. Payables needs employee bank details that stay in step with [core HR](/guides/core-hr).
```

## Scope lines this usually becomes

```scope
Staff photograph a receipt and submit a claim from a phone :: standard :: Check offline use for field staff.
Card transactions load daily and reach the right cardholder without manual upload :: configure :: Depends on the issuer. Get the feed specification before signing.
A claim that repeats a card transaction or an earlier claim is blocked :: configure :: Ask whether it also sees supplier invoices.
Entertainment cannot be submitted without attendees and their type :: configure :: One mandatory field saves the FBT clean-up.
FBT lines reach the tax team with evidence, by FBT year :: gap :: Often an extract and a workpaper.
Overdue card lines remind the holder, tell the manager, then suspend the card :: validate :: Suspension needs a link to the issuer.
Personal spend is recorded as owed and tracked until repaid :: configure :: Agree the wording with HR first.
A leaver's card is cancelled and open lines reassigned on the last day :: configure :: Needs the leaver event from HR.
```

## Metrics and KPIs to track

```metrics
Reimbursement cycle time :: Days from submission to money in the employee's account.
Card lines complete on time :: Share coded, evidenced and approved by the deadline.
Uncoded card balance :: Value paid to the issuer and still in suspense at month end.
Missing evidence rate :: Lines needing a tax invoice without one, and the GST forgone.
Personal spend outstanding :: Value owed by staff, with age.
Duplicate value stopped :: Value caught across claims, cards and supplier invoices.
Off-contract spend :: Spend with suppliers who should have had a purchase order.
```

## Australian specifics

- **Cards and claims differ for FBT**: Goods bought on the company card are not expense payment benefits. They fall under the property or residual rules.[^1]
- **Otherwise deductible rule**: It can reduce the taxable value when the employee could have claimed the cost, if you hold the records. From 1 April 2027 it stops applying to salary sacrificed expenses covered by the new standard deduction.[^1]
- **Meal entertainment**: One valuation method covers the whole FBT year,[^6] so choose with the tax team before you design the fields.
- **Entertainment and GST**: Where the cost is not deductible, there is no GST credit either.[^4] See [GST and BAS](/guides/gst-and-bas).

## Sources

```sources
Expense payment fringe benefits :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/fringe-benefits-tax/types-of-fringe-benefits/expense-payment-fringe-benefits :: When a benefit arises, card purchases, otherwise deductible rule and 2027 change
Management of corporate credit cards :: Australian National Audit Office :: https://www.anao.gov.au/work/insights/management-of-corporate-credit-cards :: Common audit findings
Implementing Expenses, 26D :: Oracle :: https://docs.oracle.com/en/cloud/saas/financials/26d/faiex/implementing-expenses.pdf :: Card payment options, personal items, card files
GST and employee reimbursements :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/in-detail/rules-for-specific-transactions/gst-and-employee-reimbursements :: Evidence, allowances, entertainment
Waiver of Tax Invoice Requirement (Corporate Card Statements) 2017 :: Australian Taxation Office :: https://www.ato.gov.au/law/view/pdf/ldt/wti2017-005.pdf :: Card statements in place of tax invoices
Taxable value of entertainment-related benefits :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/fringe-benefits-tax/types-of-fringe-benefits/entertainment-related-fringe-benefits/calculating-the-taxable-value-of-entertainment-related-benefits :: Methods and records
Deducting pay :: Fair Work Ombudsman :: https://www.fairwork.gov.au/pay-and-wages/deductions-and-related-issues/deducting-pay :: Written agreement to deductions
```
