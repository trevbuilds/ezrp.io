---
slug: payments
source: authored
checked: 2026-12-25
intro: >-
  The payment run is where an approved liability becomes money that has left the building.
  Everything upstream — matching, approval, delegation — exists to make this step safe, and everything downstream depends on it having been done accurately.
---

## Why it matters

A payment run is the most consequential routine transaction in the finance system. It is high-volume, largely automated, and hard to undo once released, which is an unusual and dangerous combination.

- **Hard to reverse**: Approval can be withdrawn; a released payment can only be recovered by asking, and one major bank warns that misdirected funds may be difficult to get back.[^1]
- **Concentrated**: One run can carry thousands of payments and millions of dollars on a single release.
- **Routine**: Familiarity erodes scrutiny. The control has to be structural rather than attentional.
- **Terms-sensitive**: Paying early costs working capital. Paying late costs supplier relationships and, for Commonwealth agencies, interest.[^2]

## The workflow

```steps
Payment proposal :: The system selects approved invoices due for payment against agreed terms, grouped by supplier and payment method.
  - Credit notes and prepayments are offset before the total is struck.
  - Invoices on hold or in dispute stay out, with a reason someone can read.
Review :: Someone independent of the approval chain reviews the proposal — totals, outliers, any supplier whose bank details changed recently.
Approval to release :: Authorisation to pay, at a level that matches the signed delegation of authority.
File generation :: The proposal becomes a bank-format file, [ABA](/guides/aba) for domestic bulk payment.
Lodgement :: The file is transmitted to the bank through the banking channel, and someone confirms the bank accepted it.
Posting and remittance :: Payments post to the ledger, clear the supplier's account, and remittance advice goes out.
Returned payments :: Payments the receiving bank cannot apply come back. The invoice is reopened, the bank details are corrected through the controlled route, and the supplier is paid again.
Reconciliation :: The payment run is matched against the bank statement.
```

> Review the proposal, not the file. By the time it is a file it is formatted for a machine, and nobody reads a fixed-width text file critically.

## What a current-state map usually misses

```checks
The urgent payment :: A manual transfer keyed straight into online banking because a supplier has stopped deliveries. It bypasses the proposal and gets matched to the invoice days later, if at all.
The invoice pulled out by phone :: Someone rings to hold one payment and it is removed from the run. No record says who asked or when it goes back in.
What happens after "sent to bank" :: Most maps stop at lodgement. Rejections, returned payments and the reopened invoice are where suppliers end up unpaid.
The other pay runs :: Payroll, refunds, grants, superannuation and card settlements leave the same account under different approvals. The [cash position](/guides/cash-management) needs all of them.
The leave cover :: Ask who released the run last January. If the answer is a shared login or a borrowed token, segregation of duties lapses every holiday period.
Supplier set-off :: The supplier is also a customer and staff net the two balances by hand. The ledger then shows a payment nobody can explain.
```

## What you need in place

- **Delegation of authority**: Approval limits configured to mirror the signed authority, with escalation above them. Configuration, not training.
- **Segregation of duties**: Create, approve and release are three roles. In a small finance team this is a design problem to solve, not an audit finding to accept later.
- **Payment terms by supplier**: Held as data, so the proposal selects correctly rather than defaulting everything to the same terms.
- **Bank detail change monitoring**: Any supplier whose bank details changed since the last run surfaces on the proposal for explicit attention.
- **Exception handling**: A defined path for held payments, partial payments and disputed invoices, so they do not accumulate as manual workarounds.
- **A dual banking channel**: Somebody other than the usual operator can lodge a run when they are away, without sharing credentials.

## Questions to ask

```qa
Independence :: Who reviews the proposal, and are they outside the approval chain? :: A reviewer who approved the invoices is checking their own work.
Delegation :: Do the release limits match the signed delegation exactly? :: Compare the configuration against the signed instrument line by line, not against what people believe it says.
Bank details :: Does the proposal flag suppliers whose banking changed recently? :: Hold the first payment after a change until someone confirms it by calling a number sourced independently.
Name checks :: Are account names checked against the bank, and at what point? :: Confirmation of Payee has run across Australian banks since July 2025.[^3] In business banking it can appear when a payee is added or edited,[^1] so ask your bank whether file payments are covered.
Terms :: Are we paying to terms, or paying everything on the same cycle? :: Paying early is a working-capital decision being made by default.
Timing :: Which payments must land the same day, and which rail carries them? :: Bulk files clear in scheduled exchanges on weekdays, except national public holidays.[^4] The New Payments Platform runs around the clock.[^3] Agree which cases justify the faster route.
Recovery :: What happens when a payment goes to the wrong account? :: Know the bank's recall process and its time limits before you need them.
```

## Scope lines this usually becomes

```scope
Payment proposal selects invoices by due date and supplier terms :: standard :: Core function. Clean the terms on supplier records first.
Release limits match the signed delegation and block anything above them :: configure :: Compare the workflow set-up with the signed instrument.
The proposal highlights every supplier whose bank details changed since the last run :: configure :: Often a report or alert rather than a default. Ask to see it on the review screen.
Nobody can both prepare and release the same run :: configure :: Test it with delegates and leave cover, not only the main users.
Bank acceptance and rejection messages update the run without rekeying :: validate :: Depends on what your bank returns and through which channel.
Returned payments reopen the invoice and notify the owner :: configure :: Statement rules may do this. Check it works at line level.
Urgent single payments go through the same approval as the main run :: configure :: Needs an off-cycle route people will use when they are in a hurry.
```

## Metrics and KPIs to track

```metrics
Days payable outstanding :: Average days taken to pay suppliers.
On-time payment rate :: Invoices paid on or before due date.
Early payment value :: Value paid before terms required, and the working capital it cost.
Payment run exceptions :: Payments held or failed per run, by reason.
Off-cycle payments :: Payments made outside the scheduled run, by count, value and reason.
Duplicate payment value :: Value of duplicates detected, and of those recovered after payment.
Unreconciled payments :: Payments not matched to a [bank statement line](/guides/bank-reconciliation) within one day.
```

## Australian context

- Domestic bulk payment runs use the ABA file format. The [EFT files](/guides/eft-files) guide covers the alternatives and what is happening to the clearing system underneath.
- [Superannuation](/guides/superannuation) needs its own data message alongside the money,[^9] so plan it as a separate process.
- **Large businesses**: The Payment Times Reporting Scheme requires entities above a consolidated revenue threshold, including corporate Commonwealth entities,[^7] to report every six months.[^5] The reports go on a public register.[^8]
- **Commonwealth agencies**: Under the pay on-time policy, non-corporate entities work to 20 calendar days, or 5 for Peppol eInvoices, until 31 December 2026.[^6] From 1 January 2027 the maximum becomes 10 business days however the invoice arrives, with interest on late payment.[^2] Change the terms in the system and the reports together. See [e-invoicing](/guides/e-invoicing).

## Sources

```sources
Confirmation of Payee in NAB Connect :: NAB :: https://www.nab.com.au/business/online-banking/nab-connect/help/payments/confirm-payee :: Name checks when payees are added or edited, difficulty of retrieving funds
RMG 417 Supplier Pay On-Time or Pay Interest Policy, from 1 January 2027 :: Department of Finance :: https://www.finance.gov.au/sites/default/files/2026-09/RMG-417_Application-of-the-Commonwealth-Supplier-Pay-on-Time-or-Pay-Interest-Policy_20270101.pdf :: New 10 business day maximum and interest
Payments System Board Annual Report 2026: policy issues :: Reserve Bank of Australia :: https://www.rba.gov.au/publications/annual-reports/psb/2026/payments-system-regulation-and-policy-issues.html :: Confirmation of Payee launch, New Payments Platform availability
BECS Procedures, version E071 :: AusPayNet :: https://auspaynet.com.au/sites/default/files/2025-07/BECS%20Procedures%20-%20Version%20E071%20-%20Effective%201%20September%202025%20-%20Public.pdf :: Scheduled weekday file exchanges
Payment Times Reporting Scheme :: Treasury :: https://treasury.gov.au/small-business/PTRS :: Who reports and how often
RMG 417 Supplier Pay On-Time or Pay Interest Policy, current :: Department of Finance :: https://www.finance.gov.au/procurement-and-grants/procurement/procurement-guidance/rmg-417-supplier-pay-time-or-pay-interest-policy :: Payment terms in force until 31 December 2026
Information sheet 10: Reforms to Payment Times Reporting :: Payment Times Reporting Regulator :: https://paymenttimes.gov.au/guidance/regulatory-resources/information-sheet-10 :: The consolidated revenue test and corporate Commonwealth entities
Regulator's update, August 2026 :: Payment Times Reporting Regulator :: https://paymenttimes.gov.au/sites/ptrs.gov.au/files/2026-08/regulators-update-august-2026.pdf :: The public reports register
SuperStream for employers :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-contributions/how-to-pay-super/superstream-for-employers :: Contribution data sent with the payment
```
