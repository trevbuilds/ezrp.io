---
slug: functional-module-implementation
source: authored
checked: 2026-12-25
intro: >-
  Functional module implementation is the per-module path from design to production: configuration, build, test, data and readiness, done to the same definition of done across every module.
  Modules that implement to different standards fail integration testing in each other's gaps.
---

## Why it matters

Each module can be delivered competently and the programme still fail, because the gaps are between modules. A consistent implementation path is what makes the modules join.

- **It makes readiness comparable**: The same gates for every module, so status means the same thing across the programme.
- **It exposes cross-module dependency early**: Design decisions in one module land in another's build.
- **It defines done**: Configured is not tested; tested is not ready.

## The workflow

```steps
Design :: Process design against the product's standard behaviour, with variations justified in [fit-to-standard](/guides/fit-to-standard) sessions.
  - Settle shared structures first: chart of accounts, legal entities, sites, items, calendars.
  - Record what each decision asks of other modules.
Configure :: Built in a controlled environment, with configuration documented as it is set.
  - Test it as you go. Microsoft recommends unit testing configuration and requires it for extensions.[^1]
Build :: Extensions and interfaces to the development standard.
Data preparation :: The module's master data and open items cleansed, mapped and loaded in a [trial](/guides/data-migration), so later tests run on real records.
Unit and string test :: The module works internally, including its exception paths.
Integration test :: The module works with the ones it exchanges data with — the real gate.
User acceptance :: The business runs its own scenarios and accepts. Testers need training first, and migrated data to test with.[^1]
Readiness :: Data, access, training, support model and cutover tasks complete.
```

> Integration testing is not the last phase of module testing; it is the first phase of programme testing. Schedule it as a programme activity with its own environment, data and defect process, or every module will declare itself ready and the programme will not be. See [testing](/guides/testing).

## What you need in place

- **One definition of done**: Applied identically across modules.
- **Configuration documented as built**: Reconstructing it later costs more than recording it now.
- **One controlled version per test cycle**: Code, configuration, master data and migrated data move together. One missing piece can delay or invalidate a cycle.[^2]
- **A sequence that respects dependency**: Finance structures before the modules that post to them, and items and suppliers before purchasing.
- **A cross-module dependency map**: Which design decisions affect other modules.
- **Integration test scenarios owned by the programme**: Not by each module. Run several cycles, because one at the end leaves little time to respond.[^1]
- **Business acceptance by real users**: Running their own work, not a scripted demonstration.
- **Readiness criteria beyond the system**: Data, access, training and support.

## Questions to ask

```qa
Definition of done :: Is it the same for every module? :: If not, comparing status across modules is meaningless.
Integration :: Who owns end-to-end test scenarios? :: If no one, they will be built from each module's optimistic view.
Standard :: How much of this module is standard configuration? :: The answer is a fair guide to what each upgrade will cost.
Acceptance :: Who from the business accepts, and on what? :: Acceptance by the project team is not acceptance.
Readiness :: Beyond the system, what has to be true? :: Data, access, training and support are usually the late items. Agree the [cutover](/guides/cutover-and-go-live) tasks per module, too.
Conditional readiness :: Has anyone said "ready, subject to"? :: Count the conditions. In one public-sector ERP go-live, 17 of 19 entities endorsed their readiness on condition that somebody else finished their work.[^3]
```

## Metrics and KPIs to track

```metrics
Configuration completeness :: Design decisions configured and documented.
Test pass rate :: By cycle, unit through integration through acceptance.
Open defects by severity :: Against the gate criteria for the next phase.
Cross-module defects :: Defects whose cause is in a different module.
Readiness by criterion :: Per module, at each gate.
```

## Sources

```sources
Types of tests that implementation projects use :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/testing-strategy-test-types :: Unit, end-to-end and acceptance testing: who, when and on what data
Create a test plan for your implementation projects :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/testing-strategy-planning :: Keeping one controlled solution version per test cycle
Queensland Health's new finance and supply chain management system (Report 4: 2020–21) :: Queensland Audit Office :: https://www.qao.qld.gov.au/reports-resources/reports-parliament/queensland-healths-new-finance-supply-chain-management-system :: Readiness endorsed with conditions attached
```
