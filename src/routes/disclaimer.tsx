import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { PageHead, WRAP } from "@/components/site/parts";
import { SiteShell } from "@/components/SiteShell";
import { RETENTION_DAYS } from "@/lib/account";

const TITLE = "Security and privacy: Easy Resource Planning";
const ABOUT =
  "What Easy Resource Planning stores, where it is kept, what the AI model sees, how connections to your tools work, and what is not in place yet.";

export const Route = createFileRoute("/disclaimer")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: ABOUT },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: ABOUT },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TrustPage,
});

const SECTIONS: { id: string; title: string }[] = [
  { id: "data", title: "What is stored and where" },
  { id: "ai", title: "What the AI model sees" },
  { id: "suppliers", title: "Who else handles your data" },
  { id: "connections", title: "Connections to your tools" },
  { id: "delete", title: "Keeping and deleting" },
  { id: "access", title: "Who can see your work" },
  { id: "not-yet", title: "Not in place yet" },
  { id: "advice", title: "Not legal or tax advice" },
];

function Section({ id, children }: { id: string; children: ReactNode }) {
  const title = SECTIONS.find((s) => s.id === id)?.title;
  return (
    <section id={id} className="scroll-mt-28">
      <h2 className="text-[26px] font-medium leading-[1.15] tracking-[-0.026em] md:text-[30px]">
        {title}
      </h2>
      <div className="mt-5 max-w-[760px] space-y-4 text-[16px] leading-[1.65] text-muted-foreground">
        {children}
      </div>
    </section>
  );
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="border-t border-foreground">
      {rows.map(([k, v]) => (
        <div
          key={k}
          className="grid gap-1 border-b border-border py-4 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)] sm:gap-8"
        >
          <dt className="font-medium text-foreground">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function TrustPage() {
  return (
    <SiteShell>
      <PageHead title="Security and privacy">
        What this product does with your files and your work, written so a security or procurement
        reviewer can check it. Where something is not in place yet, this page says so.
      </PageHead>
      <article
        className={`${WRAP} grid gap-x-16 gap-y-10 pb-20 pt-10 md:pb-28 md:pt-16 lg:grid-cols-[260px_minmax(0,1fr)]`}
      >
        <nav
          aria-label="On this page"
          className="flex flex-col gap-2.5 text-[15px] lg:sticky lg:top-28 lg:self-start"
        >
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {s.title}
            </a>
          ))}
        </nav>

        <div className="min-w-0 space-y-14 md:space-y-20">
          <Section id="data">
            <Facts
              rows={[
                [
                  "Your original files",
                  "Read in your browser. They are never uploaded to storage and never saved, signed in or not.",
                ],
                [
                  "Work while signed out",
                  "Held in the browser tab only, and closing the tab removes it. Text you ask us to map still goes to the AI model, and we keep the usage records below.",
                ],
                [
                  "Work while signed in",
                  "Maps, scope, plan, tracker and benefits are saved to your account so you can reopen them. When you answer a buyer's request, the questions, your answers and the short quotes behind them are saved too, but not the files. The database is hosted in Sydney, Australia.",
                ],
                [
                  "Sign-in",
                  "Google sign-in or email. We receive your name and email address, not your password to any other service.",
                ],
                [
                  "Usage records",
                  "For each AI request we keep the time, the kind of step, what it cost and, for a map, the name of the process. They sit against your account, or against a scrambled form of your internet address if you are not signed in. We do not sell data.",
                ],
                [
                  "How far visitors get",
                  "A random id in your browser records the steps reached (visit, sample, notes added, map, sign-in, scope, plan, download, limits hit), when, which site or campaign link you came from and the page you landed on, your browser language, time zone and screen size, and, from the request itself, your internet address, browser type and country. It never holds file names or anything you type. When you sign in it is linked to your account. It is due to be deleted after 13 months. Turn on Do Not Track or Global Privacy Control in your browser and the steps are still counted, so our totals are complete, but we keep none of those details: no internet address, browser type, country, language, time zone, screen size or landing page, only the random id, the step and which site you came from.",
                ],
              ]}
            />
          </Section>

          <Section id="ai">
            <p>
              To draw maps, draft scope, plans and registers, and answer requests, the text taken
              from your files and your answers is sent to Claude, an AI model made by Anthropic,
              through its commercial API. The files themselves are not sent, except for PDFs and
              pictures, which are sent a page at a time so they can be read.
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <b className="text-foreground">Training.</b> Anthropic says it does not, by default,{" "}
                <a
                  href="https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training"
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary hover:underline"
                >
                  train its models on what is sent through its commercial products
                </a>
                .
              </li>
              <li>
                <b className="text-foreground">How long it is kept there.</b> Anthropic says it{" "}
                <a
                  href="https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data"
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary hover:underline"
                >
                  deletes API inputs and outputs within 30 days
                </a>
                , and can keep them longer where the law requires it or where something is flagged
                as breaking its usage policy.
              </li>
              <li>
                <b className="text-foreground">Where.</b> The AI model is run by an overseas company
                and your text may be processed outside Australia. We do not control the region.
              </li>
              <li>
                <b className="text-foreground">Your own key.</b> If you add your own AI key, your
                requests run on your account with Anthropic and under your terms with them.
              </li>
            </ul>
            <p>
              <b className="text-foreground">Working with client notes?</b> Take out people’s names,
              bank details and anything commercially sensitive before you add them. The model needs
              roles, systems and steps, not names. A scanned page is sent as it is, names included.
            </p>
            <p>
              Each output cites the place in your files it came from, so a reader can check a claim
              against the source. Generated work is a draft for people to review. It is not a
              decision, and it can be wrong.
            </p>
            <p>
              Sources for the vendor gotchas are found by a web search limited to recognised
              publishers, such as regulators, standards bodies and ERP vendors, and we show only
              pages that search returned. A gotcha with no page found says so.
            </p>
            <p>
              The Library learns from projects only when you tick{" "}
              <b className="text-foreground">Help us learn from my data</b> on the project page.
              Lessons are stripped of names in your browser and reviewed by a person before anything
              is published.
            </p>
          </Section>

          <Section id="suppliers">
            <p>These companies handle data so the service can run.</p>
            <Facts
              rows={[
                ["Anthropic", "The AI model. Receives the text described above."],
                [
                  "Supabase",
                  "The database and sign-in. Holds accounts, saved work and usage records, in Sydney.",
                ],
                ["Lovable", "Hosts the website and runs its server code."],
                [
                  "Google",
                  "Google sign-in, if you use it, web fonts, and page view statistics through Google Analytics.",
                ],
                [
                  "Atlassian and Microsoft",
                  "Only if you connect them, and only what you choose to send or open.",
                ],
              ]}
            />
          </Section>

          <Section id="connections">
            <p>
              A connection lets you send work to a tool such as Jira without downloading a file. You
              approve it on the vendor's own sign-in page, and we never see your password.
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                We ask only for the access the feature needs, and the vendor shows it to you first.
              </li>
              <li>
                Access tokens are encrypted before they are stored and are used only by our server.
              </li>
              <li>
                Nothing is sent to a connected tool until you press Send, Publish or Save. Nothing
                is read from one unless you open or pick something there, or choose a place to
                watch.
              </li>
              <li>
                A watched place is a Microsoft 365 folder or a Confluence space you choose. It is
                checked when you open the project or press Check now, and never while the project is
                closed. A check reads names, dates, links and who last changed each file or page.
                That list is saved with your project so the next check can tell what is new.
              </li>
              <li>
                The text of a file or page in a watched place is read only when it is assessed. You
                press Assess, or you turn on Assess automatically for that place, which is off until
                you do. The text then goes to the AI model the same way as an uploaded file,
                together with a summary of your saved project. We save the assessment and the short
                quotes in it, not the file or its text. If the same text answers one of your open
                questions, that answer and its quote are saved for you to confirm.
              </li>
              <li>Audio and video in a watched place are never opened or sent to the AI model.</li>
              <li>
                Files you pick from Microsoft 365 pass through our server to your browser and are
                not stored. Files you save there pass through it the same way.
              </li>
              <li>
                You can disconnect at any time on the{" "}
                <Link to="/app/project" className="text-primary hover:underline">
                  project page
                </Link>
                . That wipes our copy of the tokens. To withdraw the approval itself, remove the app
                in your account with that vendor.
              </li>
            </ul>
          </Section>

          <Section id="delete">
            <p>
              Deleting a project or your account takes it out of view straight away. It can be
              restored for {RETENTION_DAYS} days, in case it was a mistake, and after that it is due
              to be removed for good. Archived projects are kept until you delete them.
            </p>
            <p>
              To have something removed sooner, or to ask what we hold about you, email{" "}
              <a
                href="mailto:trevin@nimaladasa.org?subject=EZRP%20data%20request"
                className="text-primary hover:underline"
              >
                trevin@nimaladasa.org
              </a>
              .
            </p>
            <p>
              Every download is an ordinary Word, Excel, PowerPoint, PDF, draw.io or BPMN file, and
              the whole project can be taken out as one zip, so your work is never locked in.
            </p>
          </Section>

          <Section id="access">
            <p>
              A saved project can be opened by the account that made it, by the people that account
              shares it with, and by the administrators who run the service, who can open saved
              projects to support and fix the product. Administrators are a short named list.
            </p>
            <p>
              Only the owner can share a project. Each person is given one role: view, approve or
              edit. The database enforces the role on every read and write, not only the page. An
              invitation is a link that works once, for one email address, for 14 days, and we keep
              only a one-way fingerprint of it. Taking somebody off ends their access straight away,
              though it can't take back anything they already downloaded.
            </p>
            <p>
              People on a project see all of it, including quotes from your notes, the activity log
              and one another's names and email addresses. An approval is recorded with the
              signed-in account and our server's time, and can't be edited or removed in the
              product. It stays with the project, under the name and email it was made with, if that
              person is taken off or deletes their account.
            </p>
          </Section>

          <Section id="not-yet">
            <p>
              These are common requirements for larger organisations. They are not in place today,
              and we would rather say so than have you find out later.
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>Single sign-on with SAML, and sign-in with a Microsoft work account.</li>
              <li>
                Team accounts owned by an organisation. Projects are shared one at a time, by the
                person who made them, and the people invited sign in with Google.
              </li>
              <li>
                A tamper-proof audit log held on our servers. Each project keeps an activity log you
                can export, but it is a working record kept with the project.
              </li>
              <li>An independent security certification such as SOC 2 or ISO 27001.</li>
              <li>A signed data processing agreement.</li>
            </ul>
            <p>
              Until they are, treat this as a tool for working material rather than for records that
              are classified or legally restricted. If a client agreement limits who may handle
              their material, check it against the list of suppliers above before you start.
            </p>
          </Section>

          <Section id="advice">
            <p>
              The guides and generated outputs are practitioner guidance for scoping and delivery.
              They are not legal, tax or financial advice. Australian payroll, superannuation,
              Single Touch Payroll, payroll tax, leave and award topics change often, and your facts
              matter, so check the current instrument before you configure anything.
            </p>
            <p>
              Where a topic depends on a published rate or threshold, the guides name the source and
              the decision rather than a figure that will go stale. For what changes by state and
              territory, start at{" "}
              <Link to="/locales" className="text-primary hover:underline">
                Locales
              </Link>
              .
            </p>
          </Section>
        </div>
      </article>
    </SiteShell>
  );
}
