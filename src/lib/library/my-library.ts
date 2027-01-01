import { useSyncExternalStore } from "react";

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
