---
slug: aba
source: authored
checked: 2026-12-25
intro: >-
  The ABA file is how an Australian organisation actually pays anyone at volume — a fixed-width text file, lodged with the bank, that moves money out the door.
  It is the last step of procure-to-pay and of payroll, and the point at which a configuration error becomes a real payment to a real stranger.
---

## Why it matters

The format is unglamorous and the stakes are not. An ABA file is the instruction to move money. Once the bank processes it, getting a wrong payment back is a request, and it may not succeed.

- **It is the fraud surface**: Invoice fraud has no need to defeat the matching engine. It changes the bank account on a legitimate supplier and lets the file pay it correctly.
- **The name is not a control**: The receiving institution may rely on the BSB and account number alone and need not check that the account title matches.[^2] A right name on a wrong account still pays the wrong account.
- **It is unforgiving**: Fixed-width, positionally parsed. A misplaced character shifts every field after it.
- **It is bank-specific at the edges**: There is an industry file specification behind it,[^2] and each bank sets its own limits on top.
- **It is the point of no return**: Approval workflow is reversible. A lodged file is not.

## What the file is

The ABA format, called Direct Entry in most bank documentation, is a plain text file of fixed-width records. Each record is 120 characters long.[^1]

```steps
Descriptive record :: Record type 0, one per file. Carries the institution code, the name of the user supplying the file, the Direct Entry user number, a description of the entries and the date to be processed.[^1]
Detail records :: Record type 1, one line per payment. This is where the money and the bank account are.
  - BSB and account number being credited or debited.
  - Transaction code, such as 53 for pay, and the amount in cents.[^1]
  - Account title, and an 18-character lodgement reference that appears on the payee's statement.[^1]
  - Trace BSB and account, used to send the funds back if they cannot be applied, and the remitter name.[^1]
Total record :: Record type 7, one per file. Net, credit and debit totals, and the count of detail records. The totals must agree with the payments above them.[^3]
```

> Amounts are whole cents with no punctuation, right-justified and zero-filled.[^1] Two different faults live here. A decimal point is an invalid character, so the file should fail validation. A dollar value written without converting to cents looks perfectly valid and pays one hundredth of what was owed. Test for the second one, because the bank will not.

## What you need in place

- **Vendor master control**: Creating or amending bank details is the highest-risk transaction in the finance system. It needs dual authorisation, and a call back to a number you sourced independently, never one in the message asking for the change.
- **BSB validation**: Checked against the current BSB directory, not just for length. AusPayNet publishes an updated file each month at a fixed address, so the refresh can be scheduled.[^4]
- **A Direct Entry user number**: Each user in the clearing system has its own identification number, arranged through the bank.[^2] Some online banking import screens take a placeholder instead, so ask which applies to your channel.[^3]
- **Balanced or unbalanced convention**: A self-balanced file carries its own offsetting debit, so its net total is zero.[^1] Whether to send one is the bank's call. Settle it in writing before configuration.
- **Segregation of duties**: Whoever creates the file cannot be the person who lodges it. See [segregation of duties](/guides/sod-and-rbac).
- **A retained copy**: The exact file lodged, kept as evidence for any later dispute.

## What a current-state map usually misses

```checks
Someone opens the file and edits it :: A reference is too long or one payment has to come out, so it gets fixed in a text editor. The file no longer matches the approved proposal and nothing records the change.
The second file :: Refunds, payroll corrections or one entity's payments are built from a separate spreadsheet template. They skip the ERP's approval, and duplicates between the two never surface.
The BSB table nobody refreshes :: It was loaded at go-live and has no owner. Payments start bouncing one at a time and are treated as bad luck.
The returned payment :: Money comes back to the trace account days later. If no one is named to re-open the liability, the supplier stays unpaid and the ledger says otherwise.
Who holds the tokens :: The map shows two approvers. In practice one person has both devices on leave days, so the dual control exists on paper only.
The rejected line versus the rejected file :: Staff know a whole file can bounce. Few can say what happens when one line does, and whether the ERP still shows it as paid.
```

## Where it goes wrong

```qa
Bank variation :: Have we tested against this bank's ABA specification, not a generic one? :: Get the bank's own documentation and test a file end to end before go-live, including a rejection case. Limits differ: one major bank accepts processing dates up to 90 days ahead,[^1] another up to 24 months, with a cap of 500 payments on a standard file.[^3]
Vendor master :: Who can change a supplier's BSB and account number, and who checks? :: Dual authorisation with callback verification to a number sourced independently. Not the number on the invoice.
Name check :: Are payees checked before they reach the file? :: Ask whether the bank's account name check covers uploaded files or only payees keyed on screen. Do not assume the file is checked line by line. Check when the [supplier record](/guides/supplier-onboarding) changes.
File handling :: Where does the file sit between generation and lodgement? :: A file written to a shared drive is editable by anyone with access. Generate straight into the banking channel.
Duplicate lodgement :: What stops the same file being lodged twice? :: Sequence numbering, and [reconciliation against the bank statement](/guides/bank-reconciliation) the next day.
Remittance :: How do suppliers know what was paid? :: Remittance advice from the same run that produced the file, not a separate manual process.
```

## Scope lines this usually becomes

```scope
Payment runs produce a Direct Entry file in the format our bank publishes :: standard :: Most ERPs with an Australian localisation do this. Test it with your bank all the same.
The payment file moves from ERP to bank without a person being able to open it :: configure :: Needs a host-to-host or API channel. Ask the bank what it offers and what it costs.
A file cannot be generated by the person who approved the payment proposal :: configure :: Role design. Test it with real user accounts.
BSBs are validated against the current directory when a bank account is saved :: configure :: Length checks are common. Monthly directory refresh usually needs a scheduled job.
Payee account names are checked against the bank before the first payment :: gap :: Usually a bank or third-party service called from the supplier record.
A returned payment reopens the invoice and alerts the owner :: configure :: Ask to see it demonstrated with a real return line.
Files in more than one bank's format run from the same payment process :: validate :: Depends on how many banks you pay from. List them first.
```

## Metrics and KPIs to track

```metrics
File rejection rate :: Files rejected by the bank, and the reason for each.
Payment run cycle time :: Elapsed time from approved payment proposal to funds released.
Vendor bank detail changes :: Count per period, with the proportion verified by callback.
Duplicate payment value :: Value of duplicates detected, and of those recovered after payment.
Unreconciled payments :: Payments in the file not matched to a bank statement line.
```

## Australian specifics

- ABA files feed the Bulk Electronic Clearing System (BECS). The June 2030 target for closing BECS was withdrawn in December 2025, and no new date will be set until roadmap milestones are delivered.[^5] Build for ABA now and keep the bank interface replaceable. The [EFT files](/guides/eft-files) guide has the timeline and the other formats.
- The **New Payments Platform** is carrying growing volumes, but it processes payments one at a time. Whether it will carry bulk files is still being worked out.[^5]
- **Superannuation** goes through SuperStream, which links a data message to an electronic payment by a payment reference number.[^6] The payment goes by electronic funds transfer or BPAY,[^6] and since 1 July 2026 funds must also be able to take a New Payments Platform payment,[^7] so the difference from a supplier run is the matching data and reference, not the rail. See [superannuation](/guides/superannuation).
- BECS does not exchange files on national public holidays, meaning days gazetted in every state and territory. A holiday in one state does not stop the exchange,[^2] though it can delay when a payee there sees the money. Your bank's own cut-off time still applies, so take both from the bank.

## Sources

```sources
Australian Direct Entry Payments and Dishonour Report file specification :: NAB :: https://www.nab.com.au/content/dam/nab/documents/guides/banking/nab-connect-australian-direct-entry-payments-and-dishonour-report.pdf :: Record types, field layout, amount format, trace account, self-balanced files
BECS Procedures, version E071 :: AusPayNet :: https://auspaynet.com.au/sites/default/files/2025-07/BECS%20Procedures%20-%20Version%20E071%20-%20Effective%201%20September%202025%20-%20Public.pdf :: Reliance on account number, user numbers, public holidays
Import payee and payment details :: Westpac :: https://www.westpac.com.au/business-banking/online-banking/support-faqs/import-payee-details/ :: Summary totals, date range, payment cap, placeholder service number
Static download links for BSB files :: AusPayNet :: https://auspaynet.com.au/BSBLinks :: Monthly BSB directory updates
Decommissioning of BECS: risk assessment update, March 2026 :: Reserve Bank of Australia :: https://www.rba.gov.au/payments-and-infrastructure/new-payments-platform/bulk-electronic-clearing-system/decommissioning-of-the-becs-rba-risk-assessment-03-2026/pdf/becs-decommissioning-risk-assessment-03-2026.pdf :: Withdrawal of the June 2030 target, NPP single payments, bulk capability undecided
SuperStream for employers :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-contributions/how-to-pay-super/superstream-for-employers :: Data and payment linked by a reference number, electronic payment methods
SuperStream payments using NPP (G051) :: Australian Taxation Office :: https://softwaredevelopers.ato.gov.au/sites/default/files/2025-08/G051_-_SuperStream_payments_using_NPP.pdf :: New Payments Platform payments from 1 July 2026
```
