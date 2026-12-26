/**
 * Selected domain pack (Finance default, HCM or PPM).
 *
 * Mirrors the scope basket: localStorage so the choice survives a trip through
 * guides and nav, with an optional URL `?pack=` that wins when present.
 */

import { useEffect, useSyncExternalStore } from "react";

import {
  DEFAULT_PACK,
  isDomainPackId,
  resolvePack,
  type DomainPack,
  type DomainPackId,
} from "@/content/packs";

const KEY = "ezrp-domain-pack";

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function readItem(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function readStored(): DomainPackId {
  const raw = readItem();
  return isDomainPackId(raw) ? raw : DEFAULT_PACK;
}

export function getStoredPack(): DomainPackId {
  return readStored();
}

export function setStoredPack(id: DomainPackId) {
  try {
    if (id === DEFAULT_PACK) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, id);
  } catch {
    /* storage blocked */
  }
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The pack id currently stored (Finance when unset). */
export function useDomainPackId(): DomainPackId {
  return useSyncExternalStore(subscribe, readStored, () => DEFAULT_PACK);
}

/** The full pack record for the stored selection. */
export function useDomainPack(): DomainPack {
  return resolvePack(useDomainPackId());
}

/**
 * Keep URL `?pack=` and the stored pack in step.
 *
 * URL wins when it names a pack. An empty URL restores the stored pack through
 * `restore` on first mount only.
 */
export function useDomainPackSync(
  urlPack: string | undefined,
  restore: (pack: DomainPackId) => void,
) {
  useEffect(() => {
    if (isDomainPackId(urlPack)) {
      setStoredPack(urlPack);
      return;
    }
    const stored = readStored();
    if (stored !== DEFAULT_PACK) restore(stored);
    // `restore` is a navigation closure and is deliberately not a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlPack]);
}
