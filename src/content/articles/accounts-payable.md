---
slug: accounts-payable
source: authored
checked: 2026-12-25
intro: >-
  Accounts payable is the back half of procure-to-pay: turning a supplier's invoice into an approved, matched, paid and recorded liability without paying twice, paying early, or paying someone who is not the supplier.
---

## Where AP sits in procure-to-pay

AP inherits whatever procurement hands it. Most AP pain is actually upstream: no purchase order, a receipt nobody entered, or a supplier master record with the wrong bank details.

```steps
Supplier onboarding :: The vendor master is created and verified, including bank details and tax registration. See [supplier onboarding](/guides/supplier-onboarding).
Purchase order raised :: Commitment is recorded against budget before the spend happens.
Goods or services received :: Receipting confirms what actually arrived, and when. See [purchase orders and receipting](/guides/purchase-orders-and-receipting).
Invoice received :: Supplier invoice arrives by email, portal, EDI or [e-invoicing network](/guides/e-invoicing).
Invoice checked :: It is a valid invoice, addressed to the right entity, from an active supplier, and hasn't been entered before.
  - ABN and tax treatment agree with the supplier record.
  - The date received is recorded, because payment terms and reporting may run from it.
Matching :: Invoice is matched against the PO and the receipt within tolerance.
  - Two-way matching compares price with the PO. Three-way adds the quantity received.[^1]
  - Freight and other charges need their own rule.
Approval :: Exceptions and non-PO invoices route to the delegated approver.
Disputes and credits :: A wrong invoice is held with a reason, the supplier is told, and the credit note is chased and applied.
Payment :: Approved invoices are selected into a [payment run](/guides/payments) and disbursed.
Reconciliation and reporting :: Payments clear the bank, the subledger agrees to the ledger, and the aged payables report is credible.
```

## What a current-state map usually misses

```checks
The invoice in someone else's inbox :: Suppliers send bills to the person who ordered. AP first hears of it from the overdue notice, and the clock has been running all along.
Receipt entered to clear the invoice :: AP rings the site and someone receipts the goods so the match will pass. Three-way matching is now one person's word given twice.
The PO raised afterwards :: The order is created once the invoice arrives. It counts as compliant in the report and controlled nothing.
Statement reconciliation :: Supplier statements are checked for a few big suppliers, or by one person who does it from habit. This is where missing invoices and unclaimed credits turn up.
Credit notes with no home :: The credit is known, promised by phone and never entered. The original invoice is paid in full.
The approver on leave :: Approval by email, by proxy or by a shared login, depending on the week. The system record shows none of it.
Month-end accrual :: Someone lists goods received and not invoiced, by hand, from memory and emails. It belongs on the map because [the close](/guides/financial-close) waits on it.
```

## Controls that matter

- **Vendor master control**: Creating and amending supplier bank details is the highest-risk transaction in AP. It needs dual authorisation, and a call back using contact details sourced independently of the request.[^2] The NSW Auditor-General still found six councils without enough review of supplier detail changes in 2022–23.[^3]
- **Segregation of duties**: The person who can create a supplier must not be able to approve an invoice or release a payment.
- **Duplicate detection**: Matching on supplier, invoice number, amount and date before posting, not after paying. Test near misses too: a dropped zero, an added suffix, the same supplier set up twice.
- **Delegation of authority**: Approval limits configured in the system, mirroring the signed DoA rather than an informal understanding.
- **Payment run review**: Someone independent reviews the proposed payment file before release.

> Invoice fraud does not need to defeat the matching engine. It changes the bank account on a legitimate supplier and lets the matching engine pay it correctly. Design the vendor master controls accordingly.

## Non-PO invoices

Every AP implementation discovers a long tail of spend with no purchase order — utilities, rates, legal fees, subscriptions. Pretending it away is why go-live hurts.

- **Categorise it**: Identify which spend types are legitimately non-PO rather than treating each one as an exception.
- **Route on coding**: Without a PO there is no commitment, so approval must happen on the account and cost centre coding.
- **Use recurring templates**: Predictable charges like rent and utilities should post from templates, not be keyed monthly.
- **Measure it**: Non-PO share is a procurement compliance metric, and it belongs on a report someone reads.

## Scope lines this usually becomes

```scope
An invoice already entered is stopped before posting, whatever channel it came by :: standard :: Exact match is standard. Near matches usually need rules or an add-on.
PO invoices within tolerance post without anyone touching them :: configure :: Tolerances by category. Relies on receipts being entered on time.
Non-PO invoices route to the budget holder from the account and cost centre coding :: configure :: Agree who owns each code first.
Supplier bank detail changes need a second person before the next payment run :: configure :: Include a callback record and a report of all changes.
An invoice on hold shows its reason, owner and age :: standard :: Agree a short list of hold reasons.
Payment is held or tax withheld when a supplier has no ABN on file :: configure :: Check the withholding entry and payment summary, as well as the block.
Goods received and not invoiced are accrued from the system at month end :: standard :: Clean old open receipts before cutover or the first accrual is wrong.
Supplier statements are compared with the ledger without manual ticking :: gap :: Usually an add-on or a service.
```

## Metrics and KPIs to track

```metrics
Days payable outstanding :: Average days taken to pay suppliers.
On-time payment rate :: Invoices paid on or before due date.
Touchless processing rate :: Invoices from receipt to payment with no human intervention.
PO compliance rate :: Invoices backed by a valid purchase order raised before the invoice date.
Duplicate payment value :: Value of duplicates detected, and of those recovered after payment.
Cost per invoice :: Total AP operating cost divided by invoices processed.
Aged payables over terms :: Value sitting past due, split by reason.
Invoices on hold :: Count, value and age, by hold reason.
```

## Australian specifics

- **No ABN, withhold**: If a supplier does not quote an ABN and the payment is above the ATO's threshold, you generally have to withhold tax at the top rate and send it to the ATO.[^4] Some payments are exempt, and you need a record of why. Paying in full on a promise to quote it later is not allowed.[^4]
- **Recipient created tax invoices**: Where you issue the invoice on the supplier's behalf, separate rules set when that is valid and what you are responsible for.[^5] Common in agriculture, transport and contracting. It needs its own process path.
- **GST coding**: Coding at entry decides what reaches the activity statement. See [GST and BAS](/guides/gst-and-bas).
- **Payment times**: Large businesses above the scheme's consolidated revenue threshold[^7] report every six months on how quickly they pay small business suppliers.[^6] Received date, invoice date and paid date all have to be captured cleanly.

## Sources

```sources
Accounts payable invoice matching overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/finance/accounts-payable/accounts-payable-invoice-matching :: Two-way, three-way and charges matching
Protecting against business email compromise :: Australian Cyber Security Centre :: https://www.cyber.gov.au/sites/default/files/2026-10/Protecting%20against%20business%20email%20compromise%20(October%202021).pdf :: Verifying bank detail changes through independent contact details
Local Government 2023 :: Audit Office of New South Wales :: https://www.audit.nsw.gov.au/our-work/reports/local-government-2023 :: Weak review of supplier master file changes
Withholding if ABN is not provided :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/payg-withholding/payments-you-need-to-withhold-from/withholding-from-suppliers/withholding-if-abn-not-provided :: When to withhold and what to keep
Tax invoices :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/tax-invoices :: Recipient created tax invoices
Payment Times Reporting Scheme :: Treasury :: https://treasury.gov.au/small-business/PTRS :: Who reports and how often
Information sheet 10: Reforms to Payment Times Reporting :: Payment Times Reporting Regulator :: https://paymenttimes.gov.au/guidance/regulatory-resources/information-sheet-10 :: The consolidated revenue test
```
