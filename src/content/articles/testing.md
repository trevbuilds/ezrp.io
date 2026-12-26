---
slug: testing
source: authored
checked: 2026-12-25
intro: >-
  ERP testing proves that the configured system, its data, its interfaces and its people can run the business before the business depends on them.
  It gets squeezed when everything earlier runs late, and what it misses is found by staff, suppliers and customers.
---

## Why it matters

- **ERP fails at the joins**: Modules pass alone. The faults sit where payroll meets the ledger, or an order meets a tax code.
- **It is the acceptance decision**: Test results are the evidence the business signs against.
- **Access is part of it too**: One audit of a public-sector ERP found role mapping still unfinished before go-live, so segregation of duties could not be tested. Delegation tests had not used realistic cases either.[^1]
- **You keep doing it**: Cloud updates keep arriving. Microsoft lets customers of its finance and operations apps pause no more than one in a row.[^2]

## The basic ERP testing workflow

Each stage has its own purpose and owner. A late stage is an expensive place to find a fault an earlier one should have caught.

```steps
Set the strategy :: What will be tested, by whom, where, in how many cycles, and what risk is accepted.
Trace scope to tests :: Link each scope line to at least one test case, and each test case to a process step.
Unit test :: The builder checks each form, rule, report and extension alone, in development.
  - Microsoft calls it required for extensions and recommended for configuration.[^3]
Functional and process test :: Consultants, then business experts, run each process and its exceptions, logged in with real roles.
System integration test :: Every interface runs with the other system connected, including failures, duplicates and late files. Book bank test windows early.
End-to-end test :: Whole business flows across modules on migrated data, over several cycles.
  - One cycle at the end leaves little time to respond to what it finds.[^3]
Performance and security test :: Peak volumes, batch windows, roles, conflicting duties and vulnerabilities.
User acceptance test :: Trained business users run their own work and decide whether they can operate with it.
Mock cutover :: Rehearse the deployment, its order and its timing before the [cutover](/guides/cutover-and-go-live) weekend.
Sign off and hand over :: Close or accept every open defect by name, then keep the regression pack for the next update.
```

ISTQB's syllabus uses five levels: component, component integration, system, system integration and acceptance.[^4] ERP projects use other names. Publish yours once so "SIT" means one thing.

## The tests ERP projects get wrong

- **Migrated data**: Reconcile each [trial load](/guides/data-migration), then transact on it. Pay a migrated supplier. Return a migrated order.
- **Payroll parallel run**: Run the same [pay](/guides/payroll) for the same people in both systems and explain each difference. Oracle's checklist for one of its payroll products reconciles time input, calculation reports, the payroll register and off-cycle pays to the current system, and tests the bank file as well.[^5] Include casuals, a termination, a back-pay and a leave payout. Some differences will be errors in the old system, so decide who rules on those.
- **Regression**: Confirmation testing checks that the fix worked. Regression testing checks that the fix broke nothing else.[^4] Plan both for every fix drop.
- **Roles**: Test with a user who holds only that role. A tester with administrator access finds no access faults. See [segregation of duties](/guides/sod-and-rbac).
- **Negative tests**: Try to pay a blocked supplier, approve your own order and post to a closed period. The system should refuse.

## Entry, exit and defects

Exit criteria are what completion is approved against, and ISTQB says to make them specific and measurable.[^6]

- **Entry to acceptance testing**: Integration testing closed, migrated data loaded and reconciled, roles built, users trained, scripts reviewed.
- **Exit**: All critical scope lines passed, no open defect that stops a business process, a written workaround and fix date for the rest.
- **Triage daily during a cycle**: The business sets severity by effect on the work, and the project sets the order of fixing. Route each finding by type: bug, configuration, gap, training or data.
- **"Working as designed"**: It may be true and still leave someone unable to do their job. Send it back to [fit-to-standard](/guides/fit-to-standard).

## What a current-state map usually misses

Look here for test cases that no script covers.

```checks
Period-end work :: The map shows daily processing. Without a scripted month end, the first real close becomes the test.
Reversals and corrections :: Credit notes, unallocated receipts, overpaid staff and cancelled receipts. Frequent, and rarely scripted.
Transactions that cross the go-live date :: An order raised in the old system and received in the new one belongs to neither test plan.
The interface with no owner :: A nightly file set up years ago. It is found when the receiver rings to ask where it is.
Printed and emailed output :: Remittances, labels and pay slips. Checked on screen, wrong on paper.
Volume at peak :: The map gives an average day. Test the pay run, the end-of-month invoices and the seasonal peak.
```

## How a business implements it

### For small businesses

- **Test your twenty most common transactions**: Then the five that would hurt most if wrong.
- **Run one parallel pay and one month end**: Those two find more than a long script.
- **Write down who said yes**: Names and dates are enough.

### For medium-sized enterprises

- **Appoint a test lead who reports to the business**: Not to whoever built it.
- **Backfill the testers**: People testing after hours test the easy cases.
- **Plan at least two integration cycles**: The second proves the fixes from the first.

### For large enterprises

- **Run integration testing at programme level**: One environment, data set and defect process for all modules.
- **Automate the regression pack**: Start with stable, high-volume processes.
- **Control versions**: Know which code, configuration and data each cycle ran on.

> Acceptance testing is where the business decides, so it cannot be where the business first sees the system. If it is finding basic faults, stop, go back a stage and move the date.

## What solutions are out there?

The market splits into test management tools, automation tools, and vendor utilities tied to one ERP.

- **Azure Test Plans**: Manual, exploratory and acceptance test management inside Azure DevOps.
- **SAP Cloud ALM**: Test cases, plans and defects linked to requirements and SAP processes.
- **Xray**: Test management inside Jira, linked to requirements.
- **Panaya Test Management**: Test cases, acceptance testing, defects and approvals for ERP and CRM.
- **Tricentis Tosca**: Automated end-to-end tests across enterprise and web applications.
- **Worksoft Certify**: Automated end-to-end tests across SAP, Oracle and other applications.

The choice turns on how often the product updates, how many processes you must recheck each time, and who will maintain the scripts.

## Configuring the solution

Answer these in the test strategy.

```qa
Risk :: Which failures would stop pay, cash, supply or a legal lodgement? :: Test those first, deepest and in every cycle.
Traceability :: Can we show which scope lines have been tested and passed? :: Link scope line, requirement, test case, result and defect in one tool. ISTQB ties traceability to coverage, impact analysis and audit.[^4]
Environments :: How many, refreshed when, by whom? :: Separate integration, acceptance, performance and training. Keep regular testing out of production.
Test data :: Real, masked or invented? :: Use migrated data for later cycles. Mask pay, bank and personal details unless the environment is secured like production.
Test cases :: What must each one contain? :: Process and requirement, prerequisites, steps, data, expected result. Include what should not happen.
Defects :: Who sets severity, who fixes, who retests? :: Agree the scale with examples from your business before the first cycle.
Acceptance :: Who signs for each process, and what if they won't? :: Name the process owner, and plan for a refusal.
Regression :: What do we rerun after every fix and vendor update? :: Keep a short core pack that is always run, and add the area that changed.
```

## Scope lines this usually becomes

```scope
Test environments can be refreshed from production on request, with personal data masked :: validate :: Ask who does the refresh, how long it takes and whether masking is included.
Each role can be tested with a user holding only that role :: standard :: Check that licences for test users are in the price.
Conflicting duties are reported across all roles before go-live :: gap :: Cross-system conflicts usually need a separate tool.
Test transactions cannot reach the live bank, tax or email service :: configure :: Prove it. Refreshed environments often bring live addresses with them.
Results from two pay systems can be compared by employee and pay item :: gap :: Usually a spreadsheet or a purpose-built report.
Vendor updates can be trialled outside production before they go live :: standard :: Ask for the notice period and how often you may defer.
Core processes can be retested automatically after each update :: gap :: Usually a separate tool, plus somebody to maintain the scripts.
```

## Australian specifics

- **Production data in test**: The Australian Government's Information Security Manual allows production data in a non-production environment only if that environment is secured to the same level.[^7]
- **Pay rules**: Test your own awards and agreements, leave loading, public holidays by state, and the [Single Touch Payroll](/guides/single-touch-payroll) file. Generic scripts cover none of them.
- **Payday Super**: Since 1 July 2026 contributions generally have to reach the fund within seven business days of payday.[^9] Test the whole path, including a rejected contribution, because a rejection does not extend the deadline.
- **Unresolved defects at go-live**: The Queensland Audit Office advises a risk and impact analysis, and an agreed plan, for any defect still open.[^8]

## Metrics and KPIs to track

```metrics
Scope coverage :: In-scope lines with a passed test, out of all in-scope lines.
First-run pass rate :: Test cases that pass the first time, by process and cycle.
Open defects by severity and age :: Counted against the exit criteria.
Reopened defects :: Fixes that fail their retest, out of all fixes delivered.
Defects by stage found :: Where each fault was caught, against where it should have been.
Parallel pay variance :: Employees whose pay differs between systems, split by explained and unexplained.
Defects in the first month live :: By process and cause. This is the score for all the testing before it.
```

Track the defects and the accepted risks in [Deliver](/deliver).

## Sources

```sources
Queensland Health's new finance and supply chain management system (Report 4: 2020–21) :: Queensland Audit Office :: https://www.qao.qld.gov.au/reports-resources/reports-parliament/queensland-healths-new-finance-supply-chain-management-system :: Role mapping, segregation of duties and delegation testing before go-live
One Version service updates overview :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/fin-ops-core/dev-itpro/lifecycle-services/oneversion-overview?context=%2Fdynamics365%2Fcontext%2Fcommerce :: How far updates can be paused, and testing them before production
Types of tests that implementation projects use :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/testing-strategy-test-types :: Who runs each test, where, and why to run several cycles
Certified Tester Foundation Level Syllabus v4.0.1 :: ISTQB :: https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf :: Test levels, confirmation and regression testing, traceability
Parallel Test Checklist, PeopleSoft Payroll for North America :: Oracle :: https://docs.oracle.com/en/applications/peoplesoft/human-capital-management/9.2.055/peoplesoft-payroll-for-north-america/parallel-test-checklist.html :: What to reconcile in a payroll parallel run
Certified Tester Advanced Level Test Management Syllabus v3.0 :: ISTQB :: https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTAL-TM_Syllabus_v3.0_zKjKsaN.pdf :: Measurable exit criteria and approval of completion
Guidelines for software development (December 2026) :: Australian Signals Directorate :: https://www.cyber.gov.au/ism/2026-12/guidelines-for-software-development :: Production data in non-production environments
Tips for implementing a new ICT system :: Queensland Audit Office :: https://www.qao.qld.gov.au/blog/tips-implementing-new-ict-system :: Testing before go-live and handling open defects
Paying super for your employees :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/payday-super-resources/paying-super-for-your-employees :: Payday Super start date, deadline and rejected payments
```
