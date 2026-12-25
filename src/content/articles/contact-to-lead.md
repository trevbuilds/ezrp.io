---
slug: contact-to-lead
source: authored
checked: 2026-12-25
intro: >-
  The first stage of Lead-to-Cash turns scattered interest into something sales can act on.
  It ends the moment a contact has enough signal behind it to be called a qualified lead — not before.
---

## Why it matters

Everything downstream inherits the quality of this stage. A pipeline full of unqualified leads does not just waste sales time, it corrupts the forecast that operations and finance are planning against.

- **Channel coverage**: Interest arrives by web, event, referral, campaign and inbound call. If one channel bypasses the system, its leads are invisible.
- **Consent**: Marketing email and SMS need consent first, and in Australia the obligation sits with the sender, even when someone else sends on their behalf.[^1]
- **Scoring discipline**: A scoring model agreed with sales is the difference between qualification and guesswork.

## The workflow

```steps
Channel capture :: Interest is collected from every channel into one place, with its source recorded.
Consent and contact creation :: A contact record is created, carrying what the person agreed to be sent.
  - Store who consented, when, how and to what. The sender has to be able to prove it.[^1]
  - Check for an existing contact or customer before creating a new one.
  - Tell people what you collect and why at the point of collection.[^2]
Interaction tracking :: Subsequent behaviour is logged against that contact rather than against a campaign in isolation.
Lead scoring :: The contact is scored on engagement and fit using criteria sales has signed off.
Lead qualification :: Above the agreed threshold, the contact becomes a lead and moves on to [Lead to Opportunity](/guides/lead-to-opportunity).
  - Contacts below it stay in nurture. Support queries, job seekers and suppliers are routed out.
```

> Decide what a qualified lead means before you configure scoring. Teams that configure first end up tuning a number nobody agrees on, and sales quietly reverts to its own list.

## What a current-state map usually misses

```checks
Business cards and phone lists :: Contacts from events and site visits live on a phone. They reach the system in a batch, late, with no record of consent.
The shared enquiries inbox :: Web forms email an address someone checks between other jobs. Response time is unknown because nothing is logged.
List uploads :: A purchased or partner list is loaded with no consent evidence. The sender stays responsible for every address on it.[^1]
Unsubscribes in two systems :: The email tool stops sending and CRM does not know, so a salesperson's bulk email reaches the same person next week.
Existing customers scored as new leads :: Marketing chases a contact who already has an account manager and an open complaint.
```

## What you need in place

- **One contact record**: Held in the [CRM](/guides/customer-relationship-management) and deduplicated, so the same person arriving twice does not become two leads.
- **Source attribution**: Every lead carries where it came from, or you cannot judge a channel later.
- **Consent management**: Recorded, timestamped, and honoured on unsubscribe across every tool that can send. See [marketing automation](/guides/marketing-automation).
- **An agreed scoring model**: Owned jointly by marketing and sales, and revisited against real conversion data.

## Questions to ask

```qa
Consent record :: Can you show, for one contact, when and how they agreed? :: Pick five names at random and ask. If the answer is a tick with no date, plan a consent refresh before migration.
Duplicates :: What identifies the same person or company arriving twice? :: Agree the match keys, such as email for people and ABN for companies, and who resolves near matches.
Scoring data :: Is there enough history to score on? :: Predictive models need a minimum number of qualified and disqualified leads.[^3] Until then use a short rule list.
Hand-off :: At what point does marketing stop and sales start? :: Write the threshold and the fields that must be filled. Reject leads that arrive without them.
```

## Scope lines this usually becomes

```scope
Every enquiry channel creates a contact with its source, without rekeying :: configure :: Phone and events usually need a form or an app.
Consent stores channel, wording, date and method for each contact :: configure :: Check the vendor stores more than a yes or no.
An unsubscribe in any tool stops marketing from all of them :: validate :: Depends on how many tools can send.
New contacts are checked against existing leads, contacts and customers :: standard :: The match rules are yours to set.
Lead scores show the reasons behind them :: validate :: Ask to see it on your own data.
Phone lists are checked against the Do Not Call Register before campaigns :: gap :: Usually a separate washing step or service.
```

## Metrics and KPIs to track

```metrics
Lead volume by channel :: New leads captured, split by source.
Qualification rate :: Share of captured contacts that reach qualified status.
Cost per qualified lead :: Channel spend divided by qualified leads it produced.
Duplicate rate :: Share of new contacts that were already known.
Contacts with provable consent :: Share of marketable contacts with a date, method and wording recorded.
```

## Australian specifics

- **Email and SMS**: Every marketing message must identify the sender and carry a free unsubscribe, actioned within 5 working days. You can't ask for consent by sending an electronic message, because that message is itself marketing.[^1]
- **Phone**: Telemarketing lists are washed against the Do Not Call Register, and a wash holds for 30 days. Express consent with no stated period is taken to lapse after three months.[^4]
- **Other direct marketing**: Australian Privacy Principle 7 covers what those Acts do not. People can opt out, and can ask where you got their details.[^5]

## Sources

```sources
Avoid sending spam :: Australian Communications and Media Authority :: https://www.acma.gov.au/avoid-sending-spam :: Consent, sender identification, unsubscribe timing, bought lists and proof of consent
Australian Privacy Principles quick reference :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/privacy/australian-privacy-principles/australian-privacy-principles-quick-reference :: The duty to notify people when personal information is collected
Lead and opportunity scoring :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/sales/digital-selling-scoring :: Minimum history a predictive scoring model needs
Using the register :: Do Not Call Register :: https://www.donotcall.gov.au/industry/industry-overview/using-the-register :: List washing, the 30-day window and how consent lapses
Chapter 7: APP 7 Direct marketing :: Office of the Australian Information Commissioner :: https://www.oaic.gov.au/privacy/australian-privacy-principles-guidelines/chapter-7-app-7-direct-marketing :: Opt-out, source requests and how APP 7 sits beside the Spam and Do Not Call Register Acts
```
