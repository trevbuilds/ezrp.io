import { useEffect, useSyncExternalStore } from "react";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

/**
 * A reader's own shelf: guides they saved and private notes on each guide.
 * Kept in this browser only (no account needed). Notes are never sent anywhere.
 */

const SAVED = "ezrp-saved-guides-v1";
const NOTES = "ezrp-guide-notes-v1";

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the change just isn't kept.
  }
  cache.delete(key);
  emit();
}

// useSyncExternalStore needs the same reference until something changes.
const cache = new Map<string, unknown>();
function cached<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  if (!cache.has(key)) cache.set(key, read(key, fallback));
  return cache.get(key) as T;
}

const EMPTY_SAVED: string[] = [];
const EMPTY_NOTES: Record<string, string> = {};

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === SAVED || e.key === NOTES) {
      cache.delete(e.key);
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useSavedGuides(): string[] {
  return useSyncExternalStore(
    subscribe,
    () => cached(SAVED, EMPTY_SAVED),
    () => EMPTY_SAVED,
  );
}

export function toggleSavedGuide(slug: string) {
  const cur = read<string[]>(SAVED, []);
  write(SAVED, cur.includes(slug) ? cur.filter((s) => s !== slug) : [slug, ...cur]);
}

export function useGuideNote(slug: string): string {
  const all = useSyncExternalStore(
    subscribe,
    () => cached(NOTES, EMPTY_NOTES),
    () => EMPTY_NOTES,
  );
  return all[slug] ?? "";
}

export function setGuideNote(slug: string, text: string) {
  const cur = { ...read<Record<string, string>>(NOTES, {}) };
  if (text.trim()) cur[slug] = text;
  else delete cur[slug];
  write(NOTES, cur);
}

export function useNotedGuides(): string[] {
  const all = useSyncExternalStore(
    subscribe,
    () => cached(NOTES, EMPTY_NOTES),
    () => EMPTY_NOTES,
  );
  return Object.keys(all);
}

// ------------------------------------------------ saved guides follow the account

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const table = () => (supabase as any).from("saved_guides");

let remote: { userId: string; slugs: string[] } | null = null;
const EMPTY: string[] = [];
function setRemote(next: typeof remote) {
  remote = next;
  emit();
}

/**
 * Saved guides: in this browser when signed out, on the account when signed
 * in (guides saved before signing in are carried across). If the account's
 * table isn't there yet the browser copy is used.
 */
export function useShelf(): { saved: string[]; toggle: (slug: string) => void } {
  const auth = useAuth();
  const userId = auth.status === "signed-in" ? auth.userId : null;
  const local = useSavedGuides();
  const mine = useSyncExternalStore(
    subscribe,
    () => remote,
    () => null,
  );

  useEffect(() => {
    if (!userId) {
      if (remote) setRemote(null);
      return;
    }
    if (remote?.userId === userId) return;
    let live = true;
    void (async () => {
      const { data, error } = await table().select("slug").eq("user_id", userId);
      if (!live || error) return;
      const have = new Set<string>((data ?? []).map((r: { slug: string }) => r.slug));
      const carry = read<string[]>(SAVED, []).filter((s) => !have.has(s));
      if (carry.length) {
        await table().insert(carry.map((slug) => ({ user_id: userId, slug })));
        carry.forEach((s) => have.add(s));
      }
      if (live) setRemote({ userId, slugs: [...have] });
    })();
    return () => {
      live = false;
    };
  }, [userId]);

  const onAccount = !!userId && mine?.userId === userId;
  const saved = onAccount ? mine!.slugs : userId ? EMPTY : local;
  const toggle = (slug: string) => {
    if (!onAccount || !userId) return toggleSavedGuide(slug);
    const has = mine!.slugs.includes(slug);
    setRemote({ userId, slugs: has ? mine!.slugs.filter((s) => s !== slug) : [slug, ...mine!.slugs] });
    void (has
      ? table().delete().eq("user_id", userId).eq("slug", slug)
      : table().insert({ user_id: userId, slug })
    ).then(({ error }: { error: unknown }) => {
      if (error) setRemote({ userId, slugs: mine!.slugs });
    });
  };
  return { saved: userId && !onAccount ? local : saved, toggle };
}
