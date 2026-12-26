---
slug: gst-and-bas
source: authored
checked: 2026-12-25
intro: >-
  GST is decided one line at a time, by whoever codes the transaction, and reported in a handful of totals on the activity statement.
  A wrong default repeats on every invoice until someone tests the codes against the ledger.
---

## Why it matters

- **Repetition**: One wrong default on an item, supplier or account is copied to every line that uses it.
- **Timing**: GST follows its own rules for which period a transaction belongs to, and they differ between cash and non-cash accounting[^1].
- **Credits expire**: A four-year time limit applies to claiming GST credits, so late invoices are not harmless[^4].
- **Cash**: Net GST sits in the same bank account as everything else until the due date.
- **Evidence**: For large businesses the ATO asks for documented BAS procedures, tax code controls and a reconciliation to the ledger[^2].

## The basic GST and BAS workflow

GST is set at entry and proved at period end.

```steps
Set the codes :: Give every item, account, customer and supplier a default tax code.
  - Separate taxable, GST-free, input taxed and out of scope. Three show no GST, but GST-free and input taxed sales count in total sales and out of scope amounts do not[^3].
  - Keep capital purchases apart if you report them separately.
Code the transaction :: Apply the default, then correct the exceptions.
  - Mixed invoices, such as insurance and council rates, need the GST shown on the invoice[^3].
  - Purchases with private use need the claim limited to business use[^4].
Check the evidence :: Confirm the supplier is registered and hold a valid tax invoice before claiming, where one is required[^4]. Build this into [accounts payable](/guides/accounts-payable).
Assign the period :: Report by payment date on a cash basis, or by the earlier of invoice and payment otherwise[^1].
Review exceptions :: Run tests for odd rates, missing tax numbers, manual overrides and codes that do not suit the account.
Add adjustments :: Include credit notes, bad debts, changes in use and corrections from earlier periods.
Reconcile :: Agree the GST report to the control accounts in the [ledger](/guides/general-ledger), and reported sales to revenue.
Complete the other labels :: Add PAYG withholding from [payroll](/guides/payroll) and any PAYG instalment, which share the statement[^9].
Approve, lodge and pay :: Have someone other than the preparer approve, then lodge, pay and lock the period as part of the [close](/guides/financial-close).
```

## What a current-state map usually misses

```checks
The manual override :: Staff change the GST amount to make an invoice balance. Nobody reviews these, and the error is always in the same few suppliers.
Journals to the control account :: A correction goes straight to GST payable. The ledger moves and the BAS report does not.
Corporate card lines :: [Card spend](/guides/expense-management) is coded from the bank feed at full GST. No tax invoice was ever held.
Back-dated entries :: A bill is entered into a lodged period. It never appears on a statement unless a late-claims report finds it.
Overseas purchases :: Software and services bought offshore are coded as no GST. Nobody asked whether the reverse charge applies.
The adviser's workbook :: The BAS agent or tax manager adjusts the figures in a spreadsheet. The ledger is never told.
Who can lodge :: Access to ATO online services belongs to one person, sometimes one who has left.
```

## How a business implements it

### For small businesses

- **Few codes**: Hide the ones you never use. Choice creates errors.
- **Simpler BAS**: Report only total sales, GST on sales and GST on purchases[^3]. The coding underneath still has to be right.
- **Set cash aside**: Move the net GST to a separate account each week.

### For medium-sized enterprises

- **Defaults over training**: Fix the item and supplier defaults before writing coding instructions.
- **Monthly review**: Test codes monthly even when lodging quarterly.
- **Named owner**: One person approves new tax codes and any change to a mapping.

### For large enterprises

- **Tax engine rules**: Derive the code from supplier, item, location and entity, and restrict manual change.
- **Data testing**: Test the full population of lines for each period, and keep the results.
- **Documented control**: Hold written procedures for code set-up, BAS preparation and reconciliation, because the ATO asks for each in an assurance review[^2].

> Zero is not one answer. GST-free, input taxed, out of scope and "supplier not registered" all show no tax. Coded as one, they misstate total sales and hide credits you may not be entitled to.

## What solutions are out there?

Products differ on BAS preparation, lodgement and testing.

- **Dynamics 365 Finance**: An Australian feature fills in the BAS from sales tax codes mapped to its fields. It also covers PAYG withholding, PAYG instalments and fringe benefits tax[^9].
- **Small business accounting packages**: Usually combine coding and the statement. Check whether they lodge, or only show the figures.
- **ERP localisations**: The Australian report may be a separate module or add-on. Ask who updates it when a label changes.
- **Tax engines**: Decide the code from rules outside the ERP. Suits many entities or unusual supplies.
- **Data testing tools**: Check every line after posting. The wrong default still needs fixing at source.

The choice turns on entity count, the share of unusual supplies, and whether you must evidence controls or only lodge.

## Configuring the solution

Start with what you sell and buy.

```qa
Confirm registrations :: Which entities are registered, on what basis, and is there a GST group? :: List each ABN with its reporting period, accounting basis and representative member.
Classify supplies :: What do you sell that is GST-free, input taxed or outside GST? :: Get written advice on the doubtful ones and record the decision against the item.
Design tax codes :: Which codes do you need, and which label does each report to? :: Keep one code per treatment and direction. Write the label next to it.
Control overrides :: Who may change a code or amount, and by how much? :: Allow a rounding tolerance. Send anything larger to an exception list.
Validate suppliers :: How are ABN and registration checked, and how often? :: Check during [supplier set-up](/guides/supplier-onboarding) and again on a schedule. Record the date.
Handle offshore purchases :: Which purchases could fall under the reverse charge? :: Give them their own code that posts both sides and reports at the right labels.
Reconcile :: Which accounts, reports and labels must agree? :: Build one report with ledger, tax lines and BAS side by side.
Lodge and correct :: Who approves, who lodges, and how are errors logged? :: Keep an error register with period, amount, direction and how each was fixed.
```

## Scope lines this usually becomes

```scope
Tax codes default from item, supplier and account in a defined order :: standard :: Ask what happens when two defaults disagree.
GST overrides above a set tolerance go to an exception list before posting :: configure :: Include imported invoices and card lines.
A BAS report shows every transaction behind each label :: standard :: Confirm the Australian version is included and maintained.
Entries dated in a lodged period fall into the next statement and are listed :: validate :: Test with a bill back-dated two periods.
GST control accounts reconcile to tax lines and lodged amounts each period :: configure :: Block manual journals to those accounts first.
Supplier ABN and GST registration are checked at set-up and rechecked on a schedule :: gap :: Usually a connector to the Australian Business Register.
Offshore purchases under the reverse charge post GST payable and any credit together :: configure :: Needs a tax decision on which purchases qualify.
Members of a GST group report on one statement, with internal trade excluded :: validate :: Easy on one ledger, harder across several.
The activity statement lodges to the ATO from the system with approval recorded :: validate :: Some products lodge directly. Others produce figures to key in.
```

## Metrics and KPIs to track

```metrics
On-time lodgement :: Statements lodged and paid by the due date as a share of those due.
Unreconciled GST difference :: Gap between control accounts and the lodged amount, and its age.
Override rate :: Lines where the tax code or amount was changed by hand.
Coding error rate :: Lines found wrong in testing as a share of lines tested, by source.
Claims without evidence :: Credits claimed where no valid tax invoice was held at review.
Corrections :: Errors found after lodgement, by direction and cause.
```

## Australian specifics

- **Due dates**: Monthly statements are due on the 21st of the next month. Quarterly ones are due on the 28th of the month after the quarter, except the December quarter, which is due 28 February[^5]. Online and agent lodgers may get longer, except for the December quarter[^5].
- **Who lodges when**: Larger businesses must report monthly, and the ATO can direct others to[^5]. The ATO publishes the turnover figures.
- **Correcting errors**: Where you reported too much GST, a later statement can fix it if you lodge that one while the original is still open to review. Where you reported too little, a later statement can only be used inside a shorter time limit and a value limit, both set by turnover[^6]. Beyond them, revise the original while it is still open to review.
- **Reverse charge**: Some offshore purchases make the buyer liable for the GST. The purchase then shows in both the sales and the purchases labels[^7].
- **No ABN**: If a supplier does not quote an ABN, you generally have to withhold from the payment and report it with PAYG withholding[^8].

## Sources

```sources
Choosing an accounting method :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/accounting-for-gst-in-your-business/choosing-an-accounting-method :: Which period a transaction belongs to on each basis
GST governance and risk management :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/corporate-tax-measures-and-assurance/large-business/top-1000-program/typical-questions-in-a-top-1000-combined-assurance-review/gst-governance-and-risk-management :: What the ATO asks large businesses to document
Simpler BAS GST bookkeeping guide :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/preparing-lodging-and-paying/business-activity-statements-bas/goods-and-services-tax-gst/simpler-bas-gst-bookkeeping-guide :: Labels reported, coding by type of sale and purchase, and mixed invoices
When you can claim a GST credit :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/claiming-gst-credits/when-you-can-claim-a-gst-credit :: Tax invoices, supplier registration and private use
Due dates for lodging and paying your BAS :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/preparing-lodging-and-paying/business-activity-statements-bas/due-dates-for-lodging-and-paying-your-bas :: Due dates and who lodges monthly or quarterly
Types of GST errors :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/in-detail/managing-gst-in-your-business/reporting-paying-and-activity-statements/correcting-gst-errors/types-of-gst-errors :: When an error can be fixed on a later statement
Reverse charge GST on offshore goods and services purchases :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/in-detail/rules-for-specific-transactions/international-transactions/reverse-charge-gst-on-offshore-goods-and-services-purchases :: When the buyer pays the GST and where it is reported
Pay as you go (PAYG) withholding :: Australian Taxation Office :: https://www.ato.gov.au/businesses-and-organisations/preparing-lodging-and-paying/business-activity-statements-bas/pay-as-you-go-payg-withholding :: Withholding when no ABN is quoted
Business activity statement :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/finance/localizations/australia/apac-aus-business-activity-statement :: What an ERP BAS feature covers and how codes map to fields
```
