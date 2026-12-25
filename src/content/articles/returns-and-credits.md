---
slug: returns-and-credits
source: authored
checked: 2026-12-25
intro: >-
  Returns and credits covers goods coming back from customers and going back to suppliers, and the money that has to follow them.
  Each return touches stock, tax, revenue and a customer who is already unhappy, and most systems are set up as if it rarely happens.
---

## Why it matters

- **The law sets a floor**: Your returns policy can't take away a consumer's right to a remedy for faulty goods.[^1]
- **Stock can be wrong twice**: Returned goods may be on the shelf and not in the system, or available to sell and broken.
- **Money leaks on the supplier side**: The customer gets the refund. Nobody claims it from whoever made the fault.
- **Credits are easy to abuse**: A credit note clears a debt without any cash arriving, so it needs its own approval.

## The basic returns and credits workflow

One case number should follow the goods, the decision and the money, in both directions.

```steps
Return requested :: The customer, branch or service desk records the item, original sale, fault and what they want.
  - Separate a fault from a change of mind here. Different rules apply.[^1]
Return authorised :: Someone checks the sale and issues a return number with an expiry date.
  - Authorising the return doesn't promise a credit.
  - Agree who pays the freight.
Goods received :: The dock matches the parcel to the return number and puts it in a held location.
  - Record lot or serial.
Inspected :: A person with the right knowledge records condition and cause, with photos.
Disposition decided :: The goods are restocked, repaired, scrapped, sent to the supplier or sent back to the customer.
  - The disposition sets the stock posting, the credit and any replacement together.[^7]
Customer settled :: A credit, refund, repair or replacement goes out with a reason code and an approval.
Supplier claimed :: Faulty goods become a supplier return, linked to the original receipt.
  - Get the supplier's authorisation and agree the credit before the goods leave.
Credit matched and closed :: The supplier's credit is entered and compared with the claim, and the reason feeds back to buying and quality.
```

## What a current-state map usually misses

```checks
The credit promised on the phone :: Sales tells the customer it is sorted. Accounts hears about it when the customer short-pays.
Refunds made outside the ERP :: The web store or card terminal refunds the customer. The ERP may never hear, or someone raises a credit note as well.
Faulty stock never claimed :: The customer is credited and the item goes in the skip. Ask to see last month's supplier claims against last month's scrap.
"Keep it, we'll send another" :: The replacement leaves at zero price with no link to a fault. It shows up later as unexplained cost.
The shelf where returns wait :: Pick five items. Ask when each arrived, whose it is and whether the customer has been paid.
Straight back into stock :: A tidy box is returned to the bin unopened. The next customer finds the fault.
Goods sent back before the claim :: The supplier's driver takes the faulty carton and nobody gets a signature. The supplier has no record of it.
Staff who say "contact the manufacturer" :: Ask what the counter, call centre and chatbot say. The ACCC says a business must not send a consumer to the manufacturer for a remedy.[^1]
```

## How a business implements it

### For small businesses

- **One returns log**: Date, customer, item, fault, decision, credit number. Close every line.
- **One held shelf**: Nothing leaves it without a decision.
- **Owner approves credits**: Including refunds made on the card terminal.

### For medium-sized enterprises

- **Return numbers**: Tie each one to the original invoice line.
- **Short code lists**: Keep reason and disposition separate. One is why it came back, the other is what you did.
- **A supplier claims owner**: One person chases open claims every week.

### For large enterprises

- **One policy, many channels**: Store, web, phone and marketplace returns follow the same rules engine.
- **Automatic low-risk credits**: Release on carrier scan for low values, then sample.
- **Recall readiness**: Rehearse a lot-to-customer trace every year.

> Reason, disposition and remedy are three different facts. Put them in one field and you can't tell a faulty product from a wrong pick, or prove what the customer was owed.

## What solutions are out there?

The market splits between return orders in the ERP, customer-facing returns portals and service or warranty systems.

- **ERP return orders**: Handle authorisation, receipt, stock value and credit in one place.
- **Dynamics 365 Supply Chain Management**: Uses return orders with disposition codes, and can receive parcels that arrive with no authorisation.[^7][^8]
- **SAP Advanced Returns Management**: Records inspection, follow-up activity and refund, including shipping goods on to the vendor.[^9]
- **Returns portals**: Let customers lodge a return and print a label, then pass it to the ERP.
- **Warranty and repair systems**: Track the customer's own unit through repair.

The choice turns on return volume, how many channels can refund, and whether you repair goods or only replace them.

## Configuring the solution

Write the policy before the codes. The codes only carry it out.

```qa
Consumer or trade :: Which customers have consumer rights? :: Get legal advice on where business customers fall. Hold the answer on the order type.
Remedy rules :: Who chooses the remedy? :: For a major product problem the consumer chooses a refund or replacement. For a minor one you can repair it within a reasonable time. Miss that and the consumer gets further options.[^1]
Return window :: What happens after the window closes? :: Apply it to change of mind and trade terms only. A late fault claim goes to a person, never to an automatic rejection.
Refund method :: How does the money go back? :: Default to the original payment form. Anything else needs the consumer's agreement.[^1]
Fees :: When may we charge? :: Never deduct for use when refunding a major product problem.[^1] Keep any restocking fee for change of mind and trade returns.
Return cost :: What value does stock come back at? :: Link to the original sale. In Dynamics 365 that brings back the sale's cost price. Otherwise it comes from item set-up or is typed in.[^7]
Unannounced returns :: What does the dock do with no return number? :: Give it a route. Dynamics 365 can receive one against a customer account with no sale recorded, so check the price before crediting.[^8]
Credit approval :: Who can raise and release a credit? :: Set limits by value and reason. Keep it away from whoever took the order. See [segregation of duties](/guides/sod-and-rbac).
Supplier claims :: What evidence and time limit does each supplier set? :: Load them from the [contract](/guides/contract-management). Warn before the claim window closes.
Expected returns :: Does finance estimate returns not yet received? :: AASB 15 requires it for sales with a right of return, so feed return rates to [revenue recognition](/guides/revenue-recognition).[^10]
```

## Scope lines this usually becomes

```scope
Each return links to its original invoice line and cannot exceed the quantity sold :: standard :: Test a return with no invoice too.
Returned stock stays unavailable until someone records a disposition :: configure :: Check the web store sees it as unavailable too.
One disposition drives stock, credit and replacement without re-keying :: configure :: Agree the code list first.
Refunds from every sales channel reach the ERP with reason and original sale :: gap :: Usually an integration per channel.
Credits above set limits need approval from someone outside the sale :: configure :: Include write-offs and free replacements.
Credit notes carry the details needed for a valid GST adjustment note :: configure :: Have your tax adviser check the template.
Faulty returns raise a supplier claim and track it until credit arrives :: configure :: Ask how a customer return becomes a supplier one.
Every customer who received a given lot can be listed the same day :: validate :: Depends on lot capture at dispatch.
```

## Metrics and KPIs to track

```metrics
Return rate :: Lines returned over lines shipped, by item, reason and channel.
Request to credit time :: Days from the customer's request to money or replacement sent.
Held stock age :: Returned units with no disposition, by days waiting.
Unlinked returns :: Share of returns with no original sale attached.
Supplier recovery :: Supplier credits received over value claimed.
Credits without a return :: Value of credits where no goods came back, by approver.
```

## Australian specifics

- **Freight and packaging**: Consumers don't need the original packaging. They generally pay to send back items that are easy to return, and you reimburse reasonable costs if the fault is confirmed. You pay to collect large, heavy or installed items. If there is no fault you can charge collection and inspection only if you gave a reasonable estimate first.[^1]
- **Claiming from the manufacturer**: Where the manufacturer is responsible for the fault, it must reimburse you for the remedy.[^1] Draft law open for comment until 11 January 2027 would add penalties for manufacturers that don't.[^12] Penalties for businesses that fail to give a remedy were announced in June 2026.[^11] Check whether either has become law.
- **GST adjustment notes**: If you issued a tax invoice, you generally have 28 days from becoming aware of the change, or from the customer's request, to issue one. The recipient issues it where the invoice was recipient created.[^4] Except for small amounts, a decreasing adjustment can't be claimed until the note is held.[^2] The supplier's refunded sale is a decreasing adjustment and the buyer's side is an increasing one,[^3] so enter supplier credits promptly. More in [GST and BAS](/guides/gst-and-bas).
- **Recalls**: A supplier that recalls a consumer product for safety reasons must notify the ACCC within two days of taking recall action. Deaths, serious injuries and illnesses linked to a product have their own two-day report, recall or not.[^5] Other agencies lead for some products. ACCC guidance expects you to track stock, record returns and remedies, and report progress a month after publication.[^6]

Next: [warehouse management](/guides/warehouse-management), [logistics](/guides/logistics), [quality control](/guides/quality-control) and [fulfil to invoice](/guides/fulfil-to-invoice).

## Sources

```sources
Repair, replace, refund, cancel :: Australian Competition and Consumer Commission :: https://www.accc.gov.au/business/problem-with-a-product-or-service-you-sold/repair-replace-refund-cancel :: Consumer remedies, refund form, freight, packaging and manufacturer reimbursement
Adjustment notes :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/in-detail/managing-gst-in-your-business/reporting-paying-and-activity-statements/making-adjustments-on-your-activity-statements/adjustment-notes :: Holding a note before a decreasing adjustment
How to make adjustments :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/completing-your-bas-for-gst/making-adjustments-on-your-activity-statements/how-to-make-adjustments :: Cancelled sales and purchases on the activity statement
A New Tax System (Goods and Services Tax) Act 1999, section 29-75 :: AustLII :: https://classic.austlii.edu.au/au/legis/cth/consol_act/antsasta1999402/s29.75.html :: Who issues an adjustment note and by when
Tell the ACCC of the recall :: Product Safety Australia :: https://www.productsafety.gov.au/business/recall-an-unsafe-product/tell-the-accc-of-the-recall :: Recall notice and injury report deadlines
Conducting a consumer product safety recall :: Product Safety Australia :: https://www.productsafety.gov.au/system/files/conducting-consumer-product-safety-recall-guideline.pdf :: Tracing, records and progress reports
Sales returns :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/sales-marketing/sales-returns :: Return orders, dispositions and return cost
Receive unannounced sales returns :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/warehousing/sales-returns-unannounced :: Receiving goods with no authorisation or original sale
Introducing Advanced Returns Management (ARM) :: SAP Learning :: https://learning.sap.com/courses/configuring-cross-application-processes-in-sap-s-4hana-sales-and-procurement/introducing-advanced-returns-management-arm_a0adbd50-d62d-4303-a83b-2d2fdbbbe959 :: Inspection, follow-up activity and refund in SAP
AASB 15 Appendix B, application guidance :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/node/4589 :: Paragraphs B20 to B27 on sales with a right of return
Address to the National Consumer Congress, Sydney :: Treasury Ministers :: https://ministers.treasury.gov.au/ministers/andrew-leigh-2025/speeches/address-national-consumer-congress-sydney :: Status of announced penalties, June 2026
Australian Consumer Law supplier indemnification, draft legislation :: Treasury :: https://consult.treasury.gov.au/c2026-823847 :: Draft penalties for manufacturers and the closing date for comment
```
