/**
 * Default seed URL / query list for the Library web harvest.
 *
 * Packs: Finance, HCM, PPM. Sources are open vendor docs, government /
 * regulators (ATO, Fair Work, finance.gov.au, cyber.gov.au / AGIC-adjacent),
 * standards bodies, and other reputable public pages — not programme templates.
 * Australian facets stay scoped and are never blended into global copy.
 * Nothing here invents wiki definitions; harvest only stages for admin review.
 */

import type { HarvestPackId } from "./packs";

export type HarvestSeedKind = "url" | "query";
export type HarvestFacet = "au" | "global" | null;

export type HarvestSeedDraft = {
  pack: HarvestPackId;
  kind: HarvestSeedKind;
  value: string;
  label: string;
  facet: HarvestFacet;
};

/**
 * Domains harvest may fetch or search. Aligned with Library lessons RECOGNISED,
 * plus AU gov digital / cyber guidance commonly cited for controls.
 */
export const HARVEST_ALLOWED_HOSTS = [
  "apqc.org",
  "coso.org",
  "theiia.org",
  "iia.org.au",
  "isaca.org",
  "iso.org",
  "ifrs.org",
  "aasb.gov.au",
  "ato.gov.au",
  "fairwork.gov.au",
  "asic.gov.au",
  "apra.gov.au",
  "austrac.gov.au",
  "auspayplus.com.au",
  "auspaynet.com.au",
  "finance.gov.au",
  "anao.gov.au",
  "audit.vic.gov.au",
  "cyber.gov.au",
  "dta.gov.au",
  "legislation.gov.au",
  "treasury.gov.au",
  "nao.org.uk",
  "cipfa.org",
  "aicpa-cima.com",
  "cpaaustralia.com.au",
  "charteredaccountantsanz.com",
  "acfe.com",
  "cips.org",
  "pmi.org",
  "prosci.com",
  "axelos.com",
  "omg.org",
  "nist.gov",
  "learn.microsoft.com",
  "docs.oracle.com",
  "help.sap.com",
  "workday.com",
  "netsuite.com",
  "infor.com",
  "techone.com.au",
] as const;

export const DEFAULT_HARVEST_SEEDS: HarvestSeedDraft[] = [
  // ══════════════════════════════════════════════
  // Finance — vendor docs
  // ══════════════════════════════════════════════
  {
    pack: "finance",
    kind: "url",
    value: "https://learn.microsoft.com/en-us/dynamics365/finance/accounts-payable/accounts-payable",
    label: "Dynamics 365 — accounts payable",
    facet: "global",
  },
  {
    pack: "finance",
    kind: "url",
    value:
      "https://learn.microsoft.com/en-us/dynamics365/finance/general-ledger/general-ledger",
    label: "Dynamics 365 — general ledger",
    facet: "global",
  },
  {
    pack: "finance",
    kind: "url",
    value: "https://learn.microsoft.com/en-us/dynamics365/finance/accounts-receivable/accounts-receivable",
    label: "Dynamics 365 — accounts receivable",
    facet: "global",
  },
  {
    pack: "finance",
    kind: "url",
    value:
      "https://docs.oracle.com/en/cloud/saas/financials/fappc/overview-of-payables.html",
    label: "Oracle Cloud — Payables overview",
    facet: "global",
  },
  {
    pack: "finance",
    kind: "url",
    value:
      "https://docs.oracle.com/en/cloud/saas/financials/faugl/overview-of-general-ledger.html",
    label: "Oracle Cloud — General Ledger overview",
    facet: "global",
  },
  {
    pack: "finance",
    kind: "url",
    value: "https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE",
    label: "SAP S/4HANA help portal",
    facet: "global",
  },
  {
    pack: "finance",
    kind: "url",
    value: "https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/book_1502738503.html",
    label: "NetSuite — Financial Management",
    facet: "global",
  },
  {
    pack: "finance",
    kind: "query",
    value: "SAP S/4HANA accounts payable invoice management site:help.sap.com",
    label: "SAP Help — AP / invoice search",
    facet: "global",
  },

  // Finance — standards & professional bodies
  {
    pack: "finance",
    kind: "url",
    value: "https://www.coso.org/guidance-on-ic",
    label: "COSO — internal control guidance",
    facet: "global",
  },
  {
    pack: "finance",
    kind: "url",
    value: "https://www.ifrs.org/issued-standards/list-of-standards/",
    label: "IFRS — list of standards",
    facet: "global",
  },
  {
    pack: "finance",
    kind: "url",
    value: "https://www.aasb.gov.au/pronouncements/accounting-standards/",
    label: "AASB — accounting standards (AU)",
    facet: "au",
  },
  {
    pack: "finance",
    kind: "url",
    value: "https://www.cips.org/supply-management",
    label: "CIPS — supply management",
    facet: "global",
  },
  {
    pack: "finance",
    kind: "query",
    value: "procure to pay process framework",
    label: "P2P process framing search",
    facet: "global",
  },
  {
    pack: "finance",
    kind: "query",
    value: "order to cash value stream accounts receivable",
    label: "Order-to-cash stream search",
    facet: "global",
  },
  {
    pack: "finance",
    kind: "query",
    value: "record to report financial close controls",
    label: "Record-to-report / close search",
    facet: "global",
  },

  // Finance — AU government / payments / cyber
  {
    pack: "finance",
    kind: "url",
    value: "https://www.auspaynet.com.au/",
    label: "AusPayNet home (AU payments)",
    facet: "au",
  },
  {
    pack: "finance",
    kind: "url",
    value: "https://www.finance.gov.au/",
    label: "Finance.gov.au — Department of Finance",
    facet: "au",
  },
  {
    pack: "finance",
    kind: "url",
    value: "https://www.cyber.gov.au/ism",
    label: "ASD — Information Security Manual (AGIC-adjacent)",
    facet: "au",
  },
  {
    pack: "finance",
    kind: "url",
    value: "https://www.anao.gov.au/",
    label: "ANAO — Australian National Audit Office",
    facet: "au",
  },
  {
    pack: "finance",
    kind: "url",
    value: "https://www.austrac.gov.au/",
    label: "AUSTRAC home",
    facet: "au",
  },
  {
    pack: "finance",
    kind: "url",
    value: "https://www.asic.gov.au/regulatory-resources/",
    label: "ASIC — regulatory resources",
    facet: "au",
  },

  // ══════════════════════════════════════════════
  // HCM — vendor docs
  // ══════════════════════════════════════════════
  {
    pack: "hcm",
    kind: "url",
    value: "https://www.workday.com/en-au/products/human-capital-management/overview.html",
    label: "Workday HCM overview",
    facet: "global",
  },
  {
    pack: "hcm",
    kind: "url",
    value: "https://learn.microsoft.com/en-us/dynamics365/human-resources/",
    label: "Dynamics 365 — Human Resources",
    facet: "global",
  },
  {
    pack: "hcm",
    kind: "url",
    value:
      "https://docs.oracle.com/en/cloud/saas/human-resources/24d/faihr/overview-of-oracle-hcm-cloud.html",
    label: "Oracle HCM Cloud overview",
    facet: "global",
  },
  {
    pack: "hcm",
    kind: "query",
    value: "SAP SuccessFactors employee central payroll site:help.sap.com",
    label: "SAP Help — SuccessFactors / payroll search",
    facet: "global",
  },
  {
    pack: "hcm",
    kind: "query",
    value: "hire to retire human capital management process",
    label: "Hire-to-retire process search",
    facet: "global",
  },
  {
    pack: "hcm",
    kind: "query",
    value: "time to pay attendance leave payroll integration",
    label: "Time-to-pay process search",
    facet: "global",
  },

  // HCM — AU regulators (STP, super, awards, Fair Work)
  {
    pack: "hcm",
    kind: "url",
    value:
      "https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/single-touch-payroll-stp",
    label: "ATO — Single Touch Payroll",
    facet: "au",
  },
  {
    pack: "hcm",
    kind: "url",
    value:
      "https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-contributions",
    label: "ATO — paying super contributions",
    facet: "au",
  },
  {
    pack: "hcm",
    kind: "url",
    value:
      "https://www.ato.gov.au/businesses-and-organisations/super-for-employers/super-guarantee-employer-contributions",
    label: "ATO — superannuation guarantee",
    facet: "au",
  },
  {
    pack: "hcm",
    kind: "url",
    value: "https://www.fairwork.gov.au/employment-conditions/awards",
    label: "Fair Work — awards",
    facet: "au",
  },
  {
    pack: "hcm",
    kind: "url",
    value: "https://www.fairwork.gov.au/employment-conditions/hours-of-work-breaks-and-rosters",
    label: "Fair Work — hours, breaks and rosters",
    facet: "au",
  },
  {
    pack: "hcm",
    kind: "url",
    value: "https://www.fairwork.gov.au/leave",
    label: "Fair Work — leave",
    facet: "au",
  },
  {
    pack: "hcm",
    kind: "url",
    value: "https://www.legislation.gov.au/C2009A00028/latest",
    label: "Legislation — Fair Work Act 2009 (Cth)",
    facet: "au",
  },
  {
    pack: "hcm",
    kind: "url",
    value: "https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers",
    label: "ATO — hiring and paying workers hub",
    facet: "au",
  },
  {
    pack: "hcm",
    kind: "query",
    value: "superannuation guarantee ordinary time earnings employer",
    label: "ATO SG / OTE search",
    facet: "au",
  },
  {
    pack: "hcm",
    kind: "query",
    value: "Single Touch Payroll Phase 2 employer reporting obligations",
    label: "STP Phase 2 obligations search",
    facet: "au",
  },

  // ══════════════════════════════════════════════
  // PPM — vendor docs, standards, capital
  // ══════════════════════════════════════════════
  {
    pack: "ppm",
    kind: "url",
    value: "https://www.pmi.org/standards",
    label: "PMI standards",
    facet: "global",
  },
  {
    pack: "ppm",
    kind: "url",
    value: "https://www.axelos.com/certifications/prince2",
    label: "Axelos — PRINCE2",
    facet: "global",
  },
  {
    pack: "ppm",
    kind: "url",
    value: "https://learn.microsoft.com/en-us/dynamics365/project-operations/",
    label: "Dynamics 365 Project Operations",
    facet: "global",
  },
  {
    pack: "ppm",
    kind: "url",
    value:
      "https://docs.oracle.com/en/cloud/saas/project-management/24d/fappm/overview-of-project-management.html",
    label: "Oracle Cloud — Project Management overview",
    facet: "global",
  },
  {
    pack: "ppm",
    kind: "query",
    value: "SAP project system portfolio management site:help.sap.com",
    label: "SAP Help — project / portfolio search",
    facet: "global",
  },
  {
    pack: "ppm",
    kind: "query",
    value: "project portfolio management stage gate benefits realisation",
    label: "PPM stage-gate / benefits search",
    facet: "global",
  },
  {
    pack: "ppm",
    kind: "query",
    value: "capital programme project costing capitalisation IFRS",
    label: "Capital programme / capitalisation search",
    facet: "global",
  },
  {
    pack: "ppm",
    kind: "url",
    value: "https://www.finance.gov.au/government/assurance-reviews",
    label: "Finance.gov.au — assurance reviews (AU)",
    facet: "au",
  },
  {
    pack: "ppm",
    kind: "url",
    value: "https://www.dta.gov.au/",
    label: "DTA — Digital Transformation Agency (AU)",
    facet: "au",
  },
  {
    pack: "ppm",
    kind: "url",
    value: "https://www.nist.gov/itl/applied-cybersecurity/nice",
    label: "NIST — workforce / programme framing (open)",
    facet: "global",
  },
];

export function hostAllowed(url: string): boolean {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return HARVEST_ALLOWED_HOSTS.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}
