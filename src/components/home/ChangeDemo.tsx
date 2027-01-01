import { useState } from "react";

import {
  CalendarClock,
  CircleDollarSign,
  Hammer,
  ShieldCheck,
  TrendingUp,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

import { PRIMARY, SECONDARY, SectionHead } from "@/components/site/parts";
import { tint, type JobId } from "@/content/jobs";

/** name, start %, length %, then both again once the sample change is approved */
const GATES: [string, number, number, number, number][] = [
  ["Mobilise", 0, 12, 0, 12],
  ["Design", 12, 22, 12, 26],
  ["Build and test", 34, 28, 38, 32],
  ["Cut over", 62, 14, 70, 14],
  ["Benefits", 76, 16, 84, 16],
];

/**
 * The impact assessment, in the same six parts the app asks for on a change
 * request. Sample figures for a made-up programme.
 */
export const IMPACT: { what: string; icon: LucideIcon; hue: JobId; value: string; note: string }[] =
  [
    {
      what: "Schedule",
      icon: CalendarClock,
      hue: "plan",
      value: "+14 days",
      note: "Go-live moves from 1 June to 15 June",
    },
    {
      what: "Cost",
      icon: CircleDollarSign,
      hue: "scope",
      value: "+A$18,000",
      note: "Partner days in Design and in Build and test",
    },
    {
      what: "Effort",
      icon: Hammer,
      hue: "choose",
      value: "+12 days",
      note: "Design adds bank account verification. Test adds last month’s suppliers",
    },
    {
      what: "Benefits",
      icon: TrendingUp,
      hue: "benefits",
      value: "B-01 starts later",
      note: "Fewer invoices fixed by hand begins two weeks later. The target stays",
    },
    {
      what: "Risk",
      icon: ShieldCheck,
      hue: "map",
      value: "Lower",
      note: "A payment to the wrong account is caught before it leaves",
    },
    {
      what: "If not made",
      icon: TriangleAlert,
      hue: "change",
      value: "Checked by hand",
      note: "Bank details keep being checked in the bank portal, one supplier at a time",
    },
  ];

/** A made-up programme showing one change request moving the plan. */
export function ChangeDemo() {
  return (
    <section aria-labelledby="change">
      <SectionHead id="change" title="Change one thing. Watch the programme answer.">
        Scope, plan and benefits stay connected. A baseline, a request, an approval. Everyone sees
        what moved, and who agreed to it.
      </SectionHead>

      <div className="mt-10 md:mt-14">
        <ChangePanel />
      </div>
      <p className="mt-4 text-[14px] text-muted-foreground">
        A made-up sample with sample figures. Dashed outlines show the plan before the change.
      </p>
    </section>
  );
}

/** The change request and the plan it moves. Approve it and both respond. */
export function ChangePanel() {
  const [approved, setApproved] = useState(false);
  return (
    <div className="overflow-hidden rounded-[14px] bg-card shadow-[0_1px_12px_rgba(0,0,0,.05)]">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 p-5 md:px-6 md:py-5">
        <div className="min-w-0 flex-1 basis-[280px]">
          <p className="text-[14px] text-muted-foreground" role="status">
            {approved
              ? "Approved. Plan re-baselined, version 1 kept"
              : "Change request, waiting for approval"}
          </p>
          <h3 className="mt-1.5 text-balance text-[21px] font-semibold leading-[1.2] tracking-[-0.022em] md:text-[24px]">
            Verify supplier bank details before the first payment
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setApproved((a) => !a)}
          className={approved ? SECONDARY : PRIMARY}
        >
          {approved ? "Undo the approval" : "Approve the change"}
        </button>
      </div>

      <dl
        aria-label="Impact assessment"
        className="grid grid-cols-2 gap-px border-y border-border bg-border md:grid-cols-3"
      >
        {IMPACT.map(({ what, icon: Icon, hue, value, note }) => (
          <div key={what} className="min-w-0 bg-card p-4">
            <dt className="flex items-center gap-2 text-[13.5px] text-muted-foreground">
              <span
                aria-hidden
                className="grid size-6 shrink-0 place-items-center rounded-[7px]"
                style={tint(hue)}
              >
                <Icon className="size-3.5" strokeWidth={2.2} />
              </span>
              {what}
            </dt>
            <dd className="mt-1.5">
              <span className="block text-[17px] font-semibold leading-[1.2] tracking-[-0.015em] md:text-[19px]">
                {value}
              </span>
              <span className="impact-note mt-1 block text-[13.5px] leading-[1.4] text-muted-foreground">
                {note}
              </span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="min-w-0 p-5 md:p-7">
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
      </div>
    </div>
  );
}
