import { Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

const TABS = [
  ["/app/plan", "Plan"],
  ["/app/tests", "Testing"],
  ["/app/people", "Training and change"],
  ["/app/cutover", "Cutover and support"],
  ["/app/business-case", "Business case"],
  ["/app/issues", "Issues log"],
] as const;
export type PlanTab = (typeof TABS)[number][0];

/** The Plan step's pages, in the order a programme needs them. */
export function PlanTabs({ on }: { on: PlanTab }) {
  const nav = useRef<HTMLElement>(null);
  // On a phone the bar scrolls sideways: bring the open tab into view.
  useEffect(() => {
    const bar = nav.current;
    const el = bar?.querySelector<HTMLElement>('[aria-current="page"]');
    if (el && bar) bar.scrollTo({ left: el.offsetLeft - (bar.clientWidth - el.clientWidth) / 2 });
  }, [on]);
  return (
    <nav
      ref={nav}
      aria-label="Plan"
      className="flex gap-1.5 overflow-x-auto overflow-y-hidden border-b border-border [scrollbar-width:none] print:hidden [&::-webkit-scrollbar]:hidden"
    >
      {TABS.map(([to, label]) => (
        <Link
          key={to}
          to={to}
          aria-current={on === to ? "page" : undefined}
          className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-[14.5px] font-medium no-underline transition ${
            on === to
              ? "border-primary text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
