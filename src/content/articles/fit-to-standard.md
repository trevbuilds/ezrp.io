---
slug: fit-to-standard
source: authored
checked: 2026-12-25
intro: >-
  Fit-to-standard starts from how the product already works and asks what would stop the business using it that way.
  Let it slide back into writing down the old system and you pay for the same habits again as custom build.
---

## Why it matters

- **Scope control**: Each requirement that is only a habit becomes build, test, training and upgrade work. One state audit describes a project whose requirements carried existing ways of working by accident.[^1]
- **Better questions**: "Would this work for you?" gets a more useful answer than "what do you need?".
- **Upgrades**: What you change in the product you keep retesting for as long as you own it.
- **Traceability**: A requirement tied to a process step can be tested, priced or dropped knowingly.
- **A record of why**: The decisions log is what stops the same argument in design, build and acceptance.

## The basic fit-to-standard workflow

Adopt what fits first, then argue about what is left.

```steps
Bring the map :: Start from the [current-state map](/guides/process-mapping), with its exceptions, volumes and pain points.
Set the principles :: Agree in writing who may approve a departure from standard, and on what grounds.
Prepare a working system :: Show standard processes in a live tenant with your own suppliers, items and employees in it.
Run the fit-to-standard workshops :: Demonstrate the standard process end to end and record each point where it does not work.
  - SAP describes structured show-and-tell sessions that confirm fit, capture deltas and settle configuration.[^2]
  - Microsoft organises them by business process area, and some areas need more than one.[^3]
  - Bring the exceptions from the map. The normal case nearly always fits.
Classify each requirement :: Standard, configure, gap or validate, with a reason.
Run the fit-gap on what is left :: Decide each gap: change the process, extend, buy, or live without it. An approved extension gets a [functional specification](/guides/functional-specifications).
Prioritise :: Legal need first, then value against whole-of-life cost.
Sign off and baseline :: The business owner signs, the version is fixed, and later changes go through [change requests](/guides/change-requests).
```

Microsoft treats these as two analyses: fit-to-standard on every project, then fit-gap once standard configuration is done.[^3]

## Writing a requirement that survives

ISO/IEC/IEEE 29148 is the international standard for requirements engineering. The 2018 edition is current, and ISO lists a replacement in draft.[^4] These are the habits that matter on an ERP:

- **One need per line**: "And" usually means two requirements with two answers.
- **The need, with no solution in it**: "Payments over the limit need two approvers", never "add a second approval button".
- **A test in the sentence**: If nobody can say how to fail it in [testing](/guides/testing), rewrite it.
- **A process step, an owner and a source**: Microsoft's guidance links each requirement at the lowest level of the process hierarchy, with test cases linked to the same level.[^5]
- **The quiet ones too**: Volumes, response times, access, retention and reporting are requirements. They surface late because no process step owns them.

## Classifying the fit

- **Standard**: Works as delivered. Someone has seen it run with your data.
- **Configure**: Needs rules or set-up the vendor supports. List the values to be decided.
- **Gap**: Not there. Needs a process change, an extension, another product or a decision to do without.
- **Validate**: Nobody knows yet. Name the question, the owner and the date. A list with no "validate" lines has some wrong answers in it.

## Extension, or process change

Ask for the law, contract or advantage behind the difference. If there isn't one, change the process. If there is, weigh build and upkeep cost, the effect on performance and usability, and whether the vendor is likely to deliver the feature anyway.[^3]

"Clean core" is SAP's name for keeping the standard system stable and extending it only in ways that survive upgrades. SAP now grades extensions from level A, built only on released and stable interfaces, to level D, which includes modifications and direct writes to SAP tables.[^6] The question works for any product: does this extension use something the vendor has promised not to break?

## What a current-state map usually misses

Things the fit workshops need and the map often lacks.

```checks
The reason behind the rule :: The map shows a step and nobody knows who requires it. Without the law, contract or policy, a habit gets built as a requirement.
The customisation nobody mentions :: Users think the current system does it as standard. It turns up as a gap after the price is agreed.
Reports used as process steps :: Someone exports a list each morning and works from it. The report gets counted, and the work it drives does not.
Rules that differ by site or entity :: The workshop had one site in the room, so its version became the requirement.
The low-volume exception :: Raised as "that hardly ever happens". Ask what one failure costs.
Outputs other people rely on :: Files and extracts sent to banks, auditors and regulators, in formats the project does not control.
```

## How a business implements it

### For small businesses

- **Choose the product that already fits**: Your budget pays for configuration, so treat a real gap as a reason to look at another product.
- **Try it before you sign**: Run ten of your own transactions in a trial.
- **Keep one list**: Requirement, fit, decision, date.

### For medium-sized enterprises

- **Run workshops by end-to-end process**: Department sessions miss the handovers.
- **Give one executive the casting vote**: Gaps with no decision maker turn into build.
- **Price every gap**: Include testing and upkeep for the life of the system.

### For large enterprises

- **Run a design authority**: It hears each departure from standard and can say no.
- **Hold a global template**: Local differences need a legal or contractual reason.
- **Review old extensions each year**: Retire those the product now covers.

> The wrong move is a requirements list written before anyone has seen the product. It describes the system you are leaving, and the vendor will price it faithfully.

## What solutions are out there?

These tools split into vendor implementation platforms, general delivery trackers and specialist requirements products.

- **SAP Cloud ALM**: Requirements captured against SAP processes in fit-to-standard workshops, linked to user stories and tests.
- **Azure DevOps**: Work tracking that can load Microsoft's business process catalogue for Dynamics 365.
- **Jira**: Requirements as issues with their own workflow and fields, often written up in Confluence.
- **Jama Connect**: Requirements, traceability, tests and risk in one product.
- **IBM Engineering Requirements Management**: Requirements with traceability and compliance support.
- **A spreadsheet**: Works for one team and one release. It breaks when tests and defects have to link back.

The choice turns on whether requirement, process step, test case and defect can live in one linked set.

## Configuring the solution

Settle these before the first workshop.

```qa
Principles :: What grounds justify departing from standard? :: Law, contract, or an advantage customers would notice. Write them down and hold people to them.
Attendees :: Who can commit the business to a different way of working? :: Have that person in the room, beside the people who do the work.
Demonstration data :: Will people recognise what they see? :: Load your own suppliers, items and awards. Generic data hides the misfits.
Fit definitions :: What does "configure" mean here, and who checks it? :: Agree the four classes, and have someone other than the seller confirm each "standard".
Gap decisions :: Who decides, by when, and what happens if they don't? :: Set a default: no decision by the date means the standard process.
Decisions log :: What gets recorded? :: The question, options, decision, reason, who and when. Keep it with [actions and decisions](/guides/actions-and-decisions).
Priority :: How do we stop everything being a "must"? :: Ask what happens on day one without it. If there is a workable manual step, it is not a must.
Traceability :: What links to what? :: Process step, requirement, design, test case, defect. IIBA describes tracing as keeping requirements and designs aligned so change can be managed.[^7]
Baseline :: What is frozen, and when? :: Requirements, fit and decisions together, under one version, before the build price is fixed.
```

## Scope lines this usually becomes

```scope
Every extension is listed with its owner, reason and last upgrade test :: gap :: Usually a register you keep yourself, from the first approved gap.
Configuration moves between environments with an approval and a history :: configure :: Ask what the tool leaves behind. Oracle's migration sets, for one, exclude most role changes and deletions.[^8]
Extensions use only interfaces the vendor supports through upgrades :: validate :: Ask for the interface list per extension, in writing.
Users can add fields to a screen without changing vendor code :: standard :: Check the new field also reaches reports, imports and interfaces.
Approval rules can be changed by a trained administrator without code :: configure :: Have the administrator do it in the workshop.
Local rules by entity run from one shared set-up :: configure :: Count the rules first. Many variations point to a template problem.
Each must-have legal output is produced in its required format :: validate :: Test with a real file and the receiver's own checker.
```

Carry the agreed lines into [Scope](/scope), and use the open "validate" lines to build the [Plan](/plan).

## Metrics and KPIs to track

```metrics
Fit rate :: Requirements met by standard or configuration, out of all in-scope requirements.
Unresolved validates :: Lines still marked validate, by age and by process.
Gap decisions overdue :: Gaps past their decision date.
Gaps closed by process change :: Gaps removed by changing how people work, out of all gaps closed.
Extensions approved :: Count and whole-of-life cost, against the cap you set.
Requirements without a process step :: Lines that trace to nothing. Expect some to be habits.
Test coverage :: Baselined requirements with at least one linked test case.
Changes after baseline :: Number and cost, by cause: missed, misunderstood or new.
```

## Sources

```sources
Delivering successful technology projects (Report 7: 2020–21) :: Queensland Audit Office :: https://www.qao.qld.gov.au/reports-resources/reports-parliament/delivering-successful-technology-projects :: Existing ways of working carried into requirements
Explore phase overview :: SAP Learning :: https://learning.sap.com/courses/discovering-sap-activate-agile-project-delivery/explore-phase-overview_f9f503a3-54e9-4868-855c-5b88f879c6ad :: How SAP Activate runs fit-to-standard workshops
Optimize your implementation with a fit-to-standard and fit-gap analysis :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/process-focused-solution-fit-to-standard-fit-gap-analysis :: The two analyses, workshop structure and what to weigh before extending
ISO/IEC/IEEE 29148:2018 Requirements engineering :: ISO :: https://www.iso.org/standard/72089.html :: The standard, its status and its pending revision
Define your requirements for your Dynamics 365 solution :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/process-focused-solution-define-requirements :: Linking requirements and test cases to processes
How to extend SAP S/4HANA Cloud the right way :: SAP News Center :: https://news.sap.com/2025/08/extend-sap-s4hana-cloud-right-way-clean-clear/ :: Clean core and extension levels A to D
Trace requirements (BABOK Guide 5.1) :: IIBA :: https://www.iiba.org/knowledgehub/business-analysis-body-of-knowledge-babok-guide/5-requirements-life-cycle-management/5-1-trace-requirements/ :: The purpose of tracing requirements
Configuring and Extending Applications, 26D :: Oracle :: https://docs.oracle.com/en/cloud/saas/applications-common/26d/oaext/configuring-and-extending-applications.pdf :: What moves between environments and what does not
```
