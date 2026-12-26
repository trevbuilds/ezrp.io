/**
 * Scroll a programme search target into view and flash a quiet ring.
 * Elements opt in with `data-search-id="<kind>:<id>"`.
 */

const FLASH = "ezrp-search-flash";

export function focusSearchTarget(id: string, tries = 24) {
  if (typeof document === "undefined" || !id) return;
  const el = document.querySelector<HTMLElement>(`[data-search-id="${CSS.escape(id)}"]`);
  if (!el) {
    if (tries <= 0) return;
    window.setTimeout(() => focusSearchTarget(id, tries - 1), 50);
    return;
  }
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.classList.remove(FLASH);
  // Restart the animation if the same target is focused again.
  void el.offsetWidth;
  el.classList.add(FLASH);
  window.setTimeout(() => el.classList.remove(FLASH), 1600);
}
