---
slug: functional-specifications
source: authored
checked: 2026-12-25
intro: >-
  A functional specification states what the system must do in business terms, and it is the document testing is written against.
  Written badly it becomes the reason a build is delivered exactly as specified and rejected anyway.
---

## Why it matters

The specification is the contract between the people who know the business and the people who will build. Ambiguity in it is not resolved by discussion — it is resolved by whoever builds, according to their assumption.

- **It is what gets tested**: An untestable requirement is an unverifiable delivery. Tracing test cases back to requirements is how you show they are covered.[^1]
- **It carries the business rules**: The conditional logic that the process actually runs on.
- **It survives the people**: The analyst who understood the nuance will not be there in year three.

## The workflow

```steps
Requirement gathering :: The business need, with the process it belongs to, not a feature list.
  - Start from the [current-state map](/guides/process-mapping). Lists of isolated features miss process steps until late.[^2]
  - Collect the non-functional needs too: performance, security, usability.
Standard-first assessment :: Whether the product's standard behaviour meets the need, and what changing the process would cost instead. Do this in [fit-to-standard](/guides/fit-to-standard) sessions, before anyone writes a specification.
Specification :: What the system must do, the rules, the data, the exceptions and the acceptance criteria.
Business review :: Signed off by someone who will live with the result.
Technical feasibility :: Reviewed against the product and the development standard, then handed to the [technical specification](/guides/technical-specifications).
Baseline :: Version-controlled; changes after this point go through [change control](/guides/change-requests).
```

> Specify the exceptions. The happy path is agreed quickly; most of the argument and rework sits in the cases nobody wrote down.

## What each specification should hold

Microsoft's recommended requirement record covers most of this: acceptance criteria, business justification, fit or gap, priority, category, effort and whether it is in scope.[^2] The rest comes from having to test and support the result.

- **The need and its source**: The process step, who asked, and the law, contract or policy behind it.
- **Current and future behaviour**: What happens today, what will happen, and what stops happening.
- **Rules with worked examples**: Real numbers in, expected answer out. Include a boundary case and a refusal.
- **Data**: Every field, where it comes from, whether it is mandatory, and what happens when it is blank or wrong.
- **Roles**: Who can see it, do it, approve it and correct it.
- **Reversal**: How a mistake is undone, and what that does to anything already posted or sent.
- **Volume and timing**: Normal day, peak day, and any deadline the process has to meet.
- **Outputs**: Reports, files, notices and who relies on them.
- **What is out**: Named, so nobody assumes it was forgotten or included.

## What you need in place

- **A standard template**: Including data, rules, exceptions, volumes and acceptance criteria.
- **Testable acceptance criteria**: If it cannot be tested, it cannot be accepted.
- **A named business owner**: Who signs and who will be asked at user acceptance testing.
- **Traceability**: Requirement to specification to [test case](/guides/testing) to defect. Link at the lowest level of the process hierarchy, so status can be reported by process.[^2]
- **Standard-first discipline**: Every specification stating why standard behaviour was insufficient. Microsoft's guidance is to weigh build and upkeep cost, the effect on the product, and whether a later release will cover the need.[^3]

## Questions to ask

```qa
Testability :: Can each requirement be tested objectively? :: "Must be user-friendly" cannot.
Exceptions :: What happens when the data is wrong or missing? :: The exception path is usually where the effort goes. Write a test for what must not happen as well as what must.[^4]
Standard :: Why is this not standard functionality? :: Every specification should answer this explicitly.
Volumes :: How many of these per day, at peak? :: Design and performance both depend on it.
Ownership :: Who signs, and will they be at UAT? :: Sign-off by someone who never uses it is a formality.
Process change :: What would people have to do differently if we used the standard? :: Record the answer even when you build. It is the first question at the next upgrade.
Undo :: How is a mistake corrected once it has posted or been sent? :: If nobody knows, the specification is not finished.
```

## Metrics and KPIs to track

```metrics
Specification churn :: Changes after baseline, by cause.
Defects traced to specification :: Defects whose root cause is ambiguity rather than build.
Coverage :: Requirements with a linked test case.
Standard-first ratio :: Requirements met by configuration against those requiring build.
Sign-off currency :: Specifications baselined against those still open at build start.
```

## Sources

```sources
Certified Tester Foundation Level Syllabus v4.0.1 :: ISTQB :: https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf :: Tracing test cases to requirements to show coverage
Define your requirements for your Dynamics 365 solution :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/process-focused-solution-define-requirements :: Process-based requirements, what each record holds, and traceability
Optimize your implementation with a fit-to-standard and fit-gap analysis :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/process-focused-solution-fit-to-standard-fit-gap-analysis :: What to weigh before customising or extending
Create a test plan for your implementation projects :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/testing-strategy-planning :: Positive and negative test scenarios
```
