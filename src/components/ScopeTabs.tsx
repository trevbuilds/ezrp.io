import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";

import { ChangeBar } from "@/components/ChangeControl";
import { clearLens, setZoom, toggleLens, useLens } from "@/lib/import/lens";
import { paperOf, rowsOf } from "@/lib/import/papers";
import { included, requirements } from "@/lib/import/selection";
import { useSession } from "@/lib/import/session";

/**
 * The Scope step's tabs: fit and gap, gotchas, then the three service-design
 * views, which share one page and are reached by anchor.
 */
export type ScopeTab =
  | "statement"
  | "deliverables"
  | "fit"
  | "gotchas"
  | "fs"
  | "bp"
  | "ctx"
  | "ig"
  | "dm"
  | "rp"
  | "requirements"
  | "access"
  | "config"
  | "select";

/** One line on what the open tab is for, so the page above the bar can stay short. */
const ABOUT: Record<ScopeTab, string> = {
  statement:
    "What Scope produces, what's in and out, what to settle first, and the baseline it's signed off as.",
  deliverables:
    "Everything this programme has to produce, picked from your maps and scope. Change any of it.",
  fs: "One process at a time: how it could run beside how it runs today, what changes for the people who do it, and what you have to decide.",
  fit: "What your maps pull into scope, module by module, and how well a standard ERP fits each line.",
  gotchas:
    "What usually trips teams up, checked against your steps. Choose how each one carries into the plan.",
  bp: "Future state per value stream: what people do and feel, what happens behind the scenes, and the system behind each stage.",
  ctx: "The new ERP in the middle and every system it touches, with what happens to each one.",
  requirements:
    "Everything the new system has to do, in one list: who agreed it, and the scope, design and tests that meet it.",
  access:
    "Who can do what, which duties to keep apart, and who approves how much. General control practice to agree, not your audit policy.",
  config:
    "The chart of accounts, settings and code lists your finance lead and implementer have to agree.",
  select:
    "What to send suppliers and how to judge them, built from your maps and scope. You set every weight and give every score.",
  ig: "One row per hand-off between systems: what moves, how often, who owns it, what happens when it fails and the decision it needs.",
  dm: "One row per kind of record: where it is now, what to take, who cleanses it and how to check it arrived.",
  rp: "Every report people rely on: who reads it, how it is made today and whether to keep, rebuild or retire it.",
};

/**
 * The Scope step's tabs plus the area filter, stuck under the site header so
 * they stay in reach while you scroll. `zoom` adds the big picture / close up switch.
 */
export function ScopeTabs({ on, zoom = false }: { on: ScopeTab; zoom?: boolean }) {
  const s = useSession();
  const lens = useLens();
  const out = new Set(s.modulesOut ?? []);
  const lines = (s.scope.data?.lines ?? []).filter(
    (l) => l?.id && lens.inLens(l.map) && !out.has(l.module),
  ).length;
  const gotchas = (s.gotchas.data?.gotchas ?? []).filter((g) => g?.id && lens.inLens(g.map)).length;
  const streams = lens.shown.length;
  const futures = s.runs.filter((r) => s.futures[r.id]?.data && lens.inLens(r.id)).length;
  const ints = (s.connects.data?.integrations ?? []).filter(
    (i) => i?.id && lens.inLens(i.map),
  ).length;
  const objects = (s.registers.data?.objects ?? []).filter(
    (o) => o?.id && lens.inLens(o.map),
  ).length;
  const reports = (s.registers.data?.reports ?? []).filter(
    (r) => r?.id && lens.inLens(r.map),
  ).length;
  const reqs = useMemo(() => included(requirements(s)).length, [s]);
  const roles = rowsOf(paperOf(s, "access").data, "roles").length;
  const top = useHeaderHeight();
  const nav = useRef<HTMLElement>(null);
  // On a phone the bar scrolls sideways: bring the open tab into view.
  useEffect(() => {
    const el = nav.current?.querySelector<HTMLElement>('[aria-current="page"]');
    const bar = nav.current;
    if (el && bar) bar.scrollTo({ left: el.offsetLeft - (bar.clientWidth - el.clientWidth) / 2 });
  }, [on]);

  const tab = (id: ScopeTab, label: string, n: number, isNew = false) => {
    const cls = `-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-[14.5px] font-medium no-underline transition ${
      on === id
        ? "border-primary text-foreground"
        : "border-transparent text-muted-foreground hover:text-foreground"
    }`;
    const inner = (
      <>
        {label}
        {n > 0 && <small className="ml-1.5 font-mono text-[11px] opacity-70">{n}</small>}
        {isNew && (
          <span className="ml-1.5 font-mono text-[9.5px] font-semibold tracking-[0.1em] text-primary">
            NEW
          </span>
        )}
      </>
    );
    if (id === "statement")
      return (
        <Link
          key={id}
          to="/app/scope"
          className={cls}
          aria-current={on === id ? "page" : undefined}
        >
          {inner}
        </Link>
      );
    if (id === "deliverables")
      return (
        <Link
          key={id}
          to="/app/deliverables"
          className={cls}
          aria-current={on === id ? "page" : undefined}
        >
          {inner}
        </Link>
      );
    if (id === "fit")
      return (
        <Link
          key={id}
          to="/app/scope"
          search={{ view: "fit" }}
          className={cls}
          aria-current={on === id ? "page" : undefined}
        >
          {inner}
        </Link>
      );
    if (id === "gotchas")
      return (
        <Link
          key={id}
          to="/app/gotchas"
          className={cls}
          aria-current={on === id ? "page" : undefined}
        >
          {inner}
        </Link>
      );
    if (id === "select" || id === "requirements" || id === "access" || id === "config")
      return (
        <Link
          key={id}
          to={`/app/${id}`}
          className={cls}
          aria-current={on === id ? "page" : undefined}
        >
          {inner}
        </Link>
      );
    return (
      <Link
        key={id}
        to="/app/design"
        search={{ tab: id }}
        className={cls}
        aria-current={on === id ? "page" : undefined}
      >
        {inner}
      </Link>
    );
  };

  const chip = (active: boolean) =>
    `whitespace-nowrap rounded-full border px-3 py-1 text-[12.5px] font-medium transition ${
      active
        ? "border-foreground bg-foreground text-background"
        : "border-border bg-white text-muted-foreground hover:text-foreground"
    }`;

  return (
    <div
      className="sticky z-30 -mx-4 bg-background/95 px-4 backdrop-blur md:-mx-6 md:px-6 print:hidden"
      style={{ top }}
    >
      <nav
        ref={nav}
        className="flex gap-1.5 overflow-x-auto [mask-image:linear-gradient(to_right,#000_calc(100%-2rem),transparent)] md:[mask-image:none] overflow-y-hidden border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="Scope"
      >
        {tab("statement", "Scope statement", 0)}
        {tab("deliverables", "Deliverables", 0, true)}
        {tab("requirements", "Requirements", reqs, true)}
        {tab("fs", "Future state", futures, true)}
        {tab("fit", "Fit and gap", lines)}
        {tab("gotchas", "Gotchas", gotchas)}
        {tab("bp", "Service blueprints", streams, true)}
        {tab("ctx", "How it connects", 0, true)}
        {tab("ig", "Integrations", ints, true)}
        {tab("dm", "Data migration", objects, true)}
        {tab("rp", "Reports", reports, true)}
        {tab("access", "Roles and access", roles, true)}
        {tab("config", "Configuration", 0, true)}
        {tab("select", "Selection pack", 0, true)}
      </nav>
      {on !== "select" && lens.streams.length > 1 && (
        <div className="flex items-center gap-2 border-b border-border py-2">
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
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <p className="py-2 text-[13px] text-muted-foreground">
          {ABOUT[on]}
          {on !== "select" && !lens.all && (
            <>
              {" "}
              Showing {lens.picked.join(", ")} only.{" "}
              <button type="button" className="underline" onClick={clearLens}>
                Show all areas
              </button>
            </>
          )}
        </p>
        {on !== "statement" && <ChangeBar area="scope" compact />}
      </div>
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
