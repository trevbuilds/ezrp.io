import { createFileRoute } from "@tanstack/react-router";

import { Glyph } from "@/components/site/glyph";
import { type JobId } from "@/content/jobs";
import { SiteShell } from "@/components/SiteShell";
import { SCENES } from "@/components/sample/film";
import { OpenSample } from "@/components/sample/OpenSample";
import { SampleProject } from "@/components/sample/SampleProject";
import { ThreadPicker } from "@/components/sample/ThreadPicker";
import { THREADS } from "@/components/sample/threads";
import { WhatIf } from "@/components/sample/WhatIf";
import { PageHead, PRIMARY, SectionHead, StartBand, WRAP } from "@/components/site/parts";

const TITLE = "Watch one project go from notes to results · EZRP";
const ABOUT =
  "A made-up water utility, from workshop notes to process maps, scope, plan, delivery and benefits. No sign-in and nothing to upload.";

type DemoSearch = { follow?: string; step?: string };

/** The whole sample project, playable. Links can open it on one problem or one step. */
export const Route = createFileRoute("/demo")({
  validateSearch: (search: Record<string, unknown>): DemoSearch => {
    const follow = THREADS.find((x) => x.id === search["follow"])?.id;
    const step = SCENES.find((x) => x.key === search["step"])?.key;
    return { ...(follow ? { follow } : {}), ...(step ? { step } : {}) };
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: ABOUT },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: ABOUT },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://ezrp.io/demo" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://ezrp.io/demo" }],
  }),
  component: Demo,
});

/** What someone can take away from each step, all of it real in the workspace. */
const TAKE_JOB: Record<string, JobId> = {
  Map: "map",
  Scope: "scope",
  Plan: "plan",
  Deliver: "change",
  Benefit: "benefits",
};
const TAKE: { step: string; what: string; as: string }[] = [
  {
    step: "Map",
    what: "Every process, with the note behind each step",
    as: "PNG, SVG, PDF or Excel",
  },
  {
    step: "Scope",
    what: "What fits, what needs setting up and what is missing",
    as: "Word or Excel",
  },
  { step: "Plan", what: "Tasks, owners, risks and gates", as: "Excel or PowerPoint" },
  { step: "Deliver", what: "Where each task and risk stands", as: "Excel, PowerPoint or PDF" },
  { step: "Benefit", what: "Baselines, targets and who owns them", as: "Excel, PowerPoint or PDF" },
];

function Demo() {
  const { follow, step } = Route.useSearch();
  const navigate = Route.useNavigate();
  const thread = THREADS.find((x) => x.id === follow) ?? THREADS[0]!;
  const start = Math.max(
    0,
    SCENES.findIndex((x) => x.key === step),
  );

  return (
    <SiteShell>
      <PageHead title="One project. Notes to results.">
        Northbank Water is made up. The maps, scope, plan and numbers are what ezrp makes from a
        workshop spreadsheet like theirs.
      </PageHead>

      <div className={`${WRAP} space-y-24 pt-8 md:space-y-32 md:pt-10`}>
        <section aria-label="The sample project">
          <div className="mb-5">
            <ThreadPicker
              value={thread}
              onPick={(x) =>
                void navigate({
                  search: (prev) => ({ ...prev, follow: x.id }),
                  replace: true,
                  resetScroll: false,
                })
              }
            />
          </div>
          <SampleProject thread={thread} start={start} />
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <OpenSample className={PRIMARY}>Open this project and look around</OpenSample>
            <span className="text-[15px] text-muted-foreground">
              It opens in the real workspace with every step already made. No sign-in.
            </span>
          </div>
        </section>

        <WhatIf />

        <section aria-labelledby="take">
          <SectionHead id="take" title="Everything it makes. Yours to take.">
            Ordinary files, in the formats your team already opens.
          </SectionHead>
          <dl className="mt-10 border-t border-foreground md:mt-14">
            {TAKE.map((x) => (
              <div
                key={x.step}
                className="grid gap-x-8 gap-y-1 border-b border-border py-5 md:grid-cols-[170px_minmax(0,1fr)_auto] md:items-center"
              >
                <dt className="flex items-center gap-3 text-[19px] font-medium tracking-[-0.018em]">
                  <Glyph job={TAKE_JOB[x.step] ?? "map"} size="sm" />
                  {x.step}
                </dt>
                <dd className="text-[16px]">{x.what}</dd>
                <dd className="text-[15px] text-muted-foreground">{x.as}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <StartBand title="Now yours.">
        A workshop spreadsheet, a slide deck or a page of typed notes is enough to start.
      </StartBand>
    </SiteShell>
  );
}
