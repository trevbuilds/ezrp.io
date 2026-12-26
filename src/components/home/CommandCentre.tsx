import { Link } from "@tanstack/react-router";
import { useState } from "react";

/** name, start %, length %, length % once the sample change is approved */
const GATES: [string, number, number, number][] = [
  ["Mobilise", 0, 12, 12],
  ["Design", 12, 22, 26],
  ["Build", 34, 28, 32],
  ["Cut over", 62, 14, 14],
  ["Benefits", 76, 16, 16],
];

/** Inline colours, so the dark-mode remap of light fills leaves the tags readable. */
type Tone = { background: string; color: string };
type Work = { task: string; tag: string; tone: Tone };

const DECISION: Tone = { background: "#fff1c2", color: "#6b4e00" };
const NEW: Tone = { background: "#ffe3d6", color: "#8a3712" };
const BUILD: Tone = { background: "#e6eaf6", color: "#2c3560" };
const TEST: Tone = { background: "#dff1e6", color: "#1e5c3a" };

const APPROVALS: Work = {
  task: "Agree approval rules for invoices with no PO",
  tag: "Decision",
  tone: DECISION,
};
const BEFORE: Work[] = [
  APPROVALS,
  { task: "Build the bank payment file interface", tag: "Build", tone: BUILD },
  { task: "Test three-way match on real invoices", tag: "Test", tone: TEST },
];
const AFTER: Work[] = [
  APPROVALS,
  { task: "Build the bank account verification check", tag: "New", tone: NEW },
  { task: "Test verification with last month’s suppliers", tag: "New", tone: NEW },
];

const DISPLAY = "font-['IBM_Plex_Sans_Condensed','IBM_Plex_Sans',sans-serif] font-bold";

/** A made-up programme showing one change request moving the plan. */
export function CommandCentre() {
  const [approved, setApproved] = useState(false);
  return (
    <section id="command-centre" className="scroll-mt-24 pt-16 md:pt-24">
      <h2 className={`${DISPLAY} text-[34px] leading-[1.04] md:text-[48px]`}>
        Change one thing. Watch the programme answer.
      </h2>
      <p className="mb-8 mt-3.5 max-w-[620px] text-[17px] leading-relaxed text-muted-foreground">
        Map, scope, plan and benefits stay connected, and changes go through a baseline and an
        approval. Try it on the sample.
      </p>

      <div className="flex flex-wrap items-stretch gap-4">
        <div className="min-w-0 flex-[999_1_560px] rounded-2xl border border-border bg-card p-[22px]">
          <div className="mb-4 flex flex-wrap justify-between gap-3">
            <b className="text-[17px] font-semibold">Sample: Northbank Water, procure to pay</b>
            <span className="text-sm text-muted-foreground">
              Go-live{" "}
              <b className={approved ? "text-primary" : "text-foreground"}>
                {approved ? "15 June" : "1 June"}
              </b>
            </span>
          </div>
          {GATES.map(([name, left, width, after], i) => (
            <div
              key={name}
              className="grid grid-cols-[70px_minmax(0,1fr)] items-center gap-3 py-2 text-sm sm:grid-cols-[110px_minmax(0,1fr)]"
            >
              <span>{name}</span>
              <span className="relative h-[18px] rounded-[5px] bg-muted">
                <span
                  className={`absolute inset-y-0 rounded-[5px] transition-all duration-700 motion-reduce:transition-none ${
                    i === 0
                      ? "bg-foreground"
                      : i === 1
                        ? "bg-[#ed6531]"
                        : approved && i === 2
                          ? "bg-[#f6b08f]"
                          : "bg-[#b9bfd4] dark:bg-[#56608a]"
                  }`}
                  style={{
                    left: `${left + (approved ? (i > 2 ? 8 : i === 2 ? 4 : 0) : 0)}%`,
                    width: `${approved ? after : width}%`,
                  }}
                />
              </span>
            </div>
          ))}
          <ul className="mt-4 border-t border-border pt-3">
            {(approved ? AFTER : BEFORE).map((w) => (
              <li
                key={w.task}
                className="flex items-baseline justify-between gap-3 py-[7px] text-sm"
              >
                <span>{w.task}</span>
                <span className="flex-none rounded-full px-2.5 py-0.5 text-xs" style={w.tone}>
                  {w.tag}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-[1_1_320px] flex-col gap-4">
          <div className="rounded-2xl bg-[#08102b] p-[22px] text-[#f6f1ea]">
            <p className="mb-2 text-[13px] text-[#ffb48f]" role="status">
              {approved ? "Approved, plan re-baselined" : "Change request waiting for you"}
            </p>
            <h3 className="text-[19px] font-semibold leading-snug">
              Verify supplier bank details before the first payment
            </h3>
            <p className="mb-4 mt-2.5 text-sm leading-normal text-[#c3c9de]">
              Adds work to Design and Build. Go-live moves two weeks.
            </p>
            <button
              type="button"
              onClick={() => setApproved((a) => !a)}
              className={`min-h-11 rounded-lg px-5 text-sm font-semibold text-white ${
                approved ? "bg-[#3a4266]" : "bg-[#c9501d]"
              }`}
            >
              {approved ? "Undo" : "Approve the change"}
            </button>
          </div>
          <div className="flex-1 rounded-2xl border border-border bg-card p-[22px]">
            <p className="text-sm text-muted-foreground">Invoices rekeyed by hand, sample</p>
            <p className={`${DISPLAY} mb-2.5 mt-1 text-[44px] leading-tight`}>1 in 14</p>
            <svg
              viewBox="0 0 240 70"
              width="100%"
              height="70"
              preserveAspectRatio="none"
              role="img"
              aria-label="Rekeying falling month by month towards its target"
            >
              <path
                d="M0 8 L48 14 L96 27 L144 40 L192 51 L240 58"
                fill="none"
                stroke="#ed6531"
                strokeWidth="3"
              />
              <path d="M0 62 H240" stroke="#2e7d52" strokeWidth="1.5" strokeDasharray="4 4" />
            </svg>
            <p className="mt-2 text-[12.5px] text-muted-foreground">
              Baseline 1 in 5, from the workshop notes. Target shown dashed.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-16 grid gap-8 md:grid-cols-3">
        <div>
          <h3 className="mb-2 text-lg font-semibold">Australian rules</h3>
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            ABA files, superannuation, Single Touch Payroll and award interpretation have{" "}
            <Link to="/locales" className="text-primary underline">
              their own guides
            </Link>
            .
          </p>
        </div>
        <div>
          <h3 className="mb-2 text-lg font-semibold">Yours to run</h3>
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            Drop in what you already have and work through it yourself. Export the maps, the scope
            and the plan whenever you like.
          </p>
        </div>
        <div>
          <h3 className="mb-2 text-lg font-semibold">A library that learns</h3>
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            Share what a project taught you, without names. Reviewed lessons go into the guides for
            the next team.
          </p>
        </div>
      </div>
    </section>
  );
}
