import { useCallback, useEffect, useRef, useState } from "react";

/**
 * The clock behind the sample project: six scenes that play one after another.
 * Time moves in small steps rather than every frame, because the scenes only
 * need to know how far along they are; CSS does the smooth part.
 */

export const SCENES = [
  { key: "notes", label: "Notes", when: "Week 1", ms: 7600 },
  { key: "map", label: "Map", when: "Week 1", ms: 13800 },
  { key: "scope", label: "Scope", when: "Week 2", ms: 8600 },
  { key: "plan", label: "Plan", when: "Week 3", ms: 8200 },
  { key: "deliver", label: "Deliver", when: "Month 6", ms: 8800 },
  { key: "benefit", label: "Benefit", when: "Six months after go-live", ms: 8000 },
] as const;
export type SceneKey = (typeof SCENES)[number]["key"];

const TICK = 80;
/** Where the first scene starts, so the page never opens on an empty screen. */
const FIRST = 900;

const calm = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useFilm(start: number = 0) {
  const root = useRef<HTMLElement | null>(null);
  const [scene, setScene] = useState(start);
  const [t, setT] = useState(start === 0 ? FIRST : 0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  /** A scene picked by hand plays, then stays put until Play is pressed. */
  const [hold, setHold] = useState(false);
  const [seen, setSeen] = useState(false);
  const touched = useRef(false);

  // Starts by itself the first time it is properly on screen, and rests when it isn't.
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setSeen(!!e?.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!seen || touched.current) return;
    touched.current = true;
    if (calm()) setT(SCENES[start]!.ms);
    else setPlaying(true);
  }, [seen, start]);

  const running = playing && seen;
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      // A tab in the background catches up by at most a moment, not by minutes.
      const step = Math.min(now - last, 250);
      last = now;
      setT((cur) => cur + step);
    }, TICK);
    return () => clearInterval(id);
  }, [running]);

  const length = SCENES[scene]!.ms;
  useEffect(() => {
    if (!playing || t < length) return;
    if (hold) {
      setT(length);
      setPlaying(false);
    } else if (scene < SCENES.length - 1) {
      setScene(scene + 1);
      setT(0);
    } else {
      setT(length);
      setPlaying(false);
      setEnded(true);
    }
  }, [t, length, playing, hold, scene]);

  const pick = useCallback((i: number) => {
    touched.current = true;
    setScene(i);
    setEnded(false);
    if (calm()) {
      setT(SCENES[i]!.ms);
      setPlaying(false);
      return;
    }
    setT(0);
    setHold(true);
    setPlaying(true);
  }, []);

  const toggle = useCallback(() => {
    touched.current = true;
    if (playing) {
      setPlaying(false);
      return;
    }
    setHold(false);
    if (ended) {
      setEnded(false);
      setScene(0);
      setT(0);
    } else if (t >= length && scene < SCENES.length - 1) {
      setScene(scene + 1);
      setT(0);
    }
    setPlaying(true);
  }, [playing, ended, t, length, scene]);

  return {
    root,
    scene,
    t: Math.min(t, length),
    playing,
    ended,
    progress: Math.min(1, t / length),
    pick,
    toggle,
  };
}

/** How many of `total` things are showing, one every `every` ms after `from`. */
export const reveal = (t: number, from: number, every: number, total: number) =>
  Math.max(0, Math.min(total, Math.floor((t - from) / every) + 1));

/** 0 to 1 between two moments, easing out. */
export function ease(t: number, from: number, to: number): number {
  const f = Math.max(0, Math.min(1, (t - from) / (to - from)));
  return 1 - Math.pow(1 - f, 3);
}
