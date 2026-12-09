/**
 * A signed-in person's own settings: defaults for new projects, and asking to
 * delete the account. Stored on the auth user's metadata, which only they can
 * change, so no table is needed.
 *
 * Deleting is soft first: the account and its projects are hidden straight
 * away and can be restored for RETENTION_DAYS. After that the daily purge job
 * (/api/purge) removes them for good.
 */

import { supabase } from "@/integrations/supabase/client";
import { refreshAuth } from "@/lib/auth";
import { startNewProject } from "@/lib/saved-projects";

/** How long deleted projects and accounts can be restored before they are purged. */
export const RETENTION_DAYS = 30;

export type Prefs = {
  role: string;
  organisation: string;
  industry: string;
  /**
   * Opt-in default for new projects: help the Library learn from anonymised
   * lessons. Off until the person ticks it — never scrape user work without
   * consent. Per-project override lives on the session (`shareLessons`).
   */
  shareLessons: boolean;
  /** Preferred Claude model: Auto, or a brand (Zippy / Keen / Forge). */
  aiModel: "auto" | "claude-haiku-5-5" | "claude-sonnet-5-5" | "claude-opus-5-5";
};

export const DEFAULT_PREFS: Prefs = {
  role: "",
  organisation: "",
  industry: "",
  shareLessons: false,
  aiModel: "auto",
};

let cache: Prefs | null = null;

export async function getPrefs(): Promise<Prefs> {
  if (cache) return cache;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const raw = (user?.user_metadata?.["ezrp_prefs"] ?? {}) as Partial<Prefs>;
  cache = { ...DEFAULT_PREFS, ...raw };
  return cache;
}

export async function savePrefs(prefs: Prefs): Promise<void> {
  const { error } = await supabase.auth.updateUser({ data: { ezrp_prefs: prefs } });
  if (error) throw error;
  cache = prefs;
}

/** Forget cached settings, e.g. when someone else signs in. */
export const clearPrefs = () => {
  cache = null;
};

/** The day something deleted at `iso` is purged for good. */
export function purgeDate(iso: string): Date {
  return new Date(new Date(iso).getTime() + RETENTION_DAYS * 24 * 60 * 60 * 1000);
}

export const formatDay = (d: Date) =>
  d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });

export async function requestAccountDeletion(): Promise<void> {
  const { error } = await supabase.auth.updateUser({
    data: { ezrp_deletion_requested_at: new Date().toISOString() },
  });
  if (error) throw error;
  // Hidden straight away: this tab lets the open project go too.
  startNewProject();
  await refreshAuth();
}

export async function cancelAccountDeletion(): Promise<void> {
  const { error } = await supabase.auth.updateUser({
    data: { ezrp_deletion_requested_at: null },
  });
  if (error) throw error;
  await refreshAuth();
}

/** How the person signs in, for display. */
export async function signInMethods(): Promise<string[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const names: Record<string, string> = {
    email: "Email and password",
    google: "Google",
    azure: "Microsoft",
  };
  const providers = (user?.app_metadata?.["providers"] as string[] | undefined) ?? [
    String(user?.app_metadata?.["provider"] ?? "email"),
  ];
  return providers.map((p) => names[p] ?? p.charAt(0).toUpperCase() + p.slice(1));
}

export type Usage = {
  signedIn: boolean;
  plan: string;
  week: { used: number; limit: number | null; resetsAt: string | null };
  hour: { used: number; limit: number; resetsAt: string | null };
};

/** This week's and this hour's use of AI credits, from the server's own count. */
export async function fetchUsage(): Promise<Usage | null> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const res = await fetch("/api/usage", {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) return null;
  return (await res.json()) as Usage;
}
