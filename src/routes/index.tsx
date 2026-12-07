import { createFileRoute, Link } from "@tanstack/react-router";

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

function Home() {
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

        <section className="mt-[72px] grid items-center gap-11 lg:grid-cols-[330px_1fr]">
          <div>
            <p className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-muted-foreground">
              What comes out
            </p>
            <h2 className="mt-2.5 font-display text-[34px] font-medium leading-[1.15]">
              Maps you could put in front of a steering committee.
            </h2>
            <ul className="mt-5 flex flex-col gap-[13px] text-[14.5px]">
              <Bullet swatch="rounded border-[1.4px] border-[#ff6464] bg-[#ffc6c6]">
                <b>Pain points stand out.</b> Marked where your people said it hurts.
              </Bullet>
              <Bullet swatch="rounded border-[1.6px] border-dashed border-[#fe9f4d] bg-[#fff5ed]">
                <b>Gaps are marked, never guessed.</b> If the notes are silent, the map says so.
              </Bullet>
              <Bullet swatch="rounded bg-[#101a36]">
                <b>Every step shows its source.</b> Click a step to see the note it came from.
              </Bullet>
              <Bullet swatch="rounded border border-border bg-muted">
                <b>Take it with you.</b> PNG, SVG, PDF, or a CSV of the steps for Excel.
              </Bullet>
            </ul>
          </div>
          <Link
            to="/map"
            className="relative block h-[430px] overflow-hidden rounded-[14px] border border-border bg-white shadow-[0_30px_60px_-40px_rgba(8,18,44,.4)]"
          >
            <div className="pointer-events-none absolute left-6 top-[22px] origin-top-left scale-[0.635]">
              <Swimlane lanes={sampleMap.lanes} steps={sampleMap.steps} flows={sampleMap.flows} />
            </div>
            <div className="absolute inset-x-0 bottom-0 h-[170px] bg-gradient-to-b from-transparent to-white to-[62%]" />
            <span className="absolute bottom-4 left-6 z-[2] text-[12.5px] text-muted-foreground">
              Sample: Northbank Water (fictional) · Paying a supplier invoice without a purchase
              order
            </span>
          </Link>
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
  n,
  name,
  time,
  to,
  title,
  body,
  children,
}: {
  n: number;
  name: string;
  time: string;
  to: "/map" | "/scope" | "/build";
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      to={to}
      className="relative block rounded-[14px] border border-border bg-white px-[26px] pb-6 pt-[26px] text-[oklch(0.19_0.055_265)] transition hover:border-primary/50"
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
    </Link>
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
