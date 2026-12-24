---
slug: legacy-decommissioning
source: authored
checked: 2026-12-25
intro: >-
  Legacy decommissioning is turning the old system off for good: keeping the records you must, proving you can still read them, ending the contracts and destroying the rest.
  It falls after go-live, when the project money and the people who knew the system have often gone.
---

## Why it matters

- **Cost**: A system nobody uses still draws licence, hosting, support and audit effort.
- **The business case**: In 2003 Defence reported that savings from retiring its old personnel systems fell well short of what the replacement had cost so far.[^1]
- **Security**: Old systems left running after migration carry privacy and commercial risk, and unmaintained ones are open to attack.[^2]

## The basic decommissioning workflow

Plan it with [data migration](/guides/data-migration), because what you leave behind there is what you must keep readable here.

```steps
Name an owner and an end date :: One business owner, one technical owner, and money held back for the work.
  - Read the contracts first. Notice periods and renewal dates set the timetable.
List what is there :: Modules, interfaces, reports, jobs, logins, attachments, test copies and backups. Use access logs as well as interviews.
Decide what is kept :: For each record type: the rule, the period, the owner and the date it can go.
Choose how it will be read :: Migrate it, archive it, or hold the old system read-only for a fixed time.
Close the open items :: Finish, move or write off every part-received order, unapplied payment and unpresented cheque.
  - Agree how late credits for old periods are posted in the new ledger.
Cut the connections :: Turn off feeds, jobs and logins one group at a time, and wait to see who calls.
Prove the archive :: Users find real records in it, unaided. The business owner signs before anything is destroyed.
Switch off and dispose :: Stop the service, end the contracts, destroy remaining copies and collect the evidence.
Close out :: Finance, records, privacy and security owners each sign for their part, and the application register is updated.
```

## Read-only, archive or migrate

- **Read-only system**: Quick, and everything stays in context. You still pay for it, patch it and need someone who can log in. Queensland's advice to its public authorities is to treat it as an interim measure.[^3]
- **Archive**: Records move to a searchable store. Links between an invoice, its approval and its payment survive only if you design for them.
- **Migrate**: Best where staff need history in daily work, such as asset or customer history. Dear for closed transactions, where a [data warehouse](/guides/data-warehousing) of balances may do.

> A backup is not an archive. It needs the old software, a working server and someone who knows the password to turn it back into a record.

## What a current-state map usually misses

```checks
The report someone still runs in the old system :: A monthly return or a grant acquittal is built from an old report. Check the log over a full year.
Feeds nobody listed :: A script, spreadsheet link or door access system reads the old database directly, or takes its cost centres from it. It fails quietly when the server stops.
Money still arriving the old way :: Customers quote old invoice numbers and the bank still sends files to the old address. Check who does the [bank reconciliation](/guides/bank-reconciliation).
Attachments and approvals :: The invoice row was extracted. The scanned invoice, the approver and the change log sat in another store.
Codes without their meaning :: The archive shows pay code 417 and location Z9. Keep code lists, field descriptions and the chart of accounts with the data.
Copies outside production :: Test databases, project extracts, laptops and backup sets hold the same pay and bank details, with fewer controls.
Records on hold :: A dispute, claim or investigation stops disposal. Ask legal.
Going back :: Navy had to restart its old personnel system for a time because career data had not transferred adequately.[^1] Ask what would make you do the same.
```

## How a business implements it

### For small businesses

- **Export before you cancel**: Save ledgers, invoices, pay records and attachments, then open them on another computer.
- **Watch the renewal date**: Put the notice date in a calendar two people see.

### For medium-sized enterprises

- **Fund it in the project**: Hold back a budget line and a named person after hypercare.
- **Remove posting at [cutover](/guides/cutover-and-go-live)**: Leave a few people able to look up records.
- **Use a silent month**: Turn the system off for a full month end before you destroy anything.

### For large enterprises

- **Run a factory**: Use one method, one archive and one sign-off form for many systems.
- **Keep the register true**: A 2026 South Australian audit found incomplete inventories and risk registers for legacy applications.[^4]

## What solutions are out there?

The market splits between keeping the old software alive and moving the records out of it.

- **Reduced or read-only licence**: Ask the vendor whether one exists before the renewal.
- **Hosted or virtual copy**: Moves an old server off failing hardware. The software stays old.
- **Application archive products**: Hold records from many retired systems with search, retention and disposal rules.
- **Destruction services**: Destroy disks and tapes and certify it.

The choice turns on how often people will look, how linked the records are and how many years remain.

## Configuring the solution

Answer these before notice is given on any contract.

```qa
Retention :: Which rule applies to each record type, and when does its period start? :: List tax, company, employee and industry rules side by side and use the longest.
Access :: Who will look, for what, and how fast do they need it? :: Write ten real questions and use them as the acceptance test.
Payroll year :: What must still be reported from the old payroll? :: Settle it before access ends. See Australian specifics below.
Proof :: How do we show the archive matches? :: Compare counts and totals by year, then open sampled records with their attachments.
Exit terms :: How do we get our data back, in what format, and by when? :: Read the hosting contract. Ask for a trial export while you still have leverage.
Disposal :: Who approves destruction, and what evidence do we keep? :: Separate the approver from the person who deletes.
```

## Ending contracts and destroying data

- **Dates**: List licence, hosting, database and support agreements with their notice dates. One missed notice can buy another year.
- **Portability**: The Information Security Manual advises contracts that keep data portable for decommissioning, and at least one month's notice before a provider stops a service.[^5] A month is short for a full extract.
- **Media**: The same manual says media that cannot be sanitised should be destroyed before you dispose of it.[^6]
- **Other people's copies**: Ask the host, the implementer and any bureau to confirm in writing what they deleted, backups included. Revoke service accounts, certificates and bank file access too. See [security](/guides/security).

## Scope lines this usually becomes

```scope
Closed records are searchable by number, party, date and amount without the old system :: gap :: Usually an archive product or a warehouse build.
An archived invoice opens with its attachment, approval history and payment :: validate :: Depends on what the old system lets you extract.
Archived employee records are visible only to named payroll and HR roles :: configure :: Check that the archive has its own access log.
Each archived record type has a disposal date and can be held for a dispute :: validate :: Depends on the archive product. Ask to see a hold applied.
New records keep the old supplier, customer, employee and asset numbers as a searchable reference :: configure :: Decide during migration mapping. It is hard to add later.
Every report still used in the old system has a named replacement or is retired :: validate :: Depends on the report log and an owner's decision.
No interface, job or login reaches the old system for a full month before switch-off :: configure :: Prove it from connection logs.
```

## Metrics and KPIs to track

```metrics
Days past planned switch-off :: Calendar days since the agreed date, with the running cost to date.
Cost of running the old system :: Licence, hosting, support and staff time each month since go-live.
Logins to the old system :: People and system accounts signing in each week, by purpose.
Open items left :: Count and value of open transactions still in the old system.
Interfaces and reports closed :: Number retired or replaced, out of all found.
Copies unaccounted for :: Known databases, extracts and backups with no destruction evidence or retention reason.
```

## Australian specifics

- **Tax records**: Most are kept for five years, generally from when the record was made or the transaction finished, whichever is later. Some are kept longer. You must be able to rebuild the original data after a system change, and give the ATO encryption keys and access details when asked.[^7]
- **Company records**: Companies keep financial records for at least seven years, and must be able to produce hard copies of electronic ones.[^8]
- **Employee records**: Seven years, legible and readily accessible to a Fair Work Inspector. If you cannot produce them and a pay claim reaches court, you may have to disprove it unless you have a reasonable excuse.[^9]
- **Payroll switch**: If year-to-date amounts stay in the old payroll, [Single Touch Payroll](/guides/single-touch-payroll) must be finalised for it, by 14 July after the year ends. Check you will still have access, or finalise when you change over.[^10]
- **Personal information**: Organisations covered by the Australian Privacy Principles must take reasonable steps to destroy or de-identify what they no longer need, archives and backups included, unless a law requires them to keep it. Commonwealth records follow the Archives Act instead. Where a cloud provider holds it, that includes checking the deletion happened.[^11]
- **Public sector**: State archives rules apply on top. NSW public offices must show by testing that migrated records are complete and usable before destroying the originals, and must document the destruction.[^12]

## Sources

```sources
Management of the Personnel Management Key Solution (PMKeyS) Implementation Project :: Australian National Audit Office :: https://www.anao.gov.au/work/performance-audit/management-the-personnel-management-key-solution-pmkeys-implementation-project :: Savings from retiring old systems, and one that had to be restarted
Guidance for decommissioning systems :: State Records NSW :: https://nsw.gov.au/nsw-government/recordkeeping/secure-and-store/decommissioning-systems-guidance :: Risk of leaving old systems running after migration
Managing public records when decommissioning business systems: methodology :: Queensland State Archives :: https://www.forgov.qld.gov.au/__data/assets/pdf_file/0031/867640/managing-public-records-when-decommissioning-business-systems-methodology.pdf :: Read-only access as an interim measure
Review of legacy ICT systems, Report 3 of 2026 :: Auditor-General of South Australia :: https://www.audit.sa.gov.au/sites/default/files/2026-06/Report%203%20of%202026%20-%20Review%20of%20legacy%20ICT%20systems%20-%20publishing.pdf :: Incomplete inventories and risk registers
Guidelines for procurement and outsourcing, December 2026 :: Australian Signals Directorate :: https://www.cyber.gov.au/ism/2026-12/guidelines-for-procurement-and-outsourcing :: Portable data and notice when a service ends
Guidelines for media, December 2026 :: Australian Signals Directorate :: https://www.cyber.gov.au/ism/2026-12/guidelines-for-media :: Sanitising and destroying media
Overview of record-keeping rules for business :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/preparing-lodging-and-paying/record-keeping-for-business/overview-of-record-keeping-rules-for-business :: Retention period, system changes and access to electronic records
Company record keeping :: Australian Securities and Investments Commission :: https://www.asic.gov.au/for-business-and-companies/companies/company-building-blocks/company-record-keeping :: Seven-year rule and hard copies
Record-keeping and pay slips fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/rights-and-obligations/record-keeping-pay-slips :: Employee record retention, access and court consequences
Changing your payroll solution or employees' Payroll IDs :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/single-touch-payroll/in-detail/single-touch-payroll-phase-2-employer-reporting-guidelines/changing-your-payroll-solution-or-employees-payroll-ids :: Finalising the old payroll when software changes
Chapter 11: APP 11 Security of personal information :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/privacy/australian-privacy-principles/australian-privacy-principles-guidelines/chapter-11-app-11-security-of-personal-information :: Destroying personal information, including backups and third-party copies
Managing source records after migration :: State Records NSW :: https://www.nsw.gov.au/nsw-government/recordkeeping/secure-and-store/source-records-after-migration :: Testing and documentation before originals are destroyed
```
