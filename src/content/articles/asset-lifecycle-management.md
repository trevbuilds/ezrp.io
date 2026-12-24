---
slug: asset-lifecycle-management
source: authored
checked: 2026-12-25
intro: >-
  Asset lifecycle management is the acquire-to-retire path for physical assets: planned, acquired, commissioned, operated, renewed and disposed of, with the cost of each stage recorded against the asset.
  Done properly it is what makes a renewal programme defensible.
---

## Why it matters

Assets are usually managed well in operation and badly at the two ends. Commissioning data gets lost on the way to the register, and disposal can happen in the yard long before it happens in the ledger.

- **Whole-of-life cost is the decision basis**: Purchase price is one part of what an asset costs. Running, maintaining, renewing and disposing of it are the rest, and ISO 55001:2024 names those stages as part of operational planning and control.[^1]
- **The ends are where data is lost**: Handover from a capital project and disposal both leak.
- **Renewal funding depends on it**: A renewal case built on age alone is easy to defer. One built on condition, risk and cost is harder to argue with.

## The workflow

```steps
Planning :: Need established against service level, condition and risk, not replacement age. It then competes for money in [portfolio and investment planning](/guides/portfolio-and-investment).
Acquisition :: Procured with the data the register will need specified in the contract.
Commissioning :: Asset created, capitalised, handed over with documentation and maintenance regime attached.
  - Depreciation starts when the asset is available for use, which can be earlier than the project closing.[^2]
  - Split the cost to components here. Doing it later means guessing.
  - Contributed and donated assets arrive with no purchase order, so they need their own way in.
Operation and maintenance :: Cost, condition and failure history accumulated against the asset through [maintenance work orders](/guides/maintenance-scheduling).
Condition assessment :: Assessed on a cycle, so renewal decisions rest on evidence.
Annual review :: Residual value and useful life checked at least at each financial year end, with changes carried into depreciation from then on.[^2]
Renewal or disposal :: Decided on whole-of-life cost; disposal recorded financially and physically together.
  - Partial renewal means part of the old asset is derecognised when the new part goes on.[^3]
  - An idle asset keeps depreciating until it is derecognised, held for sale or fully depreciated.[^2]
```

> Specify the asset data in the procurement contract. Chasing serial numbers, warranty terms and maintenance schedules from a contractor after handover and final payment is slow work with no lever left. Ask for them as a deliverable, and tie them to a payment.

## What a current-state map usually misses

```checks
Contributed and donated assets :: They never pass through procurement or a project, so the acquisition step on the map misses them. The register finds out at audit.
The handover spreadsheet :: Asset data comes back from the contractor in a workbook that someone rekeys. That person and that workbook belong on the map.
Partial replacements :: A new motor goes on as an addition and the old one is never taken off. Cost and depreciation are both overstated.
In service before capitalised :: The asset is running while its cost sits in work in progress. Depreciation is late and is caught up in one lump.
Informal disposal :: The yard sells, scraps or swaps an item and no form reaches finance. Ask who signs, and where the proceeds go.
Useful lives nobody reviews :: Fully depreciated assets still in service show the lives were wrong. Find who owns the annual review and what evidence they use.
```

## What you need in place

- **Capital project to asset register handover**: A defined deliverable, with the data specified.
- **Condition assessment on a cycle**: With a consistent scale across asset classes, and a date and assessor on every score.
- **Whole-of-life cost capture**: Acquisition, operation, maintenance and disposal, against the asset.
- **A disposal process that closes both records**: Physical removal and financial derecognition.
- **Componentisation where it matters**: A part whose cost is significant to the whole is depreciated separately. Parts with the same life and method can be grouped.[^2]

## Questions to ask

```qa
Handover :: What data arrives with an asset from a capital project? :: Compare the last three handovers with the register's mandatory fields. The gap is your data specification.
Ghost assets :: Are we depreciating assets that no longer exist? :: Take a sample both ways, from the register to the field and from the field to the register.
Condition :: When was each critical asset last assessed? :: If the date is missing, the renewal case is resting on age.
Whole-of-life :: Can we state the total cost of owning a given asset? :: If not, replace-or-maintain is being decided on intuition.
Componentisation :: Are long-life and short-life parts separated? :: A pump and its building on one asset record depreciate wrongly.
```

## Scope lines this usually becomes

```scope
Assets can be created from a project with cost split across components in one step :: configure :: Component templates per asset class make this usable. Without them people skip it.
Contributed assets can be recorded at fair value with no purchase order or supplier invoice :: configure :: Check the posting rules and the approval route with finance.
Handover data loads from a set template and rejects records missing mandatory fields :: configure :: Agree the template before the contract goes to tender.
Partial disposal removes the replaced component's cost and accumulated depreciation :: standard :: Test it where the original component cost was never split out.
Useful life and residual value changes apply prospectively and keep the prior values :: standard :: Ask for the audit trail as well as the calculation.
Condition scores are stored with date, assessor and method, and drive a renewal forecast :: validate :: Scores are easy to store. Long-range modelling is often a separate product.
A disposal approval updates the maintenance and financial records together :: gap :: One workflow if both registers share a platform. An integration if they don't.
```

## Metrics and KPIs to track

```metrics
Register accuracy :: Assets verified against physical existence.
Condition assessment currency :: Critical assets assessed within their cycle.
Whole-of-life cost :: Per asset class, against replacement value.
Capitalisation lag :: Time from the asset being available for use to it appearing in the register, as [project costing](/guides/project-costing) reports it.
Disposal lag :: Time between physical disposal and financial derecognition.
```

## Sources

```sources
ISO 55001:2024 updated guidance on requirements :: ISO/TC 251 :: https://committee.iso.org/files/live/sites/tc251/files/guidance/ISO%20TC251%20ISO55001%20Rev3.pdf :: Life cycle stages within operational planning and control
AASB 116 Property, Plant and Equipment (2015 text) :: Federal Register of Legislation :: https://legislation.gov.au/F2015L01572/asmade/2015-09-30/text/original/epub/OEBPS/document_1/document_1.html :: Component depreciation, start and end of depreciation, annual review of lives
AASB 116, recognition paragraphs :: AASB :: https://standards.aasb.gov.au/node/79 :: Capitalising a replacement part and derecognising the old one
```
