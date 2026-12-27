import { Link } from "@tanstack/react-router";

import { LogoMark } from "@/components/Logo";

import { LIBRARY } from "./SiteHeader";
import { ThemeToggle } from "./ThemeToggle";
import { WRAP } from "./parts";

const PRODUCT = [
  { to: "/map", label: "Map" },
  { to: "/scope", label: "Scope" },
  { to: "/select", label: "Selection pack" },
  { to: "/plan", label: "Plan" },
  { to: "/deliver", label: "Deliver" },
  { to: "/benefit", label: "Benefit" },
] as const;

const ABOUT = [
  { to: "/demo", label: "How it works" },
  { to: "/framework", label: "Method" },
  { to: "/consultants", label: "For consultants" },
  { to: "/disclaimer", label: "Security and privacy" },
] as const;

function Column({
  title,
  links,
}: {
  title: string;
  links: readonly { to: string; label: string }[];
}) {
  return (
    <div>
      <h2 className="text-[14px] font-medium tracking-normal text-white">{title}</h2>
      <ul className="mt-3">
        {links.map((l) => (
          <li key={l.to}>
            <Link
              to={l.to}
              className="inline-block py-1.5 text-[15px] text-[#b9c2da] transition-colors hover:text-white"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The website's footer: every public page and every step of the product. */
export function SiteFooter({ feedback }: { feedback: string }) {
  return (
    <footer className="border-t border-white/12 bg-[#08102b] text-white print:hidden">
      <div
        className={`${WRAP} grid gap-x-10 gap-y-12 pb-12 pt-16 sm:grid-cols-3 lg:grid-cols-[minmax(0,2.2fr)_repeat(3,minmax(0,1fr))]`}
      >
        <div className="sm:col-span-3 lg:col-span-1">
          <span className="flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.015em]">
            <LogoMark className="size-6" />
            Easy Resource Planning
          </span>
          <p className="mt-4 max-w-[340px] text-[15px] leading-[1.6] text-[#b9c2da]">
            Current-state maps, scope and plan from your own workshop notes. Australian payroll and
            finance rules are in the library.
          </p>
        </div>
        <Column title="Product" links={PRODUCT} />
        <Column title="Library" links={LIBRARY} />
        <Column title="About" links={ABOUT} />
      </div>
      <div className={WRAP}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/12 py-6 text-[14px] text-[#b9c2da]">
          <span>ezrp.io</span>
          <a href={feedback} target="_blank" rel="noreferrer" className="hover:text-white">
            Send feedback
          </a>
          <ThemeToggle className="ml-auto grid size-9 place-items-center rounded-[5px] border border-white/25 text-[#b9c2da] transition-colors hover:border-white hover:text-white" />
        </div>
      </div>
    </footer>
  );
}
