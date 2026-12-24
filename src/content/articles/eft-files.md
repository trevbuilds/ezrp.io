---
slug: eft-files
source: authored
checked: 2026-12-25
intro: >-
  An EFT file is a batch payment instruction in whatever format the receiving bank expects.
  Most organisations treat the format as a technical detail and discover during testing that it is a design constraint with a long tail.
---

## Why it matters

The file format sits at the boundary between the finance system and the bank, and that boundary is where assumptions go to die. The system produces what it was configured to produce; the bank accepts what its specification says; nobody owns the gap between them until a run fails.

- **Format is bank-specific**: Two banks accepting "the standard format" will differ in practice, down to how many payments a file may hold and how far ahead it can be dated. The [ABA guide](/guides/aba) has examples.
- **Failures are late**: A malformed file is usually discovered at lodgement, when the payment is already due.
- **It constrains the banking relationship**: Changing banks means re-testing every payment path, which is why the cost of switching is always under-estimated.

## Formats in use

- **ABA / Direct Entry**: The usual Australian file for bulk supplier and payroll payments. Fixed-width, 120 characters a record,[^1] lodged in batch.
- **ISO 20022 (pain.001)**: XML with richer, structured data. Ask your bank which version it takes and through which channel. The RBA expects Australia's high-value and real-time systems to adopt harmonised ISO 20022 messaging for cross-border payments by the end of 2027.[^2] Swift recommends pain.001 for corporate payment initiation.[^3]
- **SWIFT MT101**: An older cross-border payment instruction, still used where an offshore account is involved. Swift has set no deadline for corporates to stop sending it.[^3] Your bank may set its own, so ask.
- **Bank-proprietary files**: BPAY batches, payee check files and older international formats that only one bank reads.

## The rails underneath

The file is an instruction. The rail is how the money moves, and one file format can feed more than one rail.

- **BECS**: The Bulk Electronic Clearing System that ABA files feed. It is still Australia's primary account-to-account system.[^4]
- **NPP**: Near real-time, around the clock.[^2] It handles single credit transfers today. Many banks and payment providers offer or are building their own batch services for it,[^5] but a shared bulk capability has not been agreed.[^4]
- **PayTo**: An NPP service that lets a business pull payment from a customer's account under an agreement, as a direct debit does. Treat it as a collections tool, and ask your bank before planning supplier payments on it.
- **RTGS**: Same-day settlement for urgent or high-value payments, usually keyed or sent singly.

> One organisation usually runs several of these at once — ABA for domestic suppliers, SuperStream for superannuation, a card platform for expenses, and something else again for international. The reconciliation burden comes from the number of channels, not the volume in any one of them.

## What is changing

- **BECS has no end date**: The June 2030 target was withdrawn in December 2025.[^4] As at December 2026 no new date is set, though members still intend to move away over time. Options for bulk payments will be assessed during 2027, and an industry roadmap is due by the end of July 2027.[^5]
- **Cross-border addresses**: Swift is moving payments to structured or hybrid addresses, with town and country in their own fields, and expects corporates to hold that data in the ERP.[^3] The November 2026 cut-over was deferred. When Swift last updated its notice in September 2026 it had not named a new date, but promised an update by December.[^6] Check for it. Fix overseas supplier addresses during [data migration](/guides/data-migration) anyway.
- **What to do**: Treat ABA as safe for a new ERP, and treat the bank interface as something you will replace within the ERP's life. Keep format logic in configuration or middleware, away from custom code.
- **What to ask**: Ask your bank and your ERP vendor the same question: when bulk payment moves, what changes in the file, the channel and the acknowledgement?

## What a current-state map usually misses

```checks
Files nobody listed :: Refunds, claims, grants, payroll and superannuation may each write their own file from their own system. Count what the bank receives. The ERP alone will not show it.
The middle folder :: The export lands in a network folder and waits for someone to upload it. It can be edited, uploaded twice or forgotten.
The macro in between :: A spreadsheet or script fixes the ERP's output so the bank will take it. Its author has left, and it is not in the integration list.
The acknowledgement :: Staff look at a bank screen to see whether the file was accepted. If they don't look, no one knows until a supplier rings.
Test lodgement :: There is no safe way to send a test file, so changes are first proven with real money.
The specification on file :: Someone built to a PDF years ago. Nobody can say which version it was or whether the bank has replaced it.
```

## What you need in place

- **The bank's own specification**: Not a generic description of the format. The version the bank will validate against.
- **A test path**: A way to lodge a test file and see a rejection, before go-live rather than during it.
- **File integrity**: Generated straight into the banking channel. A file that rests on a shared drive is editable by anyone with access to that drive.
- **Sequence control**: Numbering that makes a duplicate lodgement detectable.
- **Retention**: The exact file lodged, kept as evidence.
- **A named owner**: Somebody accountable for the format when the bank changes its specification.

## Questions to ask

```qa
Specification :: Which bank specification and version are we building to? :: Get it in writing from the bank, and record the version alongside the configuration.
Rejection :: How do we find out a file was rejected, and how quickly? :: A rejection discovered on the due date is a late payment; the alert has to be active rather than checked.
Multiple banks :: Do we produce files for more than one bank? :: Each is a separate format, a separate test path and a separate failure mode.
Change :: What happens when the bank updates its specification? :: Name the owner now. This is the control that quietly lapses.
Encryption :: How is the file protected in transit and at rest? :: It is a set of instructions to move money; treat it accordingly.
Channel :: Could an API or host-to-host link replace the upload? :: Compare the bank's fee with the cost of the manual step and the risk of an editable file. See [integration](/guides/integration).
```

## Scope lines this usually becomes

```scope
Each payment type produces a file in the current specification of the receiving bank :: configure :: List payment types by bank first. Each pair is its own build and test.
Payment files travel from the ERP to the bank with no manual handling :: configure :: Needs a bank channel agreement and often middleware. Allow for the bank's lead time.
A rejected file or line raises an alert to a named owner within the hour :: validate :: Depends on the acknowledgements your bank returns.
The same file cannot be lodged twice :: configure :: Check both ends: file numbering in the ERP and duplicate detection at the bank.
Every lodged file is kept exactly as sent and can be found by payment run :: standard :: Confirm how long it is kept and who can open it.
Files can be tested end to end without moving money :: validate :: Ask the bank for a test facility before the build starts.
Overseas supplier addresses hold town and country as separate, mandatory fields :: configure :: Old records often have it all in one line. Plan the clean-up.
Payment formats can be changed without custom development :: validate :: Ask who can edit the template and whether an upgrade overwrites it.
```

## Metrics and KPIs to track

```metrics
File rejection rate :: Files rejected at lodgement, and the reason for each.
Time to detect rejection :: Elapsed time between lodgement and someone knowing it failed.
Channels in use :: Distinct payment formats maintained, a proxy for [reconciliation](/guides/bank-reconciliation) burden.
Specification drift :: Time since each format was last tested against the bank's current specification.
Manual touches per file :: Steps where a person handles the file between approval and the bank.
```

## Sources

```sources
Australian Direct Entry Payments and Dishonour Report file specification :: NAB :: https://www.nab.com.au/content/dam/nab/documents/guides/banking/nab-connect-australian-direct-entry-payments-and-dishonour-report.pdf :: Direct Entry record length
Payments System Board Annual Report 2026: policy issues :: Reserve Bank of Australia :: https://www.rba.gov.au/publications/annual-reports/psb/2026/payments-system-regulation-and-policy-issues.html :: ISO 20022 timing, NPP availability
ISO 20022 in bytes: call to action for November 2026 :: Swift :: https://swift.com/standards/iso-20022/iso-20022-bytes/call-action-november-2026 :: MT101 for corporates, pain.001, structured addresses
Decommissioning of BECS: risk assessment update, March 2026 :: Reserve Bank of Australia :: https://www.rba.gov.au/payments-and-infrastructure/new-payments-platform/bulk-electronic-clearing-system/decommissioning-of-the-becs-rba-risk-assessment-03-2026/pdf/becs-decommissioning-risk-assessment-03-2026.pdf :: Role of BECS in bulk payments, withdrawn target, NPP single transfers
A2A payments roadmap: progress update, December 2026 :: A2A Payments Roundtable :: https://www.a2apaymentsaustralia.com.au/wp-content/uploads/2026/12/A2A-payments-roadmap-progress-update.pdf :: No BECS end date, bulk options in 2027, roadmap timing, bank batch services
Swift extends structured address migration :: Swift :: https://www.swift.com/insights/news/swift-accepts-community-request-extend-structured-address-migration-iso-20022-payment-messages :: Deferral of the November 2026 change
```
