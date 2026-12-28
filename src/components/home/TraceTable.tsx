import { Link } from "@tanstack/react-router";

import {
  ClipboardCheck,
  Flag,
  MessageSquareQuote,
  PackageCheck,
  TrendingUp,
  Workflow,
} from "lucide-react";

import { Glyph } from "@/components/site/glyph";
import { SCENES } from "@/components/sample/film";
import { THREADS } from "@/components/sample/threads";
import { Arrow, CARD, GO, SectionHead } from "@/components/site/parts";
import { type JobId } from "@/content/jobs";

/** One colour per stage of the trail, in the order the jobs run. */
const HUES: JobId[] = ["scope", "map", "choose", "plan", "change", "benefits"];

const ICONS = [MessageSquareQuote, Workflow, ClipboardCheck, Flag, PackageCheck, TrendingUp];

/** Three sentences from the sample notes, each followed to its result. */
export function TraceTable() {
  return (
    <section aria-labelledby="trace">
      <SectionHead id="trace" title="Traceability. Built in.">
        Months later, someone will ask why a line is in scope. The answer is one tap away, in the
        words it came from.
      </SectionHead>
      {/* A table from lg up, one list per sentence below that. */}
      <div className={`${CARD} mt-10 hidden px-8 pb-3 pt-4 md:mt-14 lg:block`}>
        <table className="w-full table-fixed text-left">
          <thead>
            <tr>
              {SCENES.map((s, i) => (
                <th key={s.key} className="pb-3 pr-5 pt-4 align-bottom font-normal">
                  <span className="flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.012em]">
                    <Glyph icon={ICONS[i]} job={HUES[i % HUES.length]!} size="sm" />
                    {s.label}
                  </span>
                  <span className="mt-1.5 block pl-1 text-[13.5px] text-muted-foreground">
                    {s.when}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {THREADS.map((t) => (
              <tr key={t.id}>
                {SCENES.map((s, i) => (
                  <td
                    key={s.key}
                    className={`border-t border-border py-5 pr-5 align-top leading-[1.4] ${
                      i === 0 || i === SCENES.length - 1
                        ? "text-[16px] font-medium"
                        : "text-[15px] text-muted-foreground"
                    }`}
                  >
                    <span className="block">{t.says[s.key].text}</span>
                    <span className="mt-1.5 block text-[13.5px] font-normal tabular-nums text-muted-foreground">
                      {t.says[s.key].ref}
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-10 grid gap-4 md:grid-cols-3 lg:hidden">
        {THREADS.map((t, n) => (
          <ol key={t.id} className={`${CARD} px-5 py-6 ${n > 0 ? "max-md:hidden" : ""}`}>
            {SCENES.map((s, i) => (
              <li
                key={s.key}
                className="relative grid grid-cols-[24px_minmax(0,1fr)] gap-x-3.5 pb-6 last:pb-0"
              >
                {i < SCENES.length - 1 && (
                  <span
                    aria-hidden
                    className="absolute bottom-0 left-[11px] top-[24px] w-[2px] rounded-full bg-border"
                  />
                )}
                <Glyph
                  icon={ICONS[i]}
                  job={HUES[i % HUES.length]!}
                  size="sm"
                  className="relative ring-4 ring-card"
                />
                <div className="min-w-0">
                  <p className="text-[13.5px] font-semibold leading-[1.3]">{s.label}</p>
                  <p
                    className={`mt-1 leading-[1.35] tracking-[-0.012em] ${
                      i === 0 || i === SCENES.length - 1
                        ? "text-[19px] font-semibold"
                        : "text-[16px] text-muted-foreground"
                    }`}
                  >
                    {t.says[s.key].text}
                  </p>
                  <p className="mt-1 text-[13px] tabular-nums text-muted-foreground">
                    {t.says[s.key].ref}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        ))}
      </div>
      <p className="mt-8 text-center">
        <Link to="/demo" className={GO}>
          Watch the sample project from start to finish <Arrow />
        </Link>
      </p>
    </section>
  );
}
