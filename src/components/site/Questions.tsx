import { Plus } from "lucide-react";
import type { ReactNode } from "react";

import { H2, LEAD } from "./parts";

/** Common questions, closed until asked. Plain details elements, so they work without scripts. */
export function Questions({
  title,
  children,
  items,
}: {
  title: string;
  children?: ReactNode;
  items: [string, ReactNode][];
}) {
  return (
    <section
      aria-labelledby="questions"
      className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
    >
      <div>
        <h2 id="questions" className={H2}>
          {title}
        </h2>
        {children && <p className={`${LEAD} mt-5 max-w-[460px]`}>{children}</p>}
      </div>
      <div className="border-t border-foreground">
        {items.map(([q, a]) => (
          <details key={q} className="group border-b border-border">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[18px] font-medium tracking-[-0.012em] [&::-webkit-details-marker]:hidden">
              {q}
              <Plus
                aria-hidden
                className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-45"
              />
            </summary>
            <div className="max-w-[640px] pb-6 text-[16px] leading-[1.6] text-muted-foreground">
              {a}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
