import { Link } from "@tanstack/react-router";

import { SCENES } from "@/components/sample/film";
import { THREADS } from "@/components/sample/threads";
import { SectionHead, TEXT_LINK } from "@/components/site/parts";

/** Three sentences from the sample notes, each followed to its result. */
export function TraceTable() {
  return (
    <section aria-labelledby="trace">
      <SectionHead id="trace" title="Every requirement keeps its reason.">
        Months later, someone will ask why a line is in scope. The answer is one click away, in the
        words of the person who said it.
      </SectionHead>
      {/* A table from lg up, one list per sentence below that. */}
      <div className="mt-10 hidden border-y border-foreground md:mt-14 lg:block">
        <table className="w-full table-fixed text-left">
          <thead>
            <tr>
              {SCENES.map((s) => (
                <th key={s.key} className="pb-3 pr-5 pt-4 align-bottom font-normal">
                  <span className="block text-[17px] font-medium tracking-[-0.012em]">
                    {s.label}
                  </span>
                  <span className="block text-[13.5px] text-muted-foreground">{s.when}</span>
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
                      i === 0 || i === SCENES.length - 1 ? "text-[17px] font-medium" : "text-[15px]"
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
      <div className="mt-8 grid gap-10 md:grid-cols-3 md:gap-8 lg:hidden">
        {THREADS.map((t, n) => (
          <dl key={t.id} className={`border-t border-foreground ${n > 0 ? "max-md:hidden" : ""}`}>
            {SCENES.map((s) => (
              <div
                key={s.key}
                className="grid grid-cols-[72px_minmax(0,1fr)] gap-3 border-b border-border py-3 text-[15px] leading-[1.4]"
              >
                <dt className="text-muted-foreground">{s.label}</dt>
                <dd>
                  {t.says[s.key].text}
                  <span className="block text-[13.5px] tabular-nums text-muted-foreground">
                    {t.says[s.key].ref}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        ))}
      </div>
      <p className="mt-6 text-[15px]">
        <Link to="/demo" className={TEXT_LINK}>
          Watch the sample project play from start to finish
        </Link>
      </p>
    </section>
  );
}
