---
slug: asset-management
source: authored
checked: 2026-12-25
intro: >-
  Fixed asset accounting tracks capitalised items from acquisition through depreciation to disposal, and keeps the asset register agreeing to the general ledger.
  It is low-volume, high-value, and easy to get quietly wrong for years.
---

## The asset lifecycle

```steps
Acquisition :: Asset purchased or constructed, with costs accumulated against a capital project or work order. See [project costing](/guides/project-costing).
Capitalisation :: Costs meeting the policy threshold are capitalised; the rest are expensed. The asset is placed in service.
  - The person who accepts the asset records the date. Finance cannot infer it from the last invoice.
  - Capture location, custodian and serial number now, while someone can still see them.
Depreciation :: Cost allocated over useful life on the chosen method, run and posted each period.
  - It starts when the asset is available for use, which can be before the last invoice arrives.[^4]
  - It stops when the asset is classified as held for sale or derecognised, whichever comes first.[^4]
Revaluation or impairment :: Carrying value adjusted where your policy is to revalue that class of asset, or where an asset is impaired.
Transfer :: Asset moves cost centre, location or entity, with the register updated.
Disposal :: Asset sold, scrapped or written off, with gain or loss recognised and the asset retired in the register.
  - Part disposals and trade-ins need their own route, because the register holds one asset and only some of it has gone.
```

## Decisions that shape the design

```qa
Capitalisation policy :: What is the threshold, and does it apply per item or per group? :: Set a documented threshold with clear treatment for bulk purchases of individually low-value items, and configure it in the system rather than relying on judgement.
Asset categories and useful lives :: How granular are categories, and what default life and method does each carry? :: Define categories that suit both internal and tax reporting, each with a default method and life that can be overridden with approval. Set the accounting life on how long you expect to use the asset, and review it and the residual value at least each financial year end.[^4]
Multiple books :: Do you need separate accounting, tax and possibly regulatory depreciation? The register supplies data for all three.[^1] :: Configure parallel books early. Retrofitting a tax book across an existing register is expensive and error-prone.
Work in progress :: How do costs accumulate before an asset is placed in service? :: Use a capital work-in-progress account fed from projects, with a defined trigger and approval for capitalisation.
Componentisation :: Are major components with different lives tracked separately? :: Split large components that are replaced on their own cycle, agree the rule with your auditor, and accept the added register volume.
Physical verification :: How often is the register checked against reality? :: Schedule counts by category and value, and define how discrepancies are investigated and written off.
Leased assets :: Will right-of-use assets sit in this register or in the lease system? :: Depreciate them in one place only. In Dynamics 365, for example, a linked lease posts to the register as an acquisition and depreciation runs from fixed assets.[^2] See [lease accounting](/guides/lease-accounting).
Maintenance link :: Does the maintenance system hold its own list of the same assets? :: Agree a shared identifier and one owner for additions and retirements across [the asset lifecycle](/guides/asset-lifecycle-management).
```

> The register drifting from physical reality is the classic failure. Assets scrapped but never retired keep depreciating, and assets in service but never capitalised understate the balance sheet. Neither shows up in a ledger reconciliation, because both sides are internally consistent.

## What a current-state map usually misses

```checks
The disposal nobody reports :: Operations scraps, sells or trades in an asset without a form. Finance finds out at the next count, after months of extra depreciation.
The capital versus expense call at invoice coding :: Payables picks the account. A rule in the policy document has no effect if the person coding has never read it.
Projects that finish but never close :: Cost stays in work in progress because nobody owns the handover. Depreciation starts late and then catches up in one period.
The second asset list :: Maintenance, IT or fleet keeps its own register with different names and numbers. The two are matched only when an auditor asks.
The tax register outside the system :: An adviser or a spreadsheet holds tax depreciation, and the additions are retyped each year.
Donated, found and transferred assets :: They arrive without a purchase, so no invoice triggers the register entry.
```

## Reconciliation to the ledger

- **Cost**: Register gross cost agrees to the asset control accounts.
- **Accumulated depreciation**: Register accumulated depreciation agrees to the contra accounts.
- **Depreciation expense**: Period depreciation posted matches the register's calculated charge.
- **Additions and disposals**: Movements in the period reconcile to capital spend and disposal proceeds.
- **Right-of-use assets**: Leased assets are tied to their own accounts, because their carrying amount is disclosed by class of asset.[^3]

Run these checks before the period closes, as part of the [financial close](/guides/financial-close).

## Scope lines this usually becomes

```scope
Depreciation runs and posts for every asset book each period :: standard :: List every book needed, including tax.
Capital invoices create or update the asset record without rekeying :: configure :: Depends on item categories and coding rules at purchase.
Project costs settle to one or more assets on an approved completion date :: configure :: Ask to see one project split across several assets.
Disposal requests start with the asset custodian and route to finance :: configure :: Many ERPs start disposal in finance, so check the request step.
Register and ledger balances agree by asset class at period end :: standard :: Ask for the report as at a past date.
Field staff verify assets by scanning a tag on a mobile device :: gap :: Often an add-on or a feature of the maintenance product.
Finance and maintenance records share one asset identifier :: validate :: Depends on whether both sit in the same system and at what level.
Revaluations load in bulk by class and keep the previous values :: validate :: Needed only if you revalue. Ask about index and valuer files.
```

## Metrics and KPIs to track

```metrics
Register to ledger variance :: Difference between asset register and control accounts at period end.
Work in progress ageing :: Value sitting in capital WIP beyond a defined age without capitalisation.
Fully depreciated assets still in use :: A signal that useful lives no longer reflect reality.
Physical verification coverage :: Share of asset value verified in the last cycle.
Disposal processing time :: Days from physical disposal to retirement in the register.
```

## Sources

```sources
Manage Financial Resources, process definitions and measures :: APQC :: https://www.apqc.org/sites/default/files/K04087_8.0_Manage_Financial_Resources.pdf :: What fixed asset accounting covers: policy, register changes, physical inventories, depreciation and reporting data
Asset leasing get started :: Microsoft Learn :: https://learn.microsoft.com/en-us/dynamics365/finance/asset-leasing/asset-leasing-quick-start :: How a lease posts through the fixed asset register
IFRS 16 Leases, 2026 issued text :: IFRS Foundation :: https://www.ifrs.org/content/dam/ifrs/publications/html-standards/english/2026/issued/ifrs16.html :: Disclosure of right-of-use assets by class
AASB 116 Property, Plant and Equipment (2015 text) :: Federal Register of Legislation :: https://legislation.gov.au/F2015L01572/asmade/2015-09-30/text/original/epub/OEBPS/document_1/document_1.html :: When depreciation starts and stops, useful life and its annual review
```
