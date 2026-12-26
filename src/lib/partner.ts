/**
 * Partner mode: a consultant working on a client's project, whose files should
 * carry their own firm's name and not this site's. It is a setting on the
 * person's profile (Prefs.partner), not a plan and not a permission.
 *
 * This module only holds the answer, so the file writers can ask for it
 * without importing auth. src/lib/auth.ts sets it whenever it learns who is
 * signed in, and clears it on sign-out.
 */
import { useSyncExternalStore } from "react";

import { BRAND, LOCKUP_PNG_BASE64 } from "@/lib/brand-assets";

export type Partner = {
  /** The firm's name as it should appear on files. Empty: no name is shown. */
  firm: string;
};

export const MAX_FIRM = 80;

let current: Partner | null = null;
const listeners = new Set<() => void>();

/** Reads the setting out of a user's saved preferences. */
export function partnerFrom(prefs: unknown): Partner | null {
  if (!prefs || typeof prefs !== "object") return null;
  const { partner, partnerFirm } = prefs as { partner?: unknown; partnerFirm?: unknown };
  if (partner !== true) return null;
  return { firm: typeof partnerFirm === "string" ? partnerFirm.trim().slice(0, MAX_FIRM) : "" };
}

export function setPartner(next: Partner | null) {
  if (current?.firm === next?.firm && !current === !next) return;
  current = next;
  listeners.forEach((l) => l());
}

export const getPartner = () => current;

/** The signed-in person's partner setting, or null for everyone else. */
export function usePartner(): Partner | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getPartner,
    () => null,
  );
}

/** A 1 x 1 transparent PNG, so a partner's file does not carry the logo even unseen. */
const BLANK_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGBgAAAABQABpfZFQAAAAABJRU5ErkJggg==";

export type ExportMark = {
  /** Show the ezrp logo and name. */
  branded: boolean;
  /** Who made it, for the line under a title: "Made with ezrp.io (…)" or "Prepared by Firm". May be empty. */
  madeBy: string;
  /** The same line with a link, for Markdown. */
  madeByMd: string;
  /** For page footers and file properties. May be empty. */
  short: string;
  /** The picture file that goes where the logo would. */
  logoPng: string;
};

/** What a file made right now should say about who made it. */
export function exportMark(): ExportMark {
  if (!current)
    return {
      branded: true,
      madeBy: `Made with ${BRAND.site} (${BRAND.name})`,
      madeByMd: `Made with [${BRAND.site}](https://${BRAND.site}) (${BRAND.name})`,
      short: BRAND.site,
      logoPng: LOCKUP_PNG_BASE64,
    };
  const by = current.firm ? `Prepared by ${current.firm}` : "";
  return {
    branded: false,
    madeBy: by,
    madeByMd: by,
    short: current.firm,
    logoPng: BLANK_PNG_BASE64,
  };
}

/** Joins the parts that are there: "Project · Prepared by Firm · 27 December 2026". */
export const joined = (parts: (string | false | null | undefined)[], by = " · ") =>
  parts.filter(Boolean).join(by);
