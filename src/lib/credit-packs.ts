/**
 * Credit packs sold through Stripe Checkout. Prices are in Australian cents,
 * GST included. 13 credits is about one process end to end (map, scope, plan,
 * deliver, benefit). Credits never expire and are spent once the free week
 * runs out. We sell processes; credits are how they are counted.
 */
export type PackId = "starter" | "project" | "programme";

export type Pack = {
  id: PackId;
  name: string;
  credits: number;
  /** Price in AUD cents, GST included. */
  amount: number;
  /** Roughly how many processes end to end the pack covers: what we sell. */
  processes: number;
  blurb: string;
};

export const CREDITS_PER_PROCESS = 13;

export const PACKS: readonly Pack[] = [
  {
    id: "starter",
    name: "Starter",
    credits: 60,
    amount: 2900,
    processes: 4,
    blurb: "A small project.",
  },
  {
    id: "project",
    name: "Project",
    credits: 250,
    amount: 9900,
    processes: 19,
    blurb: "A whole value stream.",
  },
  {
    id: "programme",
    name: "Programme",
    credits: 900,
    amount: 29900,
    processes: 69,
    blurb: "A whole ERP programme.",
  },
];

export function packById(id: string): Pack | undefined {
  return PACKS.find((p) => p.id === id);
}

export function formatAud(cents: number): string {
  const dollars = cents / 100;
  return `A$${Number.isInteger(dollars) ? dollars : dollars.toFixed(2)}`;
}
