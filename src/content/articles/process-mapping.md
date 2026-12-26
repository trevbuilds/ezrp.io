---
slug: process-mapping
source: authored
checked: 2026-12-25
intro: >-
  A current-state map records how work happens today, including the workarounds, waits and exceptions that no procedure mentions.
  Everything after it rests on it: a step left off the map becomes a requirement nobody asked for until testing.
---

## Why it matters

- **It sets the scope**: Each pain point and exception on the map is a candidate scope line. What is missing from the map is missing from the quote.
- **It gives a baseline**: Volumes, waits and error rates taken now are what a benefit is measured against later.
- **It separates the need from the habit**: One state audit describes a project that carried existing ways of working into its requirements without meaning to.[^1]
- **It shows who is affected**: The lanes are the first draft of [change impact](/guides/change-impact-and-training).

## The basic process mapping workflow

Work from a short list of processes down to a validated map, then out to scope.

```steps
Choose the processes :: List them from a reference framework, then rank by volume, pain, risk and how much the project will change them.
  - Name each by its trigger and its end, such as "invoice received to supplier paid".
  - Record what you are not mapping, and who agreed.
Prepare the sources :: Read first, so the session is spent on what the paper does not say.
  - Procedures, delegations, forms and audit findings.
  - System reports: transactions per month, by type, by user, by status.
  - Ten recent real cases, including two that went wrong.
Interview and observe :: Sit with the people who do the work and follow a real case from start to end.
  - Ask "show me the last one", not "how does it work".
  - Ask what happens at month end, when someone is on leave, and when it is urgent.
Run the workshop :: Put every role in one room and build the map in front of them. Where two sites differ, draw both.
Draw the lanes, exceptions and numbers :: One lane per role, one box per action. Mark each exception, pain point, wait, volume and system on its step.
Validate with the doers :: Walk a real case through the map with people who were not in the workshop, and check it against data. The NSW Agency for Clinical Innovation advises both.[^3]
Close the gaps :: List open questions with an owner and a date, and settle the ones that change scope first.
Turn it into scope :: Convert each pain point, control and exception into an outcome the new system must provide.
```

You can build the lanes in [Map](/map) and carry the results straight into [Scope](/scope).

## How far down to go

APQC's process framework has five levels: category, process group, process, activity and task.[^4] Map at the level where a role, a system or a decision changes, which is usually the activities inside a process, level 4. The framework says what work is done, not in what order, and APQC advises keeping roles, steps and sequence in process maps and definitions.[^5]

- **Too high**: The box says "process invoice" and hides four people and a spreadsheet.
- **Too low**: The box says "click Save". That is a work instruction for a system you are replacing.
- **Go deeper only where it pays**: Calculations, approvals, regulated steps and anything done differently by two teams.

## Swimlanes and BPMN basics

BPMN is an Object Management Group standard meant to be readable by business users as well as developers.[^6] A current-state map needs very little of it.

- **Pool and lane**: A pool holds the process, and lanes divide it by who does the work.[^7] Name the role ("AP officer"), never the person.
- **Start and end events**: Circles. Show the trigger and every end that really happens, including "cancelled".
- **Task**: A rounded box holding a verb and a noun. Note the system used under it.
- **Gateway**: A diamond, for a decision. Write the question on it and the answer on every exit.
- **Flow**: Arrows show the order of work inside a pool. A message flow links one pool to another, such as you and your bank.[^7]

## What a current-state map usually misses

Go down this list with the finished map in your hand.

```checks
The spreadsheet between two systems :: People describe the systems and forget the file they rekey from. It holds rules, and nobody has scoped its replacement.
The second approver, and the stand-in :: Someone else always gets a look first, and when they are away it is a shared login or a verbal yes. Miss either and the new workflow is bypassed in week one.
The control done outside the system :: Someone ticks a report, compares two totals or rings to confirm. One audit of a public-sector ERP found its core maps left such controls out.[^2]
The urgent route :: Same-day payments, emergency purchases and off-cycle pays skip steps.
The rejection loop :: Maps show "approved" and stop. Trace where a rejected item goes, who fixes it and how often.
Month end and year end :: Workshops describe an ordinary Tuesday. Accruals, reconciliations and freezes only appear if you ask.
The wait :: Boxes show work, and the delay sits in the arrows. Without it you will fix the wrong step.
The record nobody owns :: Every step reads a list of suppliers, sites or codes, and no step maintains it. That becomes a [master data](/guides/master-data-management) problem at migration.
```

## How a business implements it

### For small businesses

- **Map five processes**: Buy, pay, sell, get paid, pay staff. Leave the rest until something hurts.
- **Ask the doers first**: The owner describes the design. The person doing the work describes the process.
- **Use a whiteboard**: Then draw it properly the same day.

### For medium-sized enterprises

- **Map end to end**: Follow the case across departments. Failures sit at the handovers.
- **Name a process owner before the workshop**: Someone has to settle it when two teams disagree.
- **Measure from system data**: Check the volumes people quote against a report.

### For large enterprises

- **Set the drawing rules first**: One hierarchy, one symbol set, one repository.
- **Map variants on purpose**: Draw the common path once, then only the differences by site, entity or award.
- **Sample with process mining**: Where systems hold good event logs, compare them with what the workshop said.

> Do not map the procedure. When someone says "we're supposed to", ask what they did last time. The gap between the two answers is what you came for.

## What solutions are out there?

The market splits into drawing tools, shared process repositories, and mining tools that rebuild the process from system logs.

- **Microsoft Visio**: Swimlane flowcharts, plus BPMN diagrams in the Professional and Plan 2 editions.
- **SAP Signavio Process Manager**: Cloud process modelling and planning.
- **ARIS**: Process modelling with a governed repository, plus process mining.
- **Nintex Process Manager**: Written and mapped processes for staff. It was called Promapp.
- **Celonis**: Process mining on data from ERP, CRM and other systems.

The choice turns on who has to keep the maps current after the project, and whether they will open the tool.

## Configuring the solution

Settle these before the first workshop.

```qa
Boundaries :: What starts this process, and what has to be true for it to be finished? :: Write both on the invitation, or the session will drift into the neighbouring process.
Level :: At what level do we stop? :: Agree on level 4, and list the few steps that need more.
Participants :: Who does this work every day, and who covers for them? :: Invite the doers. Hold a separate session if a manager's presence will change the answers.
Exceptions :: How will we record a route that happens one time in fifty? :: Number it on the step where it starts, with frequency, cause and who fixes it.
Numbers :: What volumes, times and error counts do we need, and where do they come from? :: Take them from system reports. Mark anything that is an estimate.
Pain points :: How will we tell a real problem from a complaint? :: Record the effect, how often, and who bears it.
Sign-off :: Who confirms the map is true? :: The people who do the work confirm accuracy. The process owner accepts it.
Upkeep :: What happens when we learn something new in design? :: Version the map and check it again at each design cycle. Microsoft suggests reassessing processes at every conference room pilot.[^8]
```

## Scope lines this usually becomes

Whatever the process, a good map tends to produce these.

```scope
Data captured at one step is available to the next without rekeying :: standard :: True inside one suite. Across systems it needs [integration](/guides/integration).
An absent approver's work goes to a dated, recorded delegate :: configure :: Ask who may delegate, to whom and up to what limit.
A rejected item returns to its originator with the reason recorded :: configure :: Decide whether it restarts the approval or resumes it.
Urgent items follow a separate route that still records who approved them :: configure :: List every urgent route on the map first.
Items stuck beyond an agreed time are escalated and reported by age :: configure :: Needs a time limit per step, and someone to act on it.
The calculation in the offline spreadsheet is performed in the system :: validate :: Read its formulas before judging fit.
Site or entity differences run from one shared process with set variations :: validate :: Ask whether each difference is law, contract or habit.
```

Judge each line in [fit-to-standard](/guides/fit-to-standard). Microsoft's guidance links requirements and [test cases](/guides/testing) at the lowest level of the process hierarchy, so number the steps and keep the numbers stable.[^9]

## Metrics and KPIs to track

```metrics
Processes validated :: Maps confirmed by the people who do the work, out of all maps in scope.
Open questions by age :: Unanswered questions on the maps, and how long each has waited.
Exceptions recorded :: Exception routes per process. A map with none has not been finished.
Touch time and elapsed time :: Minutes worked against days taken, from a sample of real cases.
Rekeying points :: Steps where data is typed again from another system or file.
Late discoveries :: Process steps first found in design or testing, by process.
```

## Sources

```sources
Delivering successful technology projects (Report 7: 2020–21) :: Queensland Audit Office :: https://www.qao.qld.gov.au/reports-resources/reports-parliament/delivering-successful-technology-projects :: Existing ways of working carried into requirements
Queensland Health's new finance and supply chain management system (Report 4: 2020–21) :: Queensland Audit Office :: https://www.qao.qld.gov.au/reports-resources/reports-parliament/queensland-healths-new-finance-supply-chain-management-system :: Core process maps that left out off-system manual controls
Redesign methodology: process and journey mapping :: NSW Agency for Clinical Innovation :: https://aci.health.nsw.gov.au/__data/assets/pdf_file/0010/486766/Diagnostics-Mapping.pdf :: Validating a map with people outside the workshop, and against data
Understanding the elements of APQC's Process Classification Framework :: APQC :: https://www.apqc.org/sites/default/files/files/PCF%20Collateral/Understanding%20the%20PCF%20Elements%20%20-%20FINAL.pdf :: The five levels, from category to task
How many levels should an enterprise process framework have? :: APQC :: https://www.apqc.org/How-Many-Levels-Should-an-Enterprise-Process-Framework-Have :: Where roles, steps and sequence are recorded
Business Process Model and Notation, version 2.0.2 :: Object Management Group :: https://www.omg.org/spec/BPMN/2.0.2/PDF/ :: What BPMN is for and who should be able to read it
BPMN 2.0 symbols reference :: Camunda :: https://camunda.com/bpmn/reference/ :: Pools, lanes, gateways and message flows
Build quality with optimized and standardized business processes :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/process-focused-solution-considerations-building-business-processes :: Reassessing processes at each pilot
Define your requirements for your Dynamics 365 solution :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/process-focused-solution-define-requirements :: Linking requirements and test cases to the process hierarchy
```
