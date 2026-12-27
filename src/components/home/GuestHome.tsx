import { Link } from "@tanstack/react-router";
import { useState, type DragEvent } from "react";

import { DropZone } from "@/components/DropZone";
import { OpenSample } from "@/components/sample/OpenSample";
import { SiteShell } from "@/components/SiteShell";
import { CommandCentre } from "./CommandCentre";
import { EngineStage } from "./EngineStage";

const DISPLAY = "font-['IBM_Plex_Sans_Condensed','IBM_Plex_Sans',sans-serif] font-bold";

/** The file input of the drop zone at the foot of the page, which does the reading. */
function fileInput() {
  return document.querySelector<HTMLInputElement>("#start input[type=file]");
}

function showDropZone() {
  document.getElementById("start")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function chooseFiles() {
  showDropZone();
  fileInput()?.click();
}

/** Files dropped on the hero are handed to the same drop zone. */
function dropOnHero(e: DragEvent) {
  e.preventDefault();
  const input = fileInput();
  if (!input || input.disabled || !e.dataTransfer.files.length) return;
  input.files = e.dataTransfer.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
  showDropZone();
}

function Hero() {
  const [run, setRun] = useState(0);
  return (
    <div className="px-4 pb-10 md:px-12" onDragOver={(e) => e.preventDefault()} onDrop={dropOnHero}>
      <div className="mx-auto max-w-[1248px]">
        <div className="pb-6 pt-7 lg:pb-7 lg:pt-9">
          <h1
            className={`${DISPLAY} max-w-[1060px] text-balance text-[40px] leading-none tracking-[-0.015em] sm:text-[52px] lg:text-[66px]`}
          >
            Know your own scope before anyone sells you one.
          </h1>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-10 gap-y-4">
            <p className="max-w-[600px] flex-[1_1_380px] text-[17px] leading-relaxed text-[#c9cee0]">
              Drop in your workshop notes. ezrp draws your current-state maps, each step citing the
              place in your files it came from, then takes you through scope, plan and delivery.
              Australian payroll and finance detail is in the library.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={chooseFiles}
                className="min-h-12 rounded-lg bg-[#c9501d] px-[22px] text-[15px] font-semibold text-white hover:bg-[#b4471a]"
              >
                Drop in your notes
              </button>
              <button
                type="button"
                onClick={() => setRun((n) => n + 1)}
                className="min-h-12 rounded-lg border border-white/35 px-[18px] text-[15px] font-medium hover:border-white"
              >
                Watch the sample
              </button>
            </div>
          </div>
        </div>
        <EngineStage run={run} />
      </div>
    </div>
  );
}

const CONSULTANT_POINTS: { title: string; text: string }[] = [
  {
    title: "Check every line",
    text: "Map steps cite the place in your files they came from. Treat it as a first draft to test with your client, not a finished deliverable.",
  },
  {
    title: "Your name on the files",
    text: "Tick “I do this work for clients” in your profile and your Word, Excel, PowerPoint and map files carry your firm’s name instead of ours.",
  },
  {
    title: "Australian detail",
    text: "The library covers ABA files, superannuation, Single Touch Payroll and award interpretation in their own guides.",
  },
];

/** For the people who run discovery for a living. */
function ForConsultants() {
  return (
    <section id="consultants" className="scroll-mt-24 pt-16 md:pt-24">
      <h2 className={`${DISPLAY} text-[34px] leading-[1.04] md:text-[48px]`}>
        For the people who run discovery for a living.
      </h2>
      <p className="mb-8 mt-3.5 max-w-[680px] text-[17px] leading-relaxed text-muted-foreground">
        For independent ERP consultants and small implementation partners. Start from your own
        workshop notes and leave with maps, a scope and a plan you can edit and hand over.
      </p>
      <div className="flex flex-wrap items-stretch gap-4">
        {CONSULTANT_POINTS.map((p) => (
          <div
            key={p.title}
            className="min-w-0 flex-[1_1_280px] rounded-2xl border border-border bg-card p-[22px]"
          >
            <h3 className="text-[17px] font-semibold">{p.title}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{p.text}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-[15px]">
        <OpenSample className="min-h-11 rounded-lg bg-[#c9501d] px-5 font-semibold text-white hover:bg-[#b4471a]">
          Open the sample project
        </OpenSample>
        <Link to="/disclaimer" className="underline underline-offset-4">
          What happens to client notes
        </Link>
      </div>
    </section>
  );
}

/** The homepage for visitors who are not signed in. */
export function GuestHome() {
  return (
    <SiteShell homeMode="guest" hero={<Hero />}>
      <div className="mx-auto max-w-[1344px] px-4 md:px-12">
        <CommandCentre />
        <ForConsultants />
        <section
          id="start"
          className="ezrp-hero mt-20 scroll-mt-24 rounded-3xl px-4 py-14 text-center text-[#f6f1ea] md:py-20"
        >
          <h2
            className={`${DISPLAY} mx-auto max-w-[900px] text-balance text-[40px] leading-none sm:text-[52px] lg:text-[66px]`}
          >
            Start from your own notes.
          </h2>
          <div className="mx-auto mt-9 max-w-[720px]">
            <DropZone hero />
            <p className="mt-6 text-[15px] text-[#c9cee0]">
              Rather look first?{" "}
              <OpenSample className="font-medium text-[#f6f1ea] underline underline-offset-4">
                Open a sample project
              </OpenSample>
              with every step already made.
            </p>
          </div>
        </section>
      </div>
    </SiteShell>
  );
}
