---
slug: procurement
source: authored
checked: 2026-12-25
intro: >-
  Procurement is the front half of Procure-to-Pay — turning an approved need into a commitment a supplier can act on, and evidence that what was ordered was received.
  Many payables problems start here, so replacing a finance system without looking at procurement leaves their cause in place.
---

## Why it matters

Accounts payable inherits whatever procurement hands it. An invoice with no purchase order has nothing to match against. A receipt nobody entered leaves the match open. A supplier record created without verification gives a fraudster somewhere to send an invoice.

- **It creates the commitment**: A purchase order records spend against budget before the supplier starts, while it can still be stopped or changed.
- **It creates the evidence**: The goods receipt is what makes [three-way matching](/guides/3-way-matching) possible at all.
- **It creates the supplier**: The vendor master originates here, and it is a known fraud target. In about 18 months, Victorian government bodies reported five unauthorised changes to supplier records and four cases where a cyber attack changed the bank details.[^2]

> If you are replacing finance but not procurement, you are inheriting the purchase order and receipt data your matching engine depends on, from a system you are not changing. That dependency has to be named and tested, not assumed.

## The workflow

```steps
Need and plan :: The need, whole-of-life cost, funding and buying method are settled before any supplier is approached.[^1]
  - Check for an existing contract or panel first.
  - Write the evaluation criteria before responses arrive.
Sourcing :: Identify and evaluate suppliers capable of meeting the need, at the depth the spend warrants.
Contract award :: Terms, pricing and obligations agreed, approved by the delegate and recorded where the buying process can see them.
Supplier onboarding :: The [supplier record](/guides/supplier-onboarding) is created and verified, including bank details, tax registration and insurances.
Requisition :: The business records a need; approval happens against budget and policy before commitment.
Purchase order :: The commitment is issued to the supplier: scope, price and terms.
Goods or service receipt :: What actually arrived is recorded, and when.
Supplier performance :: Quality, timeliness and value measured against what was agreed.
Renew or close :: The expiry date is acted on before it passes. Delivery is confirmed, the last invoice paid and the lessons recorded.[^1]
```

## What you need in place

- **Vendor master control**: Dual authorisation and callback verification for creating or amending bank details. The call goes to a number found independently, never one taken from the request.[^3]
- **Delegation of authority**: Requisition approval limits configured to mirror the [signed instrument](/guides/sod-and-rbac).
- **Catalogue and contract pricing**: Held as data, so the order prices itself rather than relying on the buyer to remember.
- **Receipting discipline**: Somebody accountable for recording receipt. Under three-way matching, an invoice billed for more than was received, beyond tolerance, goes on hold.[^4]
- **A non-PO policy**: An explicit list of spend categories that legitimately have no purchase order, rather than treating each as an exception.
- **A contract register**: One list with owner, value, expiry and notice date, linked to the orders raised against each contract.
- **Probity controls**: Government buyers have to evidence conflict declarations and approvals, and publish contracts on time. Commonwealth contracts above the reporting threshold go on AusTender within 42 days.[^1] The NSW framework gives agencies 45 days from award.[^5]

## Questions to ask

```qa
Receipting :: Who records that goods or services arrived, and what happens if they do not? :: Unreceipted orders hold up invoices, and held invoices become manual workarounds that defeat the control.
Non-PO spend :: What share of invoices arrive with no purchase order? :: Measure it before designing the approval path. Ask accounts payable for a count by supplier and category, because opinions differ.
Vendor master :: Who can create a supplier and who verifies the bank details? :: Separate the two, and separate both from releasing payments.
Contract visibility :: Can a buyer see the contracted price at the point of ordering? :: If not, the contract is a document rather than a control.
Tolerances :: What price and quantity variance will we accept without re-approval? :: Set deliberately. Too tight blocks everything; too loose defeats matching.
```

## What a current-state map usually misses

```checks
The supplier chosen before the process starts :: Quotes are gathered to support a decision already made. The map shows sourcing first. The dates on the emails show something else.
Orders raised after the invoice :: NSW's auditor-general lists missing and late purchase orders among common control weaknesses.[^5] Approval becomes a formality.
Contract extensions by email :: The contract lapsed, the supplier kept working, and someone agreed by email. No register holds the new end date or value.
Spend outside the process altogether :: Purchasing cards, direct debits, subscriptions and expense claims rarely appear on a procurement map. Each needs an owner and a rule.
Conflict declarations that nobody approves :: Victoria's auditor-general sampled three departments and found 136 of 311 forms not approved.[^2] Collecting the form is only half the step.
Contract prices that never reach the order :: The signed rates sit in a PDF and the buyer types a price from the last quote. Overcharging passes the match.
```

## Scope lines this usually becomes

```scope
Buyers see contracted items and prices when they raise a request :: configure :: Ask who loads and refreshes the prices.
Every order over a set value links to a contract, quote or approved exemption :: configure :: Mandatory link plus a reason code for exemptions.
Contract owners are warned before notice and expiry dates, with spend to date shown :: configure :: Check spend comes from orders and invoices, not typed in.
Requests for quote go out, come back and are scored in the system :: validate :: Depends on tender volume. A separate sourcing tool may already be in place.
Conflict declarations are completed and approved before anyone scores a response :: gap :: Often a form or sourcing tool beside the ERP.
Orders cannot be split to stay under an approval limit without being reported :: gap :: Prevention is hard. Ask for a report of same supplier, same week.
Awarded contracts are published to the government register within the required days :: validate :: Public sector only. Find out which register and whether it takes a feed.
Supplier delivery and quality scores come from receipts and rejections :: configure :: Needs disciplined [receipting](/guides/purchase-orders-and-receipting) first.
```

## Metrics and KPIs to track

```metrics
PO compliance rate :: Invoices backed by a valid purchase order.
Unreceipted order value :: Value ordered but not yet receipted, and its age.
Requisition cycle time :: Time from requisition raised to purchase order issued.
Contract coverage :: Share of addressable spend under a current contract.
Supplier master changes :: Bank detail amendments per period, with the share verified by callback.
Maverick spend :: Value bought outside contracted suppliers or agreed catalogues.
Expired contracts in use :: Contracts past their end date with orders or invoices still arriving.
```

## Australian specifics

- **Modern slavery**: Entities with consolidated revenue of $100 million or more report yearly on supply chain risks and what they did about them.[^6] Record what is bought and where it comes from, or the statement has no data behind it.
- **Payment terms**: Large businesses report how quickly they pay small suppliers,[^7] and the slowest can have that status published.[^8] Agree terms with [accounts payable](/guides/accounts-payable) before they go into a template contract.
- **Which rules apply**: Government buyers follow their own jurisdiction's framework. Get the current instrument before designing approval steps.

## Sources

```sources
Procurement lifecycle :: Department of Finance :: https://www.finance.gov.au/procurement-and-grants/procurement/procurement-guidance/procurement-lifecycle :: Planning, contract close and AusTender reporting steps
Assuring the Integrity of the Victorian Government's Procurement Activities :: Victorian Auditor-General's Office :: https://www.audit.vic.gov.au/sites/default/files/2024-06/20240620_Assuring-the-Integrity-of-the-Victorian-Government's-Procurement-Activities.pdf :: Supplier record fraud and unapproved conflict declarations
Protecting against business email compromise :: Australian Signals Directorate :: https://www.cyber.gov.au/sites/default/files/2026-10/Protecting%20against%20business%20email%20compromise%20(October%202021).pdf :: Checking requests through independently found contact details
Two-, three- and four-way matching :: Oracle :: https://docs.oracle.com/cd/A60725_05/html/comnls/us/ap/point04.htm :: Holds where more is billed than received
Internal controls and governance 2025: procurement and technology :: Audit Office of New South Wales :: https://www.audit.nsw.gov.au/our-work/reports/internal-controls-and-governance-2025-procurement-and-technology :: Late orders and the contract disclosure deadline
Modern Slavery Act :: Attorney-General's Department :: https://www.ag.gov.au/crime/modern-slavery/modern-slavery-act :: Who reports on supply chain risks
Information sheet 10: Reforms to Payment Times Reporting :: Payment Times Reporting Regulator :: https://paymenttimes.gov.au/guidance/regulatory-resources/information-sheet-10 :: Who reports and how slow payers are defined
Regulator's update, August 2026 :: Payment Times Reporting Regulator :: https://paymenttimes.gov.au/sites/ptrs.gov.au/files/2026-08/regulators-update-august-2026.pdf :: Publication of slow payer status
```
