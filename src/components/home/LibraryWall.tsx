import { Link } from "@tanstack/react-router";

import {
  BookOpen,
  Cpu,
  Factory,
  Handshake,
  KanbanSquare,
  Landmark,
  MapPinned,
  Rocket,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { Glyph } from "@/components/site/glyph";
import { Arrow, CARD, GO, SectionHead } from "@/components/site/parts";
import { allBusinessDomains, guides } from "@/content/guides";
import { tint } from "@/content/jobs";

const BANDS = allBusinessDomains
  .map((band) => ({ band, list: guides.filter((g) => g.domain === band) }))
  .filter((b) => b.list.length > 0);

const BAND_ICON: Record<string, LucideIcon> = {
  Finance: Landmark,
  "People/HCM": Users,
  "Customer & Revenue": Handshake,
  Operations: Factory,
  Assets: Wrench,
  "Projects & Portfolio": KanbanSquare,
  "Data & Technology": Cpu,
  Delivery: Rocket,
};
const HUES = ["map", "scope", "choose", "plan", "change", "benefits"] as const;
const CELL = `${CARD} group/cell relative block h-full overflow-hidden p-6 transition-shadow hover:shadow-[0_2px_20px_rgba(0,0,0,.1)]`;
/** A bar of the area's colour along the top, which fills the edge when the card is pointed at. */
const BAR =
  "absolute inset-x-0 top-0 h-1 origin-left scale-x-[0.18] transition-transform duration-500 ease-out group-hover/cell:scale-x-100";

/** The library by area, each with its count and the first few guides by name. */
export function LibraryWall() {
  return (
    <section aria-labelledby="library">
      <SectionHead id="library" title="A library that never stands still.">
        Guides on how each process runs, what a map of it usually misses and what belongs in scope.
        Free to read, and always evolving.
      </SectionHead>
      <ul className="mt-10 grid gap-3 sm:grid-cols-2 md:mt-14 lg:grid-cols-3">
        {BANDS.map(({ band, list }, i) => (
          <li key={band}>
            <Link to="/guides" search={{ domain: band }} className={CELL}>
              <span aria-hidden className={BAR} style={tint(HUES[i % HUES.length]!)} />
              <span className="flex items-center gap-3.5">
                <Glyph icon={BAND_ICON[band] ?? BookOpen} job={HUES[i % HUES.length]!} />
                <span className="text-[20px] tracking-[-0.015em]">{band}</span>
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
            <span aria-hidden className={BAR} style={tint("change")} />
            <span className="flex items-center gap-3.5">
              <Glyph icon={MapPinned} job="change" />
              <span className="text-[20px] tracking-[-0.015em]">State by state</span>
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
