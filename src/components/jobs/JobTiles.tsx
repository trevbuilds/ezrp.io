import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { gates } from "@/content/build";
import { jobs, tint, type JobId } from "@/content/jobs";
import { benefits, plan, scope } from "@/content/sample-project/programme";
import { CRITERIA } from "@/content/selection";
import { fitLabel } from "@/lib/import/phase2";

const gap = scope.lines.find((l) => l.fit === "gap") ?? scope.lines[0]!;
const benefit = benefits.benefits[0]!;
const most = Math.max(...gates.map((_, i) => plan.tasks.filter((t) => t.gate === i + 1).length));

/** A scrap of the real output for each job, all from the sample project. */
const PEEK: Record<JobId, ReactNode> = {
  map: (
    <p className="text-[19px] font-medium leading-[1.5] tracking-[-0.015em]">
      <mark className="bg-[var(--marker)] box-decoration-clone px-1.5 py-0.5 text-[#0f2a20]">
        “I fix about one in five scans by hand.”
      </mark>
      <span className="mt-2 block text-[14px] font-normal text-foreground/85">
        Becomes step 3, a pain point
      </span>
    </p>
  ),
  scope: (
    <p className="text-[16px] leading-[1.45]">
      <span className="line-clamp-2 text-[17px] font-medium">{gap.text}</span>
      <span className="mt-2 block text-[14px] text-foreground/85">
        {gap.id}, {fitLabel[gap.fit].toLowerCase()}
      </span>
    </p>
  ),
  choose: (
    <table className="w-full text-left text-[14.5px]">
      <tbody>
        {CRITERIA.slice(0, 3).map((c) => (
          <tr key={c.id} className="border-b border-foreground/20 last:border-0">
            <th scope="row" className="py-1.5 pr-3 font-normal">
              {c.name}
            </th>
            <td className="w-16 py-1.5">
              <span className="block h-5 border border-dashed border-foreground/50" />
              <span className="sr-only">Blank, for your panel to score</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  ),
  plan: (
    <ul className="space-y-1.5 text-[14px]">
      {gates.map((g, i) => {
        const n = plan.tasks.filter((t) => t.gate === i + 1).length;
        return (
          <li key={g.name} className="grid grid-cols-[132px_minmax(0,1fr)_auto] items-center gap-2">
            <span className="truncate">{g.name}</span>
            <span className="h-2.5 bg-foreground/85" style={{ width: `${(n / most) * 100}%` }} />
            <span className="tabular-nums text-foreground/85">{n}</span>
          </li>
        );
      })}
    </ul>
  ),
  change: (
    <p>
      <span className="text-[17px] text-foreground/80 line-through">1 June</span>
      <span className="ml-3 text-[28px] font-medium tracking-[-0.03em]">15 June</span>
      <span className="mt-1.5 block text-[14px] text-foreground/85">
        Go-live, if the request is approved
      </span>
    </p>
  ),
  benefits: (
    <p>
      <span className="text-[17px] text-foreground/80">{benefit.baseline} to</span>
      <span className="ml-2 text-[28px] font-medium tracking-[-0.03em]">{benefit.target}</span>
      <span className="mt-1.5 block text-[14px] text-foreground/85">{benefit.title}</span>
    </p>
  ),
};

/** The six jobs, each with a scrap of what it makes. */
export function JobTiles({ except }: { except?: JobId }) {
  return (
    <ul className={`grid gap-3 sm:grid-cols-2 ${except ? "lg:grid-cols-5" : "lg:grid-cols-3"}`}>
      {jobs
        .filter((j) => j.id !== except)
        .map((j) => (
          <li key={j.id}>
            <Link
              to="/use-cases/$job"
              params={{ job: j.slug }}
              style={tint(j.id)}
              className={`on-colour group flex h-full flex-col rounded-[6px] p-6 transition-shadow hover:shadow-[inset_0_0_0_2px_var(--foreground)] ${
                except ? "min-h-[150px]" : "min-h-[270px] md:p-7"
              }`}
            >
              <h3
                className={`font-medium leading-[1.15] tracking-[-0.022em] ${except ? "text-[19px]" : "text-[24px]"}`}
              >
                {j.name}
              </h3>
              <span className="mt-1.5 text-[15px] leading-[1.45] text-foreground/85">{j.note}</span>
              {!except && <div className="mt-auto pt-8">{PEEK[j.id]}</div>}
            </Link>
          </li>
        ))}
    </ul>
  );
}
