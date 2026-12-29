import { Link } from "@tanstack/react-router";

import { LogoMark } from "@/components/Logo";
import { jobs } from "@/content/jobs";

import { LIBRARY } from "./SiteHeader";
import { ThemeToggle } from "./ThemeToggle";
import { Aurora, WRAP } from "./parts";

const USES = jobs.map((j) => ({ to: `/use-cases/${j.slug}`, label: j.name }));

const ABOUT = [
  { to: "/product", label: "Everything ezrp does" },
  { to: "/pricing", label: "Pricing" },
  { to: "/demo", label: "How it works" },
  { to: "/examples", label: "Examples" },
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
              className="inline-block py-1.5 text-[15px] text-[#a9aea9] transition-colors hover:text-white"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The website's footer: every public page, starting with the jobs people come for. */
export function SiteFooter({ feedback }: { feedback: string }) {
  return (
    <footer className="px-2 pb-2 pt-2 print:hidden md:px-3 md:pb-3 md:pt-3">
      <div className="dark relative isolate rounded-[28px] bg-[var(--night)] text-white">
        <Aurora quiet />
        <div
          className={`${WRAP} grid gap-x-10 gap-y-12 pb-12 pt-16 sm:grid-cols-3 lg:grid-cols-[minmax(0,2.2fr)_repeat(3,minmax(0,1fr))]`}
        >
          <div className="sm:col-span-3 lg:col-span-1">
            <span className="flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.015em]">
              <LogoMark className="size-6" />
              Easy Resource Planning
            </span>
            <p className="mt-4 max-w-[340px] text-[15px] leading-[1.6] text-[#a9aea9]">
              Current-state maps, scope and plan from your own workshop notes. Australian payroll
              and finance rules are in the library.
            </p>
          </div>
          <Column title="Use cases" links={USES} />
          <Column title="Library" links={LIBRARY} />
          <Column title="About" links={ABOUT} />
        </div>
        <div className={WRAP}>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/12 py-6 text-[14px] text-[#a9aea9]">
            <span>ezrp.io</span>
            <a href={feedback} target="_blank" rel="noreferrer" className="hover:text-white">
              Send feedback
            </a>
            <ThemeToggle className="ml-auto grid size-9 place-items-center rounded-[5px] border border-white/25 text-[#a9aea9] transition-colors hover:border-white hover:text-white" />
          </div>
        </div>
      </div>
    </footer>
  );
}
