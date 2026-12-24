import { allIndustries } from "@/content/context";

import type { Workbook } from "./workbook";

/**
 * Cheap, local first guesses for the intake questions, from words that appear
 * in the notes. Each guess says why, so the person can see it isn't magic and
 * correct it in one click.
 */

export const VENDORS = [
  "Oracle Fusion",
  "Microsoft Dynamics 365",
  "SAP S/4HANA",
  "Workday",
  "NetSuite",
  "TechnologyOne",
] as const;

const vendorWords: Record<(typeof VENDORS)[number], RegExp> = {
  "Oracle Fusion": /\b(oracle|fusion)\b/gi,
  "Microsoft Dynamics 365": /\b(dynamics|d365|business central)\b/gi,
  "SAP S/4HANA": /\b(sap|s\/4|s4hana|hana)\b/gi,
  Workday: /\bworkday\b/gi,
  NetSuite: /\bnetsuite\b/gi,
  TechnologyOne: /\b(technology ?one|techone|t1)\b/gi,
};

const industryWords: Record<string, RegExp> = {
  "Utilities & Water":
    /\b(water|sewer|wastewater|utility|utilities|scada|meter|esc|essential services)\b/gi,
  // Not "bank" or "insurance": every organisation has a bank file, a bank rec and a policy.
  "Financial Services":
    /\b(apra|superannuation fund|lending|loan book|mortgages?|deposits? products?|policyholders?|underwriting|credit union|core banking|funds? under management)\b/gi,
  "Government & Public Sector":
    /\b(council|department|ministerial|agency|government|public sector)\b/gi,
  "Manufacturing & Industrial":
    /\b(manufactur\w*|factory|bill of materials|bom|production line)\b/gi,
  "Healthcare & Aged Care": /\b(hospital|patient|aged care|clinical|ndis)\b/gi,
  "Professional Services & Consulting": /\b(consultanc\w*|billable|timesheets?|engagements?)\b/gi,
  "Retail & Wholesale": /\b(retail\w*|stores|wholesale\w*|skus?|point of sale)\b/gi,
  "Aerospace & Defence": /\b(defence|aerospace|itar)\b/gi,
  "Oil & Gas": /\b(oil|gas|upstream|downstream|wellhead|drilling)\b/gi,
  "Mining & Resources": /\b(mine|mining|tenement|ore|haul)\b/gi,
};

export type Guess = { value: string; why: string };

function allText(workbooks: Workbook[]) {
  return workbooks
    .flatMap((w) => w.sheets.flatMap((s) => s.rows.flatMap((r) => r)))
    .join(" ")
    .slice(0, 400_000);
}

function best(text: string, table: Record<string, RegExp>, min: number): Guess | null {
  let top: { value: string; n: number; word: string } | null = null;
  for (const [value, re] of Object.entries(table)) {
    const hits = text.match(re) ?? [];
    if (hits.length >= min && (!top || hits.length > top.n))
      top = { value, n: hits.length, word: hits[0]! };
  }
  return top
    ? {
        value: top.value,
        why: `“${top.word}” appears ${top.n} time${top.n === 1 ? "" : "s"} in your notes`,
      }
    : null;
}

export function guessFromNotes(workbooks: Workbook[]): {
  vendor: Guess | null;
  industry: Guess | null;
} {
  const text = allText(workbooks);
  const industry = best(text, industryWords, 3);
  return {
    vendor: best(text, vendorWords, 2),
    industry: industry && allIndustries.includes(industry.value as never) ? industry : null,
  };
}
