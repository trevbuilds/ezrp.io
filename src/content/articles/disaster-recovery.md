---
slug: disaster-recovery
source: authored
checked: 2026-12-25
intro: >-
  Disaster recovery is the technical half of continuity: restoring systems and data after a failure, within a time and to a point the business has agreed.
  Those two numbers are business decisions that are easily made by default.
---

## Why it matters

Recovery time and recovery point objectives determine architecture and cost. Set without the business, they are assumptions; set with it, they are a commitment that can be tested.

- **The objectives are business decisions**: How long can this be down, and how much data can be lost.
- **Untested recovery is a hope**: A backup that has never been restored is unverified.
- **It has to cover integrations**: Restoring the ERP without its interfaces restores an island. Use the [integration catalogue](/guides/integration-catalogue) as the checklist.

## The workflow

```steps
Impact analysis :: What each system supports and what an outage costs. This feeds from the [continuity plan](/guides/bcp), which says how long each process can wait.
Objectives :: Recovery time and recovery point agreed per system, by the business.
  - Recovery time objective (RTO): the longest the system can stay unavailable.[^1]
  - Recovery point objective (RPO): the point in time before the outage that data must come back to. It is how much data you can lose.[^1]
  - RTO normally has to be shorter than the process's maximum tolerable downtime,[^1] because work has to be caught up after the system returns.
Architecture :: Backup, replication and standby designed to meet them.
Runbooks :: Written so someone who is not the architect can execute them.
Testing :: Recovery exercised on a schedule, with results recorded.
Reconciliation :: After a restore, prove the data before you open the doors.
  - Compare bank, subledger and [general ledger](/guides/general-ledger) balances with the last good report.
  - Find what other systems sent or received after the recovery point. Resend it, or stop it posting twice.
  - NIST's framework adds two checks: the backup's integrity before you use it, and the restored system's integrity before you call it normal.[^2]
Review :: Objectives revisited as the business changes.
```

> Test the restore, not the backup. Backup success tells you a job completed; only a restore tells you the data is usable and the time achievable.

## What a plan usually misses

```checks
The gap between systems :: The ERP comes back to 2am while the bank and the warehouse kept going until noon. Those ten hours are the hard part.
Payment files already sent :: A restore can bring back a batch as unpaid when the bank has already paid it. Check with the bank before anyone presses pay.
Cloud ERP is assumed covered :: The vendor recovers its service. Find out in the contract what it commits to, whether you can ask for a restore, and to what point.
Your own mistakes :: A bad import or a deleted ledger is a more ordinary reason to need old data than a lost data centre. Ask how you would undo one.
What sits beside the ERP :: Tax engines, reporting databases, label printers, the integration platform and its certificates. Each needs a place in the order.
The licence and login to recover with :: Keys and administrator passwords stored in the system that is down can't be used to bring it back.
```

## What you need in place

- **Agreed objectives per system**: Signed off by the business owner.
- **Runbooks for non-experts**: The person available at 3am may not be the person who built it.
- **Dependency mapping**: Recovery order across systems and interfaces.
- **Regular testing**: Including a full failover, not only component restores.
- **Offline and immutable copies**: Assume ransomware will reach any backup it can. Guidance from the US cyber agency is to keep several copies in separate, segmented places, hold some offline, make them impossible to alter or delete, and test the restore.[^3]

## Questions to ask

```qa
Objectives :: What are our RTO and RPO, and who agreed them? :: If IT set them alone, they are assumptions.
Testing :: When did we last restore from backup? :: Not run a backup — restore from one.
Order :: In what order do systems come back, and who decides? :: Dependencies determine this, not importance.
Integrations :: Does the plan cover interfaces? :: An ERP with no feeds is not recovered. The [integration platform](/guides/middleware) has its own recovery plan.
Immutability :: Could ransomware reach our backups? :: If the same administrator login can delete both, yes. Separate them.
```

## Australian specifics

- **APRA-regulated entities**: For each critical operation, CPS 230 requires banks, insurers and super fund licensees to set the most data loss they would accept as well as the longest disruption.[^4] Your recovery objectives have to fit inside those.
- **What auditors find**: Western Australia's 2025 audit of state entities recommended regular testing of continuity, disaster recovery, backup and incident plans, after finding plans that had not been updated or tested.[^5]

## Metrics and KPIs to track

```metrics
Recovery test currency :: Time since last successful restore test.
Achieved against target :: Tested recovery time against RTO, and tested data loss against RPO.
Backup success rate :: Jobs completing.
Coverage :: Systems with agreed, signed objectives.
```

## Sources

```sources
SP 800-34 Rev. 1, Contingency Planning Guide for Federal Information Systems :: National Institute of Standards and Technology :: https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-34r1.pdf :: Definitions of maximum tolerable downtime, RTO and RPO, and how they relate
The NIST Cybersecurity Framework (CSF) 2.0 :: National Institute of Standards and Technology :: https://nvlpubs.nist.gov/nistpubs/CSWP/NIST.CSWP.29.pdf :: Verifying backups before use and restored systems before normal running (RC.RP-03, RC.RP-05)
StopRansomware: Medusa Ransomware (AA25-071A) :: Cybersecurity and Infrastructure Security Agency (US) :: https://www.cisa.gov/news-events/cybersecurity-advisories/aa25-071a :: Offline, separated, immutable backups and testing the restore
Prudential Standard CPS 230 Operational Risk Management (July 2026) :: APRA :: https://www.apra.gov.au/system/files/2026-05/Prudential%20Standard%20-%20CPS%20230%20Operational%20Risk%20Management%20-%20clean.pdf :: Tolerances for data loss and disruption set for each critical operation
State Government 2025: Information Systems Audit Results :: Office of the Auditor General, Western Australia :: https://audit.wa.gov.au/reports-and-publications/reports/state-government-2025-information-systems-audit-results/ :: Findings and recommendations on recovery and backup testing
```
