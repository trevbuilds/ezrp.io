import { useSyncExternalStore } from "react";

import type { Outline, PartialMap } from "./process-map";
import type { PickedSheet, Workbook } from "./workbook";

/**
 * The mapping session, kept in memory only so it survives moving between the
 * homepage and /map but never touches storage: a client's notes stay in this
 * tab and are gone when it closes.
 */

export type Intake = {
  role: string;
  organisation: string;
  industry: string;
  size: string;
  vendor: string;
  golive: string;
  /** Optional extra answers, keyed by the question as the model should read it. */
  more: Record<string, string>;
};

export type MapRun = {
  id: string;
  name: string;
  covers: string;
  status: "queued" | "drawing" | "done" | "error";
  map: PartialMap;
  error?: string;
};

export type Session = {
  workbooks: Workbook[];
  /** "file::sheet" keys left out by the person. */
  excluded: string[];
  intake: Intake;
  outline: Outline | null;
  outlineStatus: "idle" | "reading" | "done" | "error";
  outlineError?: string | undefined;
  chosen: string[];
  runs: MapRun[];
  startedAt: string | null;
};

export const emptyIntake: Intake = {
  role: "",
  organisation: "",
  industry: "",
  size: "",
  vendor: "",
  golive: "",
  more: {},
};

const initial: Session = {
  workbooks: [],
  excluded: [],
  intake: emptyIntake,
  outline: null,
  outlineStatus: "idle",
  chosen: [],
  runs: [],
  startedAt: null,
};

let state: Session = initial;
const listeners = new Set<() => void>();

export function getSession(): Session {
  return state;
}

export function setSession(update: Partial<Session> | ((s: Session) => Partial<Session>)) {
  const patch = typeof update === "function" ? update(state) : update;
  state = { ...state, ...patch };
  for (const l of listeners) l();
}

export function resetSession() {
  state = initial;
  for (const l of listeners) l();
}

export function updateRun(id: string, patch: Partial<MapRun>) {
  setSession((s) => ({ runs: s.runs.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useSession(): Session {
  return useSyncExternalStore(subscribe, getSession, () => initial);
}

export const sheetKey = (file: string, sheet: string) => `${file}::${sheet}`;

export function pickedSheets(s: Session): PickedSheet[] {
  const out: PickedSheet[] = [];
  for (const wb of s.workbooks)
    for (const sheet of wb.sheets)
      if (sheet.rows.length && !s.excluded.includes(sheetKey(wb.fileName, sheet.name)))
        out.push({ file: wb.fileName, sheet });
  return out;
}
