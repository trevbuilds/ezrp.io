/**
 * End-to-end flows — Projects & Portfolio (PPM) batch.
 * Same Flow shape as flows.ts.
 */
import type { Flow } from "./flows";

/**
 * Idea → deliver → cost → capitalise. Owned by the project-management guide.
 * Complements the capital-programme-ppm template by showing the live path a
 * funded project travels, including the finance hand-off for WIP and assets.
 */
const projectPortfolioFlow: Flow = {
  slug: "project-management",
  title: "Idea → Fund → Deliver → Cost → Capitalise → and beyond",
  summary:
    "Where a capital or project idea actually travels: demand is assessed against the portfolio, funding turns it into a baseline, delivery records time and progress, costing joins contractor, labour and materials onto one number, and the tail end is capitalisation, billing and benefit ownership.",
  lanes: [
    {
      id: "portfolio",
      layer: "Portfolio",
      blurb: "What has to be true before a project is funded.",
      slug: "project-management",
      callout:
        "In capital-intensive Australian organisations the funding envelope is often set externally — the portfolio criteria have to survive that scrutiny, not just an internal ranking.",
      steps: [
        {
          label: "Demand capture",
          note: "Ideas, regulatory must-dos and renewals in one place.",
        },
        {
          label: "Portfolio criteria",
          note: "Comparable scores so funding decisions are not conversation alone.",
        },
        {
          label: "Business case",
          note: "Cost, benefit, risk and the capacity the organisation actually has.",
        },
        {
          label: "Funding decision",
          note: "Funded, deferred or declined — with an owner for the outcome.",
        },
        {
          label: "Programme governance",
          note: "The forum that will decide changes later.",
          slug: "governance",
        },
      ],
    },
    {
      id: "plan",
      layer: "Plan",
      blurb: "Turning a funded idea into a baseline somebody can deliver against.",
      slug: "project-planning",
      steps: [
        {
          label: "Initiation",
          note: "Scope, outcomes and the accountabilities that own them.",
        },
        {
          label: "Work breakdown",
          note: "The structure delivery and finance will both report against.",
        },
        {
          label: "Schedule and gates",
          note: "Stage gates that release the next tranche of spend.",
        },
        {
          label: "Resource plan",
          note: "People and plant against capacity, not optimism.",
          slug: "resource-planning",
        },
        {
          label: "Baseline",
          note: "The cost and schedule variance will be measured against.",
        },
      ],
    },
    {
      id: "deliver",
      layer: "Deliver",
      blurb: "Recording what actually happens while the work runs.",
      slug: "project-management",
      steps: [
        {
          label: "Task and progress",
          note: "Status against the baseline, not a separate status culture.",
        },
        {
          label: "Time capture",
          note: "Internal labour charged to the project before the pay cut-off.",
          slug: "time-and-attendance",
        },
        {
          label: "Contractor commitment",
          note: "Committed in the system before it is committed in email.",
          slug: "procurement",
        },
        {
          label: "Change control",
          note: "Scope, schedule or cost moves deliberately.",
          slug: "change-requests",
        },
        {
          label: "Risk and issue",
          note: "Owned, aged and closed at a named forum.",
          slug: "governance",
        },
      ],
    },
    {
      id: "cost",
      layer: "Cost",
      blurb: "One project number from three directions of spend.",
      slug: "project-costing",
      steps: [
        {
          label: "Budget and commitment",
          note: "What is approved and what is already spoken for.",
        },
        {
          label: "Actuals",
          note: "Contractor invoices, internal labour and materials joined on the project.",
        },
        {
          label: "Accrual",
          note: "Work done but not yet invoiced, so WIP is not a surprise.",
        },
        {
          label: "Forecast to complete",
          note: "Derived from evidence, not from asking delivery managers.",
        },
        {
          label: "Variance explained",
          note: "Against the baseline, with an owner for each material gap.",
        },
      ],
    },
    {
      id: "beyond",
      layer: "And beyond",
      blurb: "What the project turns into once delivery is done.",
      steps: [
        {
          label: "Capitalisation",
          note: "WIP becomes an asset under the agreed policy.",
          slug: "asset-management",
        },
        {
          label: "Asset register",
          note: "The physical or intangible record finance and operations both trust.",
          slug: "asset-lifecycle-management",
        },
        {
          label: "Billing and recognition",
          note: "Where the work is client-funded.",
          slug: "billing",
        },
        {
          label: "General ledger",
          note: "Cost, WIP and capitalisation postings.",
          slug: "general-ledger",
        },
        {
          label: "Benefits owned",
          note: "An operational owner, not a programme leftover.",
          slug: "change-people-and-adoption",
        },
      ],
    },
  ],
};

export const ppmFlows: Flow[] = [projectPortfolioFlow];
