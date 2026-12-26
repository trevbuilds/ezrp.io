---
slug: data-models
source: authored
checked: 2026-12-25
intro: >-
  The data model is the shape the business is described in — what a customer is, what a product is, what a cost centre means.
  It is agreed once and argued about for a decade, so it is worth agreeing carefully.
---

## Why it matters

Every report, integration and migration depends on the model. It is also easily produced by technical people alone and then handed to a business that does not recognise itself in it.

- **It encodes meaning**: If the model says a customer is an account, then a household with three accounts is three customers.
- **It constrains reporting**: You can only report what the model can express.
- **It is expensive to change**: Once data exists in a shape, restating it is a [migration](/guides/data-migration).

## The workflow

```steps
Concept definition :: The business entities and what each one means, in business language.
  - Say what counts and what does not. "Active supplier" needs a rule.
  - ISO/IEC 11179-4 sets out how to write a data definition, if you want a standard to point to.[^1]
Relationships :: How entities relate, including the awkward ones — hierarchies, many-to-many, effective dating.
Attributes :: What is held about each entity, and which attributes are mandatory.
  - Record the source, owner, sensitivity and quality requirement beside each one, in a data dictionary.[^2]
Ownership :: Who owns each entity and can approve a change, the same person who owns the [master record](/guides/master-data-management).
Physical design :: The technical implementation of the agreed model.
Change control :: How the model evolves without breaking what depends on it.
```

> Model the awkward cases first. Hierarchies, effective dating and many-to-many relationships are where models break, and they tend to surface after the simple entities are agreed.

## Where ERP models go wrong

The ERP arrives with most of its model already built. The work is deciding how your business maps onto it.

- **One party, two roles**: The same company is a supplier and a customer. Decide whether it is one record or two, because offsetting and credit depend on it.
- **Units of measure**: Bought in boxes, stocked in each, issued in packs. The conversions are part of the model.
- **Cost centre against org unit**: Finance and HR each have a structure. Agree which one leads, and how a restructure keeps history in both. See [org and position management](/guides/org-and-position-management).
- **Account or dimension**: Put project, location and fund in reporting dimensions, and keep the [chart of accounts](/guides/general-ledger) short.
- **Asset hierarchy**: Maintenance wants components, finance wants one capitalised asset. Hold the link between them.
- **Custom fields**: Each one needs an owner, a definition and a report that uses it, or it should not be added.

## What you need in place

- **Business-language definitions**: Recognisable to the people who use the terms.
- **An owner per entity**: With authority to settle disputes about meaning.
- **Effective dating where needed**: Structures that change over time.
- **A change process**: Because the model will change.
- **Traceability to reporting**: So the impact of a change is knowable.

## Questions to ask

```qa
Language :: Would the business recognise these definitions? :: If the model is in technical language, it was not agreed, only published.
Hierarchies :: How are org, product and customer hierarchies modelled over time? :: Test with a real restructure: can last year be reported both ways?
Ownership :: Who settles a dispute about what a term means? :: Without an arbiter, both definitions persist.
Change :: What happens when a definition needs to change? :: If the answer is a project, expect workarounds instead.
Edge cases :: Have we modelled the exceptions, or only the clean cases? :: Walk ten awkward real records through the model before agreeing it.
```

## Metrics and KPIs to track

```metrics
Entity ownership coverage :: Entities with a named owner.
Model change volume :: Changes per period, and time to approve.
Definition disputes :: Raised and resolved, a measure of clarity.
Unmodelled workarounds :: Data held outside the model to work around it.
```

## Sources

```sources
ISO/IEC 11179-4:2004 Metadata registries: Formulation of data definitions :: ISO :: https://www.iso.org/standard/35346.html :: A standard for writing data definitions
CPG 235 Managing Data Risk :: APRA :: https://www.apra.gov.au/sites/default/files/Prudential-Practice-Guide-CPG-235-Managing-Data-Risk_1.pdf :: What metadata and a data dictionary should hold
```
