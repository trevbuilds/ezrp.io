import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { SiteShell } from "@/components/SiteShell";
import { SCENES } from "@/components/sample/film";
import { OpenSample } from "@/components/sample/OpenSample";
import { SampleProject } from "@/components/sample/SampleProject";
import { ThreadPicker } from "@/components/sample/ThreadPicker";
import { THREADS } from "@/components/sample/threads";
import { WhatIf } from "@/components/sample/WhatIf";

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

const DISPLAY = "font-['IBM_Plex_Sans_Condensed','IBM_Plex_Sans',sans-serif] font-bold";

/** What someone can take away from each step, all of it real in the workspace. */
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
    <SiteShell
      hero={
        <div className="px-4 pb-12 md:px-12 md:pb-16">
          <div className="mx-auto max-w-[1248px]">
            <h1
              className={`${DISPLAY} max-w-[940px] text-balance pt-7 text-[36px] leading-none tracking-[-0.015em] sm:text-[46px] lg:pt-9 lg:text-[56px]`}
            >
              Watch one project go from notes to results.
            </h1>
            <div className="mb-5 mt-4 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
              <p className="max-w-[560px] flex-[1_1_360px] text-[17px] leading-relaxed text-[#c9cee0]">
                Northbank Water is made up. The maps, scope, plan and numbers are what ezrp makes
                from a workshop spreadsheet like theirs.
              </p>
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
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <OpenSample className="inline-flex min-h-12 items-center gap-2 whitespace-nowrap rounded-lg bg-[#c9501d] px-[22px] text-[15px] font-semibold text-white hover:bg-[#b4471a]">
                Open this project and look around
                <ArrowRight className="size-4" />
              </OpenSample>
              <span className="text-[14.5px] text-[#c9cee0]">
                It opens in the real workspace with every step already made. No sign-in.
              </span>
            </div>
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-[1344px] px-4 md:px-12">
        <section className="pt-16 md:pt-24">
          <WhatIf />
        </section>

        <section className="pt-20 md:pt-28">
          <h2 className={`${DISPLAY} max-w-[760px] text-[34px] leading-[1.04] md:text-[48px]`}>
            Everything it makes is yours to take.
          </h2>
          <dl className="mt-8">
            {TAKE.map((x) => (
              <div
                key={x.step}
                className="grid gap-x-8 gap-y-0.5 border-t border-border py-4 last:border-b md:grid-cols-[120px_minmax(0,1fr)_auto] md:items-baseline"
              >
                <dt className="text-[17px] font-semibold">{x.step}</dt>
                <dd className="text-[16px]">{x.what}</dd>
                <dd className="text-[14.5px] text-muted-foreground">{x.as}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="ezrp-hero mt-20 flex flex-wrap items-center justify-between gap-x-10 gap-y-7 rounded-3xl px-6 py-12 text-[#f6f1ea] md:px-14 md:py-16">
          <div className="max-w-[620px]">
            <h2 className={`${DISPLAY} text-balance text-[34px] leading-none md:text-[48px]`}>
              Now do it with your own notes.
            </h2>
            <p className="mt-4 text-[16.5px] leading-relaxed text-[#c9cee0]">
              A workshop spreadsheet, a slide deck or a page of typed notes is enough to start.
            </p>
          </div>
          <Link
            to="/"
            hash="start"
            className="inline-flex min-h-12 items-center rounded-lg bg-[#c9501d] px-[22px] text-[15px] font-semibold text-white hover:bg-[#b4471a]"
          >
            Drop in your notes
          </Link>
        </section>
      </div>
    </SiteShell>
  );
}
