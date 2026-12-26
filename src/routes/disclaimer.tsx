import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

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
  { id: "connections", title: "Connections to your tools" },
  { id: "delete", title: "Keeping and deleting" },
  { id: "access", title: "Who can see your work" },
  { id: "not-yet", title: "Not in place yet" },
  { id: "advice", title: "Not legal or tax advice" },
];

function Section({ id, children }: { id: string; children: ReactNode }) {
  const title = SECTIONS.find((s) => s.id === id)?.title;
  return (
    <section id={id} className="scroll-mt-24 border-t border-border pt-8">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-border rounded-lg border border-border bg-white">
      {rows.map(([k, v]) => (
        <div
          key={k}
          className="grid gap-1 p-3 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] sm:gap-4"
        >
          <dt className="font-semibold text-foreground">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function TrustPage() {
  return (
    <SiteShell>
      <article className="mx-auto max-w-3xl px-5 pt-12 pb-6">
        <p className="label-xs">Trust</p>
        <h1 className="mt-3 text-3xl font-bold leading-tight md:text-4xl">Security and privacy</h1>
        <p className="mt-5 text-lg text-muted-foreground">
          What this product does with your files and your work, written so a security or procurement
          reviewer can check it. Where something is not in place yet, this page says so.
        </p>

        <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="text-primary hover:underline">
              {s.title}
            </a>
          ))}
        </nav>

        <div className="mt-10 space-y-8">
          <Section id="data">
            <Facts
              rows={[
                [
                  "Your original files",
                  "Read in your browser. They are never uploaded to storage and never saved, signed in or not.",
                ],
                [
                  "Work while signed out",
                  "Held in the browser tab only. Closing the tab removes it. Nothing is saved on our side.",
                ],
                [
                  "Work while signed in",
                  "Maps, scope, plan, tracker and benefits are saved to your account so you can reopen them. The database is hosted in Sydney, Australia.",
                ],
                [
                  "Sign-in",
                  "Google sign-in or email. We receive your name and email address, not your password to any other service.",
                ],
                [
                  "Usage records",
                  "We record page views and how many AI requests an account makes, to run the service and keep it within budget. We do not sell data.",
                ],
              ]}
            />
          </Section>

          <Section id="ai">
            <p>
              To draw maps and draft scope, plans and registers, the text taken from your files and
              your answers is sent to a commercial AI model through its API. The files themselves
              are not sent, except for PDFs and pictures, which are sent a page at a time so they
              can be read.
            </p>
            <p>
              Each output cites the place in your files it came from, so a reader can check a claim
              against the source. Generated work is a draft for people to review. It is not a
              decision, and it can be wrong.
            </p>
            <p>
              The Library learns from projects only when you tick{" "}
              <b className="text-foreground">Help us learn from my data</b> on the project page.
              Lessons are stripped of names in your browser and reviewed by a person before anything
              is published.
            </p>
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
                is read from it in the background.
              </li>
              <li>
                Files you pick from Microsoft 365 pass through our server to your browser and are
                not stored. Files you save there pass through it the same way.
              </li>
              <li>
                You can disconnect at any time on the{" "}
                <Link to="/project" className="text-primary hover:underline">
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
              Every download is an ordinary Word, Excel, PowerPoint, PDF, draw.io or BPMN file, and
              the whole project can be taken out as one zip, so your work is never locked in.
            </p>
          </Section>

          <Section id="access">
            <p>
              A saved project can be opened only by the account that made it. The people who run the
              service can open saved projects to support and fix the product.
            </p>
          </Section>

          <Section id="not-yet">
            <p>
              These are common requirements for larger organisations. They are not in place today,
              and we would rather say so than have you find out later.
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>Single sign-on with SAML, and sign-in with a Microsoft work account.</li>
              <li>Sharing a project with a team, with roles for who can view, edit and approve.</li>
              <li>
                A tamper-proof audit log held on our servers. Each project keeps an activity log you
                can export, but it is a working record kept with the project.
              </li>
              <li>An independent security certification such as SOC 2 or ISO 27001.</li>
              <li>A signed data processing agreement and a published list of suppliers.</li>
            </ul>
            <p>
              Until they are, treat this as a tool for working material rather than for records that
              are classified or legally restricted.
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
