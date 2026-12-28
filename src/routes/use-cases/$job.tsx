import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";

import { PackageCheck, Upload, UserCheck, type LucideIcon } from "lucide-react";
import { Glyph } from "@/components/site/glyph";
import { ChangePanel } from "@/components/home/ChangeDemo";
import { DocSheet } from "@/components/home/Deliverables";
import { ProcessEvidence } from "@/components/home/ProcessEvidence";
import { JobTiles } from "@/components/jobs/JobTiles";
import { OpenSample } from "@/components/sample/OpenSample";
import { SiteShell } from "@/components/SiteShell";
import {
  CARD,
  LEAD,
  PRIMARY,
  SECONDARY,
  SectionHead,
  StartBand,
  WRAP,
} from "@/components/site/parts";
import { Questions } from "@/components/site/Questions";
import { guideBySlug } from "@/content/guides";
import { jobBySlug, tint, type Job, type JobId } from "@/content/jobs";

export const Route = createFileRoute("/use-cases/$job")({
  loader: ({ params }) => {
    if (!jobBySlug.has(params.job)) throw notFound();
  },
  head: ({ params }) => {
    const job = jobBySlug.get(params.job);
    if (!job) return {};
    const title = `${job.name} · Easy Resource Planning`;
    const url = `https://ezrp.io/use-cases/${job.slug}`;
    return {
      meta: [
        { title },
        { name: "description", content: job.description },
        { property: "og:title", content: title },
        { property: "og:description", content: job.description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: UseCase,
});

/** The job itself, working, on the sample project's data. */
function Working({ job }: { job: Job }) {
  const navigate = useNavigate();
  if (job.id === "map")
    return <ProcessEvidence onOwnNotes={() => void navigate({ to: "/", hash: "start" })} />;
  if (job.id === "change") return <ChangePanel />;
  const doc = { scope: "scope", choose: "register", plan: "plan", benefits: "benefits" }[job.id];
  return <DocSheet id={doc} wide />;
}

function List({
  title,
  items,
  icon,
  job,
}: {
  title: string;
  items: string[];
  icon: LucideIcon;
  job: JobId;
}) {
  return (
    <div className={`${CARD} p-7`}>
      <Glyph icon={icon} job={job} size="lg" className="mb-5" />
      <h3 className="text-[22px] tracking-[-0.018em]">{title}</h3>
      <ul className="mt-3">
        {items.map((i) => (
          <li
            key={i}
            className="border-b border-border py-3 text-[15.5px] leading-[1.5] text-muted-foreground last:border-0"
          >
            {i}
          </li>
        ))}
      </ul>
    </div>
  );
}

function UseCase() {
  const { job: slug } = Route.useParams();
  const job = jobBySlug.get(slug)!;
  const reading = job.guides.flatMap((s) => guideBySlug.get(s) ?? []);
  return (
    <SiteShell>
      <header className={`${WRAP} pb-12 pt-14 text-center md:pb-16 md:pt-24`}>
        <p className="mx-auto flex w-fit items-center gap-2 rounded-full border border-foreground/15 bg-[var(--panel)] py-1.5 pl-1.5 pr-3.5 text-[13.5px]">
          <Glyph job={job.id} size="sm" />
          {job.name}
        </p>
        <h1 className="statement mx-auto mt-6 max-w-[820px] text-balance text-[40px] leading-[1.08] md:text-[60px]">
          {job.title}
        </h1>
        <p className={`${LEAD} mx-auto mt-5 max-w-[600px]`}>{job.lead}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <OpenSample to={job.open} className={PRIMARY}>
            {job.openLabel}
          </OpenSample>
          <Link to="/" hash="start" className={SECONDARY}>
            Use your own notes
          </Link>
        </div>
      </header>
      <div className="px-2 md:px-3">
        <div className="rounded-[28px] py-6 md:py-14" style={tint(job.id)}>
          <div className={WRAP}>
            <div className="text-foreground">
              <Working key={job.id} job={job} />
            </div>
            <p className="mt-5 text-center text-[14px]">
              From the sample project. Northbank Water is made up.
            </p>
          </div>
        </div>
      </div>

      <div className={`${WRAP} space-y-28 pt-28 md:space-y-44 md:pt-44`}>
        <section aria-label="What goes in and what comes out">
          <div className="grid gap-3 md:grid-cols-3">
            <List title="What you bring" items={job.bring} icon={Upload} job={job.id} />
            <List title="What you get" items={job.get} icon={PackageCheck} job={job.id} />
            <List title="What stays with you" items={job.yours} icon={UserCheck} job={job.id} />
          </div>
        </section>

        <section aria-labelledby="steps">
          <SectionHead id="steps" title="How it goes." />
          <ol className="mx-auto mt-10 max-w-[760px] space-y-2.5 md:mt-14">
            {job.steps.map(([name, text], i) => (
              <li key={name} className={`${CARD} grid grid-cols-[52px_minmax(0,1fr)] px-6 py-5`}>
                <span className="statement text-[28px] leading-none tabular-nums">{i + 1}</span>
                <span>
                  <span className="block text-[19px] tracking-[-0.015em]">{name}</span>
                  <span className="mt-1 block text-[16px] leading-[1.6] text-muted-foreground">
                    {text}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <Questions title="Questions people ask." items={job.questions} />

        {reading.length > 0 && (
          <section aria-labelledby="reading">
            <SectionHead id="reading" title="Read up first." />
            <ul className="mt-10 grid gap-3 md:mt-14 md:grid-cols-3">
              {reading.map((g) => (
                <li key={g.slug}>
                  <Link
                    to="/guides/$slug"
                    params={{ slug: g.slug }}
                    className={`${CARD} block h-full p-6 transition-shadow hover:shadow-[0_2px_20px_rgba(0,0,0,.1)]`}
                  >
                    <span className="text-[20px] tracking-[-0.018em]">{g.topic}</span>
                    {g.definition && (
                      <span className="mt-2 line-clamp-3 block text-[15px] leading-[1.55] text-muted-foreground">
                        {g.definition}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="next">
          <SectionHead id="next" title="Then what?" />
          <div className="mt-10 md:mt-14">
            <JobTiles except={job.id} />
          </div>
        </section>
      </div>

      <StartBand title="Try it on your own notes.">
        A spreadsheet, a transcript or a page of typing is enough. Your first map needs no account.
      </StartBand>
    </SiteShell>
  );
}
