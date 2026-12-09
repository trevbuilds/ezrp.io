/**
 * Credit packs sold through Stripe Checkout. Prices are in Australian cents,
 * GST included. 13 credits is about one process end to end (map, scope, plan,
 * deliver, benefit). Credits never expire and are spent once the free week
 * runs out.
 */
export type PackId = "starter" | "team" | "programme";

export type Pack = {
  id: PackId;
  name: string;
  credits: number;
  /** Price in AUD cents, GST included. */
  amount: number;
  blurb: string;
};

export const CREDITS_PER_PROCESS = 13;

export const PACKS: readonly Pack[] = [
  {
    id: "starter",
    name: "Starter",
    credits: 50,
    amount: 1900,
    blurb: "About four processes end to end.",
  },
  {
    id: "team",
    name: "Team",
    credits: 150,
    amount: 4900,
    blurb: "About eleven processes: a full value stream.",
  },
  {
    id: "programme",
    name: "Programme",
    credits: 500,
    amount: 14900,
    blurb: "About 38 processes: a whole ERP programme.",
  },
];

export function packById(id: string): Pack | undefined {
  return PACKS.find((p) => p.id === id);
}

export function formatAud(cents: number): string {
  const dollars = cents / 100;
  return `A$${Number.isInteger(dollars) ? dollars : dollars.toFixed(2)}`;
}
