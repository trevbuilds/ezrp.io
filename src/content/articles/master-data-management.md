---
slug: master-data-management
source: authored
checked: 2026-12-25
intro: >-
  Master data is the set of shared records every transaction points to: suppliers, customers, items, assets, employees, accounts and projects.
  When nobody owns them, the same supplier exists three times, one bank account is wrong, and every report and payment run inherits it.
---

## Why it matters

- **Payments**: A wrong bank account or a duplicate supplier becomes money paid to the wrong place, or paid twice.
- **Matching**: Invoices stall when units of measure, prices or supplier numbers disagree with the order.
- **Reporting**: Spend, margin and headcount are only as good as the records they group by.
- **Control**: Creating a supplier and paying it should be [separate duties](/guides/sod-and-rbac). Master data is where that split starts.

## Which records count

The NSW Government's data toolkit describes master data as the golden record of the critical information an organisation relies on.[^1] In an ERP that is a short list, each with its own owner.

- **Supplier**: Name, ABN, bank account, terms. Procurement owns it, finance controls bank details. See [supplier onboarding](/guides/supplier-onboarding).
- **Customer**: Legal entity, bill-to, ship-to, credit limit. Sales wants it fast, credit wants it right.
- **Item**: Description, unit of measure, category, valuation. Feeds [inventory](/guides/inventory-management), purchasing and production.
- **Asset**: Location, class, parent, criticality, and the link to the financial asset.
- **Employee and position**: Owned in [core HR](/guides/core-hr), read by almost everything else.
- **Chart of accounts and cost centres**: Owned by finance, tied to the [general ledger](/guides/general-ledger) design.
- **Project**: Code, funding source, open and close dates.
- **Reference data**: The code lists those records use, such as payment terms, tax codes and units. Easily left without an owner.

## The basic master data workflow

One controlled route, whichever team asks.

```steps
Set the standard :: Mandatory fields, naming rules, code lists and an owner are agreed for each record type.
Raise the request :: The person with the need asks on a form, with the evidence attached.
  - Urgent requests get a faster queue, with the same checks.
Check for duplicates :: Search on identifiers first, then on names.
  - ABN, manufacturer part number, serial number, email.
  - Include blocked and inactive records, or an old one gets created again.
Complete and validate :: Each team fills the fields it owns, and rules test the values against an outside source where one exists.
  - ABN Lookup's web services can filter by active ABN and by current GST registration.[^2]
Approve :: Someone other than the requester approves, with a stronger check on bank, credit, tax and pay fields.
Publish :: The approved record goes to every subscribing system, with failures reported.
Maintain :: Changes follow the same route, effective-dated where history matters.
Review and retire :: Unused records are blocked, duplicates merged, and quality results go to the owner.
```

## What a current-state map usually misses

```checks
The email that creates a supplier :: People describe the form. Urgent requests go by email to one person who types them in, with no approval.
Bulk uploads :: A spreadsheet load can skip the approval that guards the screen. Ask who can import bank details.
The shadow item list :: Buyers and planners keep a spreadsheet of codes that work. It holds the corrections nobody made in the system.
Fields filled in later :: Finance, tax and warehouse add theirs after "creation". The wait between them is the real lead time.
The generic record :: "Sundry supplier" and "miscellaneous item" hide volume and get around the controls.
Codes translated inside an interface :: A mapping table turns one system's codes into another's, and breaks when somebody adds a code.
Who retires a record :: Ask who blocks one. If nobody does, old bank accounts and closed projects stay usable.
The second system that also creates :: CRM, maintenance or payroll sets up its own version, and someone matches them by hand at month end.
```

## How a business implements it

### For small businesses

- **One list, one gatekeeper**: One person creates suppliers and items, and a second person approves bank details.
- **Identifiers mandatory**: No supplier without an ABN or a recorded reason.
- **Annual clean**: Block what is unused before a [migration](/guides/data-migration) forces it.

### For medium-sized enterprises

- **Named owners**: One business owner per record type, and a steward who does the daily work.
- **Workflow in the ERP**: Request and approval inside the system, replacing email.
- **Short monthly forum**: Owners decide on failed rules, open duplicates and requested codes.

### For large enterprises

- **Dedicated tooling**: Matching, survivorship and distribution across several ERPs.
- **Data maintenance team**: Central stewards with service levels, answering to the business owners.
- **Governance tiers**: The ACT Government's guide, built on DAMA's body of knowledge, puts a senior steering committee above groups of custodians and stewards.[^3] Copy the tiers only if there are enough decisions to fill them.

> Don't buy a tool before naming owners. Software can find two records that look alike. Only a person with authority can say which one is right.

## Where the golden record lives

- **Single ERP**: The ERP is the master. Other systems receive and never create.
- **Different masters for different fields**: HR owns the position, finance the cost centre, IT the login. Write it down per field.
- **Consolidated copy**: Sources keep creating, and a hub matches them for reporting. The sources stay wrong.
- **Central hub**: Records are created in the hub and pushed out. The largest change to how people work.

When sources disagree, a survivorship rule decides which value wins, such as the most recently verified. Set it per field, and keep the losing values.

## What solutions are out there?

The market splits between controls inside the ERP and separate master data platforms.

- **SAP Master Data Governance**: Consolidation, central change requests and quality monitoring for SAP and non-SAP sources.
- **Dynamics 365 Finance**: Approval workflow on supplier bank accounts, and sharing of master and reference data between companies.
- **Oracle NetSuite**: Duplicate detection and merge for customers, contacts, partners and vendors.
- **Informatica Multidomain MDM SaaS**: Cloud platform covering customer, supplier, material, asset, employee and other domains.
- **Stibo Systems Platform**: One platform for product, customer, supplier and location records.

The choice turns on how many systems create records today.

## Configuring the solution

Settle these before building a form.

```qa
Record types :: Which records cause payment or stock errors now? :: Start there, usually supplier and item.
Ownership :: Who can refuse a new record? :: Name an owner who can say no, and a steward who does the work. ISO 8000-150 covers setting up these roles.[^4]
System of record :: Field by field, where is it created and who only reads it? :: Drop fields nobody reads. Publish the list beside the [integration catalogue](/guides/integration-catalogue).
Duplicate rules :: What counts as the same supplier or item? :: Block on exact identifiers, warn on similar names, and log every override.
Sensitive fields :: Which changes can move money? :: Bank, terms, credit limit and pay fields need a second person. Check imports too: Dynamics 365, for one, lets you choose whether imported bank changes skip approval.[^5]
Numbering :: Does the code carry meaning? :: Use plain numbers. Codes with meaning are wrong after the first reorganisation.
Merging :: What happens to open transactions when two records merge? :: Test it first. Treat a merge as permanent, since it can change who a past transaction belongs to.
Quality rules :: Which rules are tested, and who sees failures? :: APRA's data risk guide, written for the entities it regulates, wants at least one metric per quality dimension.[^6] That is a sound minimum for anyone.
Retirement :: When is a record blocked? :: Set an inactivity period per record type. Block first, archive later.
```

## Scope lines this usually becomes

```scope
Supplier bank detail changes need approval by a second person before the next payment run :: configure :: Confirm the rule also covers imports and supplier portals.
New suppliers with an ABN already on file are stopped at entry :: configure :: Decide what happens for branches sharing one ABN.
Similar names and addresses raise a duplicate warning before save :: validate :: Name matching varies by product and record type. Ask to see it on your data.
Each master record change shows who, when, old value and new value :: configure :: Many products log only what you choose. Name bank, terms and pay fields.
Blocked suppliers cannot be used on new orders, invoices or payments :: standard :: Check what happens to orders already open.
Requests for new items route to each team that owns fields :: configure :: Count the teams first. Run their steps in parallel.
ABN and GST status are checked against the register at creation :: gap :: Often an add-on or small integration. Decide how often to recheck.
Two duplicate records can be merged while keeping transaction history :: validate :: Ask per record type, including records with open orders and invoices.
Approved changes reach every subscribing system, with failures reported to an owner :: gap :: Integration work. List subscribers and the delay each can accept.
Data quality results are reported monthly by owner and record type :: configure :: Agreeing the rules is the work.
```

## Metrics and KPIs to track

```metrics
Duplicate rate :: Confirmed duplicates divided by active records, by type.
Mandatory field completeness :: Active records with every critical field filled and valid.
Time to create :: Request raised to record usable, including waits between teams.
Records created outside the workflow :: Count per month, from the audit log.
Bank detail changes verified :: Share independently confirmed before the first payment.
Inactive records still open :: Active records with no transaction in the set period.
Transactions failed on master data :: Invoices, orders or interface messages rejected for a missing or wrong code.
```

## Australian specifics

- **Audit evidence**: A 2020 state audit of a public-sector ERP found suppliers with several vendor numbers, which slowed invoice processing, and base-unit quantities that caused ordering errors. Some supplier exception reports had not been run since go-live.[^7]
- **Privacy**: Sole traders, contacts and customers can be people. Under APP 10, reasonable steps to keep their information accurate, up to date and complete apply when it is collected, and again when it is used or disclosed.[^8]
- **Employee records**: A private sector employer's handling of its own employee records can be exempt from the privacy principles. Job applicants, volunteers and another employer's staff are not covered by that exemption.[^9] Don't design the whole employee master around it.

## Sources

```sources
Module 11: Data Management, NSW Data Governance Toolkit :: Data NSW :: https://data.nsw.gov.au/data-governance-toolkit-0/module-11-data-management :: What master data is
ABN Lookup web services methods :: Australian Business Register :: https://abr.business.gov.au/Documentation/WebServiceMethods :: Checking ABN and GST status by system
ACT Government Data Governance and Management Guide :: ACT Government :: https://www.act.gov.au/__data/assets/pdf_file/0007/2543650/ACT-Data-Governance-and-Management-Guide.pdf :: A tiered governance forum based on DAMA practice
ISO 8000-150:2022 Data quality management: Roles and responsibilities :: ISO :: https://www.iso.org/standard/80753.html :: The standard for data quality roles
Vendor bank account workflow :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/finance/accounts-payable/vendor-bank-account-workflow :: Approval of bank changes on screen and by import
CPG 235 Managing Data Risk :: APRA :: https://www.apra.gov.au/sites/default/files/Prudential-Practice-Guide-CPG-235-Managing-Data-Risk_1.pdf :: Data quality dimensions and metrics
Queensland Health's new finance and supply chain management system :: Queensland Audit Office :: https://www.qao.qld.gov.au/reports-resources/reports-parliament/queensland-healths-new-finance-supply-chain-management-system :: Supplier and item master data faults after an ERP go-live
Chapter 10: APP 10 Quality of personal information :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/privacy/australian-privacy-principles/australian-privacy-principles-guidelines/chapter-10-app-10-quality-of-personal-information :: When accuracy steps apply
Employee records exemption :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/organisations/employee-records-exemption :: What the exemption covers and leaves out
```
