import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { DropZone } from "@/components/DropZone";
import { LoggedInHome } from "@/components/LoggedInHome";
import { SiteShell } from "@/components/SiteShell";
import { Swimlane } from "@/components/Swimlane";
import { sampleMap } from "@/content/sample-map";
import { useWidth } from "@/hooks/use-width";
import { useAuth } from "@/lib/auth";
import { layoutMap } from "@/lib/import/swimlane-layout";
import type { SavedProject } from "@/lib/saved-projects";

type HomeSearch = { home?: "signed-in" };

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): HomeSearch => ({
    ...(typeof search["home"] === "string" && search["home"] === "signed-in"
      ? { home: "signed-in" as const }
      : {}),
  }),
  head: () => ({
    meta: [
      { title: "EZRP — map the change from workshop notes to a plan you can run" },
      {
        name: "description",
        content:
          "Drop your workshop notes and get current-state process maps, a scope and an implementation plan you can track — for finance, HCM, PPM and enterprise change.",
      },
      {
        property: "og:title",
        content: "EZRP — map the change from workshop notes to a plan you can run",
      },
      {
        property: "og:description",
        content:
          "Current-state swimlanes with pain points and gaps, a scope built from them, and a plan you can track through go-live. ERP and beyond.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

/** Enough session shape for the portfolio stage column. DEV preview only. */
const previewData = (data: Record<string, unknown>): SavedProject["data"] =>
  data as SavedProject["data"];

/** Fixture list for `?home=signed-in` in local DEV only. */
const PREVIEW_PROJECTS: SavedProject[] = [
  {
    id: "preview-1",
    name: "Northbank Water · Procure to pay",
    data: previewData({ scope: { status: "done", data: {} } }),
    meta: {},
    createdAt: "2026-11-02T00:00:00.000Z",
    updatedAt: "2026-12-08T00:00:00.000Z",
  },
  {
    id: "preview-2",
    name: "Atlas Vista · Hire to retire",
    data: previewData({ plan: { status: "done", data: {} } }),
    meta: {},
    createdAt: "2026-10-12T00:00:00.000Z",
    updatedAt: "2026-12-05T00:00:00.000Z",
  },
  {
    id: "preview-3",
    name: "Metro Health · Close the books",
    data: previewData({
      plan: { status: "done", data: {} },
      tracker: { tasks: { kickoff: {} }, risks: {} },
    }),
    meta: {},
    createdAt: "2026-09-20T00:00:00.000Z",
    updatedAt: "2026-11-28T00:00:00.000Z",
  },
  {
    id: "preview-4",
    name: "Harbour Trust · Record to report",
    data: previewData({ benefits: { status: "done", data: {} } }),
    meta: {},
    createdAt: "2026-08-04T00:00:00.000Z",
    updatedAt: "2026-11-18T00:00:00.000Z",
  },
  {
    id: "preview-5",
    name: "Southline Rail · Source to pay",
    data: {},
    meta: {},
    createdAt: "2026-08-01T00:00:00.000Z",
    updatedAt: "2026-11-02T00:00:00.000Z",
  },
];

type Stage = "map" | "scope" | "plan";

function MarketingHero() {
  return (
    <div className="px-5 pb-14 md:px-12 lg:pb-16">
      <div className="mx-auto grid max-w-[1248px] items-center gap-10 pt-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16 lg:pt-14">
        <div className="text-center lg:text-left">
          <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#ffb48f]/90">
            Map the change · ERP and beyond
          </p>
          <h1 className="mx-auto my-5 max-w-[640px] font-display text-[34px] font-semibold leading-[1.08] tracking-[-0.028em] md:text-[44px] lg:mx-0 xl:text-[50px]">
            Your workshop notes, turned into{" "}
            <em className="not-italic text-[#ffb48f]">process maps, a scope and a plan</em> you can
            run.
          </h1>
          <p className="mx-auto max-w-[560px] text-[17px] leading-relaxed text-[#c9cee0] lg:mx-0">
            For teams changing finance, HCM, PPM or the wider operating model. Drop in what you
            already have and work through it yourself.
          </p>
        </div>
        <DropZone hero />
      </div>
    </div>
  );
}

function Home() {
  const auth = useAuth();
  const { home: homePreview } = Route.useSearch();
  const showSignedInPreview = import.meta.env.DEV && homePreview === "signed-in";
  // One flag for the hero and the body. Product home is LoggedInHome only.
  const productHome = showSignedInPreview || auth.status === "signed-in";
  const [stage, setStage] = useState<Stage>("map");
  const pick = (v: Stage) => {
    setStage(v);
    document
      .getElementById("what-comes-out")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  // Guests keep the marketing page while auth resolves. A stored session is
  // already "signed-in" on the client, so it never takes this branch.
  if (productHome) {
    return (
      <SiteShell
        homeMode="product"
        hero={
          showSignedInPreview ? (
            <LoggedInHome
              userId="preview"
              name="Trevin"
              deletionRequestedAt={null}
              previewProjects={PREVIEW_PROJECTS}
            />
          ) : auth.status === "signed-in" ? (
            <LoggedInHome
              userId={auth.userId}
              name={auth.name}
              deletionRequestedAt={auth.deletionRequestedAt}
            />
          ) : null
        }
      >
        {null}
      </SiteShell>
    );
  }
  return (
    <SiteShell homeMode="guest" hero={<MarketingHero />}>
      <div className="mx-auto max-w-[1344px] px-5 md:px-12">
        <div className="grid gap-6 pt-14 md:grid-cols-3 md:gap-7">
          <StepCard
            on={stage === "map"}
            onPick={() => pick("map")}
            n={1}
            name="Map"
            time="About 2 minutes"
            to="/map"
            title="See how things work today"
            body="Process swimlanes plus stakeholders, personas and change impact. Pain points and gaps are marked, and every step traces back to your notes."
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
          className="mt-24 grid scroll-mt-28 items-center gap-14 lg:grid-cols-[330px_minmax(0,1fr)]"
        >
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
              What comes out · {stage === "map" ? "Map" : stage === "scope" ? "Scope" : "Plan"}
            </p>
            <h2 className="mt-3 font-display text-[32px] font-semibold leading-[1.12] tracking-[-0.024em]">
              {PREVIEW[stage].title}
            </h2>
            <ul className="mt-7 flex flex-col gap-4 text-[14.5px]">
              {PREVIEW[stage].bullets.map(([swatch, head, rest]) => (
                <Bullet key={head} swatch={swatch}>
                  <b className="font-semibold">{head}</b> {rest}
                </Bullet>
              ))}
            </ul>
            <div className="mt-7 flex gap-1.5" role="tablist" aria-label="Preview a stage">
              {(["map", "scope", "plan"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={stage === v}
                  onClick={() => setStage(v)}
                  className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium capitalize ${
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
          <div className="relative h-[470px] overflow-hidden rounded-2xl border border-border/80 bg-white text-[#1a1a1a]">
            {stage === "map" && <SampleMapPreview />}
            {stage === "scope" && <ScopePreview />}
            {stage === "plan" && <PlanPreview />}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[100px] bg-gradient-to-b from-transparent to-white to-[62%]" />
            <span className="absolute bottom-4 left-6 right-6 z-[2] flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-muted-foreground">
              <span>Sample: Northbank Water (fictional) · {PREVIEW[stage].caption}</span>
              <Link to={PREVIEW[stage].to} className="font-medium text-foreground underline">
                {PREVIEW[stage].cta}
              </Link>
            </span>
          </div>
        </section>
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
      className={`relative block w-full rounded-2xl border bg-white px-7 pb-7 pt-7 text-left text-[oklch(0.19_0.055_265)] transition hover:border-primary/40 ${
        on ? "border-primary/50" : "border-border/80"
      }`}
    >
      <div className="flex items-center gap-2.5 text-sm font-medium">
        <i className="grid size-6 place-items-center rounded-full bg-[oklch(0.19_0.055_265)] text-[11px] font-medium not-italic text-[#f6f1ea]">
          {n}
        </i>
        {name}
        <span className="ml-auto text-[12px] font-normal text-muted-foreground">{time}</span>
      </div>
      <h3 className="mb-2 mt-5 font-display text-[24px] font-semibold leading-[1.2] tracking-[-0.02em]">
        {title}
      </h3>
      <p className="min-h-[66px] text-[14.5px] leading-relaxed text-muted-foreground">{body}</p>
      <div className="mt-5 flex h-[108px] flex-col items-center justify-center gap-[9px] overflow-hidden rounded-xl bg-muted/70 px-[22px]">
        {children}
      </div>
      <span className="mt-4 block text-[13px] font-medium text-primary">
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

/**
 * Homepage Map preview: scale the full five-lane Northbank sample to the card
 * width so Supplier → Bank never clip to ~3 columns on typical laptop widths.
 */
function SampleMapPreview() {
  const [box, width] = useWidth<HTMLDivElement>();
  const mapW = layoutMap(sampleMap.lanes, sampleMap.steps, sampleMap.flows, 0).width;
  // left-6 inset (24px) + a little breathing room so the Bank column stays inside.
  const inset = 32;
  // Cap scale so early pain, Bank and decision stay above the fade on wide cards.
  const scale = width > 0 ? Math.min(0.45, (width - inset) / mapW) : 0.38;
  return (
    <div ref={box} className="absolute inset-0">
      <div
        className="pointer-events-none absolute left-4 top-[18px] origin-top-left"
        style={{ transform: `scale(${scale})` }}
      >
        <Swimlane lanes={sampleMap.lanes} steps={sampleMap.steps} flows={sampleMap.flows} />
      </div>
    </div>
  );
}

/** A thumbnail swimlane: five lanes, each with a step, plus pain, gap and decisions. */
function MiniLanes() {
  const lanes = [0, 42.6, 85.2, 127.8, 170.4];
  // One early box per lane, then a pink pain and a yellow diamond so the card matches the preview.
  const boxes: [number, number, string, string][] = [
    [0, 14, "#fff", "#b0b0b0"],
    [1, 14, "#fff", "#b0b0b0"],
    [1, 28, "#ffc6c6", "#ff6464"],
    [4, 28, "#fff", "#b0b0b0"],
    [2, 42, "#fff", "#b0b0b0"],
    [3, 42, "#fff6b6", "#ffdc4a"],
    [4, 56, "#fff5ed", "#fe9f4d"],
    [2, 70, "#fff6b6", "#ffdc4a"],
    [1, 84, "#ffc6c6", "#ff6464"],
  ];
  return (
    <svg width="210" height="104" viewBox="0 0 210 104" aria-hidden="true">
      {lanes.map((x) => (
        <g key={x}>
          <rect x={x} y="0" width="39.6" height="104" rx="2.5" fill="#f0f5fd" />
          <rect x={x} y="0" width="39.6" height="8" rx="2.5" fill="#c6dcff" />
        </g>
      ))}
      {boxes.map(([c, y, fill, stroke], i) => {
        const x = lanes[c]! + 5.5;
        // Decision in Financial controller: draw a diamond, not a rounded rect.
        if (c === 3 && y === 42) {
          const cx = x + 14.25;
          const cy = y + 5;
          return (
            <polygon
              key={i}
              points={`${cx},${cy - 5} ${cx + 14},${cy} ${cx},${cy + 5} ${cx - 14},${cy}`}
              fill={fill}
              stroke={stroke}
              strokeWidth="0.9"
            />
          );
        }
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width="28.5"
            height="7"
            rx="1.8"
            fill={fill}
            stroke={stroke}
            strokeWidth="0.9"
          />
        );
      })}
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
