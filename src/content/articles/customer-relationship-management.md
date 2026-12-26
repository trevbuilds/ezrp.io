---
slug: customer-relationship-management
source: dx-guides
checked: 2026-12-25
intro: >-
  CRM is where the customer relationship is recorded rather than remembered.
  In an ERP context its job is to consolidate every touchpoint into one view, so that sales, marketing, service and finance are all working from the same version of the customer.
---

## Where CRM sits in Lead-to-Cash

Lead-to-Cash is the stream that runs from a stranger's first interaction to money in the bank. CRM owns the front of it and hands off to supply chain and finance at the order. Treat it as a self-contained module and you tend to end up with a sales system that nobody in finance trusts.

```steps
Contact to Lead :: Marketing generates interest and captures consent. A contact becomes a lead once there is enough signal to act on.
Lead to Opportunity :: The lead is qualified and handed to sales, who judge whether it is worth pursuing and convert it to an opportunity.
Opportunity to Quote :: Sales assess whether the opportunity is ready to be priced, and a quote is raised — by the rep, or by the customer through a web store.
Quote to Order :: The quote is negotiated until agreed, then converted into an order.
Order to Cash :: The order is fulfilled, invoiced and collected. This stage lives in supply chain and finance, not in CRM.
```

> The handover at Quote to Order is where CRM implementations tend to leak. If the order that lands in the ERP does not match the quote the customer agreed to, no amount of pipeline reporting will save you.

Each stage has its own guide: [Contact to Lead](/guides/contact-to-lead), [Lead to Opportunity](/guides/lead-to-opportunity), [Opportunity to Quote](/guides/opportunity-to-quote), [Quote to Order](/guides/quote-to-order) and [Order to Cash](/guides/order-to-cash).

## What a current-state map usually misses

```checks
The same customer, three times :: CRM has the trading name, finance the legal entity, service the site. Nobody can add up what one customer is worth.
The account manager's own system :: Contacts in a phone, notes in a book, history in sent mail. It leaves when they do.
Hold and complaint status :: Sales rings to sell while the account is on credit stop or halfway through a complaint, because CRM can't see either.
Who may change a customer record :: Address and bank detail changes arrive at five different desks. Each updates its own copy.
The export for reporting :: Someone downloads the pipeline, fixes it by hand and presents that. The fixes never go back.
Contacts who have left :: Old names stay active for years, still receiving mail and still listed as the approver.
```

## What the module actually does

- **Contact management**: Centralises contact detail and the full history of interactions, so the relationship survives a change of account manager.
- **Sales management**: Tracks opportunities, pipeline and performance against target.
- **Marketing tools**: Campaign management, lead generation and the analysis that says which of them worked.
- **Customer support**: Service requests, ticketing and the feedback loop back into the record.
- **Analytics and reporting**: Insight into customer behaviour, sales trends and marketing effectiveness.

## Setting it up

- **Integration with other modules**: CRM must share data with sales, marketing and support, or you have simply bought a second customer database.
- **Data migration**: Existing customer data comes across checked for accuracy and completeness, not copied wholesale.
- **One customer key**: Decide which system creates the customer and what number the others use. See [master data management](/guides/master-data-management).
- **Customisation**: Tailor the system to the processes the business actually runs, rather than reshaping the business around a demo.
- **Security settings**: Access controls and permissions that reflect who should be able to see which customers.
- **User training**: Sales teams stop using a CRM that feels like admin. Training is adoption work, not a formality.

## Implementing it

```steps
Requirements gathering :: Define what this business needs CRM to do, in its own words.
Vendor selection :: Choose a CRM that integrates with the existing ERP, or an ERP whose built-in CRM is good enough.
Customisation and configuration :: Configure against the documented processes.
Data migration :: Move existing customer data with a cleansing pass, not a straight copy.
Integration :: Wire up real-time exchange with the other ERP modules.
Testing :: Prove the whole Lead-to-Cash path end to end, not each component in isolation.
Training :: Get users genuinely comfortable before go-live.
Go-live :: Launch, then watch adoption and data quality closely in the first weeks.
```

## Questions to ask vendors

```qa
Integration :: How does the CRM integrate with our existing ERP? :: Ask for the actual integration pattern and which objects sync in which direction, not a logo slide.
Customisation :: What customisation is available to fit our sales process? :: Establish what is configuration, what is code, and what will break on upgrade.
Privacy and security :: How does the CRM handle data privacy and security? :: Confirm where customer data is hosted and how access is controlled and audited.
Support :: What training and support services are offered? :: Pin down what is included in licence cost and what is billable.
Scale :: Can the CRM scale as the business grows? :: Test against realistic record volumes and user counts, not the current headcount.
```

## Scope lines this usually becomes

```scope
One customer number links CRM, orders, invoices and service cases :: configure :: Settle which system creates it. Harder across vendors.
Account view shows open orders, overdue balance, credit status and open cases :: configure :: Across two products this is an integration, not a setting.
New accounts and contacts are checked for duplicates before they save :: standard :: You supply the match rules and someone to resolve near matches.
Companies, sites and parent groups are held as a hierarchy :: standard :: Agree who maintains it.
Access to customer records follows team, region or segment :: configure :: Decide whether reps can see each other's accounts.
A person's data can be found, corrected, exported or removed on request :: validate :: Test across CRM, marketing, service and the finance ledger.
Email and calendar activity logs against the contact without manual entry :: configure :: Check consent and what private mail it would capture.
```

## Metrics and KPIs to track

```metrics
Customer satisfaction score :: How customers rate their dealings with the business.
Sales conversion rate :: Share of qualified leads that become customers.
Average deal size :: Average revenue per closed deal.
Customer retention rate :: Share of customers retained over a period.
Marketing ROI :: Return generated by marketing spend.
```

## Australian specifics

Business contacts are people, so the Privacy Act applies to their details in organisations it covers. Four of the Australian Privacy Principles land directly on CRM design.[^1]

- **Accuracy**: Reasonable steps to keep personal information accurate, current and complete.
- **Security and disposal**: Protect it, and in some cases destroy or de-identify it. A CRM with no retention rule has no answer to this.
- **Access and correction**: Give people their information when they ask, and fix it when it's wrong.
- **Marketing use**: Direct marketing is allowed only on conditions, and an opt-out must be honoured.[^2]

## Sources

```sources
Australian Privacy Principles quick reference :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/privacy/australian-privacy-principles/australian-privacy-principles-quick-reference :: Accuracy, security, disposal, access and correction of personal information
Chapter 7: APP 7 Direct marketing :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/privacy/australian-privacy-principles-guidelines/chapter-7-app-7-direct-marketing :: Conditions on using customer data for direct marketing
```
