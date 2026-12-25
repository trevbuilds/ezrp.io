---
slug: employee-self-service
source: authored
checked: 2026-12-25
intro: >-
  Self-service moves routine transactions to the person who holds the information — address changes, leave requests, bank details, timesheets.
  Done well it removes administration; done badly it moves administration to people with no training and keeps the rework.
---

## Why it matters

Self-service is often justified on cost. The stronger case is accuracy: the employee knows their own address and bank account, and the HR administrator does not.

- **It shortens the path**: Fewer hand-offs between the person who knows and the record that holds it.
- **It moves risk**: Bank detail changes are the obvious one, and need verification regardless of who enters them.
- **It exposes the process**: Anything that cannot be self-served is usually a process that was never properly defined.

## The workflow

```steps
Authentication :: The employee is identified, with the assurance the transaction warrants.
Transaction :: A change is submitted — details, [leave](/guides/leave-management), [timesheet](/guides/time-and-attendance), expense.
Validation :: The system checks entitlement, format and policy before accepting.
Approval :: Where needed, the manager approves against a clear view of the impact.
Update :: The record in [core HR](/guides/core-hr) changes, effective dated, with an audit trail.
Confirmation :: The employee sees the outcome, and is notified if something is rejected.
```

> Bank detail changes should trigger verification even when self-served. Self-service moves the keystroke, not the fraud risk — and an account change made from a compromised account is the payroll equivalent of invoice redirection.

## What a current-state map usually misses

```checks
Changes still made by email or phone :: HR keys them on the employee's behalf. Unless they are on the map, the old channel stays open and adoption stalls.
The manager who shares a login or delegates to an assistant :: Common where approvers are busy. The audit trail then names someone who never made the decision.
The bank detail change just before cut-off :: The one moment checking is skipped. A change made from a compromised account pays someone else.
People with no work email or device :: Site, casual and long-leave staff. Ask how they get a payslip and a password reset today.
Former employees :: They still need payslips, income statements and records after access ends. Without a route, the request lands on payroll.
Approvals sitting with an absent manager :: Requests wait silently until the employee chases. Measure the wait before designing the escalation.
```

## What you need in place

- **Mobile access**: A shift workforce is not sitting at a desk.
- **Clear entitlement display**: Leave balances visible at the point of request.
- **Manager visibility**: Approvers see coverage and cost impact, not just a request.
- **Verification on sensitive changes**: Bank details and identity documents. Hold a bank change until it has been confirmed through contact details already on file.
- **A fallback path**: Not everyone can self-serve, and the exception route has to exist by design.

## Questions to ask

```qa
Adoption :: What share of eligible transactions are actually self-served? :: Low adoption usually means the manual path is still open. Find it and close it.
Sensitive changes :: What extra verification applies to bank details? :: At minimum, confirm it through contact details already held, before the pay run. Attackers do pose as staff to have a worker's bank details changed.[^1]
Mobile :: Can a shift worker do this from a phone, offline? :: If not, adoption in operational areas will stay low.
Rejection :: Does an employee find out when something is rejected, and why? :: Silent rejection is how trust in the system is lost.
Accessibility :: Does it work for the whole workforce? :: Including those with limited digital access or literacy.
```

## Scope lines this usually becomes

```scope
Bank account changes are confirmed through existing contact details before the next pay :: configure :: Check that contact details cannot be changed in the same session.
Employees can view and print their own payslips privately on a phone :: standard :: Test it with people who have no work email address.
Payroll staff see every bank change since the last run before paying :: standard :: Make reviewing it a step in the pay run.
Former employees can retrieve payslips without a corporate login :: validate :: Depends on licensing and identity set-up. Ask the vendor how.
Approvals reroute automatically when the approver is away or has left :: configure :: Needs an absence rule and a fallback approver.
Family and domestic violence leave can be requested without a line manager seeing it :: validate :: Many systems show leave type to approvers. See it demonstrated.
Forms work with a screen reader and on a small screen :: validate :: Ask for the vendor's current accessibility report, then test it.
```

## Metrics and KPIs to track

```metrics
Self-service adoption :: Share of eligible transactions completed by employees.
Transaction cycle time :: Submission to effective change.
Rejection rate :: Submissions rejected, by reason.
Support contacts :: Queries raised per transaction type, a measure of clarity.
```

## Australian specifics

These points apply in Australia only.

- **Payslips**: Payslips are due within one working day of pay day. An electronic payslip has to reach the person, by email or through their own electronic account. Leaving it on a shared database is not enough. Employees should be able to read and print it privately.[^2]
- **Tax and commencement forms**: New employees can complete commencement forms in ATO online services, or through a link from payroll software that supports it. Where someone hands over a printed summary, the ATO says not to have it emailed, because email is not a secure channel.[^3]
- **Family and domestic violence leave**: Payslips must not mention it, and the employer must take reasonable steps to keep notices and evidence confidential.[^4] Check the request screen, the approver's inbox, team calendars and notification emails as well as the payslip.
- **Notifications**: Employees can refuse to read or answer work contact outside working hours unless the refusal is unreasonable.[^5] Hold routine approval reminders and training nags until working hours.

## Sources

```sources
Protecting against business email compromise :: Australian Signals Directorate :: https://www.cyber.gov.au/resources-business-and-government/maintaining-devices-and-systems/system-hardening-and-administration/email-hardening/protecting-against-business-email-compromise :: Impersonation of staff to change bank details, and how to verify
Record-keeping and pay slips fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/rights-and-obligations/record-keeping-pay-slips :: Payslip timing, content and electronic delivery, and employee access to records
Tax file number and withholding declarations :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/payg-withholding/payments-you-need-to-withhold-from/payments-to-employees/tax-file-number-and-withholding-declarations :: Online commencement forms and why the tax details summary should not be emailed
Family and domestic violence leave fact sheet :: Fair Work Ombudsman :: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/minimum-workplace-entitlements/family-and-domestic-violence-leave :: Confidentiality of the leave and what a payslip may show
Right to disconnect :: Fair Work Ombudsman :: https://www.fairwork.gov.au/employment-conditions/hours-of-work-breaks-and-rosters/right-to-disconnect :: The right to refuse out-of-hours contact
```
