/**
 * Domain packs: content + demo-path bundles on the shared spine.
 *
 * The product is one map (bands, modules, streams, flows, templates). A pack
 * is the slice a visitor starts from — Finance by default, HCM or PPM when
 * the change is about people or capital. Packs do not invent routes; they
 * point at existing guides, flows and programmes.
 *
 * AU notes stay scoped to packs where they belong (payroll / STP / super on
 * HCM). Migrated wiki definitions remain null elsewhere — packs never fill
 * those in.
 */

import type { Band } from "./model";
import { bandByModule } from "./model";

export type DomainPackId = "finance" | "hcm" | "ppm";

export type DomainPack = {
  id: DomainPackId;
  /** Short label for the pack switch. */
  label: string;
  /** Full name for Framework / Map the change. */
  name: string;
  /** One line under the pack name. */
  blurb: string;
  /** Soft marketing line for home / explore. */
  promise: string;
  /** Primary bands this pack centres on. */
  bands: Band[];
  /** Primary module (pillar) slugs. */
  modules: string[];
  /** L1 value-stream slugs. */
  streams: string[];
  /** End-to-end flow slugs (guide slugs that own a Flow). */
  flows: string[];
  /** Programme / Build template slugs. */
  templates: string[];
  /** Demo walkthrough on explore / Framework. */
  demo: { slug: string; label: string };
  /** AU-aware notes shown near pack chrome — never blended into global copy. */
  auNotes?: string[];
};

export const DEFAULT_PACK: DomainPackId = "finance";

export const packs: DomainPack[] = [
  {
    id: "finance",
    label: "Finance",
    name: "Finance / ERP core",
    blurb:
      "Procure-to-pay, the ledger and the controls that keep cash honest — today's richest pack, not the only one.",
    promise: "Map a finance change before you absorb it.",
    bands: ["Finance"],
    modules: ["financial-accounting", "supply-chain-management"],
    streams: ["procure-to-pay", "order-to-cash", "record-to-report"],
    flows: ["procurement", "ap-automation"],
    templates: ["legacy-finance-core"],
    demo: { slug: "procurement", label: "Procure-to-Pay end to end" },
  },
  {
    id: "hcm",
    label: "HCM",
    name: "Human Capital Management",
    blurb:
      "Core HR, payroll and time — hire to retire and time to pay, with Australian award, super and STP obligations scoped where they belong.",
    promise: "Map a workforce change before pay day depends on it.",
    bands: ["People/HCM"],
    modules: ["human-capital-management"],
    streams: [
      "hire-to-retire",
      "time-to-pay",
      "performance-and-development",
      "benefits-and-compliance",
    ],
    flows: ["core-hr", "payroll", "time-and-attendance"],
    templates: ["core-hr-and-payroll", "multi-state-payroll"],
    demo: { slug: "payroll", label: "HR → Time → Payroll end to end" },
    auNotes: [
      "Single Touch Payroll, superannuation guarantee and award interpretation are Australian obligations on the payroll path — not configuration preferences. Locales names the state layer (payroll tax, long service leave, workers compensation) without embedding rates.",
    ],
  },
  {
    id: "ppm",
    label: "PPM",
    name: "Projects & Portfolio",
    blurb:
      "Idea to investment, plan to deliver, cost and capitalisation — where the capital programme meets the ledger.",
    promise: "Map a capital or project change before WIP becomes a surprise.",
    bands: ["Projects & Portfolio"],
    modules: ["project-management"],
    streams: [
      "idea-to-investment",
      "plan-to-deliver-project",
      "resource-to-utilisation",
      "bill-to-recognise",
    ],
    flows: ["project-management"],
    templates: ["capital-programme-ppm"],
    demo: {
      slug: "project-management",
      label: "Idea → Deliver → Cost → Capitalise",
    },
  },
];

export const packById = new Map(packs.map((pack) => [pack.id, pack]));

export function isDomainPackId(value: string | undefined | null): value is DomainPackId {
  return value === "finance" || value === "hcm" || value === "ppm";
}

export function resolvePack(id: string | undefined | null): DomainPack {
  if (isDomainPackId(id)) return packById.get(id) ?? packs[0]!;
  return packById.get(DEFAULT_PACK) ?? packs[0]!;
}

/** Modules that belong to a pack's primary pillars (and their children stay reachable via guides). */
export function moduleSetFor(pack: DomainPack): Set<string> {
  return new Set(pack.modules);
}

export function streamSetFor(pack: DomainPack): Set<string> {
  return new Set(pack.streams);
}

/** Whether a module slug is in the pack's primary modules. */
export function moduleInPack(pack: DomainPack, moduleSlug: string): boolean {
  return pack.modules.includes(moduleSlug);
}

/** Band for a module, if the model knows it. */
export function bandForModule(moduleSlug: string): Band | undefined {
  return bandByModule[moduleSlug];
}
