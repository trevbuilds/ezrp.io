import { Link } from "@tanstack/react-router";

import { valueStreams } from "@/lib/import/phase2";
import { useSession } from "@/lib/import/session";

/**
 * The Scope step's tabs: fit and gap, gotchas, then the three service-design
 * views, which share one page and are reached by anchor.
 */
export type ScopeTab = "fit" | "gotchas" | "bp" | "ctx" | "ig";

export function ScopeTabs({ on }: { on: ScopeTab }) {
  const s = useSession();
  const lines = (s.scope.data?.lines ?? []).filter((l) => l?.id).length;
  const gotchas = (s.gotchas.data?.gotchas ?? []).filter((g) => g?.id).length;
  const streams = valueStreams(s.runs).length;
  const ints = (s.connects.data?.integrations ?? []).filter((i) => i?.id).length;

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
    if (id === "fit")
      return (
        <Link key={id} to="/scope" className={cls}>
          {inner}
        </Link>
      );
    if (id === "gotchas")
      return (
        <Link key={id} to="/gotchas" className={cls}>
          {inner}
        </Link>
      );
    return (
      <Link key={id} to="/design" hash={id} className={cls}>
        {inner}
      </Link>
    );
  };

  return (
    <nav
      className="flex gap-1.5 overflow-x-auto overflow-y-hidden border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      aria-label="Scope"
    >
      {tab("fit", "Fit and gap", lines)}
      {tab("gotchas", "Gotchas", gotchas)}
      {tab("bp", "Service blueprints", streams, true)}
      {tab("ctx", "How it connects", 0, true)}
      {tab("ig", "Integrations", ints, true)}
    </nav>
  );
}
