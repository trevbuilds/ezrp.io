---
slug: talent-acquisition
source: authored
checked: 2026-12-25
intro: >-
  Talent acquisition turns an approved vacancy into an accepted offer.
  Its value in an ERP context is less about sourcing and more about the join: the requisition that controls establishment, and the clean hand-off into onboarding.
---

## Why it matters

Recruitment that sits outside the establishment control creates positions nobody approved, and recruitment that ends at offer acceptance creates starters nobody provisioned.

- **It starts with a requisition**: Which is a budget and establishment decision before it is a hiring one.
- **It ends in an employee record**: Candidate data should become employee data without rekeying.
- **It is measured on quality, not speed alone**: Time to hire is easy to measure and easy to optimise at the cost of the hire.

## The workflow

```steps
Requisition :: The vacancy is raised against an approved [position](/guides/org-and-position-management) and budget.
Approval :: Delegated authority approves the spend and the establishment impact.
Sourcing :: Channels opened — internal, advertised, agency, referral.
  - Agencies engaged under agreed terms and a purchase order.
Assessment :: Screening, interview and any testing, recorded consistently.
Offer :: Terms approved within policy and issued.
  - Referee, work rights and licence checks finished, or written in as conditions.
  - Anything outside the pay band goes back for approval.
Acceptance and handover :: Candidate data becomes the [employee record](/guides/core-hr), triggering [onboarding](/guides/onboarding).
```

> The hand-off is where the value is. If candidate data is rekeyed into HR, every starter carries a chance of a typo into payroll and access provisioning.

## What a current-state map usually misses

```checks
The verbal offer :: Pay and start date agreed on the phone, before approval. The system then records a decision that has already been made.
Hiring outside the process :: Casuals, referrals and labour hire brought in by a site manager. They appear first in payroll or on an invoice.
The recruiter's own tracker :: A spreadsheet of candidates and salaries kept beside the system. It holds personal information nobody plans to delete.
Requisitions reopened for a second hire :: One approval used twice. Headcount goes over the establishment with a clean-looking audit trail.
Checks that finish after the start date :: Work rights, licences or police checks still pending on day one. Ask who accepts that risk today.
The unsuccessful candidates :: No decision on how long their details are kept. The pile grows in three systems.
```

## What you need in place

- **Requisition tied to position**: No hiring into a position that does not exist and is not funded.
- **Delegated approval**: Matching the signed authority.
- **Consistent assessment records**: Defensible if a decision is challenged.
- **Offer approval limits**: So remuneration stays inside the band without a separate negotiation each time.
- **Straight-through handover**: Candidate to employee record without retyping.

## Questions to ask

```qa
Establishment :: Can someone be hired into an unapproved position? :: If yes, headcount control is advisory.
Handover :: Is candidate data rekeyed into HR? :: Every rekeyed field is a chance of a wrong name, rate or bank account on day one.
Consistency :: Are assessments recorded the same way for every candidate? :: Required if a decision is ever challenged.
Internal candidates :: Are they handled through the same process? :: If the route differs, write it down: who is told, who decides, and how the current manager finds out.
Agency spend :: Is it visible against the requisition? :: Otherwise recruitment cost is invisible until the invoice.
```

## Scope lines this usually becomes

```scope
A vacancy cannot be advertised without an approved, funded position :: configure :: Decide the route for casual pools and urgent cover.
An offer outside the approved band returns for approval before it goes out :: configure :: Include sign-on payments and allowances in the check.
Candidate details become the employee record without retyping :: validate :: Standard inside one suite. Otherwise it is an interface with an owner.
Assessment notes and scores are kept for every shortlisted candidate :: standard :: Agree one scoring form before configuring it.
Applicant records are deleted on a set schedule unless the person agrees :: configure :: Set the period with your privacy adviser.
Agency fees can be reported against the vacancy that caused them :: gap :: Needs a shared reference between recruitment and payables.
Internal applicants see and apply for vacancies with their existing profile :: standard :: Check their manager is not alerted by accident.
Fixed term offers check earlier contracts and the two-year limit before approval :: gap :: Rarely built in. Often a report or a manual check at offer.
```

## Metrics and KPIs to track

```metrics
Time to hire :: Requisition approved to offer accepted.
Offer acceptance rate :: Offers accepted as a share of offers made.
Source effectiveness :: Hires and quality by channel.
Cost per hire :: Including agency and advertising.
Early attrition :: Hires leaving within twelve months.
```

## Australian specifics

These points apply in Australia only.

- **Applicant privacy**: The employee records exemption does not reach records about unsuccessful applicants. Recruitment providers handling another organisation's people are also outside it.[^1] Plan notice, access and deletion for candidates as a separate job from employee records.
- **Screening tools**: Since 10 December 2026, organisations covered by the Privacy Act must explain in their privacy policy where computer programs using personal information make, or substantially inform, decisions that could significantly affect people. The regulator names tools that sort, rank or shortlist applicants.[^2] List every one you use, including features switched on by default.
- **Fixed term limits**: Unless an exception applies, a fixed term contract cannot run beyond 2 years including renewals, or be renewed more than once. If the limit is breached the end date stops applying and the job continues.[^3] Check previous contracts for the same work before the offer goes out.
- **Casual or permanent**: A person is a casual if there is no firm advance commitment to ongoing work and they are entitled to a casual loading or a casual rate.[^4] The requisition and the offer template should force that choice, because the answer sets leave, notice and the statements they are given.

## Sources

```sources
Employee records exemption :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/organisations/employee-records-exemption :: Applicants sit outside the employee records exemption
Bringing transparency to invisible decisions :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/news/blog/bringing-transparency-to-invisible-decisions :: Automated decision-making disclosure and its reach into recruitment
Fixed term contract employees :: Fair Work Ombudsman :: https://www.fairwork.gov.au/starting-employment/types-of-employees/fixed-term-contract-employees :: Two-year limit, renewals, exceptions and what happens on a breach
Casual employment changes :: Fair Work Ombudsman :: https://www.fairwork.gov.au/about-us/workplace-laws/legislation-changes/closing-loopholes/casual-employment-changes :: The definition of a casual employee at the time of hire
```
