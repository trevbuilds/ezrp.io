import { useEffect, useState } from "react";

import { DEFAULT_USD_TO_AUD } from "@/lib/ai-model";
import { useAuth } from "@/lib/auth";

export { DEFAULT_USD_TO_AUD };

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

function resolveUsdToAud(usdToAud?: number | null): number {
  if (usdToAud != null && usdToAud > 0 && Number.isFinite(usdToAud)) return usdToAud;
  return DEFAULT_USD_TO_AUD;
}

function formatAudAmount(aud: number): string {
  const abs = Math.abs(aud);
  const digits = abs === 0 ? 2 : abs < 0.01 ? 4 : abs < 1 ? 3 : 2;
  return `A$${aud.toLocaleString("en-AU", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
}

/** Compact USD for diagnostics (en-AU grouping, labelled US$). Prefer formatAdminMoney. */
export function formatAdminUsd(usd: number | null | undefined): string {
  if (usd == null || !Number.isFinite(usd)) return "—";
  const abs = Math.abs(usd);
  const digits = abs === 0 ? 2 : abs < 0.01 ? 4 : abs < 1 ? 3 : 2;
  return `US$${usd.toLocaleString("en-AU", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
}

/** Convert Claude USD spend to A$ for admin tables. */
export function formatAdminAud(
  usd: number | null | undefined,
  usdToAud?: number | null,
): string | null {
  if (usd == null || !Number.isFinite(usd)) return null;
  return formatAudAmount(usd * resolveUsdToAud(usdToAud));
}

/** Admin cost line: always A$ (USD × ADMIN_USD_TO_AUD or default). */
export function formatAdminMoney(
  usd: number | null | undefined,
  usdToAud?: number | null,
): string {
  return formatAdminAud(usd, usdToAud) ?? "—";
}

/** Rate-table cell: USD list price converted to A$ per million tokens (or per call). */
export function formatAdminRateAud(
  usd: number | null | undefined,
  usdToAud?: number | null,
  suffix = "",
): string {
  if (usd == null || !Number.isFinite(usd)) return "—";
  const aud = usd * resolveUsdToAud(usdToAud);
  const abs = Math.abs(aud);
  const digits = abs === 0 ? 2 : abs < 0.01 ? 4 : abs < 1 ? 3 : 2;
  return `A$${aud.toLocaleString("en-AU", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}${suffix}`;
}

export function formatAdminTokens(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return n.toLocaleString("en-AU");
}
