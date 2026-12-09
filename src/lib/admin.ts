import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";

/** Whether the signed-in person may open /admin (server allowlist). */
export function useIsAdmin(): boolean {
  const auth = useAuth();
  const signedIn = auth.status === "signed-in";
  const [yes, setYes] = useState(false);
  useEffect(() => {
    if (!signedIn) {
      setYes(false);
      return;
    }
    let live = true;
    import("./admin.functions")
      .then(({ amAdmin }) => amAdmin())
      .then((r) => live && setYes(r.admin))
      .catch(() => live && setYes(false));
    return () => {
      live = false;
    };
  }, [signedIn]);
  return yes;
}

export function formatAdminWhen(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-AU", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

/**
 * Default USD→AUD when ADMIN_USD_TO_AUD is unset. Claude list prices are USD;
 * every admin money surface shows A$ only.
 */
export const DEFAULT_USD_TO_AUD = 1.55;

export function resolveUsdToAud(rate?: number | null): number {
  if (rate != null && Number.isFinite(rate) && rate > 0) return rate;
  return DEFAULT_USD_TO_AUD;
}

/** Compact A$ for admin tables (en-AU grouping). Input is USD cost. */
export function formatAdminAud(
  usd: number | null | undefined,
  usdToAud?: number | null,
): string {
  if (usd == null || !Number.isFinite(usd)) return "—";
  const aud = usd * resolveUsdToAud(usdToAud);
  const abs = Math.abs(aud);
  const digits = abs === 0 ? 2 : abs < 0.01 ? 4 : abs < 1 ? 3 : 2;
  return `A$${aud.toLocaleString("en-AU", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
}

/** @deprecated Prefer formatAdminAud — admin UI is AUD-only. */
export function formatAdminUsd(usd: number | null | undefined): string {
  return formatAdminAud(usd, DEFAULT_USD_TO_AUD);
}

/** Admin money: always A$, converting from USD with the configured rate. */
export function formatAdminMoney(
  usd: number | null | undefined,
  usdToAud?: number | null,
): string {
  return formatAdminAud(usd, usdToAud);
}

export function formatAdminTokens(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return n.toLocaleString("en-AU");
}
