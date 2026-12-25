---
slug: integration-catalogue
source: authored
checked: 2026-12-25
intro: >-
  The integration catalogue is the list of every interface, what it carries, who owns it, and what depends on it.
  Organisations that cannot produce one cannot safely replace any system.
---

## Why it matters

The catalogue is the thing you need before a replacement, not after. Without it, impact assessment is guesswork and discovery happens during testing.

- **It scopes replacement**: You cannot estimate replacing a system without knowing what connects to it.
- **It locates ownership**: Interfaces without an owner decay.
- **It reveals complexity**: The count, and how many of those links are direct, shows how tangled the estate is.
- **It feeds recovery planning**: NIST's contingency guide has the impact analysis list the contacts for every organisation and system that sends or receives data.[^1] A catalogue already holds them for [disaster recovery](/guides/disaster-recovery).

## The workflow

```steps
Discovery :: Interfaces found, including the undocumented and the scheduled scripts nobody claims.
  - Read the job schedulers, the service accounts, the file shares and the firewall rules.
  - Then ask the people who run month end what they upload.
Recording :: Source, target, payload, pattern, frequency, volume and owner captured. Add the account or certificate it signs in with, its expiry, and whether it carries personal information.
Dependency mapping :: What business process fails when this stops.
Ownership assignment :: A named person per interface, on both sides.
Review :: Revisited on a cycle, and whenever a system changes.
Vendor dates :: The end-of-support date for each technology an interface relies on, kept against the entry.
  - SAP Process Orchestration, for example, is in mainstream maintenance to the end of 2027, with extended maintenance to the end of 2030.[^2]
  - NetSuite plans to disable all SOAP endpoints with release 2028.2.[^3]
Retirement :: Interfaces decommissioned deliberately when their purpose ends. Turn off the job, then remove the account.
```

> The interfaces that hurt are the ones nobody knew existed — a scheduled script on someone's machine, a nightly extract set up years ago for a report that still circulates.

## What a plan usually misses

```checks
Extracts that feed a report :: Nobody calls them interfaces, so they surface when the source table disappears and a board report comes back empty.
Accounts shared between interfaces :: Two jobs use one login. Change the password for one and the other stops.
Email as transport :: A system mails a file and a person or a rule picks it up. It appears in no scheduler and no firewall log.
Interfaces the vendor hosts :: Bank feeds and marketplace connectors are set up by a user with a few clicks. IT may never have seen them.
Interfaces that are off :: Disabled jobs get restarted by accident after a refresh or restore. Record them as off, or remove them.
```

## What you need in place

- **A discovery method**: Network, scheduler, database links and file drops, not just documentation.
- **A consistent record**: The same fields for every interface, so the catalogue is comparable.
- **Business impact per interface**: What breaks, expressed in business terms.
- **Two owners**: Technical and business, on each side.
- **A data flow picture**: NIST's cybersecurity framework expects current representations of internal and external network data flows.[^4] Draw it from the catalogue so there is one record.
- **A review cycle**: Catalogues decay faster than the estates they describe.

## Questions to ask

```qa
Completeness :: How confident are we that the catalogue is complete? :: Undocumented interfaces are the ones that surface at [cutover](/guides/cutover-and-go-live).
Impact :: For each interface, what fails if it stops? :: Expressed in business terms, not technical ones.
Ownership :: Does every interface have a named owner on both sides? :: Orphaned interfaces are the ones that break silently.
Shadow integration :: Do we know about spreadsheets and scripts moving data? :: They count. Leave them out and the replacement plan is short by that many builds.
Currency :: When was the catalogue last verified? :: Documentation drifts; verify rather than trust. If you run an [integration platform](/guides/middleware), compare the catalogue with what it says is deployed.
```

## Metrics and KPIs to track

```metrics
Catalogue coverage :: Known interfaces against those discovered in audit.
Ownership coverage :: Interfaces with a named owner both sides.
Catalogue currency :: Time since last verification.
Retirement rate :: Interfaces decommissioned per period.
```

## Sources

```sources
SP 800-34 Rev. 1, Contingency Planning Guide for Federal Information Systems :: National Institute of Standards and Technology :: https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-34r1.pdf :: Impact analysis should record contacts for connected systems and organisations
Understanding the Rationale for a Migration (SAP Process Orchestration) :: SAP Learning :: https://learning.sap.com/courses/sap-process-orchestration-to-sap-integration-suite-migration/understanding-the-rationale-for-a-migration :: Maintenance end dates for SAP Process Orchestration
SOAP Removal Plans FAQ :: Oracle NetSuite Help Center :: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_2104046421.html :: Dates for the removal of NetSuite SOAP endpoints
The NIST Cybersecurity Framework (CSF) 2.0 :: National Institute of Standards and Technology :: https://nvlpubs.nist.gov/nistpubs/CSWP/NIST.CSWP.29.pdf :: Keeping current representations of data flows (ID.AM-03)
```
