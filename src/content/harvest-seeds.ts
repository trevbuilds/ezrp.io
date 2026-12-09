/**
 * Default seed URL / query list for the Library web harvest.
 *
 * Packs: Finance, HCM, PPM. Australian facets sit on HCM (and a few Finance
 * cash / banking pages) and are never blended into global copy. Seeds point
 * at recognised public publishers only — same allowlist spirit as Library
 * lessons. Nothing here invents wiki definitions.
 */

import type { DomainPackId } from "./packs";

export type HarvestSeedKind = "url" | "query";
export type HarvestFacet = "au" | "global" | null;

export type HarvestSeedDraft = {
  pack: DomainPackId;
  kind: HarvestSeedKind;
  value: string;
  label: string;
  facet: HarvestFacet;
};

/** Domains harvest is allowed to fetch or search. Keep aligned with lessons. */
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
  "finance.gov.au",
  "anao.gov.au",
  "audit.vic.gov.au",
  "cipfa.org",
  "aicpa-cima.com",
  "cpaaustralia.com.au",
  "charteredaccountantsanz.com",
  "cips.org",
  "pmi.org",
  "prosci.com",
  "axelos.com",
  "nist.gov",
  "learn.microsoft.com",
  "docs.oracle.com",
  "help.sap.com",
  "workday.com",
  "netsuite.com",
  "techone.com.au",
] as const;

export const DEFAULT_HARVEST_SEEDS: HarvestSeedDraft[] = [
  // —— Finance ——
  {
    pack: "finance",
    kind: "url",
    value:
      "https://learn.microsoft.com/en-us/dynamics365/finance/accounts-payable/vendor-invoice-overview",
    label: "Dynamics 365 — vendor invoice overview",
    facet: "global",
  },
  {
    pack: "finance",
    kind: "url",
    value: "https://www.coso.org/guidance-on-ic",
    label: "COSO — internal control guidance",
    facet: "global",
  },
  {
    pack: "finance",
    kind: "query",
    value: "procure to pay process framework",
    label: "APQC-style P2P process framing",
    facet: "global",
  },
  {
    pack: "finance",
    kind: "query",
    value: "order to cash value stream",
    label: "Order-to-cash stream search",
    facet: "global",
  },
  {
    pack: "finance",
    kind: "url",
    value: "https://www.auspayplus.com.au/resources",
    label: "AusPayNet resources (AU payments)",
    facet: "au",
  },

  // —— HCM (+ AU payroll / awards / STP / super) ——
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
    value: "https://www.fairwork.gov.au/employment-conditions/awards",
    label: "Fair Work — awards",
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
    kind: "url",
    value: "https://www.workday.com/en-au/products/human-capital-management/overview.html",
    label: "Workday HCM overview",
    facet: "global",
  },
  {
    pack: "hcm",
    kind: "query",
    value: "hire to retire human capital process",
    label: "Hire-to-retire process search",
    facet: "global",
  },

  // —— PPM ——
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
    value: "https://learn.microsoft.com/en-us/dynamics365/project-operations/",
    label: "Dynamics 365 Project Operations",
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
    value: "capital programme project costing capitalisation",
    label: "Capital programme / capitalisation search",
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
