---
slug: integration
source: authored
checked: 2026-12-25
intro: >-
  Integration is the spine that decides which system owns which data and how the rest find out about it.
  It is an architectural commitment, not a technical preference, and it outlives every application it connects.
---

## Why it matters

Integration architecture is one of the decisions that compounds. Point-to-point connections are quick and become an estate nobody can change; a pattern is slower to establish and keeps being cheap.

- **It encodes ownership**: Which system is the source of truth for each data class.
- **It determines changeability**: Replacing a system is easy or impossible depending on how it was connected.
- **Its failures can be silent**: Without monitoring, an interface that stops is found through a business consequence: a payment not made, an order not shipped.

## The workflow

```steps
Data ownership :: Each data class assigned a single owning system. One-way flow from an owner keeps conflict resolution simple; two-way sync with no clear owner makes it hard.[^1] Agree this with whoever runs [master data](/guides/master-data-management).
Pattern selection :: Batch, event, API or file chosen per interface with a reason.
  - Synchronous calls suit small payloads where the caller can't go on without the answer.[^1]
  - Asynchronous messages can wait in a queue while the other system is down.[^1]
  - Batches cut traffic, but the data is older and the load can arrive in spikes.[^1]
Specification :: Payload, frequency, volumes, error handling and reprocessing agreed, and written into the [technical specification](/guides/technical-specifications). Include the key that identifies a repeat, so a message sent twice is posted once.[^2]
Build and test :: Including the failure cases, not only the happy path.
Monitoring :: Every interface observed, with alerting on failure and on silence. An [integration platform](/guides/middleware) gives one place to do it.
Reconciliation :: Counts and values compared between the two systems on a schedule. A message can be delivered and still post wrongly.
Change management :: Versioning, so a change at one end does not break the other. Vendors retire interfaces too, so track their notices.
  - NetSuite, for example, plans to switch off every SOAP endpoint with its 2028.2 release, and to stop new SOAP integrations from 2027.1.[^4]
```

> Alert on silence, not only on failure. An interface that never starts may log no error at all, and that kind of failure can run for days before anyone notices.

## What a current-state map usually misses

```checks
Keying between two screens :: People call it data entry, so it never gets drawn as an interface. It carries the same data, with typing errors and no log.
The spreadsheet in the middle :: Someone exports, fixes codes or drops rows, then uploads. The fix-ups are business rules nobody wrote down, and the new interface fails without them.
Who works the failed records :: Notes say it errors sometimes. Ask who looks, how often, and what they do. In Azure Service Bus, for example, failed messages stay in the error queue until someone deals with them.[^3]
The rerun :: What happens when last night's file is sent again. If the answer is duplicates, someone is deleting them by hand.
Master data that travels first :: The order interface works only if the customer already exists at the other end. That dependency is rarely on the map, and it sets the run order.
Third parties on the far side :: Banks, super clearing houses, logistics providers and payroll bureaus each have their own cut-off times and formats. Missed cut-offs are the cost.
The year-end or one-off run :: Interfaces that run quarterly or annually are left out of a map drawn from a normal week.
```

## What you need in place

- **A catalogue**: Every interface, its owner, and what depends on it. NIST's cybersecurity framework also expects a current picture of internal and external data flows.[^5] See the [integration catalogue](/guides/integration-catalogue).
- **A data ownership model**: Agreed, and enforced through the patterns.
- **Standard patterns**: So the twentieth interface is like the first.
- **Error handling and reprocessing**: Defined per interface, including who works the queue.
- **Environment parity**: Testing an interface against a non-representative environment proves little.

## Questions to ask

```qa
Ownership :: Which system owns each data class? :: Without this, integration is negotiation each time.
Silence :: Would we know if an interface simply stopped? :: Test it. Turn one off in a test environment and see who notices.
Reprocessing :: What happens to a failed message? :: A queue with no owner accumulates quietly. Name who works it and by when.
Versioning :: How do we change a payload without breaking consumers? :: Decide before the first change, not during.
Point-to-point :: How many direct connections do we have? :: The count is a fair first measure of how hard the next replacement will be.
```

## Scope lines this usually becomes

```scope
Each data class has one owning system, and other systems receive it :: validate :: Agree the owner first. The ERP is not always the owner.
Interfaces use the vendor's published APIs, events or import tools :: standard :: Check each object you need is actually exposed, including custom fields.
The same message received twice posts only once :: configure :: Ask which key the ERP checks. Many imports check document number alone.
Failed records can be corrected and resent without rekeying the batch :: configure :: Ask for a demonstration with one bad line in a hundred.
A named owner is alerted when an interface fails or does not run :: configure :: Failure alerts are common. Alerts on silence usually need a schedule to compare against.
Control totals are compared between systems each day for financial interfaces :: gap :: Usually a report or platform job you build. Agree the tolerance and who signs it off.
Interfaces keep working through each vendor release :: validate :: Depends on supported APIs and regression [testing](/guides/testing) each release.
Bank and government connections meet the other party's format and cut-offs :: validate :: Get their current specification and test window before you estimate.
```

## Metrics and KPIs to track

```metrics
Interface success rate :: Scheduled runs completing without intervention.
Time to detect failure :: Failure to someone knowing.
Error queue age :: Unprocessed messages, by interface.
Point-to-point count :: Direct connections, as a complexity measure.
Interfaces without an owner :: The number that should be zero.
```

## Sources

```sources
Choose the right pattern for your integration strategy :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/integrate-other-solutions-choose-pattern :: One-way and two-way sync, when to use synchronous, asynchronous and batch patterns
Idempotent Consumer pattern :: Microsoft Learn, Azure Architecture Center :: https://learn.microsoft.com/en-us/azure/architecture/patterns/idempotent-consumer :: Why duplicates happen and how a stable key stops double posting
Overview of Service Bus dead-letter queues :: Microsoft Learn :: https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-dead-letter-queues :: Failed messages stay in the queue until someone handles them
SOAP Removal Plans FAQ :: Oracle NetSuite Help Center :: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_2104046421.html :: Example of a vendor retiring an interface, with dates
The NIST Cybersecurity Framework (CSF) 2.0 :: National Institute of Standards and Technology :: https://nvlpubs.nist.gov/nistpubs/CSWP/NIST.CSWP.29.pdf :: Keeping a current representation of internal and external data flows (ID.AM-03)
```
