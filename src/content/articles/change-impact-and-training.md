---
slug: change-impact-and-training
source: authored
checked: 2026-12-25
intro: >-
  Change impact work finds out, role by role, what each person will do differently on Monday, and training makes sure they can do it before the old screen is gone.
  Skip the first and the second teaches everyone the same menu clicks, then the floor learns the real job during the first month end.
---

## Why it matters

- **It is the training specification**: Without impacts by role, a curriculum is a tour of the software.
- **It protects the first pay run and close**: Untrained people make slow, wrong entries in the weeks with the least slack.
- **It sets access**: The role that decides what someone learns also decides what they can post.
- **It can trigger legal duties**: A major change that significantly affects employees brings consultation obligations[^1].

## The basic change impact and training workflow

Start the impact list during [design](/guides/fit-to-standard), when the differences are being decided, and keep it current as scope moves.

```steps
List the impacts :: One line per process and role: what happens today, what happens tomorrow, and what stops.
  - Take today from the [map](/map) and tomorrow from the design decisions.
  - Include people who never log in but lose a form, and name the old spreadsheet that has to stop.
  - Mark any task that only one person knows how to do. It is a delivery risk[^2].
Rate severity :: Score each line, for example 1 to 5, then total it by group to see who carries the most[^2].
  - Score the change to the job. A new screen for the same task is a 1.
  - Add everything else landing on that group in the same quarter.
Assess readiness :: Ask each area what it still needs, against a short list with evidence, and repeat it through the programme.
Analyse training needs :: Turn each impact into something a role must be able to do, then compare it with what people can do now.
Build the matrix :: Roles down the side, tasks across the top, depth in each cell.
  - Set it by business role. Two people can share a security role and need different training[^3].
  - Include approvers, support desk, administrators and executives[^3].
Prepare super users :: Train trainers and super users first, while build is still running[^4].
Set up the training system :: A separate environment with current code, realistic data and the same permissions people will have in production[^4].
Train and assess :: Train users late, after the build has settled, with time in hand for slippage[^4]. Test the tasks each role does most.
Release access :: Production access goes live for a person when their role's training is recorded as complete.
Support and reinforce :: Floor support, a clear help route, then follow-up aimed at where people are stuck.
```

## What a plan usually misses

```checks
Roles that change late :: Role mapping moves in the last weeks and people miss the training their new role needs. Queensland's audit of a health finance system describes exactly this[^5].
Approvers :: They touch the system twice a week, skip training because it is "just a button", and hold up every invoice in week one.
Casuals, shift workers and labour hire :: Absent from every session on the calendar, often missing from the employee list, and present on the first night shift.
Time off the floor :: Training hours need backfill and a cost centre. Without them, managers release people for the first hour only.
The exceptions :: Training covers the clean purchase order. The job is the short delivery, the credit note and the back-dated pay rise.
Expired practice data :: Training records get used up in the first class and the third class can't post a thing. Plan the reset.
Super users with a full-time job :: Named, praised, given no hours. By week two they are doing their own work after everyone else's.
Pay data in the training copy :: Realistic data copied from HR exposes salaries to a classroom. Mask it before the refresh.
```

## How a business implements it

### For small businesses

- **One page per person**: List what changes in each person's week and walk through it with them.
- **Practise the real week**: Run last month's orders, bills and pays in a trial company before go-live.
- **Pick one expert**: Train that person deeply and give them the time to help.

### For medium-sized enterprises

- **Impact register by role**: Review it with each department head and get their agreement on severity.
- **Super user in every team**: Released for agreed hours from testing until after the first close.
- **Role-based sessions**: Short, task-led, in the training system, with a pass mark for payment, pay and posting roles.

### For large enterprises

- **Role mapping as a controlled list**: One owner, a cut-off date, and every late change checked for training.
- **Curriculum and records in the learning system**: Feed completion to identity management so access follows it. See [learning and development](/guides/learning-and-development).
- **Site readiness sign-off**: Local leaders sign with evidence, and open caveats are visible to whoever decides go-live.

> Attendance is a poor proxy for ability. Eleven days before a Queensland health finance system went live, 39 per cent of training was complete, and staff said some of it did not match the production system[^5]. Ask people to do the task unaided, then count.

## What solutions are out there?

The market splits into tools that host training, tools that make it and tools that guide people inside the live screen. Check first what your ERP already includes.

- **Learning management systems**: Assign courses by role, record completion and drive reminders.
- **Process recorders**: Capture clicks and produce step guides. Dynamics 365 finance and operations apps include a task recorder that builds guides shown in the Help pane[^6].
- **In-application guidance**: Walk a user through a live screen. Useful for rare tasks, and somebody has to maintain every step after each release.
- **Training environments**: A separate copy of the system with a refresh routine.
- **Help desk tools**: Ticket categories by process and role show where training failed.

The choice turns on how many roles and sites you have, how often the vendor changes the screens, and who will keep the material current.

## Configuring the solution

Answer these with the business areas. The programme can't answer them alone.

```qa
Impact scope :: Which processes and roles are in, including people outside the organisation? :: Build the list from the [scope](/scope) and the organisation chart, then have each manager correct it.
Severity :: What makes a change high impact here? :: Write the scale once with examples. Use it to decide who gets classroom time and who gets a two-minute guide.
Consultation :: Does an award or agreement require consultation, and has it started? :: Check with employment relations before the decision is announced.
Role mapping :: Who maps people to roles, and when does it close? :: Agree a cut-off with [access design](/guides/sod-and-rbac), with late changes going through one person.
Curriculum :: What must each role be able to do unaided? :: List tasks by role, exceptions included, and build a session around each cluster.
Super users :: Who, how many hours, and who covers their work? :: Agree release in writing. Bring them into [testing](/guides/testing) before they teach.
Training environment :: Whose data, refreshed how often, by whom? :: Use a masked subset of real records. Reset and smoke test between sessions.
Access gate :: What must be complete before access is switched on? :: Apply it hardest to payments, payroll and posting. Name who can grant an exception and log each one.
Support model :: Who does a user ask first, second and third? :: Super user, help desk, then programme specialist, with hours that match the shifts.
After go-live :: How do new starters and new releases get trained? :: Give the material a business owner and a review date before the programme closes.
```

## Metrics and KPIs to track

```metrics
Impact coverage :: In-scope roles with an agreed impact entry, as a share of all in-scope roles.
Training completion by role :: People who have finished everything their role requires, not courses started.
Assessment pass rate :: People who completed their role's key tasks unaided, first attempt.
Access without training :: Production users whose required training is not complete. The target is zero, with each exception named.
Super user release :: Hours actually given against hours agreed.
Late role changes :: Role mapping changes after the cut-off, and how many triggered retraining.
How-to tickets :: Support requests caused by not knowing the process, per 100 users per week.
```

## Australian specifics

- **Consultation comes with the decision**: Awards generally require it once an employer has decided on a major change likely to significantly affect employees, technology included. People get written information, a discussion soon after the decision, and real consideration of what they raise. Their consent isn't required[^1].
- **Rosters count too**: Consult before changing regular rosters or ordinary hours[^1]. A new rostering module often does both.
- **Agreements vary**: Every enterprise agreement carries a consultation term, or the model one applies[^1]. Read each one that covers your sites.

After go-live, carry the measures into [benefits realisation](/guides/benefits-realisation) and the [benefit](/benefit) step.

## Sources

```sources
Consultation and cooperation in the workplace :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/best-practice-guides/consultation-and-cooperation-in-the-workplace :: When consultation is required, what people must be given, and that consent isn't needed
Assessing business process change :: Microsoft Learn :: https://learn.microsoft.com/en-za/Dynamics365/guidance/implementation-guide/change-management-assessing-business-process-change :: Scoring impact by process and group, and single points of failure
Create a training plan :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/training-strategy-training-plan-scope-and-audience :: Training by business role, the training matrix and the audiences to cover
Training delivery approach :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/training-strategy-training-plan-delivery-approach :: Order of training, environment, data, permissions and assessment
Queensland Health's new finance and supply chain management system, Report 4 of 2020-21 :: Queensland Audit Office :: https://www.qao.qld.gov.au/reports-resources/reports-parliament/queensland-healths-new-finance-supply-chain-management-system :: Training completion, late role mapping and training that did not match production
Training process and best practices :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/guidance/implementation-guide/training-strategy-process-and-best-practices :: Task recorder and task guides
```
