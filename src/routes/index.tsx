import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { DropZone } from "@/components/DropZone";
import { SiteShell, TALK_TO_TREV } from "@/components/SiteShell";
import { Swimlane } from "@/components/Swimlane";
import { sampleMap } from "@/content/sample-map";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EZRP — from workshop notes to an ERP plan you can run" },
      {
        name: "description",
        content:
          "Drop your workshop notes and get current-state process maps, a scope and an implementation plan you can track, for your ERP programme.",
      },
      { property: "og:title", content: "EZRP — from workshop notes to an ERP plan you can run" },
      {
        property: "og:description",
        content:
          "Current-state swimlanes with pain points and gaps, a scope built from them, and a plan you can track through go-live.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

type Stage = "map" | "scope" | "plan";

function Home() {
  const [stage, setStage] = useState<Stage>("map");
  const pick = (v: Stage) => {
    setStage(v);
    document
      .getElementById("what-comes-out")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <SiteShell
      hero={
        <div className="px-6 pb-[72px]">
          <div className="mx-auto max-w-[1040px] pt-16 text-center">
            <p className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-[#ffb48f]">
              ERP scoping and implementation · self-serve
            </p>
            <h1 className="mx-auto my-[18px] max-w-[940px] font-display text-[38px] font-medium leading-[1.12] tracking-[-0.015em] md:text-[54px]">
              Your workshop notes, turned into{" "}
              <em className="text-[#ffb48f]">process maps, a scope and an ERP plan</em> you can run.
            </h1>
            <p className="mx-auto max-w-[640px] text-lg text-[#c9cee0]">
              For finance and operations teams getting ready for a new ERP. Drop in what you already
              have and work through it yourself.
            </p>
            <DropZone hero />
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-[1344px] px-5 md:px-12">
        <div className="grid gap-[22px] pt-14 md:grid-cols-3">
          <StepCard
            on={stage === "map"}
            onPick={() => pick("map")}
            n={1}
            name="Map"
            time="About 2 minutes"
            to="/map"
            title="See how things work today"
            body="Swimlane maps of each process. Pain points and gaps are marked, and every step traces back to your notes."
          >
            <MiniLanes />
          </StepCard>
          <StepCard
            on={stage === "scope"}
            onPick={() => pick("scope")}
            n={2}
            name="Scope"
            time="About 10 minutes"
            to="/scope"
            title="Know what you are buying"
            body="Your maps become a scope: modules, fit and gap, and what stays as it is. Chosen a vendor? We flag the gotchas."
          >
            <div className="flex h-4 w-full gap-0.5 overflow-hidden rounded-full">
              <i className="block w-[64%] bg-[oklch(0.55_0.12_155)]" />
              <i className="block w-[22%] bg-[oklch(0.48_0.07_255)]" />
              <i className="block w-[9%] bg-primary" />
              <i className="block w-[5%] bg-[#c9c4bb]" />
            </div>
            <div className="flex w-full gap-3.5 text-[11px] text-muted-foreground">
              <span>Fits as standard</span>
              <span>Configure</span>
              <span>Gap</span>
            </div>
          </StepCard>
          <StepCard
            on={stage === "plan"}
            onPick={() => pick("plan")}
            n={3}
            name="Plan"
            time="For the life of the project"
            to="/build"
            title="Run the implementation here"
            body="A five-gate plan with tasks, owners and risks. Track it from mobilising to benefits owned."
          >
            <Gates />
          </StepCard>
        </div>

        <section
          id="what-comes-out"
          className="mt-[72px] grid scroll-mt-28 items-center gap-11 lg:grid-cols-[330px_minmax(0,1fr)]"
        >
          <div>
            <p className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-muted-foreground">
              What comes out · {stage === "map" ? "Map" : stage === "scope" ? "Scope" : "Plan"}
            </p>
            <h2 className="mt-2.5 font-display text-[34px] font-medium leading-[1.15]">
              {PREVIEW[stage].title}
            </h2>
            <ul className="mt-5 flex flex-col gap-[13px] text-[14.5px]">
              {PREVIEW[stage].bullets.map(([swatch, head, rest]) => (
                <Bullet key={head} swatch={swatch}>
                  <b>{head}</b> {rest}
                </Bullet>
              ))}
            </ul>
            <div className="mt-5 flex gap-1.5" role="tablist" aria-label="Preview a stage">
              {(["map", "scope", "plan"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={stage === v}
                  onClick={() => setStage(v)}
                  className={`rounded-full border px-3 py-1 text-[13px] font-medium capitalize ${
                    stage === v
                      ? "border-foreground bg-foreground text-background"
                      : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          <div className="relative h-[430px] overflow-hidden rounded-[14px] border border-border bg-white text-[#1a1a1a] shadow-[0_30px_60px_-40px_rgba(8,18,44,.4)]">
            {stage === "map" && (
              <div className="pointer-events-none absolute left-6 top-[22px] origin-top-left scale-[0.635]">
                <Swimlane lanes={sampleMap.lanes} steps={sampleMap.steps} flows={sampleMap.flows} />
              </div>
            )}
            {stage === "scope" && <ScopePreview />}
            {stage === "plan" && <PlanPreview />}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[120px] bg-gradient-to-b from-transparent to-white to-[62%]" />
            <span className="absolute bottom-4 left-6 right-6 z-[2] flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-muted-foreground">
              <span>Sample: Northbank Water (fictional) · {PREVIEW[stage].caption}</span>
              <Link to={PREVIEW[stage].to} className="font-medium text-foreground underline">
                {PREVIEW[stage].cta}
              </Link>
            </span>
          </div>
        </section>

        <p className="mt-16 text-center text-[14.5px] text-muted-foreground">
          Everything here works on your own. If you would like a second pair of eyes, you can{" "}
          <a href={TALK_TO_TREV} className="text-foreground underline">
            talk it through with Trev
          </a>
          . It is never a required step.
        </p>
      </div>
    </SiteShell>
  );
}

function StepCard({
  on,
  onPick,
  n,
  name,
  time,
  to,
  title,
  body,
  children,
}: {
  on: boolean;
  onPick: () => void;
  n: number;
  name: string;
  time: string;
  to: "/map" | "/scope" | "/build";
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={on}
      data-to={to}
      className={`relative block w-full rounded-[14px] border bg-white px-[26px] pb-6 pt-[26px] text-left text-[oklch(0.19_0.055_265)] transition hover:border-primary/50 ${
        on ? "border-primary/60 ring-1 ring-primary/30" : "border-border"
      }`}
    >
      <div className="flex items-center gap-2.5 text-sm font-semibold">
        <i className="grid size-6 place-items-center rounded-full bg-[oklch(0.19_0.055_265)] font-mono text-[11px] font-medium not-italic text-[#f6f1ea]">
          {n}
        </i>
        {name}
        <span className="ml-auto font-mono text-[11.5px] font-normal text-muted-foreground">
          {time}
        </span>
      </div>
      <h3 className="mb-2 mt-4 font-display text-[25px] font-medium leading-[1.2]">{title}</h3>
      <p className="min-h-[66px] text-[14.5px] text-muted-foreground">{body}</p>
      <div className="mt-[18px] flex h-[108px] flex-col items-center justify-center gap-[9px] overflow-hidden rounded-[10px] bg-muted px-[22px]">
        {children}
      </div>
      <span className="mt-3 block text-[13px] font-medium text-primary">
        {on ? "Previewing below" : "See what you get"} ↓
      </span>
    </button>
  );
}

const PREVIEW: Record<
  Stage,
  {
    title: string;
    caption: string;
    to: "/map" | "/scope" | "/plan";
    cta: string;
    bullets: [string, string, string][];
  }
> = {
  map: {
    title: "Maps you could put in front of a steering committee.",
    caption: "Paying a supplier invoice without a purchase order",
    to: "/map",
    cta: "Map your own",
    bullets: [
      [
        "rounded border-[1.4px] border-[#ff6464] bg-[#ffc6c6]",
        "Pain points stand out.",
        "Marked where your people said it hurts.",
      ],
      [
        "rounded border-[1.6px] border-dashed border-[#fe9f4d] bg-[#fff5ed]",
        "Gaps are marked, never guessed.",
        "If the notes are silent, the map says so.",
      ],
      [
        "rounded bg-[#101a36]",
        "Every step shows its source.",
        "Click a step to see the note it came from.",
      ],
      [
        "rounded border border-border bg-muted",
        "Take it with you.",
        "PNG, SVG, PDF, or a CSV of the steps for Excel.",
      ],
    ],
  },
  scope: {
    title: "A scope you can defend, line by line.",
    caption: "Fit and gap for procure to pay",
    to: "/scope",
    cta: "Scope from your maps",
    bullets: [
      [
        "rounded bg-[oklch(0.55_0.12_155)]",
        "Fit and gap per line.",
        "Each scope line comes from a step on your maps.",
      ],
      [
        "rounded bg-primary",
        "Gotchas for your vendor.",
        "General advice with a source to check, carried into the plan your way.",
      ],
      [
        "rounded bg-[oklch(0.48_0.07_255)]",
        "Blueprints and integrations.",
        "Future-state service blueprints and every hand-off between systems.",
      ],
      [
        "rounded border border-border bg-muted",
        "Slice by value stream.",
        "Look at one area close up or all of them at once.",
      ],
    ],
  },
  plan: {
    title: "A plan you run, not a plan you file.",
    caption: "Five gates, tasks by role",
    to: "/plan",
    cta: "Build your plan",
    bullets: [
      [
        "rounded bg-[#101a36]",
        "Five gates.",
        "From mobilising to benefits owned, with dates that respect your constraints.",
      ],
      [
        "rounded bg-primary",
        "Every gap becomes work.",
        "Tasks, decisions and tests trace back to your maps and gotchas.",
      ],
      [
        "rounded bg-[oklch(0.55_0.12_155)]",
        "Views by role.",
        "Programme, project, BA, tester, developer, change lead.",
      ],
      [
        "rounded border border-border bg-muted",
        "Benefits tracked.",
        "Baselines from your maps, targets and owners after go-live.",
      ],
    ],
  },
};

const FIT_ROWS: [string, string, string, string][] = [
  [
    "Payables",
    "Capture supplier invoices once, by email or e-invoice",
    "Fits as standard",
    "bg-[oklch(0.93_0.06_155)] text-[oklch(0.38_0.1_155)]",
  ],
  [
    "Payables",
    "Route non-PO invoices to the budget holder for approval",
    "Configure",
    "bg-[oklch(0.93_0.03_255)] text-[oklch(0.38_0.07_255)]",
  ],
  [
    "Payables",
    "Confirm bank details with the supplier before first payment",
    "Gap",
    "bg-[#ffe3d6] text-[#a8461c]",
  ],
  [
    "Cash",
    "Send payment files to the bank and load the returns",
    "Configure",
    "bg-[oklch(0.93_0.03_255)] text-[oklch(0.38_0.07_255)]",
  ],
  [
    "General ledger",
    "Code invoices to cost centre and project",
    "Fits as standard",
    "bg-[oklch(0.93_0.06_155)] text-[oklch(0.38_0.1_155)]",
  ],
];

function ScopePreview() {
  return (
    <div className="p-6 text-[13px]">
      <div className="mb-3 flex h-2.5 overflow-hidden rounded-full">
        <i className="block w-[60%] bg-[oklch(0.55_0.12_155)]" />
        <i className="block w-[28%] bg-[oklch(0.48_0.07_255)]" />
        <i className="block w-[12%] bg-primary" />
      </div>
      <table className="w-full">
        <thead className="text-left font-mono text-[10px] uppercase tracking-[0.1em] text-[#6b6b6b]">
          <tr>
            <th className="py-1.5 font-normal">Module</th>
            <th className="py-1.5 font-normal">Scope line</th>
            <th className="py-1.5 font-normal">Fit</th>
          </tr>
        </thead>
        <tbody>
          {FIT_ROWS.map(([m, line, fit, cls]) => (
            <tr key={line} className="border-t border-[#eef0f4] align-top">
              <td className="py-2 pr-3 text-[#4a4a4a]">{m}</td>
              <td className="py-2 pr-3">{line}</td>
              <td className="py-2">
                <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] ${cls}`}>
                  {fit}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 rounded-lg border border-[#ffdc4a] bg-[#fff6b6]/60 px-3 py-2">
        <b>Gotcha · decide before design.</b> Approval rules need a clean delegation table.
      </div>
    </div>
  );
}

const PLAN_ROWS: [string, string, string, string][] = [
  ["Agree approval rules for invoices with no PO", "Business owner", "Design", "Decision"],
  ["Write the requirements for supplier bank checks", "Business analyst", "Design", "Task"],
  ["Build the bank payment file interface", "Integration developer", "Build", "Task"],
  ["Test three-way match with last month's invoices", "Tester", "Build", "Test"],
  ["Run AP training for the shared services team", "Trainer", "Cut over", "Task"],
];

function PlanPreview() {
  return (
    <div className="p-6 text-[13px]">
      <Gates />
      <div className="mt-4 flex flex-wrap gap-1.5 text-[12px]">
        {["Programme", "Project", "Role", "Person"].map((x, i) => (
          <span
            key={x}
            className={`rounded-full border px-2.5 py-0.5 ${i === 2 ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground"}`}
          >
            {x}
          </span>
        ))}
      </div>
      <table className="mt-3 w-full">
        <thead className="text-left font-mono text-[10px] uppercase tracking-[0.1em] text-[#6b6b6b]">
          <tr>
            <th className="py-1.5 font-normal">Task</th>
            <th className="py-1.5 font-normal">Role</th>
            <th className="hidden py-1.5 font-normal sm:table-cell">Gate</th>
          </tr>
        </thead>
        <tbody>
          {PLAN_ROWS.map(([t, role, gate, kind]) => (
            <tr key={t} className="border-t border-[#eef0f4] align-top">
              <td className="py-2 pr-3">
                {t}
                {kind === "Decision" && (
                  <span className="ml-1.5 rounded-full bg-[#fff1c2] px-1.5 text-[10.5px] text-[#7a5a00]">
                    Decision
                  </span>
                )}
              </td>
              <td className="py-2 pr-3 text-[#4a4a4a]">{role}</td>
              <td className="hidden py-2 text-[#4a4a4a] sm:table-cell">{gate}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Bullet({ swatch, children }: { swatch: string; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[22px_1fr] gap-2.5">
      <i className={`mt-[3px] block size-4 ${swatch}`} />
      <span>{children}</span>
    </li>
  );
}

/** A thumbnail swimlane: five lanes, a few steps, pain points, a gap and a decision. */
function MiniLanes() {
  const lanes = [0, 42.6, 85.2, 127.8, 170.4];
  const boxes: [number, number, string, string][] = [
    [0, 12, "#fff", "#b0b0b0"],
    [1, 23, "#fff", "#b0b0b0"],
    [1, 34, "#ffc6c6", "#ff6464"],
    [0, 34, "#fff5ed", "#fe9f4d"],
    [1, 45, "#fff", "#b0b0b0"],
    [2, 56, "#fff", "#b0b0b0"],
    [2, 67, "#fff6b6", "#ffdc4a"],
    [1, 78, "#ffc6c6", "#ff6464"],
    [1, 89, "#fff", "#b0b0b0"],
  ];
  return (
    <svg width="210" height="104" viewBox="0 0 210 104" aria-hidden="true">
      {lanes.map((x) => (
        <g key={x}>
          <rect x={x} y="0" width="39.6" height="104" rx="2.5" fill="#f0f5fd" />
          <rect x={x} y="0" width="39.6" height="8" rx="2.5" fill="#c6dcff" />
        </g>
      ))}
      {boxes.map(([c, y, fill, stroke], i) => (
        <rect
          key={i}
          x={lanes[c]! + 5.5}
          y={y}
          width="28.5"
          height="7"
          rx="1.8"
          fill={fill}
          stroke={stroke}
          strokeWidth="0.9"
        />
      ))}
    </svg>
  );
}

/** The five gates, with the first done and the second in progress. */
function Gates() {
  const dot = "size-4 flex-none rounded-full border-2";
  return (
    <>
      <div className="flex w-full items-center">
        <i className={`${dot} border-[oklch(0.19_0.055_265)] bg-[oklch(0.19_0.055_265)]`} />
        <b className="h-0.5 flex-1 bg-[oklch(0.19_0.055_265)]" />
        <i className={`${dot} border-primary bg-primary shadow-[0_0_0_4px_oklch(0.95_0.035_55)]`} />
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-1 items-center">
            <b className="h-0.5 flex-1 bg-[#c9c4bb]" />
            <i className={`${dot} border-[#c9c4bb] bg-white`} />
          </span>
        ))}
      </div>
      <div className="flex w-full justify-between text-[11px] text-muted-foreground">
        <span>Mobilise</span>
        <span>Design</span>
        <span>Build</span>
        <span>Cut over</span>
        <span>Benefits</span>
      </div>
    </>
  );
}
