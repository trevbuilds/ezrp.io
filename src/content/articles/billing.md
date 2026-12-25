---
slug: billing
source: authored
checked: 2026-12-25
intro: >-
  Project billing turns recorded work into an invoice the client will pay, while revenue is recognised on its own accounting rules.
  It sits on the boundary between delivery and finance, which is why it is the step where value quietly leaks.
---

## Why it matters

Work that is delivered and not billed ties up cash, and some of it never gets billed at all. Work billed incorrectly is a dispute that delays the cash and damages the relationship.

- **It depends on capture**: Unrecorded time cannot be billed.
- **It depends on terms**: Fixed price, time and materials, milestone and capped arrangements bill differently. Construction work adds progress claims, variations and retention.
- **It drives recognition**: Recognition follows the transfer of control to the customer. The bill is a separate event.[^1]

## The workflow

```steps
Billable identification :: Recorded time and expense assessed against the contract terms, including approved variations.
Review :: A person reviews what will be billed before the client sees it.
  - Write-downs are made here with a reason code. A quiet edit to the timesheet hides the loss.
Invoice generation :: The invoice is produced with the detail the client's process requires, then sent by the route their payables team accepts, including [e-invoicing](/guides/e-invoicing) where they use it.
  - Progress invoices show work to date, less previous claims, less retention.
  - The retention comes off the payment and stays visible as money still to collect.
Dispute handling :: Queries worked without stalling the rest of the receivable.
  - Credit and re-bill keeps the original invoice intact.
Revenue recognition :: Revenue recognised over time or at a point in time, as AASB 15 requires. Over-time contracts need a measure of progress, applied the same way to similar work and remeasured each reporting date.[^1]
  - Work ahead of billing sits as a contract asset. It becomes a receivable when the right to payment is unconditional.[^2]
Work in progress management :: Unbilled work aged and actioned rather than accumulating.
Retention release :: Held amounts claimed when the contract or the law allows, from a diary someone owns.
```

> Ageing work in progress is where professional services firms lose money without noticing. The older the time, the harder it is to explain to the client, so set an age at which someone must bill it or write it off.

## What a current-state map usually misses

```checks
The billing spreadsheet :: Someone exports time, reshapes it to the contract and types the invoice. That sheet holds the real rates and caps.
Unapproved variations :: The work is done and the paper isn't signed. It sits in limbo, with no line on the map for who chases it.
Retention nobody diarised :: The release date passes and no one claims it. Ask for a list of retention held by client and due date.
Portal re-entry :: Large clients want the invoice keyed into their own portal with their own references. It is a step, a delay and a cause of rejection.
Write-offs by edit :: Hours are deleted or re-coded before billing so no write-off shows. The realisation rate looks better than it is.
The month-end revenue journal :: Finance posts percent-complete revenue from a workbook. If the map ends at the invoice, half the process is missing.
```

## What you need in place

- **Contract terms as data**: Rates, caps, milestones and what is billable held in the system, not in the engagement letter alone.
- **Timely time capture**: Weekly at worst; monthly makes billing archaeological.
- **Pre-bill review**: By someone who knows the client relationship.
- **A claims calendar**: Contract claim dates, payment due dates and retention releases, with an owner for each.
- **Client-ready invoice format**: Purchase order references and the detail their payables team requires.
- **Recognition rules**: Configured to the policy, including for fixed-price arrangements. See [revenue recognition](/guides/revenue-recognition).

## Questions to ask

```qa
WIP ageing :: How much unbilled work is over sixty days? :: List it by client and reason. Missing approvals and unsigned variations will stand out.
Terms :: Are contract rates and caps in the system? :: If they live in a document, billing will diverge from the agreement.
Review :: Who checks a bill before it goes? :: Unreviewed invoices generate disputes that cost more than the review.
Recognition :: Does recognition follow billing, or policy? :: They are not the same, and conflating them misstates revenue.
Write-offs :: Who approves them, and is the reason recorded? :: The reasons are the improvement backlog.
```

## Scope lines this usually becomes

```scope
Contract rates, caps and billable rules price recorded time without a manual step :: standard :: Load three real contracts in the demo, including a capped one.
Progress claims show work to date, previous claims, variations and retention :: configure :: The layout usually needs building to suit each client or contract form.
Retention is held as its own balance by contract, with a release date and alert :: configure :: Check both sides, held by clients and held from subcontractors.
Billing stops or warns when a contract cap or purchase order limit is reached :: standard :: Decide who can override it.
Fixed-price revenue is recognised on measured progress, separately from invoicing :: configure :: Agree the measure with finance and the auditor first.
Payment claim and payment schedule deadlines are calculated by state and contract :: gap :: Usually a construction product or a controlled calendar.
Every write-down and write-off carries a reason and an approver :: configure :: Block edits to approved timesheets or this line means nothing.
```

## Metrics and KPIs to track

```metrics
Work in progress :: Value unbilled, by age.
Realisation rate :: Billed value against recorded value.
Days to invoice :: Work completed to invoice issued.
Write-off value :: With reasons.
Dispute rate :: Invoices queried, by cause.
Retention overdue :: Value past its release date and not yet claimed.
```

## Australian specifics

If the work is construction or a related supply, state security of payment laws set claim and response times. They differ by state, so hold them as data per contract.

- **New South Wales**: Progress claims can be made monthly unless the contract says otherwise. A respondent has 10 business days to answer with a payment schedule, or becomes liable for the full claim.[^3][^4] Some head contractors must also hold retention money in trust.[^4]
- **Victoria**: The scheme changed on 15 April 2026. Reference dates and excluded amounts are gone, contract payment terms are capped at 20 business days after a claim, and claims can be made to release retention and other securities. It covers contracts signed before that date too, with some transitional exceptions,[^8] so rules written before then need replacing.[^5]
- **Queensland**: Eligible contracts need a project trust account, and cash retention withheld under them can need a retention trust account.[^6] The planned extension to smaller private projects was paused in February 2025, so check which contracts count now.[^7] Eligible work means separate bank accounts and ledgers, so raise it in [accounts payable](/guides/accounts-payable) and [cash management](/guides/cash-management) design as well.
- **Business days are not standard**: Victoria excludes 22 December to 10 January for certain timeframes.[^5] A generic working-day calendar will calculate the wrong date.

Get the contract and the current state rules checked by a lawyer before they are configured.

## Sources

```sources
AASB 15, recognition paragraphs :: AASB :: https://standards.aasb.gov.au/node/4000 :: Control, over-time and point-in-time recognition, measuring progress
AASB 15 Revenue from Contracts with Customers (periods from 1 July 2026) :: AASB :: https://standards.aasb.gov.au/aasb-15-dec-2022-0 :: Contract assets and receivables
About security of payment :: NSW Government :: https://www.nsw.gov.au/housing-and-construction/compliance-and-regulation/security-of-payment/about :: Monthly claims and the payment schedule deadline
Security of payment frequently asked questions :: NSW Government :: https://www.nsw.gov.au/housing-and-construction/compliance-and-regulation/security-of-payment/frequently-asked-questions :: Liability for missing the deadline and retention trust accounts
Changes to the security of payment scheme :: Building and Plumbing Commission (Victoria) :: https://www.bpc.vic.gov.au/builders/security-of-payment/changes-to-the-sop-act/changes-to-the-sop-scheme :: The scheme in force from 15 April 2026
When you need a trust account :: Queensland Building and Construction Commission :: https://www.qbcc.qld.gov.au/running-business/trust-accounts/when-you-need-trust-account :: Project and retention trust accounts
Pausing the further rollout of trust accounts :: Queensland Building and Construction Commission :: https://www.qbcc.qld.gov.au/news/pausing-further-rollout-trust-accounts :: The paused extension and which contracts still count
Changes affecting construction contracts :: Building and Plumbing Commission (Victoria) :: https://www.bpc.vic.gov.au/builders/security-of-payment/changes-to-the-sop-act/changes-affecting-construction-contracts :: That existing contracts are caught
```
