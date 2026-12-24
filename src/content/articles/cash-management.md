---
slug: cash-management
source: authored
checked: 2026-12-25
intro: >-
  Cash management is knowing where the money is, where it will be, and making sure it is in the right account before it is needed.
  An organisation can be profitable and still run out of cash.
---

## Position, forecast, and the gap between them

- **Cash position**: Actual cleared and available balances across every account, today. A fact.
- **Short-term forecast**: Days to weeks, built from known payables, receivables and payroll. Mostly arithmetic.
- **Medium-term forecast**: Weeks to months, built from the order book, billing schedule and capital plan. Part judgement.
- **Long-term forecast**: Quarters to years, driven by the business plan. Entirely judgement, and treated as such.

Forecast accuracy degrades sharply with horizon. The design question is not how to make the long forecast accurate, but how to make the short one reliable enough to act on daily.

## The daily cycle

```steps
Collect balances :: Prior-day and, where the bank offers it, intraday balances arrive for every account, entity and currency.
Build the position :: Balances are combined, with restricted and trust money shown separately from what can be spent.
Add today's known movements :: Payment runs, payroll, tax, loan repayments and expected receipts are laid over the opening position.
Update the short forecast :: Open payables and receivables feed the next few weeks, with overrides recorded and named.
Decide :: Move, invest, draw down or hold back a discretionary run, within the treasury policy.
Execute and confirm :: Transfers are released under dual control and confirmed at the bank.
Compare :: Actual is set against forecast, and the largest misses are explained.
```

## Bank connectivity

```steps
Statement import :: Prior-day or intraday statements retrieved automatically, not downloaded by hand.
Balance consolidation :: Every account, entity and currency presented as one position.
Payment file generation :: Approved [payment runs](/guides/payments) formatted for the bank's channel.
Transmission and acknowledgement :: Files delivered securely and the bank's acknowledgement matched back.
Reconciliation :: Cleared items matched to the subledger, exceptions reported.
```

> Bank file formats and connectivity are almost always underestimated in ERP programs. Test with the actual bank, in the actual channel, with production-shaped files, well before go-live — not in the last fortnight.

## What a current-state map usually misses

```checks
The treasurer's spreadsheet :: The real forecast is a workbook one person updates each morning from bank screens. The ERP forecast exists and nobody uses it.
Commitments that never reach payables :: Tax, payroll, dividends, loan repayments and capital milestones sit in other people's heads. Forecasts built only on open invoices miss the biggest outflows.
Money you hold but can't spend :: Grant, trust, bond and joint venture balances get counted as available. Find out which accounts carry conditions and who knows them.
Real payment behaviour :: The forecast uses due dates. Customers pay to habit, and one large customer who always pays late can move the whole month.
The phone call to delay a run :: Cash is tight, so a run is quietly held. The ageing report shows it as an accounts payable failure.
Accounts opened outside treasury :: A project, a site or an overseas entity has its own account. It appears at audit time.
```

## Liquidity management

- **Concentration and sweeping**: Moving balances to a main account automatically, so idle cash is not scattered.
- **Target balances**: Minimum buffers per account, with the surplus invested or the shortfall funded.
- **Facility management**: Tracking drawn and undrawn facilities against covenants.
- **Currency exposure**: Knowing net position by currency before deciding whether to hedge it.
- **Payment timing**: Paying on terms rather than early, unless the discount beats the cost of capital.

## What the accounts need from it

Treasury data also feeds the cash flow statement, so agree the definitions with the reporting team early.

- **Cash equivalents**: Short-term investments count only if they convert readily to a known amount with little risk of a change in value. A maturity of three months or less is the usual test.[^1] Tag deposits by maturity when they are placed.
- **Balances you can't use**: Significant cash the group cannot draw on has to be disclosed.[^1] Hold the restriction on the bank account record.
- **Supplier finance**: If a financier pays your suppliers early and you repay later, extra disclosures apply.[^1] Ask the reporting team which terms, amounts and due dates they need, and have payables flag those invoices.

## Scope lines this usually becomes

```scope
One screen shows available cash across every account, entity and currency each morning :: configure :: Every bank needs a feed. List accounts and banks first.
Restricted balances are shown separately and left out of available cash :: configure :: Needs an attribute on the bank account and an owner.
The short-term forecast reads open payables, receivables and purchase commitments :: standard :: Quality depends on due dates and receipts being right.
Expected customer receipts use past payment behaviour :: validate :: Varies widely between products. Ask to see it on your data.
Payroll, tax, debt and capital payments feed the forecast without rekeying :: configure :: Often manual entries or an interface. Name an owner for each.
Forecast versions are kept and compared with actual cash :: configure :: Without this you cannot measure accuracy.
Covenant headroom is calculated and warned on before a breach :: gap :: Usually a treasury product or a controlled workbook.
Bank accounts are opened, changed and closed through an approved, logged process :: configure :: Include signatories in the same record.
```

## Metrics and KPIs to track

```metrics
Forecast accuracy :: Variance of forecast to actual at one, four and thirteen weeks.
Cash conversion cycle :: Days inventory plus days receivable less days payable.
Idle cash balance :: Funds sitting above target balance in non-interest-bearing accounts.
Time to produce the position :: Hours from start of day to a trusted consolidated position.
Failed payment rate :: Payment files or items rejected by the bank.
Accounts in the position :: Share of all bank accounts included in the daily view.
```

## Australian specifics

- **Settlement days**: Settlement between banks runs on business days and closes on weekends and listed public holidays. New Payments Platform transfers run every day, at any hour.[^2] Plan large movements and pay dates around the closures.
- **Bulk file timing**: Direct Entry files are exchanged at set times on weekdays, except national public holidays.[^3] Your bank's cut-off is earlier than the last exchange.
- **Superannuation**: For earnings paid from 1 July 2026, contributions must reach the fund within 7 business days of payday as a rule.[^4] A quarterly outflow became a pay-cycle one. Rebuild the forecast on pay dates. See [superannuation](/guides/superannuation).
- Match actuals through [bank reconciliation](/guides/bank-reconciliation), and set annual cash limits through [budgeting and forecasting](/guides/budgeting-and-forecasting).

## Sources

```sources
AASB 107 Statement of Cash Flows (compiled, periods from 1 January 2026) :: Australian Accounting Standards Board :: https://standards.aasb.gov.au/aasb-107-sep-2024 :: Cash equivalents, restricted balances, supplier finance disclosures
RITS business hours :: Reserve Bank of Australia :: https://rba.gov.au/payments-and-infrastructure/rits/business-hours.html :: Settlement days and continuous NPP settlement
BECS Procedures, version E071 :: AusPayNet :: https://auspaynet.com.au/sites/default/files/2025-07/BECS%20Procedures%20-%20Version%20E071%20-%20Effective%201%20September%202025%20-%20Public.pdf :: Exchange times and national public holidays
Payment deadlines for Payday Super :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-on-payday/payment-deadlines-for-payday-super :: Payday Super start date and deadline
```
