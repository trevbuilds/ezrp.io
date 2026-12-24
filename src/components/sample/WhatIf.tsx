import { useMemo, useState } from "react";

import { Switch } from "@/components/ui/switch";

import { whatIf, type Choice, type Tile } from "./what-if";

const CHOICES: { id: Choice; title: string; note: string }[] = [
  { id: "payroll", title: "Leave payroll for phase two", note: "Finance and purchasing go first" },
  {
    id: "bank",
    title: "Phone suppliers to check bank accounts",
    note: "Answers a question the notes left open",
  },
  {
    id: "sooner",
    title: "Go live three months sooner",
    note: "Right on top of the end of the financial year",
  },
];

const TONE: Record<Tile["tone"], string> = {
  good: "bg-[var(--tint-green)] text-[var(--ink-green)]",
  bad: "bg-[var(--tint-red)] text-[var(--ink-red)]",
  plain: "bg-[var(--tint-blue)] text-accent",
};

/** Turn a decision on and see which of the five steps it reaches. */
export function WhatIf() {
  const [on, setOn] = useState<ReadonlySet<Choice>>(() => new Set<Choice>(["payroll"]));
  const tiles = useMemo(() => whatIf(on), [on]);
  const flip = (id: Choice) =>
    setOn((cur) => {
      const next = new Set(cur);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <div className="grid gap-8 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-12">
      <div>
        <h2 className="text-balance font-['IBM_Plex_Sans_Condensed','IBM_Plex_Sans',sans-serif] text-[34px] font-bold leading-[1.04] md:text-[42px]">
          Try a decision before you make it.
        </h2>
        <p className="mt-3 text-[15.5px] leading-relaxed text-muted-foreground">
          The five steps stay linked. Turn one on for Northbank and see everything it touches.
        </p>
        <ul className="mt-6">
          {CHOICES.map((c) => (
            <li key={c.id} className="border-t border-border last:border-b">
              <label className="flex cursor-pointer items-center gap-4 py-3.5">
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium leading-snug">{c.title}</span>
                  <span className="block text-[13px] text-muted-foreground">{c.note}</span>
                </span>
                <Switch
                  checked={on.has(c.id)}
                  onCheckedChange={() => flip(c.id)}
                  aria-label={c.title}
                />
              </label>
            </li>
          ))}
        </ul>
      </div>
      <ol className="self-center" aria-live="polite">
        {tiles.map((x) => (
          <li
            key={x.step}
            className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 border-t border-border py-4 transition-colors duration-500 last:border-b md:grid-cols-[84px_250px_minmax(0,1fr)_auto] ${
              x.change ? "" : "text-muted-foreground"
            }`}
          >
            <span className="text-[14px] font-medium max-md:col-span-2">{x.step}</span>
            <span className="flex items-baseline gap-2.5">
              <b
                key={x.value}
                className={`ezrp-word whitespace-nowrap font-display text-[30px] font-semibold leading-none tracking-[-0.03em] tabular-nums md:text-[34px] ${
                  x.change ? "text-foreground" : ""
                }`}
              >
                {x.value}
              </b>
              <span className="text-[13.5px]">{x.unit}</span>
            </span>
            <span className="text-[14px] leading-snug max-md:order-last max-md:col-span-2">
              {x.why}
            </span>
            <span
              className={`justify-self-end whitespace-nowrap rounded-full px-3 py-1 text-[12.5px] font-medium transition-opacity duration-300 ${
                TONE[x.tone]
              } ${x.change ? "opacity-100" : "opacity-0"}`}
            >
              {x.change ?? "No change"}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
