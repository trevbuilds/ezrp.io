import { useState, type ReactNode } from "react";

import { LogoMark } from "@/components/Logo";
import { SectionHead } from "@/components/site/parts";
import { gates } from "@/content/build";
import { sampleSession } from "@/content/sample-project";
import { benefits, plan, scope } from "@/content/sample-project/programme";
import { fitLabel } from "@/lib/import/phase2";
import { included, requirements } from "@/lib/import/selection";
import { emptySession } from "@/lib/import/session";

/**
 * The documents a project leaves with, shown as pages made from the sample
 * project's own data. Formats are the ones the download buttons really offer.
 */

const REGISTER = included(requirements({ ...emptySession(), ...sampleSession() }));
const AU = REGISTER.filter((r) => r.origin === "au");
/** Two from the client's own notes, then three the law asks for. */
const REGISTER_SHOWN = [
  ...REGISTER.filter((r) => r.origin === "scope").slice(0, 3),
  ...AU.filter((r) =>
    ["au:no-abn", "au:tpar", "au:payment-times", "au:tax-records"].includes(r.id),
  ),
];

const HEAD = "py-2 pr-4 text-left text-[12.5px] font-medium text-[#586c62]";
const CELL = "border-t border-[#dfe5e1] py-2.5 pr-4 align-top";
const REF = `${CELL} whitespace-nowrap tabular-nums text-[#586c62]`;

function ScopePage() {
  return (
    <table className="w-full">
      <thead>
        <tr>
          <th className={HEAD}>Line</th>
          <th className={HEAD}>What the new system does</th>
          <th className={HEAD}>Fit</th>
          <th className={`${HEAD} hidden md:table-cell`}>Before design is signed off</th>
        </tr>
      </thead>
      <tbody>
        {scope.lines.slice(0, 8).map((l) => (
          <tr key={l.id}>
            <td className={REF}>{l.id}</td>
            <td className={CELL}>{l.text}</td>
            <td className={`${CELL} ${l.fit === "gap" ? "font-medium text-[#a32649]" : ""}`}>
              {fitLabel[l.fit]}
            </td>
            <td className={`${CELL} hidden text-[#586c62] md:table-cell`}>
              {l.todo || "Nothing open"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function RegisterPage() {
  return (
    <table className="w-full">
      <thead>
        <tr>
          <th className={HEAD}>Ref</th>
          <th className={HEAD}>Requirement</th>
          <th className={HEAD}>Where it comes from</th>
        </tr>
      </thead>
      <tbody>
        {REGISTER_SHOWN.map((r) => (
          <tr key={r.id}>
            <td className={REF}>{r.ref}</td>
            <td className={CELL}>{r.text}</td>
            <td className={`${CELL} md:w-[34%]`}>
              {r.source ? (
                <a
                  href={r.source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-[#586c62]/50 underline-offset-4 hover:decoration-current"
                >
                  {r.source.label}
                </a>
              ) : (
                r.evidence.split("; ").join(", ")
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function PlanPage() {
  return (
    <div>
      {gates.map((g, i) => {
        const tasks = plan.tasks.filter((t) => t.gate === i + 1);
        return (
          <div
            key={g.name}
            className="grid gap-x-6 gap-y-1 border-t border-[#dfe5e1] py-3 first:border-0 first:pt-0 md:grid-cols-[180px_minmax(0,1fr)]"
          >
            <p>
              <span className="block font-medium">
                {i + 1}. {g.name}
              </span>
              <span className="text-[13px] text-[#586c62]">{tasks.length} tasks</span>
            </p>
            <ul>
              {tasks.slice(0, 2).map((t) => (
                <li key={t.id} className="flex justify-between gap-6 py-0.5">
                  <span>{t.title}</span>
                  <span className="hidden shrink-0 text-[#586c62] sm:inline">{t.owner}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function BenefitPage() {
  return (
    <table className="w-full">
      <thead>
        <tr>
          <th className={HEAD}>Ref</th>
          <th className={HEAD}>Benefit</th>
          <th className={HEAD}>Today</th>
          <th className={HEAD}>Target</th>
          <th className={`${HEAD} hidden md:table-cell`}>Owner</th>
        </tr>
      </thead>
      <tbody>
        {benefits.benefits.map((b) => (
          <tr key={b.id}>
            <td className={REF}>{b.id}</td>
            <td className={CELL}>
              {b.title}
              <span className="block text-[13px] text-[#586c62]">{b.measure}</span>
            </td>
            <td className={`${CELL} tabular-nums`}>{b.baseline}</td>
            <td className={`${CELL} font-medium tabular-nums`}>{b.target}</td>
            <td className={`${CELL} hidden text-[#586c62] md:table-cell`}>{b.owner}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const DOCS: {
  id: string;
  name: string;
  what: string;
  as: string;
  page: ReactNode;
  foot: string;
}[] = [
  {
    id: "scope",
    name: "Scope statement",
    what: "What fits, what needs setting up and what is missing",
    as: "Word, Excel",
    page: <ScopePage />,
    foot: `Showing 8 of ${scope.lines.length} lines`,
  },
  {
    id: "register",
    name: "Supplier requirements",
    what: "A register, tender request, demo scripts and blank scoring sheet",
    as: "Word, Excel",
    page: <RegisterPage />,
    foot: `Showing ${REGISTER_SHOWN.length} of ${REGISTER.length} requirements. ${AU.length} are Australian obligations, each with its published source`,
  },
  {
    id: "plan",
    name: "Programme plan",
    what: "Tasks, owners and risks through five gates",
    as: "Excel",
    page: <PlanPage />,
    foot: `Showing 10 of ${plan.tasks.length} tasks`,
  },
  {
    id: "benefits",
    name: "Benefits register",
    what: "A baseline, a target and a named owner for each",
    as: "Excel, PDF",
    page: <BenefitPage />,
    foot: "Baselines come from the interviews, to be confirmed with a month of real counts",
  },
];

/** One document from the sample project, drawn as its first page. */
export function DocSheet({ id, wide = false }: { id: string; wide?: boolean }) {
  const doc = DOCS.find((d) => d.id === id)!;
  return (
    <article
      className={`mx-auto flex min-h-[560px] flex-col bg-[#fff] p-5 text-[#0f3d2e] ${
        wide
          ? "text-[15px] leading-[1.5] lg:px-14 lg:py-12"
          : "max-w-[780px] text-[14px] leading-[1.45]"
      } shadow-[0_1px_2px_rgba(15,45,34,.12),0_24px_48px_-32px_rgba(15,45,34,.4)] sm:p-9`}
    >
      <header className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b-2 border-[#0f3d2e] pb-4">
        <div>
          <h3 className="text-[22px] font-medium leading-tight tracking-[-0.02em]">{doc.name}</h3>
          <p className="mt-1 text-[#586c62]">Northbank finance and payroll renewal, sample</p>
        </div>
        <p className="text-[13px] text-[#586c62]">
          Draft, not yet agreed
          <br />
          Sponsor: Chief financial officer
        </p>
      </header>
      {doc.page}
      <footer className="mt-auto flex items-center gap-3 pt-6 text-[12.5px] text-[#586c62]">
        <LogoMark className="size-4 shrink-0 text-[#0f3d2e]" />
        {doc.foot}
      </footer>
    </article>
  );
}

export function Deliverables() {
  const [open, setOpen] = useState(DOCS[0]!.id);
  return (
    <section aria-labelledby="documents">
      <SectionHead id="documents" title="The documents a steering committee asks for.">
        Each one is built from the same maps and carries its own status, version and sponsor. Take
        them one at a time, or download the whole project as a zip.
      </SectionHead>

      <div className="mt-10 grid gap-x-10 gap-y-6 md:mt-14 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <div>
          {DOCS.map((d) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={d.id === open}
              onClick={() => setOpen(d.id)}
              className={`block w-full border-t border-border py-4 text-left transition-colors last:border-b ${
                d.id === open ? "" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span className="flex items-baseline justify-between gap-4">
                <span className="text-[19px] font-medium tracking-[-0.015em]">{d.name}</span>
                <span className="shrink-0 text-[13.5px] text-muted-foreground">{d.as}</span>
              </span>
              {d.id === open && (
                <span className="mt-1 block text-[15px] leading-[1.5] text-muted-foreground">
                  {d.what}
                </span>
              )}
            </button>
          ))}
          <p className="mt-5 text-[14.5px] leading-[1.6] text-muted-foreground">
            Maps come as PNG, SVG, PDF, Excel, draw.io or BPMN, so your process team can carry on in
            the tool they already use. The whole project also comes as a PowerPoint deck.
          </p>
        </div>

        <div className="min-w-0 bg-muted p-4 sm:p-8 lg:p-10">
          <DocSheet id={open} />
        </div>
      </div>
    </section>
  );
}
