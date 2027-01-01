import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { ChangeBar } from "@/components/ChangeControl";
import { Button } from "@/components/ui/button";
import { clearLens, setZoom, toggleLens, useLens } from "@/lib/import/lens";
import { paperOf, rowsOf } from "@/lib/import/papers";
import { included, requirements } from "@/lib/import/selection";
import { useSession } from "@/lib/import/session";
import {
  nextAfter,
  placeOf,
  stageById,
  type JourneyPage,
  type PageId,
  type StageId,
} from "@/lib/journey";

/** How many things each page holds, for the small number on its tab. */
function useCounts(): Partial<Record<PageId, number>> {
  const s = useSession();
  const lens = useLens();
  const reqs = useMemo(() => included(requirements(s)).length, [s]);
  const out = new Set(s.modulesOut ?? []);
  const inView = (x: { id?: string; map?: string } | undefined) => !!x?.id && lens.inLens(x.map);
  return {
    maps: s.runs.filter((r) => r.status === "done").length,
    fit: (s.scope.data?.lines ?? []).filter((l) => inView(l) && !out.has(l.module)).length,
    gotchas: (s.gotchas.data?.gotchas ?? []).filter(inView).length,
    ig: (s.connects.data?.integrations ?? []).filter(inView).length,
    bp: lens.shown.filter((v) => s.blueprints[v]?.data).length,
    fs: s.runs.filter((r) => s.futures[r.id]?.data && lens.inLens(r.id)).length,
    requirements: reqs,
    dm: (s.registers.data?.objects ?? []).filter(inView).length,
    rp: (s.registers.data?.reports ?? []).filter(inView).length,
    access: rowsOf(paperOf(s, "access").data, "roles").length,
    tests: (s.tests.data?.scenarios ?? []).filter((t) => t?.id).length,
    benefits: (s.benefits.data?.benefits ?? []).filter((b) => b?.id).length,
  };
}

/**
 * A stage's pages, grouped and in the order people use them, stuck under the
 * site header. Every tab is always in view: wide screens wrap rather than
 * scroll, and a phone gets one menu. `zoom` adds the big picture / close up switch.
 */
export function StageTabs({
  on,
  stage,
  zoom = false,
}: {
  on: PageId;
  /** Only needed for Deliverables, which every stage has. */
  stage?: StageId;
  zoom?: boolean;
}) {
  const place = placeOf(on, stage);
  const { groups, label, id } = stageById(place.stage.id);
  const n = useCounts();
  const navigate = useNavigate();
  const top = useHeaderHeight();
  const count = (p: JourneyPage) => n[p.id] || 0;
  return (
    <div
      className="z-30 -mx-4 bg-background/95 px-4 backdrop-blur md:sticky md:-mx-6 md:px-6 print:hidden"
      style={{ top }}
    >
      <label className="block border-b border-border pb-3 md:hidden">
        <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
          {label} page
        </span>
        <select
          className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2.5 text-[15px] font-medium text-foreground"
          value={on}
          onChange={(e) => {
            const to = groups.flatMap((g) => g.pages).find((p) => p.id === e.target.value);
            if (to) void navigate({ to: to.to as "/app", search: (to.search ?? {}) as never });
          }}
        >
          {groups.map((g) => (
            <optgroup key={g.label} label={g.label}>
              {g.pages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                  {count(p) ? ` (${count(p)})` : ""}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <nav aria-label={label} className="hidden flex-wrap gap-x-5 border-b border-border md:flex">
        {groups.map((g) => (
          <div key={g.label} className="min-w-0" role="group" aria-label={g.label}>
            <p className="px-2 pt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
              {g.label}
            </p>
            <div className="flex flex-wrap">
              {g.pages.map((p) => (
                <Link
                  key={p.id}
                  to={p.to as "/app"}
                  search={(p.search ?? {}) as never}
                  aria-current={on === p.id ? "page" : undefined}
                  className={`-mb-px whitespace-nowrap border-b-2 px-2 pb-2 pt-1 text-[14px] font-medium no-underline transition ${
                    on === p.id
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {p.label}
                  {count(p) > 0 && (
                    <small className="ml-1 font-mono text-[11px] opacity-70">{count(p)}</small>
                  )}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </nav>
      {place.page.areas && <AreasBar zoom={zoom} />}
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <p className="py-2 text-[13px] text-muted-foreground">
          {place.page.about}
          {place.page.areas && <AreasNote />}
        </p>
        {id === "scope" && on !== "statement" && on !== "deliverables" && (
          <ChangeBar area="scope" compact />
        )}
      </div>
    </div>
  );
}

function AreasNote() {
  const lens = useLens();
  if (lens.all) return null;
  return (
    <>
      {" "}
      Showing {lens.picked.join(", ")} only.{" "}
      <button type="button" className="underline" onClick={clearLens}>
        Show all areas
      </button>
    </>
  );
}

/** Narrows the page to some value streams. */
export function AreasBar({ zoom = false }: { zoom?: boolean }) {
  const lens = useLens();
  if (lens.streams.length < 2) return null;
  const chip = (active: boolean) =>
    `whitespace-nowrap rounded-full border px-3 py-1 text-[12.5px] font-medium transition ${
      active
        ? "border-foreground bg-foreground text-background"
        : "border-border bg-white text-muted-foreground hover:text-foreground"
    }`;
  return (
    <div className="flex items-center gap-2 border-b border-border py-2 print:hidden">
      <span className="shrink-0 font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
        Areas
      </span>
      <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button type="button" className={chip(lens.all)} onClick={clearLens}>
          All {lens.streams.length}
        </button>
        {lens.streams.map((v) => (
          <button
            key={v}
            type="button"
            className={chip(!lens.all && lens.picked.includes(v))}
            aria-pressed={!lens.all && lens.picked.includes(v)}
            onClick={(e) => toggleLens(v, !(e.metaKey || e.ctrlKey || e.shiftKey))}
            onDoubleClick={() => toggleLens(v)}
            title="Click to look at this area alone. Shift-click to add it to the ones in view."
          >
            {v}
          </button>
        ))}
      </div>
      {zoom && (
        <div
          className="flex shrink-0 rounded-full border border-border bg-white p-0.5 text-[12.5px]"
          role="group"
          aria-label="Zoom"
        >
          {(["big", "close"] as const).map((z) => (
            <button
              key={z}
              type="button"
              aria-pressed={lens.zoom === z}
              onClick={() => setZoom(z)}
              className={`whitespace-nowrap rounded-full px-3 py-0.5 font-medium ${
                lens.zoom === z ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              {z === "big" ? "Big picture" : "Close up"}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** What to open after this page, read from the journey so it always matches the tabs. */
export function NextPage({ from }: { from: PageId }) {
  const next = nextAfter(from);
  if (!next) return null;
  const crosses = next.stage.id !== placeOf(from).stage.id;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[oklch(0.19_0.03_165)] px-5 py-3.5 text-[#f2f6f3] print:hidden">
      <div className="min-w-0 flex-1 basis-64">
        <p className="font-display text-lg">
          Next: {crosses ? `${next.stage.label}, starting with ` : ""}
          {next.page.label}
        </p>
        <p className="text-sm text-[#f2f6f3]/75">{next.page.about}</p>
      </div>
      <Button asChild>
        <Link to={next.page.to as "/app"} search={(next.page.search ?? {}) as never}>
          Open {next.page.label} <ArrowRight />
        </Link>
      </Button>
    </div>
  );
}

/** Height of the sticky site header, so the bar sits just below it. */
function useHeaderHeight() {
  const [h, setH] = useState(68);
  useEffect(() => {
    const el = document.querySelector("header");
    if (!el) return;
    const set = () => setH(el.getBoundingClientRect().height);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return h;
}
