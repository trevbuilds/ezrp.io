---
slug: product-lifecycle-management
source: authored
checked: 2026-12-25
intro: >-
  Product lifecycle management runs a product from concept to discontinuation, holding the design, the specification and the change history in one place.
  Its ERP value is that the bill of materials production uses is the one engineering actually approved.
---

## Why it matters

The handover from design to production is where version confusion begins. A change approved in engineering that never reaches the shop floor becomes a defect, and it may be a customer who finds it.

- **Design decisions determine cost**: Material, tolerance and process choices set much of what the factory can and can't save later.
- **Version control is a safety matter**: Building to a superseded revision can put a known fault back into the market.
- **Compliance evidence lives here**: Test reports and approvals were issued for a particular design, so record which revision they cover.
- **Planning runs on it**: MRP uses the bill of materials to work out what to buy and make.[^1]

## The workflow

```steps
Concept development :: Need, market and feasibility assessed before design effort is committed.
Design engineering :: Product designed, with the bill of materials and specifications built as the design artefact.
Prototype testing :: Validated against requirement, with results recorded against the revision.
Product launch :: Released to production with the BOM, routing, costing and documentation complete.
  - Block release until the item set-up, supplier approvals and inspection plan are done.
Engineering change :: Each change raised, assessed, approved and given a cut-in point, then carried to every place that uses the part.
  - Check open purchase orders, open work orders, stock, tooling and spares.
  - Tell suppliers who build to your drawing.
End of life :: Last build, last buy and spares decided, and the item blocked in stages.
```

> Engineering change is the whole problem. Decide how a change reaches production, what happens to stock built to the old revision, and who approves the cut-in point — before the first change, not during it.

## What a current-state map usually misses

```checks
Two bills of materials :: Engineering keeps one in its design tool and production runs another in the ERP. Find out who re-keys it, and when they last compared.
The temporary deviation :: Production gets a verbal or emailed yes to build differently. It has no end date and quietly becomes the design.
Drawings on the shop floor :: Printed copies and local folders outlive the revision. Walk the floor and check three.
Supplier-held revisions :: The part is right on your system and the supplier is still working from last year's file.
Changes that start with purchasing :: A component is discontinued and the buyer picks an equivalent. Engineering hears about it from a failure.
Part numbers for prototypes :: Samples are bought under free text or a dummy code. At launch nobody can price or trace them.
Units already in the field :: The change fixes new builds. Service still needs to know which serial numbers have the old part.
```

## What you need in place

- **Revision control on the bill of materials**: With an effective date and a cut-in rule.
- **An engineering change process**: Assessed for stock, cost, tooling and compliance impact.
- **A single source for specifications**: Engineering and production reading the same document.
- **Costing at design**: So the margin is known before commitment, not after launch.
- **Compliance records by revision**: Ask whoever issued the certificate whether a change needs a retest, before the change is approved.
- **A stock decision with every change**: Use up, rework, return or scrap. Obsolete stock may need writing down to what it will fetch,[^2] so finance belongs in the approval.
- **End-of-life planning**: Run-out of stock, spares obligation and service commitment.

## Questions to ask

```qa
Revision :: Does production build to the current approved revision? :: Verify rather than assume. Compare one finished unit with its bill.
Change :: How does an engineering change reach the shop floor? :: If the answer is email, nobody can prove who received it.
Stock impact :: What happens to stock built to the old revision? :: Decide before the change, not after.
Costing :: Is product cost known at design? :: Costing at launch is costing too late to act.
Compliance :: Which revision is certified? :: Hold the certificate against the revision and flag it when a change is raised.
Interchangeability :: Does this change need a new part number or only a new revision? :: Write the rule down. If old and new can't be swapped freely, a new number keeps them apart in the bin.
End of life :: What is our spares obligation after discontinuation? :: Check contracts and consumer law before setting the last-buy date. A seller stays responsible for a remedy and can't send the customer to the manufacturer.[^3]
```

## Scope lines this usually becomes

```scope
Hold bills of materials and routings by revision with effective dates :: standard :: Check whether cut-in by serial number or stock run-out is supported.
Pass released designs from the CAD or design system without re-keying the bill :: gap :: Usually an integration. Decide which system owns the part number.
Route each change for review of stock, open orders, cost, tooling and compliance :: configure :: Workflow is common. The impact data behind it needs checking.
List every product, open order and stock location that uses a component :: standard :: Ask to see all three on one screen.
Allow a time-limited deviation that expires and is recorded on the build :: validate :: Often handled outside the system today.
Block purchase, production or sale of an item by lifecycle stage :: configure :: Spares usually stay on sale longest.
Show which serial numbers were built to each revision :: configure :: Depends on serial capture in production.
```

## Metrics and KPIs to track

```metrics
Time to market :: Concept to launch, by product.
Engineering change volume :: Post-launch changes, which indicate design maturity.
Change implementation lag :: Approval to production effectivity.
Cost at launch against target :: Design-stage estimate to actual.
Revision compliance :: Production orders built to the current revision.
Open deviations :: Count and age, including those past their end date.
```

Next: [manufacturing](/guides/manufacturing), [quality control](/guides/quality-control), [materials management](/guides/materials-management) and [master data management](/guides/master-data-management).

## Sources

```sources
Supply Planning Glossary :: Oracle NetSuite :: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_163664509886.html :: MRP working from the bill of materials
AASB 102 Inventories (compiled, periods beginning before 1 January 2027) :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/aasb-102-dec-2021 :: Writing down obsolete stock
Repair, replace, refund, cancel :: Australian Competition and Consumer Commission :: https://www.accc.gov.au/business/problem-with-a-product-or-service-you-sold/repair-replace-refund-cancel :: Who stays responsible for a remedy
```
