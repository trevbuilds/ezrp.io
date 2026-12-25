---
slug: supplier-onboarding
source: authored
checked: 2026-12-25
intro: >-
  Supplier onboarding is how a business decides it will deal with a supplier, proves who they are, and creates the record that every order and payment then trusts.
  A bank account changed on that record without a proper check sends real money to the wrong person.
---

## Why it matters

- **Payment fraud**: In about 18 months, Victorian government bodies reported five unauthorised changes to supplier records and four cases where a cyber attack changed the bank details.[^2]
- **Duplicate payment**: Two records for one supplier hide a second payment of the same invoice.
- **Tax**: Pay a supplier who has quoted no ABN and you generally have to withhold, with exceptions you must be able to show.[^4]
- **Reporting**: Contractor, payment times and modern slavery reports all draw on fields that are cheap to capture at set-up and slow to chase later.

## The basic supplier onboarding workflow

The record starts with a business need and stays controlled until it is switched off.

```steps
Request raised :: A buyer asks for a new supplier and says why an existing one will not do.
  - Search by ABN, bank account and trading name before creating anything.
  - The requester declares any interest in the supplier.
Details collected :: The supplier supplies its own details through a form or portal, so nobody retypes them from an email.
Identity and tax checked :: The ABN, legal name and GST status are compared with the public register.
  - No ABN: hold the supplier statement, or set the record to withhold.[^4]
  - Flag contractors whose payments you report to the ATO.[^5]
Risk and insurance checked :: Checks scale with what the supplier will do.
  - Certificates and licences are stored with expiry dates.
  - Labour hire providers in Victoria are checked on the licence register before engagement.[^6]
Bank details verified :: Someone other than the requester confirms the account with the supplier, using contact details found independently.[^3]
Record approved and released :: A second person reviews the evidence and activates the record. Nobody can order from it or pay it before then.
Changes controlled :: Each change carries a reason, evidence and an independent review. Bank changes repeat the full verification.
Record reviewed and deactivated :: Unused, duplicate and expired records are blocked on a schedule, with history kept.
```

## What a current-state map usually misses

```checks
Bank changes that arrive by email to accounts payable :: The map shows procurement owning the supplier record. The request lands in a shared inbox and is keyed by the person who also runs payments.
The call-back that uses the number on the request :: People say "we call them". Ask where the number came from. A number supplied by the fraudster confirms the fraud.
The urgent supplier :: A record is created today and the paperwork follows. Ask how many active records still have checks outstanding.
The old record left active :: WA's auditor-general found duplicates arose mainly when a supplier changed name or bank details and the old record stayed live.[^1]
One-off payees :: Refunds and grants often go through a generic supplier or a separate list, with none of the checks.
Bank details held somewhere else :: Expense, property, payroll or grants systems keep their own payee lists. A change made in one leaves the others wrong.
Who watches the expiry dates :: Insurance is collected at set-up, then nobody owns the renewal. Work continues under a lapsed certificate.
Access left over from an old role :: The audit found records created or changed by staff who were not authorised to do it.[^1]
```

## How a business implements it

### For small businesses

- **One form**: Use the same new-supplier form every time, with the evidence attached to the record.
- **Two people**: If one person keys and pays, have the owner check every bank change before the run.
- **Clean up yearly**: Archive suppliers you no longer use.

### For medium-sized enterprises

- **Supplier-entered data**: Let suppliers enter and maintain their own details, with changes held for approval.
- **Named owner**: Give one role the supplier record, separate from [payment runs](/guides/payments).
- **Risk tiers**: Ask a stationery supplier for less than a site contractor.

### For large enterprises

- **One supplier, many entities**: Hold one identity with entity-level terms, under [master data governance](/guides/master-data-management).
- **Continuous checks**: Recheck ABN, licence and insurance status on a cycle.
- **Whole population**: Bring every system that holds a payee into the same change control.

> A call-back only works if the phone number comes from somewhere other than the request. Write down which source staff must use, and record who was called, by whom and when.

## What solutions are out there?

The market splits between supplier functions inside the ERP, specialist checking services and public registers.

- **ERP supplier master with approval workflow**: Holds the record and stops a change taking effect until it is approved.
- **Dynamics 365 vendor onboarding**: Invites a prospective supplier to register, routes the request for approval, then creates the supplier.
- **Supplier management suites**: Sit beside [procurement](/guides/procurement) and add questionnaires, risk scoring and document expiry across many suppliers.
- **Contractor compliance platforms**: Collect insurances, licences and inductions for people working on site.
- **Payee checking services**: Compare account details with the payee name before set-up or payment.
- **Confirmation of Payee**: The Australian bank service that checks an account name against a BSB and account number. Businesses use it at onboarding and to check existing records.[^9]
- **ABN Lookup**: The public register for confirming an ABN.

The choice turns on how many suppliers you add, how risky their work is and how many systems hold payee details.

## Configuring the solution

Settle these before any supplier record is migrated.

```qa
Ownership :: Who may create, change, approve and block a supplier? :: Separate changing the record from approving it and from paying. Test this against [real role assignments](/guides/sod-and-rbac).
Protected fields :: Which changes need approval? :: Start with bank details, ABN, legal name, payment terms, remittance email and withholding status.
Other ways in :: Do imports and interfaces follow the same approval? :: Test an upload as well as the screen. Block or queue any change that skips workflow.
Duplicate rules :: What counts as the same supplier? :: Stop on matching ABN or bank account, warn on a similar name, and record why an override was allowed.
Risk tiers :: Which checks apply to which suppliers? :: Define three or four tiers by type of work and spend, each with a fixed evidence list.
Expiry :: What happens when insurance or a licence lapses? :: Warn the contract owner early, then decide which tiers stop new orders.
Reporting flags :: Which reports use this record? :: Hold contractor reporting, withholding and country of supply as fields. Free text cannot be reported.
Migration :: Which suppliers deserve to move? :: Load only recently used, deduplicated and complete records. Verify bank details again before [cutover](/guides/cutover-and-go-live).
```

## Scope lines this usually becomes

```scope
New suppliers cannot be ordered from or paid until a second person approves them :: standard :: Confirm the block covers manual payments.
Supplier bank detail changes need a second person before the next payment run :: configure :: Include imports and interfaces.
Every bank change stores who verified it, how, and the contact source used :: configure :: Usually extra fields or a mandatory attachment.
Creating a supplier with an existing ABN or bank account is blocked or warned :: configure :: Ask to see it with a real duplicate.
ABN, legal name and GST status are checked against the public register at set-up :: gap :: Often a connector or partner add-on.
Account name is checked against BSB and account number before first payment :: validate :: Depends on what your bank or checking service offers for payment files.
Suppliers update their own details through a portal, with changes held for approval :: validate :: Depends on supplier numbers and portal licensing.
Expired insurance or licences stop new orders for the supplier types you choose :: configure :: Check it blocks orders as well as sending a reminder.
Suppliers unused for a set period are listed for review and blocked :: configure :: Agree the period and who signs off.
```

## Metrics and KPIs to track

```metrics
Time to onboard :: Request to active record, split by risk tier.
Bank changes verified :: Share of bank detail changes with complete call-back evidence.
Duplicate rate :: Active records sharing an ABN or bank account, divided by all active records.
Dormant suppliers :: Active records with no order, invoice or payment in the review period.
Lapsed documents :: Active suppliers with expired insurance or licence evidence.
Access conflicts :: People who can both change a supplier and release a payment.
```

## Australian specifics

- **Contractor reporting**: The ATO's taxable payments report needs each contractor's name, address, and ABN if known, with gross, GST and withheld amounts.[^5]
- **Labour hire**: In Victoria a business can be penalised for using an unlicensed provider. Commercial cleaners and security guards can fall within the scheme, and since 1 October 2026 so can an intermediary that supplies workers it does not employ.[^11] Paper certificates are not enough, so check the register and keep the result.[^6] Check the rule in each other state you work in.
- **Payment times**: Reporters must use the regulator's tool to identify small business suppliers. They cannot leave out payments because their system failed to record ABNs.[^7]
- **Modern slavery**: Entities with consolidated revenue of $100 million or more report on supply chain risks. A 2023 review recommended a lower threshold and penalties.[^8] In July 2026 the government said it would strengthen the law, and it consulted until 25 September on a criminal offence of failing to prevent modern slavery.[^10] Confirm the current rules. Smaller suppliers may still get a customer's questionnaire.

## Sources

```sources
Management of Supplier Master Files: what did we find? :: Office of the Auditor General for Western Australia :: https://audit.wa.gov.au/reports-and-publications/reports/management-of-supplier-master-files/what-did-we-find/ :: How duplicates, dormant records and unauthorised changes arise
Assuring the Integrity of the Victorian Government's Procurement Activities :: Victorian Auditor-General's Office :: https://www.audit.vic.gov.au/sites/default/files/2024-06/20240620_Assuring-the-Integrity-of-the-Victorian-Government's-Procurement-Activities.pdf :: Fraud notifications involving supplier records and bank details
Protecting against business email compromise :: Australian Signals Directorate :: https://www.cyber.gov.au/sites/default/files/2026-10/Protecting%20against%20business%20email%20compromise%20(October%202021).pdf :: Verifying requests through independently found contact details
Withholding if ABN is not provided :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/payg-withholding/payments-you-need-to-withhold-from/withholding-from-suppliers/withholding-if-abn-not-provided :: When to withhold and what to keep
TPAR contractor details to report :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/preparing-lodging-and-paying/reports-and-returns/taxable-payments-annual-report/lodge-your-tpar/tpar-contractor-details-to-report :: Supplier fields needed for contractor reporting
Labour hire hosts :: Labour Hire Authority (Victoria) :: https://www.labourhireauthority.vic.gov.au/host/ :: Host duties, register checks and penalties
Education sessions: questions and answers :: Payment Times Reporting Regulator :: https://paymenttimes.gov.au/sites/ptrs.gov.au/files/2025-04/education-sessions-questions-and-answers.pdf :: Identifying small business suppliers and missing ABNs
Modern Slavery Act :: Attorney-General's Department :: https://www.ag.gov.au/crime/modern-slavery/modern-slavery-act :: Who reports and the recommended reforms
Businesses come on board as Confirmation of Payee enters its second year :: Australian Payments Plus :: https://www.auspayplus.com.au/?p=8854 :: What the service checks and how businesses use it
Strengthening Australia's response to modern slavery in supply chains :: Attorney-General's Department :: https://consultations.ag.gov.au/crime/modern-slavery :: The 2026 reform proposal and consultation dates
Changes to clarify the definition of labour hire within supply chains take effect :: Labour Hire Authority (Victoria) :: https://www.labourhireauthority.vic.gov.au/latest-news/changes-to-clarify-the-definition-of-labour-hire-within-supply-chains-take-effect/ :: The October 2026 definition
```
