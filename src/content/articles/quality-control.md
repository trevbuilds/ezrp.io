---
slug: quality-control
source: authored
checked: 2026-12-25
intro: >-
  Quality control is inspection, non-conformance and the evidence trail that proves what was made met specification.
  Treated as a gate at the end it catches defects expensively; built into the process it prevents them.
---

## Why it matters

A failure found by a customer brings freight, credits, investigation and lost trust on top of the repair. In regulated industries it carries consequences beyond cost.

- **Cost rises with lateness**: In process, at inspection, at customer — each step adds work already done and people already affected.
- **It is evidence**: Regulated and contract work can require the record batch by batch. Find out which rule applies and for how long.
- **It moves the accounts**: Abnormal waste is expensed when it happens and doesn't go into stock value.[^1]
- **It enables traceability**: Recall scope is determined by how well batches and lots were tracked.

## The workflow

```steps
Inspection planning :: What is inspected, at which point, against which characteristics and at what sample size.
Quality inspection :: Executed and recorded against the batch or lot, with results retained.
  - Hold the stock until the result is in, and name who can release it.
Non-conformance handling :: Material quarantined, dispositioned and the cause investigated rather than just the item fixed.
Corrective action :: Cause confirmed, fix assigned, and a later check that it worked.
Quality reporting :: Trends by product, supplier and cause, used to change the process.
```

> Disposition and root cause are different activities. Reworking the failed unit closes the non-conformance; only the cause analysis stops the next one, and it is the step most often skipped when the line is waiting.

## What a current-state map usually misses

```checks
The verbal concession :: A supervisor accepts material slightly out of specification to keep the line moving. No record, no trend and no defence later.
Quarantine by coloured tape :: The stock is taped off on the floor and still shows as available. Try to allocate it in the system.
Results in a lab or a spreadsheet :: The pass is phoned through and the figures stay behind. Releasing a lot then rests on someone's word.
Rework with no route :: Repaired units rejoin the line without a second inspection or a cost. Ask to see a rework order.
Certificates from suppliers :: They arrive by email and are filed by sender. Check that one can be found from a lot number.
Expired calibration :: A gauge past its date casts doubt on every result since the last good check. Ask who would know which results.
Customer complaints kept elsewhere :: Service logs them in its own system, and quality sees only the ones someone forwards.
```

## What you need in place

- **Inspection plans as data**: Attached to the material and the operation, not to a person's knowledge.
- **Quarantine that actually holds**: Non-conforming stock physically and systemically unavailable.
- **Batch and lot traceability**: Forward to customer and backward to supplier.
- **Root cause discipline**: With a method, and an owner for the corrective action.
- **Supplier quality feedback**: Non-conformance attributed to the supplier who caused it.
- **Retention periods**: Records kept for the regulated or contractual period.

## Questions to ask

```qa
Traceability :: Given a defect report, how fast can we identify every affected unit? :: This defines recall cost.
Quarantine :: Can non-conforming stock be picked by accident? :: If the hold is only a label, yes.
Root cause :: What share of non-conformances have a completed cause analysis? :: Compare it with the number closed. A wide gap means the paperwork closes and the cause stays.
Supplier quality :: Is incoming non-conformance attributed and charged back? :: If not, the supplier has no signal.
Cost of quality :: Do we know what rework and scrap cost? :: Collect it by reason code from production and returns, and report it beside the inspection budget.
Records :: How long must we keep inspection records, and do we? :: List each rule or contract that sets a period, and hold the record for the longest.
Sampling :: Who set the sample size, and what happens when a sample fails? :: Write down the plan, the accept and reject numbers, and who decides on the rest of the lot.
Returns :: Are returned goods inspected before they go back to stock? :: Send them through quarantine and record the disposition after inspection.[^2]
```

## Scope lines this usually becomes

```scope
Create inspections automatically on receipt, at an operation or before dispatch :: configure :: Plans are needed by item, supplier and operation.
Stop allocation, picking and use of stock on quality hold :: standard :: Test it with a real pick on a mobile device.
Record measured results against the lot and release or reject on limits :: configure :: Laboratory systems usually stay separate and need an interface.
Trace a supplier lot to every customer who received it, within a set time :: configure :: Set the time, then run it as a timed test.
Record each non-conformance with disposition, cost, cause and corrective action :: configure :: Check that cause and action stay open after the stock is dealt with.
Approve a concession for a named quantity and period, with evidence attached :: validate :: Ask for the audit record it leaves.
Read results directly from gauges and test equipment :: gap :: Usually third-party or custom. Start with high-volume tests.
```

## Metrics and KPIs to track

```metrics
First pass yield :: Units passing without rework.
Non-conformance rate :: By product, process and supplier.
Cost of quality :: Prevention, appraisal, internal and external failure.
Customer complaints :: Rate and severity, trended.
Corrective action closure :: Completed within target, with effectiveness verified.
Traceability response time :: Time to identify affected units from a defect report.
```

## If you are certified

ISO 9001:2026 was published in September 2026. Organisations certified to the 2015 edition have three years to move, with the timing set by their certification body. It keeps the structure shared by ISO's management system standards.[^3] If the ERP project falls inside that window, plan the procedure changes once. The standard's own guidance treats nonconformities, audits, complaints and feedback as inputs to improvement,[^4] so scope the system to bring the four together.

Next: [manufacturing](/guides/manufacturing), [inventory management](/guides/inventory-management), [customer support](/guides/customer-support) and [compliance](/guides/compliance).

## Sources

```sources
AASB 102 Inventories (compiled, periods beginning before 1 January 2027) :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/aasb-102-dec-2021 :: Treatment of abnormal waste
Sales returns :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/supply-chain/sales-marketing/sales-returns :: Quarantine and disposition of returned goods
ISO 9001:2026: What businesses need to know :: International Organization for Standardization :: https://www.iso.org/quality-management/iso-9001-2026 :: Publication, transition period and unchanged structure
How to use it: Guidance for organizations using ISO 9001:2026 :: International Organization for Standardization :: https://committee.iso.org/files/live/sites/isoorg/files/store/en/PUB100373.pdf :: Learning from nonconformities, audits, complaints and feedback
```
