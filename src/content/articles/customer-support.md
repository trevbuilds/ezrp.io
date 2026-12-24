---
slug: customer-support
source: dx-guides
checked: 2026-12-25
intro: >-
  Customer support is a different stream to the one that won the customer.
  Issue-to-Resolution starts with a case, not a lead, and ends in a resolved problem and a recorded piece of feedback — not an order.
---

## Why it matters in an ERP context

Support inside the ERP can draw on everything the system already knows — the customer's orders, their history, what they were shipped and when. That is the difference between a personalised answer and asking the customer to explain their own account back to you.

## The workflow

```steps
Inquiry initiation :: A customer makes contact through one of the available channels.
Ticket generation :: The system raises a support ticket and logs the detail of the inquiry.
Triage :: The case is classified as a question, fault, complaint, return, billing query or safety issue, then prioritised.
  - Safety and vulnerable-customer cases jump the queue.
  - Repeat contacts are linked to the open case, not logged as new ones.
Assignment and notification :: The ticket is assigned to a representative, who is notified of the new case.
Issue resolution :: The representative draws on ERP data to resolve it, involving other departments where needed.
  - A remedy that costs money, such as a credit, replacement or refund, needs a limit per role and a link to the original sale.
  - Work on site becomes a [field service](/guides/field-service) job, and the case stays open until it's done.
Escalation :: Cases past their time limit or beyond a person's authority move up, with the reason recorded.
Follow-up and feedback :: The customer is contacted for feedback once resolved, and it is logged against the record.
```

> Support is not a sales process: it begins with a case and ends with a resolution, and modelling it as a pipeline produces the wrong metrics and the wrong queue behaviour.

## What a current-state map usually misses

```checks
Cases that never become tickets :: Customers ring the driver, the rep or the technician. The fix happens and nothing is recorded.
The warehouse or finance queue behind the case :: The agent sends an email and waits. The ticket shows open and gives no clue who has it.
Goodwill credits :: An agent promises money off. Someone in finance has to raise it, and the customer rings again when it doesn't appear.
Complaints logged as enquiries :: The word is avoided because complaints get counted. Trends stay hidden until one goes public.
Known faults :: Agents share a chat thread of this week's problems. New starters and the web page don't have it.
Reopened cases :: The case closes to meet the target and comes back as a new ticket. Resolution time looks good and the customer disagrees.
```

## What you need in place

- **Multi-channel integration**: Email, phone, live chat and self-service portals all landing in the same queue.
- **Customer data management**: Centralised customer data so a representative is not searching three systems mid-call.
- **Knowledge base management**: A maintained repository of answers, for both self-service and agent use.
- **Ticket management**: Tracking, assignment and escalation that someone actually owns.
- **Feedback and reporting**: Tools for collecting feedback and reporting on support performance.

## Implementing it

```steps
Define the support process :: Map it end to end, from inquiry through resolution to feedback.
Select and customise modules :: Choose the modules that support service operations and configure them to the mapped process.
Integrate communication channels :: Bring every channel into one support experience.
Train support staff :: On the system and on the procedures around it.
Deploy the knowledge base :: Make it accessible to customers and staff alike.
Implement feedback mechanisms :: Set up collection and analysis of customer feedback.
```

## Questions to ask vendors

```qa
Channels :: How does the system integrate with different communication channels? :: Confirm which channels are native and which need middleware.
Ticketing :: What features exist for ticket management and tracking? :: Check escalation, SLA handling and queue routing against real scenarios.
Reporting :: Can the system report on support performance? :: Ask to see the standard reports rather than a report builder.
Knowledge base :: What tools exist for knowledge base management? :: Establish who can author and approve articles, and how stale content is found.
Service levels :: How is the clock calculated? :: Check business hours, public holidays and pause rules. In one product the clock runs around the clock unless you attach a schedule.[^1]
Remedies :: Can an agent raise a refund, replacement or credit from the case? :: Follow one from the call to the customer's bank account, including the approval.
Automation :: Which contacts may a bot answer, and how does a customer reach a person? :: Set the hand-over rule. A wrong statement about refund rights is still yours, even when a chatbot makes it.[^2]
```

## Scope lines this usually becomes

```scope
Every channel creates a case in one queue with the customer identified :: configure :: Phone and social channels usually need a connector.
Agents see orders, deliveries, invoices and warranty status inside the case :: configure :: An integration if service and ERP are separate.
Response and resolution clocks follow business hours and pause while waiting on customers :: configure :: Agree what may pause the clock.
Refunds and credits raise from the case within each role's limit :: configure :: Needs [segregation of duties](/guides/sod-and-rbac) with receivables.
Complaints are flagged, tracked and reported apart from enquiries :: configure :: Define a complaint in one sentence first.
Customers can raise and track a case online :: standard :: Portal licences may be extra.
Cases by product and cause feed back to quality and purchasing :: validate :: Depends on codes both teams will use.
```

## Metrics and KPIs to track

```metrics
First response time :: Time taken to acknowledge an inquiry.
Resolution time :: Average time to resolve an issue.
First contact resolution :: Share of cases resolved without a second contact.
Reopen rate :: Cases reopened, or raised again for the same problem, within a set window.
Backlog by age :: Open cases by days open, with the oldest listed by name.
Customer satisfaction (CSAT) :: Customer rating of the support received.
Ticket volume trends :: How ticket numbers move over time, and why.
Self-service usage :: How far customers resolve their own issues through the knowledge base.
```

## Australian specifics

- **Major problem, customer's choice**: When a product has a major problem the consumer chooses a refund or a replacement. For a minor one the business fixes it free within a reasonable time.[^2] Build the choice into the case type so agents don't have to remember it.
- **It's your problem, not the maker's**: You can't send the customer to the manufacturer. You provide the remedy, then recover the cost from the manufacturer where the fault is theirs.[^2] That recovery is a claim someone has to raise, so scope it.
- **Return freight**: Large, heavy or installed items are collected at your cost if they are faulty.[^2] See [order processing](/guides/order-processing) for the returns path.
- **Some business customers too**: The guarantees reach many business purchases, but not goods bought to resell or use up in production.[^3]

ISO 10002 is the reference for a complaints process. It covers planning, resourcing, handling, analysis and audit, in organisations of any size.[^4] Feed what you learn to [quality control](/guides/quality-control).

## Sources

```sources
Define service-level agreements :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/customer-service/administer/define-service-level-agreements :: Business hours, pause conditions and warnings on service clocks
Repair, replace, refund, cancel :: ACCC :: https://www.accc.gov.au/business/problem-with-a-product-or-service-you-sold/repair-replace-refund-cancel :: Major and minor problems, return costs, manufacturer reimbursement and statements made by chatbots
Consumer rights and guarantees :: ACCC :: https://www.accc.gov.au/consumers/buying-products-and-services/consumer-rights-and-guarantees :: Which business purchases are covered
ISO 10002:2018 Guidelines for complaints handling in organizations :: International Organization for Standardization :: https://www.iso.org/standard/71580.html :: Scope of the complaints handling standard
```
