---
slug: development-standards
source: authored
checked: 2026-12-25
intro: >-
  Development standards decide what happens to customisation over a decade: whether it upgrades cleanly or quietly becomes the reason the upgrade is deferred.
  The cost of a standard is paid once; the cost of not having one is paid at every release.
---

## Why it matters

Most ERPs end up with some custom code, reports or fields. The question is whether that work is done in a way the vendor's upgrade path survives, and whether the next person can understand it.

- **It determines upgradeability**: Extensions built on released interfaces carry the least upgrade risk; changes to the vendor's core carry the most. SAP now grades extensions on four levels, A to D, on exactly that basis.[^1]
- **It is an operating cost**: Undocumented customisation becomes a dependency on individuals.
- **It accumulates**: A standard applied late does not fix what was built before it. That needs its own remediation budget.

## The workflow

```steps
Standard definition :: What may be extended, what may not be modified, and the approved patterns. Rank them, so a designer knows what to try first.
  - Configuration.
  - Extension through released APIs, inside the ERP or beside it.
  - Anything touching objects the vendor has not released, by exception only. SAP warns it can change those without notice.[^1]
Design review :: Proposed changes assessed against the standard before build. Ask first whether the standard process would do; that is the [fit-to-standard](/guides/fit-to-standard) question.
Build :: Implementation within the pattern, with documentation as part of done.
Code review :: A second person checks conformance as well as correctness. The person who wrote it should not be the person who deploys it. Western Australia's Auditor General found cases where one person developed and deployed an approved change.[^2]
Test and deploy :: Through environments, with automated checks where possible.
Register :: Every customisation recorded, with its reason and its owner. Grade each one by upgrade risk. An extension takes the grade of the riskiest thing it uses.[^1]
```

> Record why, not just what. In three years the question will not be what this extension does — it will be whether the business reason still exists, and that is unanswerable without the reason.

## What you need in place

- **A written standard**: Including what is explicitly forbidden.
- **A customisation register**: Each item with a business reason and an owner.
- **Design review before build**: Cheaper than review after.
- **Environment discipline**: No changes made directly in production. See [environment and deployment management](/guides/environment-and-deployment-management).
- **Secure build rules**: Input checks, no passwords in code, and logging. NIST's framework treats secure development as something you build in and measure.[^3]
- **Low-code included**: Workflows, scripts and report logic that users build follow the same register.
- **Upgrade impact assessment**: Per customisation, refreshed each release.

## What a plan usually misses

```checks
Reports and forms :: They are custom objects too, often the largest group, and each one can break when a field moves.
The consultant's utilities :: Data loads and fix scripts written for go-live stay in production with nobody's name on them.
Interfaces that write straight to tables :: They skip the ERP's own checks. SAP puts unsupported writes to its tables in the highest-risk level.[^1]
Vendor add-ons :: A third-party module has its own upgrade cycle. Check that it supports the release you are moving to before you book the date.
Retesting time :: Every custom object needs [testing](/guides/testing) at every release. If the plan has no line for it, the release slips.
```

## Questions to ask

```qa
Core modification :: Do we modify core objects, and who approved that? :: This is the decision that makes upgrades expensive. Some cloud ERPs don't allow it at all; confirm what yours permits.
Register :: Can we list every customisation with its reason? :: Without it, upgrade impact is a guess.
Review :: Is there a design review before build? :: Post-build review finds the same problems more expensively.
Documentation :: Is it part of done, or a follow-up task? :: Follow-up tasks rarely happen.
Retirement :: Do we ever remove customisation? :: Estates that only add get slower and dearer to upgrade.
```

## Metrics and KPIs to track

```metrics
Customisation count :: By type, trending.
Standard conformance :: Changes passing design review first time.
Upgrade impact :: Customisations requiring rework per release.
Documentation completeness :: Register entries with reason and owner.
Undocumented changes :: Found in audit.
```

## Sources

```sources
Explaining Extensibility Model Best Practices :: SAP Learning :: https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487 :: Extensibility levels A to D, released APIs, rating by the lowest-ranked technology used, risk of core changes
State Government 2025: Information Systems Audit Results :: Office of the Auditor General, Western Australia :: https://audit.wa.gov.au/reports-and-publications/reports/state-government-2025-information-systems-audit-results/ :: Audit findings where one person both developed and deployed a change
The NIST Cybersecurity Framework (CSF) 2.0 :: National Institute of Standards and Technology :: https://nvlpubs.nist.gov/nistpubs/CSWP/NIST.CSWP.29.pdf :: Secure software development practices as part of protection (PR.PS-06)
```
