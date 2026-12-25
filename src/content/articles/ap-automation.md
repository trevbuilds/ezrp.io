---
slug: ap-automation
source: dx-guides
checked: 2026-12-25
intro: >-
  AP automation is the tooling that takes invoice capture, matching, exception routing and payment preparation out of inboxes and spreadsheets.
  It only pays off when the upstream controls — supplier master, PO discipline and three-way match — are strong enough to automate against.
---

## Why it matters

- **Efficiency**: Reduces the time required to process invoices.
- **Accuracy**: Minimises human errors in data entry and calculations.
- **Cost savings**: Decreases the cost per invoice by reducing manual efforts.
- **Visibility**: Improves financial oversight and audit trails.
- **Compliance**: Keeps the invoice, the approval and the payment together, so tax and payment-time reporting can be backed up.
- **Strategic financial management**: Frees up resources for more strategic tasks like cash flow management.

## Basic AP automation workflow

The basic workflow involves several sequential steps designed to minimise manual intervention and streamline the accounts payable process.

```steps
Invoice receipt :: Invoices arrive by email, EDI, a supplier portal or the Peppol [e-invoicing](/guides/e-invoicing) network. E-invoices arrive as data and skip the capture step.
Data capture :: Information is extracted from invoices using OCR or other automated data capture technologies.
  - Oracle, for example, calls it Intelligent Document Recognition, or IDR.[^1]
  - Don't break the ones that are already working.
  - Make the ones that are failing stop failing.
  - Send the data on to the ERP / finance system.
  - Test on your own suppliers' invoices. Oracle names too little testing as the most common reason for poor recognition.[^1]
Duplicate and supplier check :: The invoice is tied to one active supplier and compared with what is already entered, across every channel.
Invoice matching :: Invoices are matched automatically to corresponding purchase orders and receipts (3-way matching). Tolerances decide what passes, by percentage, by amount or both.[^2]
Approval workflow :: Invoices that meet set criteria are routed through a digital approval workflow, while exceptions are flagged for review.
Discrepancy resolution :: Any issues identified during matching or by the approver are resolved, each with an owner and a due date.
Payment processing :: Once approved, invoices are scheduled for payment according to terms and executed electronically.
Reconciliation :: Payments are [reconciled with bank statements](/guides/bank-reconciliation), ensuring records are accurate.
Record keeping :: Invoices, approvals and payment records are stored digitally for retrieval and compliance.
Reporting and analytics :: The system generates reports on AP metrics for analysis and strategic planning.
```

## What a current-state map usually misses

```checks
The person behind the mailbox :: Someone opens every email, splits attachments, deletes statements and forwards the rest. It's hours a day and it isn't on the map.
Correcting the capture :: Fields read wrongly are fixed by hand and counted as automated. Ask for the share of invoices nobody touched, and watch an operator for an hour.
Attachments the tool can't take :: Zipped files, password-protected PDFs and separate supporting documents can trip a capture tool.[^1] They go to a side folder someone works through on Fridays.
The approver who never logs in :: They approve by replying to an email and AP clicks the button for them. The audit trail names the wrong person.
Supplier records in two places :: The capture tool holds its own copy of the supplier list. New suppliers and changed bank details lag behind the ERP.
The bypass for urgent invoices :: Anything late is keyed straight into the ERP, which skips capture, coding rules and often the duplicate check.
```

## How a business implements it

### For small businesses

- **Needs assessment**: Determine the volume of invoices and the complexity of the current process.
- **Simple tools**: Start with basic AP tools integrated with existing accounting software like QuickBooks or Xero.
- **Incremental automation**: Automate key parts first, such as invoice data capture and approval workflows.
- **Integration**: Ensure the AP system integrates with the company's bank for seamless payments.

### For medium-sized enterprises

- **Comprehensive solutions**: Look for AP solutions that handle larger volumes and offer detailed reporting.
- **Vendor management**: Implement vendor portals to streamline communication and invoicing.
- **Process optimisation**: Map the entire AP process and identify opportunities for efficiency gains.

### For large enterprises

- **ERP integration**: Integrate AP automation with the ERP for centralised financial management.
- **Customisation and scalability**: Invest in solutions that scale with the business and handle complex workflows.
- **Global capabilities**: For multinational operations, handle multiple currencies and tax jurisdictions.
- **Advanced analytics**: Use analytics for strategic decision-making and cash flow optimisation.

> Whatever the size, the key is to start with a clear understanding of the current AP process, identify the bottlenecks, then automate the workflow step by step. Integration with existing systems and the scalability to meet future needs are the crucial factors.

## What solutions are out there?

The market splits into capture built into the ERP, specialist AP platforms that sit beside it, and wider spend suites that include AP.

- **SAP Concur Invoice**: Invoice capture, approval and three-way matching, beside Concur's expense products.
- **Oracle Fusion Payables**: Reads emailed invoices into payables through Intelligent Document Recognition.[^1]
- **Oracle NetSuite Bill Capture**: Turns uploaded or emailed files into vendor bills and suggests open purchase orders.[^3]
- **Dynamics 365 Finance Invoice capture**: Creates vendor invoices from PDF and image files for review and transfer to Finance.[^4]
- **Coupa AP Automation**: Invoice intake, matching, approval and payment inside a wider spend suite.
- **Tungsten AP Essentials**: Capture, validation and routing that feeds an existing ERP, from the company formerly called Kofax.
- **Basware and Esker**: Invoice processing platforms for larger organisations that sit in front of one or more ERPs.
- **Tipalti**: Invoice processing with supplier onboarding and cross-border payments.
- **AvidXchange**: Invoice and payment automation for mid-size businesses, with its payments licensed in the United States. Confirm Australian availability.
- **Xero with Hubdoc, and QuickBooks Online**: Document capture that comes with small business accounting. Check how each handles bills as well as receipts.

The choice turns on what your ERP already includes, how many ERPs feed the process, and what share of invoices carry a purchase order.

## Configuring the solution

Each step has questions to answer and a rough plan that follows from the answers.

```qa
Assess current process :: What are the pain points in your current AP process? Where do delays most often occur? :: Map the current workflow, identifying bottlenecks and inefficiencies. Understand invoice volume and supplier diversity.
Define requirements :: What features are essential? What are your compliance and reporting needs? :: List the essentials — invoice capture, approval workflows, payment processing, reporting — and confirm regulatory compliance is covered.
Select the software :: Does it integrate with your existing ERP or accounting system? Can it scale with the business? :: Choose a solution that integrates seamlessly and grows with the company. Prioritise user-friendliness and vendor support.
Design the workflow :: Who needs to approve what, and at which stages? What are your payment policies? :: Create a digital approval workflow mirroring your hierarchy and payment terms. Configure rules for auto-approvals and escalations.
Integrate with existing systems :: How will the AP solution interact with other business systems? Are there technical constraints? :: Work with IT for smooth integration with minimal disruption, and test the integrations thoroughly.
Configure invoice processing :: What data capture method will you use? How will you handle exceptions? :: Set up capture for the invoices that come as images, and route e-invoices past it. Name who works each exception type and how long they have.
Set up payment processing :: Which payment methods will you support? How will you manage schedules and approvals? :: Keep the [payment run](/guides/payments) in one system. If the AP platform pays suppliers itself, settle whose bank account is used and how payments post back.
Establish reporting and analytics :: What reports do you need for compliance and performance? How often do you need them? :: Customise dashboards for real-time tracking and regular reporting for decision-making.
Plan training and change management :: What training do staff need? How will you address resistance to change? :: Develop training programs and communicate the benefits of the new system to encourage adoption.
Test and go live :: Have all scenarios been tested? Is there a rollback plan? :: Test extensively with various invoice types and scenarios, and have a contingency plan before going live.
Monitor and optimise :: How is the system performing? Where can improvements be made? :: Review performance regularly and solicit feedback for continuous improvement.
```

## Scope lines this usually becomes

```scope
Emailed PDF invoices are read and coded, and a person sees only exceptions :: configure :: Set the target on your own invoice sample, before contract.
Peppol e-invoices load directly without passing through image capture :: validate :: Ask whether the product or the ERP owns the connection.
A duplicate is caught whether it came by email, portal, e-invoice or keying :: configure :: Test one invoice through two channels.
Supplier records and bank details have one master, and the AP tool only reads it :: configure :: Agree direction and frequency of the sync.
Approvers act from a phone, under their own login, within their delegation limit :: standard :: Check that limits come from one source. See [delegation and roles](/guides/sod-and-rbac).
PO, receipt and invoice status show in the AP tool as they stand in the ERP :: configure :: Timing matters. A receipt posted an hour ago should match now.
Every hold has a reason, an owner and an age :: standard :: Keep the reason list short enough to be used honestly.
The original invoice opens from the ledger entry for the full retention period :: validate :: Ask what happens to images if you leave the vendor.
```

## Metrics and KPIs to track

```metrics
Invoice processing time :: Time taken from receipt to payment.
Cost per invoice :: Total AP operation cost divided by invoices processed.
Exception rate :: Share of invoices that cannot be processed without manual intervention, including corrected capture.
First-time match rate :: Invoices matched successfully on the first try.
Approval cycle time :: Average time for an invoice to be approved.
Early payment discounts captured :: Discounts taken versus those offered.
E-invoicing adoption rate :: Invoices received as structured data, against all invoices. A PDF by email does not count.
On-time payment rate :: Payments made by the due date.
AP turnover ratio :: Number of times AP is paid off in a period.
```

## Australian specifics

- **Commonwealth agencies**: Non-corporate entities have to take Peppol e-invoices straight into their systems, with the work with their providers due by December 2026. Set-ups that turn e-invoices back into PDFs or emails should go.[^5] An automation project that only improves scanning is aimed at the wrong channel.
- **Tax**: Capture tools read the GST amount but do not judge it. Keep the ABN and GST check as a step in [accounts payable](/guides/accounts-payable), whichever tool reads the invoice.

## Sources

```sources
Useful information about Intelligent Document Recognition :: Oracle :: https://docs.oracle.com/en/cloud/saas/financials/26d/fappp/useful-information-about-idr.html :: What IDR reads, file limits and testing advice
Accounts payable invoice matching overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/finance/accounts-payable/accounts-payable-invoice-matching :: Matching types and tolerances
Bill Capture :: Oracle NetSuite :: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_164726334180.html :: Bill creation from scanned files
Invoice capture FAQ :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/finance/accounts-payable/invoice-capture-faq :: What Invoice capture does and accepts
eInvoicing by default guidance :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/einvoicing/einvoicing-for-government/einvoicing-by-default-guidance :: Commonwealth agency obligations from December 2026
```
