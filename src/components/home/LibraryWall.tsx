import { Link } from "@tanstack/react-router";

import { H2, ON_DARK, WRAP } from "@/components/site/parts";
import { allBusinessDomains, guides } from "@/content/guides";
import { allJurisdictions, jurisdictionName } from "@/content/model";

const BANDS = allBusinessDomains
  .map((band) => ({ band, list: guides.filter((g) => g.domain === band) }))
  .filter((b) => b.list.length > 0);

/** Every guide by name. The size of the list is the argument. Phones get the areas only. */
export function LibraryWall() {
  return (
    <section aria-labelledby="library" className="bg-[#00402d] text-white">
      <div className={`${WRAP} py-20 md:py-28`}>
        <div className="grid gap-x-16 gap-y-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end">
          <h2 id="library" className={`${H2} max-w-[760px]`}>
            It already knows how the work runs.
          </h2>
          <p className="max-w-[560px] text-[17px] leading-[1.6] text-[#b7c7be]">
            {guides.length} guides, free to read. Each one shows how a process runs, what a map of
            it usually misses, what belongs in scope and what to measure.
          </p>
        </div>

        <div className="mt-12 md:mt-16">
          {BANDS.map(({ band, list }) => (
            <div
              key={band}
              className="grid gap-x-8 gap-y-2 border-t border-white/20 py-4 md:py-5 md:grid-cols-[210px_minmax(0,1fr)]"
            >
              <h3 className="text-[17px] font-medium tracking-[-0.012em]">
                <Link
                  to="/guides"
                  search={{ domain: band }}
                  className="underline-offset-4 hover:underline"
                >
                  {band}
                </Link>
                <span className="ml-2 font-normal text-[#86a494]">{list.length}</span>
              </h3>
              <ul className="flex flex-wrap max-md:hidden gap-x-5 gap-y-0.5 text-[15px] leading-[1.45] text-[#b7c7be]">
                {list.map((g) => (
                  <li key={g.slug}>
                    <Link
                      to="/guides/$slug"
                      params={{ slug: g.slug }}
                      className="inline-block py-1 underline-offset-4 transition-colors hover:text-white hover:underline"
                    >
                      {g.topic}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="grid gap-x-8 gap-y-2 border-y border-white/20 py-4 md:py-5 md:grid-cols-[210px_minmax(0,1fr)]">
            <h3 className="text-[17px] font-medium tracking-[-0.012em]">
              <Link to="/locales" className="underline-offset-4 hover:underline">
                State by state
              </Link>
              <span className="ml-2 font-normal text-[#86a494]">{allJurisdictions.length}</span>
            </h3>
            <ul className="flex flex-wrap max-md:hidden gap-x-5 gap-y-0.5 text-[15px] leading-[1.45] text-[#b7c7be]">
              {allJurisdictions.map((code) => (
                <li key={code}>
                  <Link
                    to="/locales/$code"
                    params={{ code }}
                    className="inline-block py-1 underline-offset-4 transition-colors hover:text-white hover:underline"
                  >
                    {jurisdictionName[code]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <Link to="/guides" className={`${ON_DARK} mt-10`}>
          Search the library
        </Link>
      </div>
    </section>
  );
}
