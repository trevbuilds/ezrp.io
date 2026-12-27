import { useState } from "react";

import { PRIMARY, SECONDARY, SectionHead } from "@/components/site/parts";

/** name, start %, length %, then both again once the sample change is approved */
const GATES: [string, number, number, number, number][] = [
  ["Mobilise", 0, 12, 0, 12],
  ["Design", 12, 22, 12, 26],
  ["Build and test", 34, 28, 38, 32],
  ["Cut over", 62, 14, 70, 14],
  ["Benefits", 76, 16, 84, 16],
];

type Row = { what: string; before: string; after: string };
const EFFECTS: Row[] = [
  { what: "Go-live", before: "1 June", after: "15 June" },
  { what: "Design", before: "Bank payment file", after: "Adds bank account verification" },
  { what: "Test", before: "Three-way match", after: "Adds last month’s suppliers" },
  { what: "Baseline", before: "Version 1", after: "Version 2, version 1 kept" },
];

/** A made-up programme showing one change request moving the plan. */
export function ChangeDemo() {
  return (
    <section aria-labelledby="change">
      <SectionHead id="change" title="Change one thing. Watch the programme answer.">
        Scope, plan and benefits stay connected. A change goes through a baseline, a request and an
        approval, so everyone can see what moved and who agreed to it.
      </SectionHead>

      <div className="mt-10 md:mt-14">
        <ChangePanel />
      </div>
      <p className="mt-4 text-[14px] text-muted-foreground">
        A made-up sample. Dashed outlines show the plan before the change.
      </p>
    </section>
  );
}

/** The change request and the plan it moves. Approve it and both respond. */
export function ChangePanel() {
  const [approved, setApproved] = useState(false);
  return (
    <div className="grid overflow-hidden rounded-[14px] bg-card shadow-[0_1px_12px_rgba(0,0,0,.05)] lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
      <div className="flex flex-col border-b border-border p-6 md:p-8 lg:border-b-0 lg:border-r">
        <p className="text-[14.5px] text-muted-foreground" role="status">
          {approved ? "Approved, plan re-baselined" : "Change request, waiting for approval"}
        </p>
        <h3 className="mt-2 text-[24px] font-medium leading-[1.2] tracking-[-0.022em]">
          Verify supplier bank details before the first payment
        </h3>
        <p className="mt-3 text-[15.5px] leading-[1.6] text-muted-foreground">
          Adds work to Design and to Build and test. Go-live moves two weeks.
        </p>
        <div className="mt-auto pt-8">
          <button
            type="button"
            onClick={() => setApproved((a) => !a)}
            className={approved ? SECONDARY : PRIMARY}
          >
            {approved ? "Undo the approval" : "Approve the change"}
          </button>
        </div>
      </div>

      <div className="min-w-0 p-6 md:p-8">
        {GATES.map(([name, x0, w0, x1, w1], i) => (
          <div
            key={name}
            className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-4 py-2 text-[15px] sm:grid-cols-[130px_minmax(0,1fr)]"
          >
            <span>{name}</span>
            <span className="relative h-5 bg-muted">
              {approved && x0 + w0 !== x1 + w1 && (
                <span
                  className="absolute inset-y-0 border border-dashed border-foreground/45"
                  style={{ left: `${x0}%`, width: `${w0}%` }}
                />
              )}
              <span
                className={`absolute inset-y-0 transition-all duration-700 motion-reduce:transition-none ${
                  approved && (i === 1 || i === 2) ? "bg-[#17845a]" : "bg-foreground/80"
                }`}
                style={{ left: `${approved ? x1 : x0}%`, width: `${approved ? w1 : w0}%` }}
              />
            </span>
          </div>
        ))}
        <dl className="mt-6 border-t border-border">
          {EFFECTS.map((e) => (
            <div
              key={e.what}
              className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 border-b border-border py-3 text-[15px] last:border-0 last:pb-0 sm:grid-cols-[130px_minmax(0,1fr)]"
            >
              <dt className="text-muted-foreground">{e.what}</dt>
              <dd className={approved ? "font-medium" : ""}>{approved ? e.after : e.before}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
