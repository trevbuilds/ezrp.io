import { Plus } from "lucide-react";
import type { ReactNode } from "react";

import { CARD, SectionHead } from "./parts";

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
    <section aria-labelledby="questions">
      <SectionHead id="questions" title={title}>
        {children}
      </SectionHead>
      <div className="mx-auto mt-10 max-w-[760px] space-y-2.5 md:mt-14">
        {items.map(([q, a]) => (
          <details key={q} className={`${CARD} group`}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 px-6 py-5 text-[17px] font-medium tracking-[-0.01em] [&::-webkit-details-marker]:hidden">
              {q}
              <Plus
                aria-hidden
                className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-45"
              />
            </summary>
            <div className="max-w-[640px] px-6 pb-6 text-[16px] leading-[1.6] text-muted-foreground">
              {a}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
