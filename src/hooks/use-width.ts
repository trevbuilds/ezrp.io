import { useCallback, useRef, useState } from "react";

/** A ref callback and the element's current content width, kept up to date as it resizes. */
export function useWidth<T extends HTMLElement>(): [(el: T | null) => void, number] {
  const [width, setWidth] = useState(0);
  const obs = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: T | null) => {
    obs.current?.disconnect();
    obs.current = null;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => {
      const w = Math.floor(e?.contentRect.width ?? 0);
      setWidth((cur) => (Math.abs(cur - w) > 8 ? w : cur));
    });
    ro.observe(el);
    obs.current = ro;
  }, []);
  return [ref, width];
}
