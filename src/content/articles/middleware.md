---
slug: middleware
source: authored
checked: 2026-12-25
intro: >-
  Middleware is the platform that sits between the ERP and everything it talks to: it moves the messages, translates them, retries the ones that fail and shows you what happened.
  It bites when nobody owns the failures, because orders, pay and payments stop while every system on either side looks healthy.
---

## Why it matters

- **One place to look**: Without it, finding a lost message means asking each team in turn.
- **Outages stay small**: A queue holds messages while one side is down and delivers them when it returns.[^1]
- **Replacement gets cheaper**: Swap one system and you rebuild its connection to the platform, not to every other system.
- **Duplicates cost money**: Most message brokers deliver at least once, so the same invoice or payment can arrive twice.[^2]
- **It is one more thing to run**: It needs a budget, an owner, skills and someone on call.

## The basic middleware workflow

The life of one interface, from deciding it belongs on the platform to turning it off.

```steps
Decide what goes through it :: Two systems and one daily file can stay direct if someone watches it.
  - A platform earns its place when several systems need the same data, formats differ, or a failure has to be caught the same day.
  - Start from the [integration catalogue](/guides/integration-catalogue).
Choose the pattern :: Pick one for each interface and write down why.
  - API call: low volume, and the user is waiting for the answer.[^4]
  - Event or message: something happened and others need to know soon.[^4]
  - Batch or file: large volumes, nightly jobs and master data loads.[^4]
  - Change data capture: reads inserts, updates and deletes from the database log.[^5] Good for feeding a warehouse. It carries table rows, not business events.
Agree the message :: Field list, codes, key, and [who owns each value](/guides/master-data-management). A canonical model is one agreed shape for a customer, order or invoice that each system maps to once.
  - Keep it to objects several systems share.
Make it safe to repeat :: Each message carries a key that stays the same every time it is sent, and the receiver checks it before posting.[^2]
  - That does not put messages in order. Where order matters, add a sequence or version number so an old address can't overwrite a new one.[^2]
Handle failure :: Retry what is temporary, such as a timeout. Park what is wrong, such as an unknown customer, in an error queue with the reason.
Watch and alert :: Alert on failures, on queues that grow, and on jobs that did not run. Send the alert to the person who can fix it.
Reconcile :: Compare counts and values in both systems on a schedule. The platform knows a message was delivered, but not that it was right. See [integration](/guides/integration).
Change and retire :: Run old and new versions side by side, move each consumer, then close the old one. Remove its account and certificate last. Put interfaces in every release's [testing](/guides/testing).
```

## What a current-state map usually misses

```checks
Who clears the error queue :: The map shows an arrow. Somebody fixes codes and resends each morning. In Azure Service Bus, for one, failed messages stay until someone handles them.[^3]
The fix made in the target :: Users key the failed record straight into the other system. Then the message is resent and there are two.
The mapping table :: Cost centres, tax codes or units of measure are translated in a table inside the platform. New codes fail until someone updates it.
Business rules hiding in the middleware :: Orders over a value are held, or freight is added on the way through. Nobody in the business knows the rule lives there.
Messages dropped on purpose :: A filter skips records that don't match and raises no error. The gap turns up at month end.
The links that go around it :: A direct database link or scheduled script keeps running after the platform goes in.
Expiry dates :: Certificates and client secrets lapse on a date only the builder knew. Every interface using that credential stops together.
```

## How a business implements it

### For small businesses

- **Start with what is built in**: Use the ERP's own connectors and import tools before you buy a platform.
- **Put one person on failures**: One mailbox, checked daily.
- **Keep a list of credentials**: What each one is for, who holds it and when it expires.

### For medium-sized enterprises

- **Pick one platform and three or four patterns**: Anything else needs a reason.
- **Move the painful links first**: Orders, stock, pay and payments, where a failure costs money the same day.
- **Reconcile the financial interfaces**: Daily totals, compared and signed off before the [financial close](/guides/financial-close) needs them.

### For large enterprises

- **Run it as a product**: A team, a backlog, published standards and a service level for each interface.
- **Trace a transaction end to end**: One reference carried across every system.
- **Plan its recovery**: The platform needs its own place in the [disaster recovery](/guides/disaster-recovery) order, including messages in flight.

> Buying the platform is the easy half. If nobody is named to work the error queue, you have paid to move the failures to a screen no one opens.

## What solutions are out there?

The market splits into tools inside the ERP, platforms from the large software vendors, independent platforms, and older on-premises products.

- **SAP Integration Suite**: SAP's cloud integration platform, and its named successor to SAP Process Orchestration.[^8]
- **SAP Process Orchestration**: On-premises. Mainstream maintenance runs to the end of 2027 and extended maintenance to the end of 2030.[^8]
- **Azure Logic Apps**: Microsoft's cloud workflow service, which can receive ERP events and handle messages.[^4]
- **Azure Service Bus**: Microsoft's cloud message broker, with queues and error queues.[^3]
- **BizTalk Server**: Microsoft's on-premises middleware.[^4] Check its end-of-support date before you build more on it.
- **Dynamics 365 finance and operations tools**: Built-in APIs, business events and a data management framework for bulk loads.[^4]
- **NetSuite REST web services**: Oracle's recommended route for new NetSuite integrations as SOAP is withdrawn.[^7]

The choice turns on which systems you connect, the skills you can hire, how pricing grows with volume, and how easily a non-developer can find and resend a failed message.

## Configuring the solution

Settle these before the first interface is built, because the second will copy it.

```qa
Patterns :: Which patterns do we allow, and who approves an exception? :: One page, with a worked example of each.
Message keys :: What makes a message unique? :: A business key, such as supplier plus invoice number, or an ID set by the sender. If a repeat arrives with a different amount, send it to the error queue and raise an alert.[^2]
Order :: Which messages must arrive in sequence? :: Usually master data before transactions, and changes to one record in order. Leave the rest unordered.
Retry and replay :: When do automatic retries stop, and who may resend after that? :: Set retries per interface, spaced out. For replay: written steps, a log, a second person for payments, and a check that yesterday's prices can't replace today's.
Support :: Who watches, who fixes data, who fixes code, and who calls the other party? :: Name all four per interface. Data errors go to the business team that owns the record. Rank interfaces by what an hour stopped costs, so you know which ones wake somebody.
Outside parties :: What have we agreed with the bank, bureau or carrier? :: Who owns each part, how often it is reviewed, and how it ends, planned or in an emergency.[^9]
Data in messages :: What personal or bank data does the platform store, and for how long? :: Mask it in logs, limit who can open a message, and set retention.
Credentials :: Where are secrets kept, and who renews them? :: A secrets vault, never code or configuration files.[^4] One [account per interface](/guides/security), with a renewal date.
Certificates :: Can we renew without a project? :: Automate it. The maximum life of public TLS certificates falls in steps from 398 days to 47 days, starting in March 2026 and ending in March 2029.[^6]
Versions :: How does a consumer learn that a message is changing? :: Add fields freely, never change the meaning of one. Track vendor notices too: NetSuite disables all SOAP endpoints with release 2028.2.[^7]
```

## Scope lines this usually becomes

```scope
Every interface shows its last run, result and message count on one screen :: configure :: Common in platforms. Links that bypass the platform won't appear.
Failed messages are held with the reason and can be corrected and resent :: configure :: Ask whether you edit the message or fix the source and resend.
A repeated message never creates a second invoice, payment or order :: configure :: Needs a key check in the receiving system. Test by sending the same file twice.
An alert goes to a named person when an expected message does not arrive :: gap :: Platforms alert on errors. Absence needs a schedule or threshold you build.
Daily control totals match between the ERP and each financial system :: gap :: Usually built. Agree tolerance, timing and sign-off.
Messages queue while the ERP is unavailable and post in order when it returns :: validate :: Depends on the pattern. A direct API call has nothing to queue it.
Support can trace one transaction across all systems by a single reference :: configure :: Every system has to carry the reference. Check the oldest one.
Credentials and certificates renew without stopping an interface :: validate :: Ask each outside party whether old and new can overlap.
```

## Metrics and KPIs to track

```metrics
First-time success rate :: Messages processed without retry or manual work, divided by messages received, by interface.
Error queue age :: Time the oldest unresolved message has been waiting, by interface.
Time to detect :: From the failure, or the missed run, to a person knowing.
Time to resolve :: From detection to the transaction posted correctly.
Duplicate rate :: Repeats caught, divided by messages received. A rise can mean a fault at the sender or an unhealthy receiver.[^2]
Reconciliation breaks :: Control totals that did not match, by day and value.
Direct links remaining :: Connections that bypass the platform, counted each quarter.
Credentials expiring soon :: Secrets and certificates due within the next renewal window with no owner booked.
```

## Sources

```sources
Choose the right pattern for your integration strategy :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/integrate-other-solutions-choose-pattern :: Queues that hold messages until systems recover
Idempotent Consumer pattern :: Microsoft Learn, Azure Architecture Center :: https://learn.microsoft.com/en-us/azure/architecture/patterns/idempotent-consumer :: At-least-once delivery, stable keys, ordering, and same key with different content
Overview of Service Bus dead-letter queues :: Microsoft Learn :: https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-dead-letter-queues :: How failed messages are held, and that they are not cleaned up automatically
Hybrid integration with Dynamics 365 finance and operations apps :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/reference-architectures/finance-operations-hybrid-integration :: Which pattern suits which volume, secrets in a vault, Microsoft product roles
What is change data capture (CDC)? :: Microsoft Learn :: https://learn.microsoft.com/en-us/sql/relational-databases/track-changes/about-change-data-capture-sql-server?view=sql-server-ver17 :: What change data capture reads and records
Ballot SC081v3: Introduce Schedule of Reducing Validity and Data Reuse Periods :: CA/Browser Forum :: https://cabforum.org/2025/04/11/ballot-sc081v3-introduce-schedule-of-reducing-validity-and-data-reuse-periods/ :: The falling maximum life of public TLS certificates
SOAP Removal Plans FAQ :: Oracle NetSuite Help Center :: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_2104046421.html :: Dates for the end of NetSuite SOAP and the move to REST
Understanding the Rationale for a Migration (SAP Process Orchestration) :: SAP Learning :: https://learning.sap.com/courses/sap-process-orchestration-to-sap-integration-suite-migration/understanding-the-rationale-for-a-migration :: Maintenance end dates and the named successor
SP 800-47 Rev. 1, Managing the Security of Information Exchanges :: National Institute of Standards and Technology :: https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-47r1.pdf :: Agreements, ownership, review and ending an exchange with another party
```
