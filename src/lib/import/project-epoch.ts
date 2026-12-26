/**
 * Which project this tab is on, as a number that changes each time it lets one
 * go. AI work remembers the number it started with and writes nothing once it
 * has changed, so an answer for one project never lands in the next one opened
 * in the same tab. Kept on its own, with no imports, so anything can use it.
 */

let epoch = 0;
const listeners = new Set<() => void>();

export const projectEpoch = () => epoch;

/** Returns a check that stays true until this tab moves to another project. */
export function sameProject(): () => boolean {
  const started = epoch;
  return () => epoch === started;
}

/** Hear about the tab letting go of its project, to stop work and clear chats. */
export function onProjectReset(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Called by resetSession once the tab is empty. */
export function projectLetGo() {
  epoch++;
  for (const l of listeners) l();
}
