import { Link } from "@tanstack/react-router";

import { CARD } from "@/components/site/parts";
import { jobs, tint, type JobId } from "@/content/jobs";

/** The other jobs, as plain cards. The dot is that job's colour wherever it appears. */
export function JobTiles({ except }: { except?: JobId }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {jobs
        .filter((j) => j.id !== except)
        .map((j) => (
          <li key={j.id}>
            <Link
              to="/use-cases/$job"
              params={{ job: j.slug }}
              className={`${CARD} flex h-full min-h-[150px] flex-col p-6 transition-shadow hover:shadow-[0_2px_20px_rgba(0,0,0,.1)]`}
            >
              <span aria-hidden className="size-3 rounded-full" style={tint(j.id)} />
              <h3 className="mt-4 text-[18px] leading-[1.2] tracking-[-0.015em]">{j.name}</h3>
              <span className="mt-1.5 text-[14.5px] leading-[1.45] text-muted-foreground">
                {j.note}
              </span>
            </Link>
          </li>
        ))}
    </ul>
  );
}
