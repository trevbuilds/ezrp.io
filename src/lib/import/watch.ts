/**
 * Watched places: a OneDrive or SharePoint folder, or a Confluence space, where
 * new material for this project lands.
 *
 * A check is a listing: names, dates and tags compared with what was seen last
 * time. It never opens a file and never calls the AI. It runs when someone
 * presses Check now, and once when the project is opened (see WatchOnOpen).
 * Nothing runs while the project is closed.
 */
import { useSyncExternalStore } from "react";

import { MAX_FILE_BYTES, readable, sizeLimit } from "@/lib/connect/microsoft-map";
import type { Listed, Listing } from "@/lib/connect/watch-map";

import { listed, logActivity, whoNow } from "./activity";
import type { Assessment } from "./impact";
import { onProjectReset, sameProject } from "./project-epoch";
import { getSession, setSession, type Session } from "./session";

export type WatchedPlace = {
  id: string;
  connectionId: string;
  /** What people call it: the folder's or space's name. */
  label: string;
  /** Where it is, for showing. */
  path?: string;
  url?: string;
  addedAt: string;
  addedBy: string;
  lastCheckedAt: string;
  lastError?: string;
  /** Assess what a check finds without being asked. Off until someone turns it on. */
  autoAssess: boolean;
  /** The last check couldn't list everything there. */
  more?: boolean;
  /** Taken off the list, and kept so it can be put back. */
  removedAt?: string;
} & (
  | { provider: "microsoft"; kind: "folder"; ref: { driveId: string; itemId: string } }
  | { provider: "confluence"; kind: "space"; ref: { spaceId: string } }
);
export type Provider = WatchedPlace["provider"];

/**
 * there: it was in the place before we started watching. unreadable: `reason`
 * says why. A changed item that has an `assessmentId` changed after it was assessed.
 */
export type ItemState = "there" | "new" | "changed" | "assessed" | "skipped" | "unreadable";

export type WatchedItem = Listed & {
  placeId: string;
  state: ItemState;
  /** When a check first saw it, or last saw it change (ISO). */
  foundAt: string;
  reason?: string;
  /** Its newest assessment. */
  assessmentId?: string;
  /** What it was before it was skipped, so skipping can be undone. */
  before?: ItemState;
  /** No longer in the place when last checked. */
  gone?: boolean;
};

export type WatchState = {
  places: WatchedPlace[];
  /** Everything seen in every place. This is the record a check compares with. */
  items: WatchedItem[];
  /** Newest first. */
  assessments: Assessment[];
};

const EMPTY: WatchState = { places: [], items: [], assessments: [] };
export const watchOf = (s: Pick<Session, "watch">): WatchState => s.watch ?? EMPTY;
export const updateWatch = (fn: (w: WatchState) => Partial<WatchState>) =>
  setSession((s) => {
    const w = watchOf(s);
    return { watch: { ...w, ...fn(w) } };
  });

export const activePlaces = (s: Pick<Session, "watch">) =>
  watchOf(s).places.filter((p) => !p.removedAt);
export const itemKey = (i: Pick<WatchedItem, "placeId" | "id">) => `${i.placeId}|${i.id}`;
export const findItem = (s: Pick<Session, "watch">, key: string) =>
  watchOf(s).items.find((i) => itemKey(i) === key);
export const isWaiting = (i: WatchedItem) =>
  !i.gone && (i.state === "new" || i.state === "changed");

export const updateItem = (key: string, patch: Partial<WatchedItem>) =>
  updateWatch((w) => ({
    items: w.items.map((i) => (itemKey(i) === key ? { ...i, ...patch } : i)),
  }));

// ---------------------------------------------------------------- comparing

export type Seen = Pick<Listed, "id" | "version" | "modified">;
export type Compared = { fresh: Listed[]; changed: Listed[]; unchanged: Listed[]; gone: string[] };

/**
 * What a listing holds against what was seen before. Changed means its version
 * tag or its date is different. `whole` is false when the listing was cut
 * short: something missing from it may still be there, so nothing is gone.
 */
export function compare(seen: Seen[], now: Listed[], whole = true): Compared {
  const before = new Map(seen.map((x) => [x.id, x]));
  const out: Compared = { fresh: [], changed: [], unchanged: [], gone: [] };
  for (const item of now) {
    const was = before.get(item.id);
    if (!was) out.fresh.push(item);
    else if (was.version !== item.version || was.modified !== item.modified) out.changed.push(item);
    else out.unchanged.push(item);
  }
  if (whole) {
    const here = new Set(now.map((x) => x.id));
    out.gone = seen.filter((x) => !here.has(x.id)).map((x) => x.id);
  }
  return out;
}

const MEDIA = /\.(mp4|m4a|mp3|wav|webm)$/i;
export const NEEDS_TRANSCRIPT =
  "Recording: needs a transcript. Put the transcript file (.vtt, .docx or .txt) in the same folder.";
const mb = (bytes: number) => Math.round(bytes / 1024 / 1024);

/** Why this can't be read, or null when it can. */
export function whyUnreadable(provider: Provider, f: Pick<Listed, "name" | "size">): string | null {
  if (provider === "confluence") return null;
  if (MEDIA.test(f.name)) return NEEDS_TRANSCRIPT;
  if (!readable(f.name)) return "We can't read this kind of file.";
  const limit = sizeLimit(f.name);
  return f.size > limit
    ? `Too large to read. The limit is ${mb(limit)} MB${limit < MAX_FILE_BYTES ? " for a PDF" : ""}.`
    : null;
}

/** The place's record after one listing, and which items the check found. */
export function applyListing(
  place: WatchedPlace,
  items: WatchedItem[],
  listing: Listing,
  at: string,
  first = false,
): { items: WatchedItem[]; found: string[] } {
  const mine = items.filter((i) => i.placeId === place.id);
  const c = compare(mine, listing.items, !listing.more);
  const was = new Map(mine.map((i) => [i.id, i]));
  const found: string[] = [];
  const next = new Map(was);
  for (const id of c.gone) next.set(id, { ...was.get(id)!, gone: true });
  for (const f of c.unchanged) {
    const { gone: _g, folder: _f, ...rest } = was.get(f.id)!;
    next.set(f.id, { ...rest, ...f });
  }
  const arrive = (f: Listed, state: "new" | "changed", old?: WatchedItem) => {
    const reason = whyUnreadable(place.provider, f);
    const item: WatchedItem = {
      ...f,
      placeId: place.id,
      foundAt: at,
      state: reason ? "unreadable" : state,
      ...(reason ? { reason } : {}),
      ...(old?.assessmentId ? { assessmentId: old.assessmentId } : {}),
    };
    next.set(f.id, item);
    found.push(itemKey(item));
  };
  for (const f of c.fresh)
    // When the last listing was cut short, something older can come into view later. It isn't new.
    if (first || (place.more && f.modified && f.modified < place.addedAt))
      next.set(f.id, { ...f, placeId: place.id, foundAt: at, state: "there" });
    else arrive(f, "new");
  for (const f of c.changed) {
    const old = was.get(f.id)!;
    // Never looked at, so it is still simply new.
    arrive(f, old.state === "new" ? "new" : "changed", old);
  }
  return {
    items: [...items.filter((i) => i.placeId !== place.id), ...next.values()],
    found,
  };
}

// ---------------------------------------------------------------- places

export type NewPlace = Pick<WatchedPlace, "connectionId" | "label" | "url"> &
  (
    | { provider: "microsoft"; kind: "folder"; ref: { driveId: string; itemId: string } }
    | { provider: "confluence"; kind: "space"; ref: { spaceId: string } }
  );
export type Lister = (p: NewPlace) => Promise<Listing>;

/** Loaded when needed, so a project that watches nothing never fetches it. */
const fromTool: Lister = async (p) => {
  const fns = await import("@/lib/connect/connect.functions");
  return p.provider === "microsoft"
    ? fns.checkMicrosoftPlace({ data: { connectionId: p.connectionId, ...p.ref } })
    : fns.checkConfluencePlace({ data: { connectionId: p.connectionId, ...p.ref } });
};

const sameSpot = (a: NewPlace, b: NewPlace) =>
  a.provider === b.provider &&
  a.connectionId === b.connectionId &&
  JSON.stringify(a.ref) === JSON.stringify(b.ref);

const NAME: Record<Provider, string> = {
  microsoft: "Microsoft 365 folder",
  confluence: "Confluence space",
};
export const placeKind = (p: Pick<WatchedPlace, "provider">) => NAME[p.provider];

/**
 * Starts watching. The first listing records what is already there, so only
 * what lands afterwards is new. Throws when the place can't be listed, and
 * then nothing is added.
 */
export async function addPlace(input: NewPlace, list: Lister = fromTool): Promise<WatchedPlace> {
  const here = sameProject();
  const old = watchOf(getSession()).places.find((p) => sameSpot(p, input));
  if (old && !old.removedAt) throw new Error(`${old.label} is already watched.`);
  if (old) {
    putPlaceBack(old.id);
    await checkPlaces([old.id], list);
    return watchOf(getSession()).places.find((p) => p.id === old.id) ?? old;
  }
  const listing = await list(input);
  if (!here()) throw new Error("Another project was opened, so nothing was added.");
  const at = new Date().toISOString();
  const place = {
    ...input,
    id: crypto.randomUUID(),
    ...(listing.path ? { path: listing.path } : {}),
    ...((listing.url ?? input.url) ? { url: listing.url ?? input.url } : {}),
    addedAt: at,
    addedBy: whoNow(),
    lastCheckedAt: at,
    autoAssess: false,
    ...(listing.more ? { more: true } : {}),
  } as WatchedPlace;
  updateWatch((w) => ({
    places: [...w.places, place],
    items: applyListing(place, w.items, listing, at, true).items,
  }));
  logActivity(
    "place-watched",
    "Connection",
    `Started watching the ${placeKind(place)} ${place.label}`,
    `${listing.items.length} item${listing.items.length === 1 ? "" : "s"} already there.`,
  );
  return place;
}

const patchPlace = (id: string, fn: (p: WatchedPlace) => WatchedPlace) =>
  updateWatch((w) => ({ places: w.places.map((p) => (p.id === id ? fn(p) : p)) }));
const placeById = (id: string) => watchOf(getSession()).places.find((p) => p.id === id);

/** Stops watching. The place, what was found there and its assessments are all kept. */
export function removePlace(id: string) {
  const p = placeById(id);
  if (!p || p.removedAt) return;
  patchPlace(id, (x) => ({ ...x, removedAt: new Date().toISOString() }));
  logActivity("place-removed", "Connection", `Stopped watching the ${placeKind(p)} ${p.label}`);
}

export function putPlaceBack(id: string) {
  const p = placeById(id);
  if (!p?.removedAt) return;
  patchPlace(id, ({ removedAt: _r, ...x }) => x as WatchedPlace);
  logActivity("place-restored", "Connection", `Watching the ${placeKind(p)} ${p.label} again`);
}

export function setAutoAssess(id: string, on: boolean) {
  const p = placeById(id);
  if (!p || p.autoAssess === on) return;
  patchPlace(id, (x) => ({ ...x, autoAssess: on }));
  logActivity(
    "place-changed",
    "Connection",
    `Turned automatic assessment ${on ? "on" : "off"} for the ${placeKind(p)} ${p.label}`,
  );
}

// ---------------------------------------------------------------- checking

/** Places being listed right now. Held here and not saved, so a reload can't leave one stuck. */
let checking: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();
const setChecking = (next: ReadonlySet<string>) => {
  checking = next;
  listeners.forEach((l) => l());
};
const NONE: ReadonlySet<string> = new Set();
export const useChecking = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => checking,
    () => NONE,
  );
onProjectReset(() => setChecking(NONE));

/** The most items one check assesses by itself. */
export const MAX_AUTO = 3;

/**
 * Lists each place once and records what changed. Never throws: a place that
 * can't be listed keeps its record and says why. Returns what was found.
 */
export async function checkPlaces(ids: string[], list: Lister = fromTool): Promise<string[]> {
  const here = sameProject();
  const places = activePlaces(getSession()).filter(
    (p) => ids.includes(p.id) && !checking.has(p.id),
  );
  if (!places.length) return [];
  setChecking(new Set([...checking, ...places.map((p) => p.id)]));
  const found: string[] = [];
  const auto: string[] = [];
  for (const place of places) {
    try {
      const listing = await list(place);
      if (!here()) return [];
      const at = new Date().toISOString();
      let mine: string[] = [];
      updateWatch((w) => {
        const now = w.places.find((p) => p.id === place.id);
        if (!now) return {};
        const next = applyListing(now, w.items, listing, at);
        mine = next.found;
        const { lastError: _e, more: _m, ...rest } = now;
        return {
          items: next.items,
          places: w.places.map((p) =>
            p.id === place.id
              ? ({
                  ...rest,
                  lastCheckedAt: at,
                  ...(listing.path ? { path: listing.path } : {}),
                  ...(listing.url ? { url: listing.url } : {}),
                  ...(listing.more ? { more: true } : {}),
                } as WatchedPlace)
              : p,
          ),
        };
      });
      found.push(...mine);
      const s = getSession();
      const landed = mine.flatMap((k) => findItem(s, k) ?? []);
      if (landed.length)
        logActivity(
          "place-checked",
          "Connection",
          `Found ${landed.length} new or changed item${landed.length === 1 ? "" : "s"} in ${place.label}: ${listed(landed.map((i) => i.name))}`,
        );
      if (placeById(place.id)?.autoAssess) auto.push(...landed.filter(isWaiting).map(itemKey));
    } catch (error) {
      if (!here()) return [];
      const text =
        error instanceof Error && error.message
          ? error.message
          : "It couldn't be checked. Try again in a minute.";
      // lastCheckedAt stays: it is when we last really saw what is there.
      patchPlace(place.id, (p) => ({ ...p, lastError: text }));
    } finally {
      if (here()) setChecking(new Set([...checking].filter((id) => id !== place.id)));
    }
  }
  if (auto.length) {
    // Loaded here, so it works from whichever page the project was opened on.
    const { assessItems } = await import("./impact");
    if (here()) void assessItems(auto.slice(0, MAX_AUTO));
  }
  return found;
}

const STALE_MS = 15 * 60_000;

/** The places last checked more than fifteen minutes ago. */
export const duePlaces = (s: Pick<Session, "watch">, now = Date.now()) =>
  activePlaces(s)
    .filter((p) => now - Date.parse(p.lastCheckedAt) > STALE_MS)
    .map((p) => p.id);

// ---------------------------------------------------------------- skipping

/** Sets an item aside. It comes back by itself only if it changes. */
export function skipItem(key: string) {
  const i = findItem(getSession(), key);
  if (!i || i.state === "skipped") return;
  updateItem(key, { state: "skipped", before: i.state });
  logActivity("item-skipped", "Connection", `Skipped ${i.name}`);
}

export function unskipItem(key: string) {
  const i = findItem(getSession(), key);
  if (i?.state !== "skipped") return;
  updateWatch((w) => ({
    items: w.items.map((x) => {
      if (itemKey(x) !== key) return x;
      const { before, ...rest } = x;
      return { ...rest, state: before ?? "new" };
    }),
  }));
  logActivity("item-restored", "Connection", `Brought back ${i.name}, which had been skipped`);
}
