import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";

import { ChangePanel } from "@/components/home/ChangeDemo";
import { DocSheet } from "@/components/home/Deliverables";
import { ProcessEvidence } from "@/components/home/ProcessEvidence";
import { JobTiles } from "@/components/jobs/JobTiles";
import { OpenSample } from "@/components/sample/OpenSample";
import { SiteShell } from "@/components/SiteShell";
import { H2, PRIMARY, SECONDARY, StartBand, WRAP } from "@/components/site/parts";
import { Questions } from "@/components/site/Questions";
import { guideBySlug } from "@/content/guides";
import { jobBySlug, tint, type Job } from "@/content/jobs";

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

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="border-t border-foreground pt-5">
      <h3 className="text-[20px] font-medium tracking-[-0.018em]">{title}</h3>
      <ul className="mt-3">
        {items.map((i) => (
          <li
            key={i}
            className="border-b border-border py-3 text-[16px] leading-[1.5] last:border-0"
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
      {/* The colour runs behind the top of the working piece, so it reads as part of the opening. */}
      <header className="on-colour" style={tint(job.id)}>
        <div
          className={`${WRAP} grid gap-x-14 gap-y-6 pb-44 pt-12 md:pb-56 md:pt-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end`}
        >
          <h1 className="text-balance text-[40px] font-medium leading-[1.02] tracking-[-0.042em] md:text-[66px]">
            {job.title}
          </h1>
          <div className="max-w-[540px]">
            <p className="text-pretty text-[17px] leading-[1.6] text-foreground/90">{job.lead}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <OpenSample to={job.open} className={PRIMARY}>
                {job.openLabel}
              </OpenSample>
              <Link to="/" hash="start" className={SECONDARY}>
                Use your own notes
              </Link>
            </div>
          </div>
        </div>
      </header>
      <div className={`${WRAP} -mt-32 md:-mt-40`}>
        <Working key={job.id} job={job} />
        <p className="mt-4 text-[14px] text-muted-foreground">
          From the sample project. Northbank Water is made up.
        </p>
      </div>

      <div className={`${WRAP} space-y-24 pt-20 md:space-y-32 md:pt-28`}>
        <section aria-label="What goes in and what comes out">
          <div className="grid gap-x-10 gap-y-12 md:grid-cols-3">
            <List title="What you bring" items={job.bring} />
            <List title="What you get" items={job.get} />
            <List title="What stays with you" items={job.yours} />
          </div>
        </section>

        <section
          aria-labelledby="steps"
          className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
        >
          <h2 id="steps" className={H2}>
            How it goes.
          </h2>
          <ol className="border-t border-foreground">
            {job.steps.map(([name, text], i) => (
              <li
                key={name}
                className="grid grid-cols-[44px_minmax(0,1fr)] border-b border-border py-5"
              >
                <span className="text-[20px] font-medium tabular-nums text-primary">{i + 1}</span>
                <span>
                  <span className="block text-[20px] font-medium tracking-[-0.018em]">{name}</span>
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
            <h2 id="reading" className={H2}>
              Read up first.
            </h2>
            <ul className="mt-8 grid gap-x-10 md:grid-cols-3">
              {reading.map((g) => (
                <li key={g.slug} className="border-t border-foreground pb-6 pt-5">
                  <Link
                    to="/guides/$slug"
                    params={{ slug: g.slug }}
                    className="text-[20px] font-medium tracking-[-0.018em] underline-offset-4 hover:underline"
                  >
                    {g.topic}
                  </Link>
                  {g.definition && (
                    <p className="mt-2 line-clamp-3 text-[15.5px] leading-[1.55] text-muted-foreground">
                      {g.definition}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="next">
          <h2 id="next" className={`${H2} mb-8`}>
            Then what?
          </h2>
          <JobTiles except={job.id} />
        </section>
      </div>

      <StartBand title="Try it on your own notes.">
        A spreadsheet, a transcript or a page of typing is enough. Your first map needs no account.
      </StartBand>
    </SiteShell>
  );
}
