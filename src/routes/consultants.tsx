import { createFileRoute, Link } from "@tanstack/react-router";

import { Glyph } from "@/components/site/glyph";
import { FirmCover } from "@/components/home/FirmCover";
import { OpenSample } from "@/components/sample/OpenSample";
import { SiteShell } from "@/components/SiteShell";
import {
  H2,
  LEAD,
  PageHead,
  PRIMARY,
  SectionHead,
  StartBand,
  TEXT_LINK,
  WRAP,
} from "@/components/site/parts";

const TITLE = "For ERP consultants · Easy Resource Planning";
const ABOUT =
  "For independent ERP consultants and small partners: maps, a scope and a plan from your own workshop notes, under your firm’s name, with every map step citing its source.";

export const Route = createFileRoute("/consultants")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: ABOUT },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: ABOUT },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://ezrp.io/consultants" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://ezrp.io/consultants" }],
  }),
  component: Consultants,
});

const STEP_JOBS = ["map", "map", "scope", "choose", "plan"] as const;
const ENGAGEMENT: { when: string; you: string; get: string }[] = [
  {
    when: "After the first workshop",
    you: "Drop in the spreadsheet, the transcript or your typed notes.",
    get: "Current-state swimlanes, with pain points marked and every step citing its cell or line.",
  },
  {
    when: "Before the second",
    you: "Check the maps, and take the gaps back to the people who do the work.",
    get: "A list of what the notes don’t say, written as questions for a named role.",
  },
  {
    when: "Agreeing the scope",
    you: "Decide what is in, what stays and what waits.",
    get: "A scope statement, fit and gap lines, integrations and a register of requirements for suppliers.",
  },
  {
    when: "Going to market",
    you: "Set the weights and run the process. ezrp never names, ranks or scores a supplier.",
    get: "A tender request, demo scripts from the client’s own processes and a blank scoring sheet.",
  },
  {
    when: "Running the programme",
    you: "Track the work and put changes through approval.",
    get: "A plan through five gates, a change register, status reports and a benefits register.",
  },
];

const HONEST: [string, string][] = [
  [
    "It drafts. You decide.",
    "Treat what it makes as a first draft to test with your client, not a finished deliverable. Every step can be edited, and earlier versions are kept.",
  ],
  [
    "Client notes need care.",
    "Take out people’s names, bank details and anything commercially sensitive first. The model needs roles, systems and steps, not names.",
  ],
  [
    "Some things aren’t in place yet.",
    "Shared projects with roles, single sign-on and independent certification are on that list. The security page has all of it.",
  ],
];

function Consultants() {
  return (
    <SiteShell>
      <PageHead
        title="Second workshop. Maps already drawn."
        aside={<OpenSample className={PRIMARY}>Open the sample project</OpenSample>}
      >
        For independent ERP consultants and small implementation partners. Notes in. Maps, a scope
        and a plan out. Your name on them.
      </PageHead>

      <div className={`${WRAP} space-y-24 pt-20 md:space-y-32 md:pt-28`}>
        <section aria-labelledby="engagement">
          <SectionHead id="engagement" title="One engagement. Start to finish.">
            You bring the questions and the judgement. ezrp does the typing up, and keeps every
            answer attached to where it came from.
          </SectionHead>
          <ol className="mt-10 border-t border-foreground md:mt-14">
            {ENGAGEMENT.map((e, i) => (
              <li
                key={e.when}
                className="grid gap-x-10 gap-y-3 border-b border-border py-6 md:grid-cols-[minmax(0,3fr)_minmax(0,4fr)_minmax(0,5fr)]"
              >
                <h3 className="flex items-center gap-3.5 text-[20px] font-medium tracking-[-0.018em]">
                  <Glyph job={STEP_JOBS[i] ?? "map"} />
                  {e.when}
                </h3>
                <p className="text-[16px] leading-[1.6] text-muted-foreground">{e.you}</p>
                <p className="text-[16px] leading-[1.6]">{e.get}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="name">
          <SectionHead id="name" title="Your firm on the cover. Not ours.">
            Files made in this mode leave our name and logo out, in the header, the footer and the
            file properties.
          </SectionHead>
          <div className="mt-10 md:mt-14">
            <FirmCover />
          </div>
        </section>

        <section
          aria-labelledby="honest"
          className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
        >
          <div>
            <h2 id="honest" className={H2}>
              What to know before you use it on a client.
            </h2>
            <p className={`${LEAD} mt-5`}>
              <Link to="/disclaimer" className={`${TEXT_LINK} text-foreground`}>
                Security and privacy in full
              </Link>
            </p>
          </div>
          <dl className="border-t border-foreground">
            {HONEST.map(([k, v]) => (
              <div key={k} className="border-b border-border py-5">
                <dt className="text-[19px] font-medium tracking-[-0.015em]">{k}</dt>
                <dd className="mt-1.5 max-w-[620px] text-[16px] leading-[1.6] text-muted-foreground">
                  {v}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <StartBand title="Try it on your last workshop.">
        Use notes you have already typed up by hand, and compare.
      </StartBand>
    </SiteShell>
  );
}
