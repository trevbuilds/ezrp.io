---
slug: learning-and-development
source: authored
checked: 2026-12-25
intro: >-
  Learning covers two different things that share a system: mandatory training the organisation must prove, and capability development it chooses to invest in.
  They need different treatment, and conflating them weakens both.
---

## Why it matters

Mandatory training is a compliance record with legal weight. Development is an investment with a return that is harder to measure. Running both as "courses assigned and completed" flatters the first and starves the second.

- **Mandatory training is evidence**: Completion has to be provable, with dates.
- **Development is capability**: Measured by what people can do afterwards, not by attendance.
- **Both feed rostering**: A qualification gained should unlock an assignment; one expired should block it.

## The workflow

```steps
Needs identification :: Requirements derived from role, regulation and capability gaps, including those found in [performance reviews](/guides/performance-management).
Assignment :: Training assigned with a due date, automatically where it is role-driven.
Delivery :: Completed online, in person or on the job.
Assessment :: Competence confirmed where the obligation requires it, not just attendance.
Record :: Completion and expiry recorded against the person.
  - Training done elsewhere is recorded with its evidence.
  - Records follow the person when they change role or entity.
Effectiveness :: Whether capability actually changed.
```

> Completion is not competence. For anything safety-critical the record should be of assessed competence with an assessor, so you can show who judged the person competent, when, and against what.

## What a current-state map usually misses

```checks
Toolbox talks and on-the-job sign-offs :: Paper sheets in a site folder. They may be the only evidence of competence, and they never reach the system.
Training bought on a corporate card :: Conferences and short courses with no request and no record. Spend and skills are both understated.
Certificates people bring with them :: Emailed to a coordinator who keys some of them. Rosters then treat qualified people as unqualified.
Exemptions and equivalents :: Someone is excused from a course by a conversation. The report shows a gap, and the reason is not written anywhere.
Time to attend :: Shift staff need backfill or paid time. Leave that off and completion targets are missed in the same teams each year.
```

## What you need in place

- **Role-driven assignment**: Requirements follow the position, so a role change re-assigns automatically.
- **Expiry and refresher tracking**: Feeding the [compliance register](/guides/compliance).
- **Competence against completion**: Distinguished in the data.
- **Integration with rostering**: Qualifications gate [assignment to shifts](/guides/rostering-and-scheduling).
- **Cost tracking**: Development spend visible by area.

## Questions to ask

```qa
Assignment :: Does a role change automatically re-assign required training? :: Test it: move someone in the test system and see what training they are given.
Competence :: Do we record assessed competence or just completion? :: For safety-critical work these are not the same.
Expiry :: Which qualifications expire, and what happens as they approach? :: Should flow into compliance and rostering.
Effectiveness :: How do we know training changed anything? :: Attendance is not an outcome measure.
Spend :: Where is development investment going, by area? :: Report it by area and by role level, and compare it with where the capability gaps are.
```

## Scope lines this usually becomes

```scope
Changing a person's role updates their required training the same day :: configure :: Needs a maintained matrix of roles and requirements.
Competence sign-off records the assessor, date and standard :: configure :: Check it works on a phone at the work site.
Completions update the qualification that rostering checks :: validate :: Ask how long the update takes and what happens if it fails.
Outside certificates can be uploaded and approved by a coordinator :: standard :: Set who approves, and make the expiry date mandatory.
Exemptions carry a reason, an approver and a review date :: configure :: Report them apart from completions.
Contractors can complete site inductions without an employee account :: validate :: Licensing is often per user. Get the price early.
Old training records keep their dates, versions and evidence after migration :: validate :: Ask for a sample load, including the attached files.
```

## Metrics and KPIs to track

```metrics
Mandatory completion :: Within the required window, by area.
Competence currency :: Assessed competencies current against requirement.
Capability coverage :: Critical skills with sufficient qualified people.
Development spend :: Investment per employee, by area.
```

## Australian specifics

These points apply in Australia only.

- **Retention depends on the training**: Commonwealth agencies keep work health and safety training records for 50 years after the training, and general staff development material for 3 years.[^1] One disposal rule for the whole learning system will be wrong for one of them. State bodies should check their own records authority.
- **Licences that lapse into retraining**: A high risk work licence lasts 5 years. Leave renewal more than 12 months past expiry and the person has to repeat training and assessment.[^2] Set the alert early enough to book a renewal, and escalate hard before the 12 months run out.
- **Training is one control among several**: Under the model WHS laws, training and supervision are among the matters to consider when controlling psychosocial risks. The duty is to eliminate the risk where that is reasonably practicable, and to minimise it otherwise.[^3] A completed module does not show that the risk was controlled.

## Sources

```sources
AFDA Express Version 2: Personnel Management :: National Archives of Australia :: https://www.naa.gov.au/information-management/records-authorities/types-records-authorities/afda-express-version-2-functions/afda-express-version-2-personnel-management :: Commonwealth retention of WHS training and staff development records
High risk work licences :: Safe Work Australia :: https://www.safeworkaustralia.gov.au/safety-topic/managing-health-and-safety/licences :: High risk work licence term and the retraining trigger
PCBU duties: mental health :: Safe Work Australia :: https://www.safeworkaustralia.gov.au/safety-topic/managing-health-and-safety/mental-health/whs-duties/pcbu-duties :: Training and supervision as factors in controlling psychosocial risk
```
