---
slug: contract-management
source: authored
checked: 2026-12-25
intro: >-
  Contract management is what happens between signing a supplier contract and closing it: knowing what was agreed, checking it is delivered, and controlling every change to price, scope and end date.
  Most of the money is lost here, through dates that pass unnoticed and variations nobody adds up.
---

## Why it matters

- **Lapsed contracts**: The end date passes, the supplier keeps working, and you have less say over price and terms.
- **Scope that grows**: Small variations can add up to a deal that should have gone back to market.[^2]
- **Unclaimed remedies**: Rebates and service credits are worth nothing until somebody claims them.
- **Paper management**: A 2019 audit of HealthShare NSW found management plans for 21 of 122 whole-of-government or whole-of-health contracts. Some records claimed plans that did not exist.[^3]
- **Public disclosure**: NSW agencies have a deadline to publish larger contracts with private suppliers, and another for each material variation.[^4]

## The basic contract management workflow

It starts when the contract is signed and ends when the last obligation is released.

```steps
Contract registered :: The signed copy is recorded before the first order.
  - Capture owner, supplier, value, start and end dates, notice date, options and securities.
Terms made usable :: Rates, ceiling and dates are loaded where [orders](/guides/purchase-orders-and-receipting) and invoices will be tested against them.
Obligations scheduled :: Reports, insurances, reviews and milestones each get an owner and a due date, on both sides.
Performance checked :: The contract manager compares what was delivered with what was promised.
  - Test the supplier's figures against your own records.
  - Follow agreed service credits through to the invoice.
Spend tracked :: Orders, receipts and invoices are compared with approved value, including work in progress.
Variations controlled :: Each change states its reason, cost, time and scope effect, and shows the new contract total.
  - Commonwealth guidance wants the change signed before any extra goods or services are supplied.[^1]
  - Update the register, the order and the budget together.
Option or exit decided :: Before the notice date, performance and value are assessed, then the contract is extended, retendered or ended.
  - WA's audit office expects an option in the original contract, a documented performance check, and approval before the term expires.[^2]
Contract closed :: Final claims, retention, securities, access, assets and data are settled, then the contract is blocked for ordering.
```

## What a current-state map usually misses

```checks
The register that starts and stops with procurement :: It lists contracts procurement ran. Leases, software subscriptions, [labour hire](/guides/contingent-workforce) and anything a business unit signed are somewhere else.
The notice date :: The register holds the end date. The decision was due months earlier, and the auto-renewal has already happened.
Work that starts on a conversation :: The site or project team agrees the extra work and the paperwork follows the invoice. Commonwealth guidance warns that conduct, a conversation or an email can legally vary a contract.[^1]
Raising the order to fit the invoice :: An invoice blocks and the buyer lifts the order value. The contract total and its approval never move.
Variations approved one at a time :: Each approver sees the change in front of them. Ask who sees the running total, and what happens when it passes their delegation.
Performance figures taken on trust :: The supplier writes its own scorecard. In the HealthShare audit one supplier reported against an easier target than the contract set, and the health district did not notice.[^3]
Securities in a drawer :: Bank guarantees sit in a safe with expiry dates nobody watches. Retention is a ledger balance with no list by contract.
The contract manager who left :: The register still names them. Alerts go to a closed mailbox and the side agreements go with the person.
```

## How a business implements it

### For small businesses

- **One list**: Keep supplier, owner, value, end date and notice date in one place, with the signed copy linked.
- **Two reminders**: Set one for the notice date and an earlier one to decide what you want.
- **Written changes**: Agree extra work and its price in writing before it starts.

### For medium-sized enterprises

- **Tiers**: Give high-risk contracts a plan and regular reviews. Others need an owner and a reminder.
- **Order linkage**: Tie every order to its contract so spend is counted by the system.
- **Variation form**: Show running total, reason and revised end date.

### For large enterprises

- **One register, several buyers**: Cover every entity and business unit, including contracts [procurement](/guides/procurement) never saw.
- **Clause data**: Hold indexation, rebates and termination rights as fields for the contracts that matter.
- **Portfolio view**: Review expiries well ahead, so retenders do not land together.

> A contract can have money left and no time, or time left and no money. Track both.

## What solutions are out there?

The market splits between the contract record inside the ERP and tools built for documents and clauses.

- **ERP purchasing agreements**: Hold price, quantity or value and dates, and count orders against them.
- **Dynamics 365 purchase agreements**: Can cap total orders over a set period. Change the price on an order line and it stops counting.[^7]
- **Contract lifecycle suites**: Handle drafting, signature, clause libraries and obligations.
- **Project and construction contract tools**: Manage progress claims, variations, retention and extensions of time beside [project costing](/guides/project-costing).

The choice turns on whether your risk sits in the wording of contracts or in the spend against them.

## Configuring the solution

Settle these before loading contracts.

```qa
Scope of the register :: Which agreements must be in it? :: Set a value and risk rule, then list exclusions. Decide where leases sit with [lease accounting](/guides/lease-accounting).
Contract value :: What does the number include? :: Hold original value, approved variations, unexercised options and contingency as separate fields.
Order control :: Block or warn when an order exceeds the contract? :: Block on expiry, and on ceiling for high-risk types. Test requisitions too: in Dynamics 365 they can ask for more than the agreement's maximum.[^7]
Variation approval :: Which figure drives the delegation? :: The new contract total. Routing on the increase lets changes be split.
Price review :: Who works out indexation, and how do new rates take effect? :: Name them. Load dated rates with approval, so old deliveries keep the old price in [matching](/guides/3-way-matching).
Retention :: Where is it held and released? :: Deduct by rule on the claim, keep a balance per contract, and trigger release from a completion event.
Ownership :: What happens when the owner leaves? :: Reassign as an [offboarding](/guides/offboarding) task. No active contract without an active owner.
Migration :: Which contracts move, and at what value? :: Load active ones with spend to date. A contract that starts at zero hides the overrun.
```

## Scope lines this usually becomes

```scope
Every active contract has an owner, value, end date, notice date and signed copy :: configure :: Make them mandatory fields. Test with an inactive owner.
Contract owners are warned before the notice date and again before expiry :: configure :: Check alerts escalate when nobody acts.
Orders after contract expiry or above its remaining value are stopped :: configure :: Ask whether requisitions and invoices without orders are caught.
Remaining value counts open orders as well as invoices :: validate :: Depends on which purchases carry the contract number.
Variations route for approval on the new contract total :: configure :: Many products route on the change alone.
A variation updates contract, order and forecast from one approval :: gap :: Often three records in two systems.
Retention is withheld from claims and tracked by contract until released :: validate :: Common in project modules. Often missing in basic payables.
Bank guarantees and bonds are listed with amount, holder and expiry :: gap :: Usually an extension or a treasury tool.
Contracts and variations due for public disclosure are listed with their deadline :: configure :: Public sector only. Publishing may still be manual.
```

## Metrics and KPIs to track

```metrics
Decisions before notice date :: Extend or exit decisions approved before the notice date, divided by decisions due.
Spend outside contract :: Invoiced value on expired contracts or above approved value.
Variation growth :: Approved variations divided by original value, by contract and by owner.
Retrospective variations :: Share approved after the work started.
Register completeness :: Contracted suppliers with a full record, divided by suppliers paid above your threshold.
Remedies recovered :: Service credits and rebates received, divided by those due.
```

## Australian specifics

- **Commonwealth**: Entities report variations above a set value on AusTender within 42 days of entering into them.[^1]
- **NSW disclosure**: Agencies publish contracts with private suppliers above the threshold within 45 working days of taking effect. A material variation must be reflected in the register within 45 working days too.[^4]
- **Victorian disclosure**: Agencies publish goods and services contracts above the threshold within 60 days of award. Extension options are noted at first, and the value is updated when one is exercised.[^5]
- **NSW retention**: On projects above a set value, head contractors hold subcontractors' retention in a trust account. They also give each subcontractor a ledger at least every three months, unless another interval of up to six is agreed in writing.[^6]
- **Victorian construction contracts**: Since 15 April 2026 a term allowing payment, or release of a performance security, later than 20 business days after the claim is served has no effect. Drawing on a security needs written notice and at least five business days. Existing contracts are covered, subject to transitional rules. Domestic building contracts are generally excluded.[^8]
- **Queensland trust accounts**: Trust accounts still apply to eligible state government building contracts, and to larger private, local government and statutory authority ones. The 2025 phases for smaller contracts were paused, and further changes are planned.[^9] Check the regulator's current rules before you set up payment.

## Sources

```sources
Contract variations :: Department of Finance :: https://www.finance.gov.au/procurement-and-grants/procurement/procurement-guidance/buyright/contract-variations :: Approval before work, informal variations and Commonwealth reporting
Local government contract extensions and variations: better practice principles :: Office of the Auditor General for Western Australia :: https://audit.wa.gov.au/reports-and-publications/reports/local-government-contract-extensions-and-variations/appendix-1/ :: Cumulative effect of variations, delegations and checks before extension
Ensuring contract management capability in government: HealthShare NSW :: Audit Office of New South Wales :: https://www.audit.nsw.gov.au/our-work/reports/ensuring-contract-management-capability-in-government---healthshare-nsw :: Missing plans, inaccurate records and unchecked supplier reporting
Contract disclosure :: buy.nsw :: https://www.info.buy.nsw.gov.au/buyer-guidance/source/after-awarding-a-contract/disclosure-obligations :: NSW disclosure classes, deadlines and variations
Contract disclosure: goods and services guide :: Buying for Victoria :: https://www.buyingfor.vic.gov.au/contract-disclosure-goods-and-services-guide :: Victorian deadline and treatment of options and variations
Retention money :: NSW Government :: https://www.nsw.gov.au/housing-and-construction/compliance-and-regulation/security-of-payment/retention-money :: Trust account and ledger duties for head contractors
Purchase agreements :: Microsoft :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/procurement/purchase-agreements :: How an ERP agreement caps and counts orders
Changes affecting construction contracts :: Building and Plumbing Commission (Victoria) :: https://www.bpc.vic.gov.au/builders/security-of-payment/changes-to-the-sop-act/changes-affecting-construction-contracts :: Payment, security release and notice rules from April 2026
Deconstructing the Building Reg Reno :: Queensland Building and Construction Commission :: https://qbcc.qld.gov.au/licences/licensing-reforms/deconstructing-building-reg-reno :: Which contracts the trust account framework still covers
```
