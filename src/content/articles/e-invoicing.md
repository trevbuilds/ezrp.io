---
slug: e-invoicing
source: authored
checked: 2026-12-25
intro: >-
  E-invoicing sends invoice data straight from the supplier's software to the buyer's, over the Peppol network, with nothing to scan or key.
  It removes capture errors and exposes everything behind them: wrong ABNs, missing purchase order numbers and approval steps that only worked because a person was reading the PDF.
---

## Why it matters

- **No capture step**: The structured file is the invoice.[^1] There is no image to read.
- **Known route**: Invoices travel between approved access points, addressed by ABN.[^2] That is safer than an open inbox. It does not prove the bank details are right.
- **Government is moving first**: Commonwealth agencies are making it the default channel,[^3] and New Zealand agencies above a set volume of received invoices must require it of large suppliers from 1 January 2027.[^4]
- **It is a reach problem**: Value depends on how many suppliers can send. Expect to run it beside emailed PDFs for years.
- **It moves the work**: Exceptions stop being "could not read" and become "no PO number", which procurement has to fix.

## What it is, and what it isn't

Peppol is a set of standards and a delivery network. The supplier's access point validates the invoice, looks up the buyer and sends it. The buyer's access point receives it and passes it to the buyer's software.[^2] This is the four-corner model.

- **It isn't a PDF by email**: A PDF, scan or portal upload is still a document for someone to read.
- **It isn't tax reporting**: The ATO is the Australian Peppol authority. It sets local requirements and accredits providers, and says it cannot see invoice contents.[^2]
- **It isn't payment**: Approval, matching and the [payment run](/guides/payments) still happen in your system.

## The basic e-invoicing workflow

This is the receiving side, where most ERP work sits. Sending is the same path in reverse.

```steps
Registration :: The business is listed on the network against its ABN, with the document types it can receive.
Supplier sends :: The supplier issues the invoice from its own system, addressed to the buyer's ABN.
  - It carries the reference the buyer asked for.
  - The emailed copy is switched off.
Access point validation :: The file is checked against the A-NZ specification and delivered, or returned to the sender.
Load into the ERP :: The invoice arrives as data with its attachments, and the original file is kept.
  - The paying entity is found from the ABN.
  - The supplier is found from its ABN, never its name.
Business checks :: Supplier status, duplicates, reference, tax and bank details are compared with your own records.
Matching and approval :: PO invoices go to [matching](/guides/accounts-payable). The rest route on the buyer reference.
Exception handling :: A named person contacts the supplier. A system response may never reach them.[^1]
Posting and payment :: The invoice posts and is paid to terms.
```

## What a current-state map usually misses

```checks
The invoice that arrives twice :: Suppliers keep emailing the PDF after they switch. A duplicate check that runs in only one channel lets the second one through.
Divisions behind one ABN :: They share the ABN and have separate approvers. Without a reference rule every invoice lands in one queue.
The conversion back to PDF :: An interim set-up turns the data into an image and emails it to the scanning tool. The map says e-invoicing and the work hasn't changed.
Bank details on the invoice :: Someone assumes the network verified them. They still have to match the supplier master.
The attachments :: Timesheets and dockets used to come in the same email. If nobody says how they travel now, approval stalls.
Who owns rejections :: A failed file has no monitored queue, and the supplier believes it was delivered.
```

## How a business implements it

### For small businesses

- **Use what you have**: Check whether your accounting package already sends and receives, then register through it once only. Invoices will go to one place.
- **Tell regular suppliers**: Give them your ABN and the reference you want.
- **One mailbox for the rest**: Keep PDFs coming to a single address.

### For medium-sized enterprises

- **Receive before you send**: Sending only reaches customers who are registered.
- **Fix the supplier master first**: ABN on every active record, duplicates merged. See [master data management](/guides/master-data-management).
- **Start with PO suppliers**: Those who already quote a PO number make the cleanest first wave.

### For large enterprises

- **One gateway**: Route every entity and ERP through one provider contract, with the routing rules in one place.
- **Reference rules by spend type**: Decide what stands in for a PO on utilities, rent and subscriptions.
- **Response messages**: Agree with large suppliers whether you send invoice status back, and test it.

> Most projects are scoped as an interface, which is the small part. The work is agreeing the reference every supplier must quote, and cleaning the records it has to find.

## What solutions are out there?

Some ERPs and accounting packages have the capability built in. Access point providers connect the rest. The ATO keeps a register of products that can send or receive.[^5]

- **SAP S/4HANA**: Enterprise ERP, registered for sending and receiving.
- **TechnologyOne Financials**: Australian ERP, registered for both.
- **Dynamics 365 Finance**: Not on the ATO register when we checked. Ask Microsoft or your partner how it connects, the format version and the receiving route.
- **MYOB Business**: Small business package, registered for both.
- **Xero and Reckon One**: Also small business packages, registered for both.
- **Pagero Network**: Connects existing finance systems, registered for both.
- **Link4 Invoice Express**: Connector product, registered for both.

The choice turns on whether your ERP can load the file natively and how many entities share the connection.

## Configuring the solution

Settle these before anyone registers an ABN.

```qa
Scope :: Are we receiving, sending or both, and for which entities? :: List every ABN. Prove receiving in one entity first.
Provider :: Is the access point included with the ERP or bought separately? :: Choose an Australian-accredited one. Ask how failures are reported and what happens to the registration if you leave.
Specification :: Which version is supported, and who keeps it current? :: PINT A-NZ replaced the A-NZ extension of BIS Billing, which left the network on 31 March 2026.[^6] Updates come twice a year,[^7] so put them in the support contract.
Buyer reference :: What must a supplier quote? :: Each e-invoice needs a PO number or a buyer reference.[^1] Publish the rule to suppliers on one page.
Validation :: What do we reject, and what do we take and fix? :: If mandatory fields are filled, review before rejecting.[^1] Treat a bad PO number as an exception to work.
Tolerances :: How are small tax differences handled? :: GST rounding differs between systems.[^1] Set a tolerance.
Coexistence :: What happens to the PDF process? :: Keep [capture tools](/guides/ap-automation) for suppliers who cannot send. Close the email route supplier by supplier.
Records :: What is the record? :: Keep the received file unaltered, with attachments, and show approvers a readable view.
Testing :: Have we tested the bad ones? :: A credit note, a missing reference, mixed GST, a duplicate and an unknown supplier.
```

## Scope lines this usually becomes

```scope
The ERP receives Peppol invoices as data, with no rekeying or conversion to PDF :: validate :: Some do it natively, others need a connector. Ask for a live demonstration.
Invoices are matched to a supplier by ABN and held when none is found :: configure :: Needs a clean ABN on every active supplier.
One duplicate check covers e-invoices, scanned invoices and manual entry :: configure :: Test one invoice through two channels.
Invoices without a PO route to an approver from the buyer reference :: configure :: Agree the reference list first.
Bank details on the invoice are compared with the supplier master before approval :: configure :: May need a rule or small extension. Never update the master from an invoice.
Attachments arrive with the invoice and are visible to the approver :: validate :: Check size and file type limits.
Sales invoices go by Peppol to registered customers and by email to others :: configure :: Needs a lookup and a flag on the customer.
Failed and rejected messages reach a monitored queue the same day :: configure :: Name the owner.
```

## Metrics and KPIs to track

```metrics
E-invoice share :: Invoices received over Peppol against all invoices, by count and value.
Supplier reach :: Active suppliers able to send, against all active suppliers.
Straight-through rate :: E-invoices posted with no one touching them.
Missing reference rate :: E-invoices with no valid PO number or buyer reference, by supplier.
Failed message age :: Time from a delivery failure to someone acting on it.
```

## Australian and New Zealand specifics

- **Commonwealth agencies**: By December 2026, non-corporate entities must work with their providers on automated processing of received e-invoices and on sending. Set-ups that turn e-invoices into PDFs should be replaced.[^3]
- **Payment terms**: The five-day Commonwealth term for e-invoices ends on 31 December 2026. The new policy sets one maximum of 10 business days for every channel.[^8]
- **Recipient created tax invoices**: Optional for agencies for now, because Peppol self-billing is not widely supported.[^3] Keep a separate path.
- **Large businesses**: Those in the Payment Times Reporting Scheme must disclose their e-invoicing policy and flag e-invoices in their reports.[^2] The regulator treats a payment as e-invoice capable when you are set up to receive e-invoices and no rule blocks or reroutes them.[^9] Check the current field definition before you build the report.
- **New Zealand**: Agencies above a set invoice volume had to be able to receive or send by 1 January 2026.[^4]
- **Tax**: Tax invoice rules still apply. See [GST and BAS](/guides/gst-and-bas).

## Sources

```sources
Guide to receiving and processing eInvoices :: Australian Taxation Office :: https://www.ato.gov.au/api/public/content/23dcd77b380e47d4ba7e71d966c56502?v=ff6e9632 :: XML as the invoice, references, validation, rounding
About Peppol eInvoicing :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/einvoicing/about-peppol :: Four-corner model, ATO role, payment times reporting
eInvoicing by default guidance :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/einvoicing/einvoicing-for-government/einvoicing-by-default-guidance :: Commonwealth agency obligations
Rule 44: eInvoicing capability :: New Zealand Government Procurement :: https://www.procurement.govt.nz/government-procurement-framework/government-procurement-rules/procurement-system-requirements/einvoicing-capability/ :: New Zealand dates
eInvoicing Ready product register :: Australian Taxation Office :: https://softwaredevelopers.ato.gov.au/eInvoicing-Ready-product-register :: Products that send or receive
A-NZ Peppol BIS Billing 3.0 (retired) :: A-NZ Peppol :: https://www.github.com/A-NZ-PEPPOL/A-NZ-PEPPOL-BIS-3.0 :: Move to PINT A-NZ
eInvoicing for software developers :: Australian Taxation Office :: https://softwaredevelopers.ato.gov.au/eInvoicing :: Shared specification, twice-yearly updates
RMG 417, from 1 January 2027 :: Department of Finance :: https://www.finance.gov.au/sites/default/files/2026-09/RMG-417_Application-of-the-Commonwealth-Supplier-Pay-on-Time-or-Pay-Interest-Policy_20270101.pdf :: Single payment maximum for all channels
Education sessions: questions and answers :: Payment Times Reporting Regulator :: https://paymenttimes.gov.au/sites/ptrs.gov.au/files/2025-04/education-sessions-questions-and-answers.pdf :: When a payment counts as e-invoice capable
```
