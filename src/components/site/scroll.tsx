import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";

/**
 * Scroll-led motion for the public pages: scenes that hold the screen while
 * the page scrolls through them, and pieces that drift at their own pace.
 * Everything here writes a CSS variable straight onto the element once a
 * frame, so scrolling never re-renders React. People who ask for reduced
 * motion get the plain page.
 */

const still = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Run `read` once a frame while the page scrolls or resizes, and once at the start. */
function onScroll(read: () => void) {
  let frame = 0;
  const ask = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      read();
    });
  };
  read();
  window.addEventListener("scroll", ask, { passive: true });
  window.addEventListener("resize", ask);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", ask);
    window.removeEventListener("resize", ask);
  };
}

/** How far the page has scrolled through a tall element: 0 as its top meets the top of the screen, 1 as its bottom meets the bottom. */
export function progressOf(el: HTMLElement) {
  const box = el.getBoundingClientRect();
  const run = box.height - window.innerHeight;
  if (run <= 0) return 0;
  return Math.min(1, Math.max(0, -box.top / run));
}

/**
 * Follow the scroll through a tall element. `--p` on the element runs 0 to 1,
 * and `on` hears the same number when something in React has to change with it.
 */
export function useTrack(
  ref: RefObject<HTMLElement | null>,
  on?: (p: number) => void,
  live = true,
) {
  const heard = useRef(on);
  heard.current = on;
  useEffect(() => {
    const el = ref.current;
    if (!el || !live) return;
    return onScroll(() => {
      const p = progressOf(el);
      el.style.setProperty("--p", p.toFixed(4));
      heard.current?.(p);
    });
  }, [ref, live]);
}

/** True where a scene may hold the screen: a wide, tall window with motion allowed. */
export function usePinned() {
  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1024px) and (min-height: 700px)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => setPinned(wide.matches && !calm.matches);
    set();
    wide.addEventListener("change", set);
    calm.addEventListener("change", set);
    return () => {
      wide.removeEventListener("change", set);
      calm.removeEventListener("change", set);
    };
  }, []);
  return pinned;
}

/**
 * Let an element move a little slower or faster than the page, so layers part
 * as you scroll. `speed` is the share of the scroll it adds: 0.1 lags a tenth
 * behind, -0.1 runs a tenth ahead. It rests exactly in place at mid-screen.
 * `wide` keeps it to screens where pieces sit side by side.
 */
export function useDrift(ref: RefObject<HTMLElement | null>, speed: number, wide = false) {
  useEffect(() => {
    const el = ref.current;
    if (!el || still()) return;
    const room = window.matchMedia("(min-width: 1024px)");
    return onScroll(() => {
      if (wide && !room.matches) {
        el.style.removeProperty("--drift");
        return;
      }
      // Measure where it would sit without its own shift, or the shift feeds itself.
      const shift = parseFloat(el.style.getPropertyValue("--drift")) || 0;
      const box = el.getBoundingClientRect();
      const mid = box.top - shift + box.height / 2 - window.innerHeight / 2;
      if (Math.abs(mid) > window.innerHeight * 1.5) return;
      el.style.setProperty("--drift", `${(mid * speed).toFixed(1)}px`);
    });
  }, [ref, speed, wide]);
}

export function Drift({
  speed,
  wide = false,
  className = "",
  children,
}: {
  speed: number;
  wide?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDrift(ref, speed, wide);
  return (
    <div ref={ref} className={`drift ${className}`}>
      {children}
    </div>
  );
}

/**
 * A statement on a panel of its own that holds the screen and lights up word by word as the page
 * scrolls through it. Read aloud it is one plain sentence.
 */
export function Lit({
  id,
  backdrop,
  children,
}: {
  id: string;
  /** Something to move behind the words, so the panel is never a bare block. */
  backdrop?: ReactNode;
  children: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useTrack(ref);
  const words = children.split(" ");
  return (
    <section aria-labelledby={id} className="-mx-3 md:-mx-7">
      <div ref={ref} className="lit-track">
        <div className="lit-hold">
          <div className="lit-panel relative isolate grid w-full place-items-center overflow-hidden rounded-[24px] bg-[var(--hue-navy)] px-6 text-white md:rounded-[32px] md:px-14">
            {backdrop}
            <h2
              id={id}
              aria-label={children}
              className="lit mx-auto max-w-[980px] text-balance text-center text-[34px] font-semibold leading-[1.12] tracking-[-0.035em] sm:text-[48px] lg:text-[64px]"
              style={{ "--n": words.length } as React.CSSProperties}
            >
              {words.map((word, i) => (
                <span key={i} aria-hidden style={{ "--i": i } as React.CSSProperties}>
                  {word}{" "}
                </span>
              ))}
            </h2>
          </div>
        </div>
      </div>
    </section>
  );
}
