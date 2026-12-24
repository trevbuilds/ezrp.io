---
slug: technical-specifications
source: authored
checked: 2026-12-25
intro: >-
  The technical specification translates the functional requirement into how it will be built: objects, data, interfaces, error handling and the operational behaviour nobody thinks about until it fails at 2am.
  It is often the only build documentation still in use three years later.
---

## Why it matters

Functional specifications say what; technical specifications say how, and the how determines whether the thing can be supported, upgraded and recovered.

- **It is the support document**: The person maintaining this will not be the person who built it.
- **It carries the operational design**: Error handling, restart, reconciliation and logging.
- **It determines upgradeability**: Whether the build sits inside a supported extension pattern or modifies core. SAP, for example, grades extensions from A to D by upgrade risk, and puts modifications and direct writes to its tables at D.[^1]

## The workflow

```steps
Design :: Approach chosen against the [development standard](/guides/development-standards), with the extension pattern named.
  - Check it against the [functional specification](/guides/functional-specifications), line by line, exceptions included.
Specification :: Objects, data structures, logic, interfaces, error handling and restart behaviour.
Peer review :: A second engineer checks the approach, not just the document. The Australian Government's Information Security Manual requires peer review of all critical and security-related software components.[^2]
Security and performance review :: Access, data exposure and expected volumes. Microsoft's guidance checks both on each component from unit testing onwards.[^3]
Build :: Against the specification, in a development environment only, with the document updated when reality differs.
Unit test :: Each component proved alone, with cases that should work and cases that should be refused.[^2] The specification lists them.
Handover :: Into the support model, with the specification as the artefact.
```

> Specify what happens when it fails. A specification that covers only the successful path produces a build that stops silently, and silent failure in an interface is how a month closes short.

## What you need in place

- **Conformance to the development standard**: Named pattern, and no core modification without explicit approval.
- **Error handling designed, not improvised**: Including retry, restart and who gets notified.
- **Reconciliation for anything moving data**: Counts and totals that prove completeness.
- **Performance expectations**: Volumes and the window the process must fit inside.
- **Deployment and back-out**: Order of deployment, manual steps, settings per [environment](/guides/environment-and-deployment-management), and how to remove it.
- **Secrets and endpoints kept out of the document**: Name where credentials are held and who rotates them. Never write them down here.
- **Data handling**: Which personal or bank data it touches, what gets logged, and how long the logs are kept.
- **Support handover content**: Runbook, monitoring points, known failure modes.

## Questions to ask

```qa
Failure :: What happens when this fails halfway? :: Restart and reconciliation should be designed, not discovered.
Duplicates :: What happens if the same message or file arrives twice? :: Say how a repeat is recognised and ignored. Restarting a failed run is how most repeats happen.
Order :: Does it matter which record arrives first? :: A payment before its supplier, or a change before its hire, needs a rule. See [integration](/guides/integration).
Notification :: Who finds out, and how? :: Failures nobody sees are the expensive ones.
Volumes :: What volume was this designed for? :: Size it on year-end, not on test data.
Upgrade :: Does this survive a product upgrade? :: If it modifies core, someone should have approved that knowingly.
Support :: Could someone who has never seen this operate it? :: That is the actual test of the document.
```

## Metrics and KPIs to track

```metrics
Specification currency :: Builds whose specification matches what was delivered.
Peer review coverage :: Builds reviewed before deployment.
Standard conformance :: Builds inside an approved extension pattern.
Support handover completeness :: Objects with a runbook and monitoring defined.
Production defects :: Traced to missing error handling or undocumented behaviour.
```

## Sources

```sources
How to extend SAP S/4HANA Cloud the right way :: SAP News Center :: https://news.sap.com/2025/08/extend-sap-s4hana-cloud-right-way-clean-clear/ :: Extension levels A to D and their upgrade risk
Guidelines for software development (December 2026) :: Australian Signals Directorate :: https://www.cyber.gov.au/ism/2026-12/guidelines-for-software-development :: Separate development environments, peer review, positive and negative test cases
Types of tests that implementation projects use :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/testing-strategy-test-types :: Security and performance checks at unit test
```
