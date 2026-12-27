import { Link } from "@tanstack/react-router";

import { Arrow, CARD, GO, SectionHead } from "@/components/site/parts";
import { allBusinessDomains, guides } from "@/content/guides";
import { allJurisdictions } from "@/content/model";

const BANDS = allBusinessDomains
  .map((band) => ({ band, list: guides.filter((g) => g.domain === band) }))
  .filter((b) => b.list.length > 0);

const CELL = `${CARD} block h-full p-6 transition-shadow hover:shadow-[0_2px_20px_rgba(0,0,0,.1)]`;

/** The library by area, each with its count and the first few guides by name. */
export function LibraryWall() {
  return (
    <section aria-labelledby="library">
      <SectionHead id="library" title="It already knows how the work runs.">
        {guides.length} guides, free to read. Each shows how a process runs, what a map of it
        usually misses and what belongs in scope.
      </SectionHead>
      <ul className="mt-10 grid gap-3 sm:grid-cols-2 md:mt-14 lg:grid-cols-3">
        {BANDS.map(({ band, list }) => (
          <li key={band}>
            <Link to="/guides" search={{ domain: band }} className={CELL}>
              <span className="flex items-baseline justify-between gap-4">
                <span className="text-[20px] tracking-[-0.015em]">{band}</span>
                <span className="statement text-[22px] tabular-nums">{list.length}</span>
              </span>
              <span className="mt-2 line-clamp-2 block text-[14.5px] leading-[1.5] text-muted-foreground">
                {list
                  .slice(0, 5)
                  .map((g) => g.topic)
                  .join(", ")}
              </span>
            </Link>
          </li>
        ))}
        <li>
          <Link to="/locales" className={CELL}>
            <span className="flex items-baseline justify-between gap-4">
              <span className="text-[20px] tracking-[-0.015em]">State by state</span>
              <span className="statement text-[22px] tabular-nums">{allJurisdictions.length}</span>
            </span>
            <span className="mt-2 block text-[14.5px] leading-[1.5] text-muted-foreground">
              Payroll tax, long service leave and workers compensation, by state and territory
            </span>
          </Link>
        </li>
      </ul>
      <p className="mt-8 text-center">
        <Link to="/guides" className={GO}>
          Search the library <Arrow />
        </Link>
      </p>
    </section>
  );
}
