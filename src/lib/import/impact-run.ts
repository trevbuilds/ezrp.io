/**
 * Whether an impact assessment is running, on its own so the pinned Stop bar
 * can show it without loading the rest. Held here and not on the project, so a
 * reload can't leave it stuck.
 */
import { useSyncExternalStore } from "react";

export type ImpactRun = {
  working: boolean;
  startedAt?: string;
  /** What it is doing and to what, in plain words. */
  text: string;
  /** Keys of what is being assessed or waiting its turn. */
  keys: string[];
  /** Keys that didn't work, with why. Cleared when tried again. */
  problems: Record<string, string>;
};
export const IDLE: ImpactRun = { working: false, text: "", keys: [], problems: {} };

let run: ImpactRun = IDLE;
const listeners = new Set<() => void>();
export function setRun(next: ImpactRun) {
  run = next;
  listeners.forEach((l) => l());
}
export const impactRun = () => run;
export const useImpactRun = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    impactRun,
    () => IDLE,
  );
