---
slug: marketing-automation
source: dx-guides
checked: 2026-12-25
intro: >-
  Marketing automation is the Contact to Lead stage of Lead-to-Cash made repeatable: campaigns run across channels on their own, and the interactions they generate are scored and handed to sales rather than sitting in a marketing tool nobody else can see.
---

## Why it matters

- **Lead nurturing**: Moves prospects toward a buying decision without a person chasing each one.
- **Productivity**: Automates the repetitive send-and-follow-up work that otherwise consumes a marketing team.
- **Measurable campaigns**: Produces analytics on campaigns and engagement, so spend can be argued for with evidence.
- **One view of the customer**: Sales, marketing and service see the same interaction history.

## The workflow

This sequence sits entirely inside the [Contact to Lead](/guides/contact-to-lead) stage, and ends the moment a qualified lead is handed to sales.

```steps
Lead capture :: Collect detail from landing pages, social channels and events, and store it against the CRM record.
Consent check :: Confirm the person agreed to this kind of message on this channel, and hold the proof.
  - Record who, when and how. Inferred consent from a relationship is weaker, and a one-off purchase doesn't give it.[^1]
Segmentation :: Classify leads by behaviour, demographics and engagement.
Campaign execution :: Run targeted campaigns against those segments through automated workflows.
  - Exclude open complaints, credit holds, recent buyers of the same thing and anyone who opted out.
  - Someone other than the author checks the audience and the links before a large send.
Lead nurturing :: Deliver relevant content at the right point to move the lead along.
Evaluation and scoring :: Score leads on engagement and likelihood to convert, so follow-up is prioritised.
Handover to sales :: Pass qualified leads to the sales team inside the [CRM](/guides/customer-relationship-management) for personal follow-up. See [Lead to Opportunity](/guides/lead-to-opportunity).
Unsubscribe and preference handling :: Opt-outs update every tool that can send, not only the one that received the click.
Analysis and reporting :: Measure campaign effectiveness and adjust.
```

> Lead scoring is where marketing and sales either agree or quietly stop trusting each other. Define the scoring criteria jointly, and revisit them once real conversion data exists.

## What a current-state map usually misses

```checks
Lists living in spreadsheets :: An exported list is cleaned by hand and re-uploaded. Anyone who opted out since the export gets mailed.
The other senders :: Branches, sales reps, finance and an agency all send bulk email from their own tools. Only one of them honours the opt-out.
Journeys nobody switched off :: Old automations keep running with last year's offer. Ask for a list of what is live and who owns it.
Marketing inside service messages :: A promotion gets added to an invoice email or delivery text. Now it may need consent and an unsubscribe.
Website tags :: Pixels and trackers added over the years by different agencies. Nobody can say what they collect or where it goes.
```

## What you need in place

- **CRM integration**: The automation tool has to read and write the same customer data the CRM holds.
- **Email and channel tools**: Automated communication triggered by customer action rather than by calendar.
- **Lead management**: Capture, track and manage leads across their whole lifecycle.
- **Segmentation**: Build detailed segments from CRM data rather than from exported spreadsheets.
- **Lead scoring**: An agreed model for prioritising leads by engagement and fit.

## Questions to ask vendors

```qa
Integration :: How does the tool integrate with our existing CRM? :: Confirm whether the integration is native, and what it costs to keep working.
Scoring model :: Can we customise lead scoring to fit our business? :: Check whether scoring rules can be changed by marketing or need a developer.
Journey handling :: How does the tool handle nurturing across stages of the customer journey? :: Walk a real journey through the product rather than accepting a diagram.
Attribution :: How do we measure ROI of automation efforts? :: Establish what attribution model is available and whether finance will accept it.
Suppression :: How fast does an opt-out reach every sending tool? :: The legal limit is 5 working days.[^1] Ask for same day, and test it by unsubscribing yourself.
Data residency :: Where is contact data stored, and who can see it? :: Ask about sub-processors and overseas disclosure before the contract, not after.
```

## Scope lines this usually becomes

```scope
No message sends to a contact without recorded consent for that channel :: configure :: Confirm the block is in the system, not in a checklist.
Every marketing message identifies the sender and carries a working unsubscribe :: standard :: Check SMS as well as email.
Opt-outs sync to CRM and all other sending tools the same day :: configure :: List every tool that can send first.
Segments build from live CRM and order data without exports :: configure :: Depends on the order history being available to the tool.
Campaign cost and won revenue report together by campaign :: validate :: Needs the campaign to survive through to the invoice.
Live journeys show an owner and a review date :: gap :: Usually a register and a habit, not a feature.
```

## Metrics and KPIs to track

```metrics
Conversion rate :: Share of leads that become customers.
Lead generation volume :: Number of new leads captured.
Engagement rate :: How actively leads interact with campaigns.
Campaign ROI :: Return on investment for a given marketing effort.
Unsubscribe and complaint rate :: Opt-outs and spam complaints per message sent, by campaign.
Opt-out processing time :: Time from request to the contact being blocked in every sending tool.
Customer lifetime value :: Total value a customer is expected to bring over the relationship.
```

## Australian specifics

- **Spam rules**: Consent before sending, accurate sender details, and a free unsubscribe that works for at least 30 days after the message and needs no login.[^1] You stay responsible when an agency sends for you or when you bought the list.[^1]
- **Direct marketing by other means**: Australian Privacy Principle 7 applies where the Spam and Do Not Call Register Acts do not. Sensitive information needs consent.[^2]
- **Tracking pixels**: The privacy regulator expects due diligence before you deploy one, the least data collected, notice to visitors, and a way to opt out where it drives targeted ads.[^3]
- **Manipulative design**: From 1 July 2027 the unfair trading practices ban covers conduct that manipulates consumers or unreasonably distorts their choices and causes, or is likely to cause, detriment, including design that pressures them.[^4] Review countdown timers and hard-to-find opt-outs before then.

## Sources

```sources
Avoid sending spam :: Australian Communications and Media Authority :: https://www.acma.gov.au/avoid-sending-spam :: Consent, identification, unsubscribe rules and responsibility for agencies and bought lists
Chapter 7: APP 7 Direct marketing :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/privacy/australian-privacy-principles-guidelines/chapter-7-app-7-direct-marketing :: When APP 7 applies and the rule for sensitive information
Tracking pixels and privacy obligations :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/organisations/tracking-pixels-and-privacy-obligations :: What to do before deploying a tracking pixel
Competition and Consumer Amendment (Unfair Trading Practices) Act 2026 :: Federal Register of Legislation :: https://www.legislation.gov.au/C2026A00064/asmade/2026-07-02/text/original/pdf :: The general ban on unfair trading practices from 1 July 2027
```
