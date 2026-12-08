import { useMemo } from "react";

import { valueStreams } from "./phase2";
import { setSession, useSession, type MapRun } from "./session";

/** The value stream a map belongs to, found by the map's id or name. */
export function streamOf(runs: MapRun[], mapRef: string): string | null {
  const r = runs.find((x) => x.id === mapRef || x.name === mapRef || x.map.name === mapRef);
  return r ? r.map.valueStream || "Other" : null;
}

/**
 * Which value streams are in view on the Scope pages. An empty lens means
 * every stream. Anything that can't be tied to a map stays visible.
 */
export function useLens() {
  const s = useSession();
  const streams = useMemo(() => valueStreams(s.runs), [s.runs]);
  const picked = (s.lens ?? []).filter((v) => streams.includes(v));
  const all = picked.length === 0;
  const inView = (stream: string | null) => all || !stream || picked.includes(stream);
  return {
    streams,
    picked,
    all,
    zoom: s.zoom ?? "close",
    inView,
    /** True when the thing that came from this map is in view. */
    inLens: (mapRef: string | undefined) => all || !mapRef || inView(streamOf(s.runs, mapRef)),
    shown: all ? streams : picked,
  };
}

export function toggleLens(stream: string, only = false) {
  setSession((cur) => {
    const now = cur.lens ?? [];
    if (only) return { lens: now.length === 1 && now[0] === stream ? [] : [stream] };
    return { lens: now.includes(stream) ? now.filter((v) => v !== stream) : [...now, stream] };
  });
}

export const clearLens = () => setSession({ lens: [] });
export const setZoom = (zoom: "big" | "close") => setSession({ zoom });
