/**
 * Keep "last seen" roughly current without writing on every click.
 *
 * While someone is signed in, the open tab calls touch_presence() at most
 * every five minutes (and again when the tab becomes visible). The database
 * function sets last_seen_at itself, so the browser cannot pick the time.
 * The admin portal treats a last_seen_at within 15 minutes as active.
 *
 * If the migration has not been applied yet, the call fails and is ignored.
 * Mapping and saving keep working.
 */

import type { SupabaseClient } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";

/** Five minutes. The admin "active" window is 15, so this is precise enough. */
export const PRESENCE_GAP_MS = 5 * 60 * 1000;

const STORAGE = "ezrp-last-seen-ping";

export function startPresence(userId: string): () => void {
  let stopped = false;

  const ping = () => {
    if (stopped || typeof window === "undefined") return;
    const key = `${STORAGE}:${userId}`;
    let last = 0;
    try {
      last = Number(localStorage.getItem(key) || 0);
    } catch {
      last = 0;
    }
    if (Number.isFinite(last) && Date.now() - last < PRESENCE_GAP_MS) return;
    void (supabase as unknown as SupabaseClient).rpc("touch_presence").then(({ error }) => {
      if (error || stopped) return;
      try {
        localStorage.setItem(key, String(Date.now()));
      } catch {
        /* Private mode: the next interval tries again. One extra call is cheap. */
      }
    });
  };

  ping();
  const timer = setInterval(ping, PRESENCE_GAP_MS);
  const onVisible = () => {
    if (document.visibilityState === "visible") ping();
  };
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    stopped = true;
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisible);
  };
}
