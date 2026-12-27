import { Link } from "@tanstack/react-router";
import type { DragEvent, ReactNode } from "react";

import { DropZone } from "@/components/DropZone";
import { tint } from "@/content/jobs";
import { JobTiles } from "@/components/jobs/JobTiles";
import { OpenSample } from "@/components/sample/OpenSample";
import { SiteShell } from "@/components/SiteShell";
import { Questions } from "@/components/site/Questions";
import {
  H2,
  LEAD,
  PRIMARY,
  SECONDARY,
  SectionHead,
  TEXT_LINK,
  WRAP,
} from "@/components/site/parts";

import { ChangeDemo } from "./ChangeDemo";
import { Deliverables } from "./Deliverables";
import { FirmCover } from "./FirmCover";
import { LibraryWall } from "./LibraryWall";
import { ProcessEvidence } from "./ProcessEvidence";
import { TraceTable } from "./TraceTable";

/** The file input of the drop zone at the foot of the page, which does the reading. */
function fileInput() {
  return document.querySelector<HTMLInputElement>("#start input[type=file]");
}

function showDropZone() {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document
    .getElementById("start")
    ?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
}

function chooseFiles() {
  showDropZone();
  fileInput()?.click();
}

/** Files dropped anywhere on the opening screen are handed to the same drop zone. */
function dropOnHero(e: DragEvent) {
  e.preventDefault();
  const input = fileInput();
  if (!input || input.disabled || !e.dataTransfer.files.length) return;
  input.files = e.dataTransfer.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
  showDropZone();
}

function Hero() {
  return (
    <section onDragOver={(e) => e.preventDefault()} onDrop={dropOnHero}>
      <div className="on-colour" style={tint("map")}>
        <div
          className={`${WRAP} grid gap-x-14 gap-y-6 pb-52 pt-10 md:pb-72 md:pt-14 lg:grid-cols-[minmax(0,7.4fr)_minmax(0,4.6fr)] lg:items-end`}
        >
          <h1 className="text-balance text-[42px] font-medium leading-[1] tracking-[-0.045em] sm:text-[58px] xl:text-[76px]">
            Know your own scope before anyone sells you one.
          </h1>
          <div>
            <p className="text-pretty text-[17px] leading-[1.55] text-foreground/90 xl:text-[18px]">
              Drop in your workshop notes. ezrp draws how the work runs today, cites the sentence
              behind every step, then carries it through scope, plan and delivery.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={chooseFiles} className={PRIMARY}>
                Drop in your notes
              </button>
              <OpenSample className={SECONDARY}>Open the sample project</OpenSample>
            </div>
          </div>
        </div>
      </div>
      <div className={`${WRAP} -mt-44 md:-mt-60`}>
        <ProcessEvidence onOwnNotes={chooseFiles} />
      </div>
    </section>
  );
}

const FACTS: [string, string][] = [
  ["Your files", "Read in your browser. The originals are never uploaded to storage or saved."],
  [
    "What the AI sees",
    "The text taken from your files. PDFs and pictures are sent a page at a time so they can be read.",
  ],
  ["Saved work", "Only if you sign in. The database is hosted in Sydney."],
  ["Ways out", "Every document downloads as an ordinary file, and the whole project as one zip."],
];

function Security() {
  return (
    <section
      aria-labelledby="security"
      className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
    >
      <div>
        <h2 id="security" className={H2}>
          Straight answers for your security reviewer.
        </h2>
        <p className={`${LEAD} mt-5 max-w-[460px]`}>
          The full page names the suppliers that handle your data, and lists what isn’t in place
          yet.
        </p>
        <p className="mt-5 text-[16px]">
          <Link to="/disclaimer" className={TEXT_LINK}>
            Read the security and privacy page
          </Link>
        </p>
      </div>
      <dl className="border-t border-foreground">
        {FACTS.map(([k, v]) => (
          <div
            key={k}
            className="grid gap-x-8 gap-y-1 border-b border-border py-5 sm:grid-cols-[170px_minmax(0,1fr)]"
          >
            <dt className="text-[17px] font-medium tracking-[-0.012em]">{k}</dt>
            <dd className="text-[16px] leading-[1.6] text-muted-foreground">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const QUESTIONS: [string, ReactNode][] = [
  [
    "What does it cost to try?",
    "Your first map is free and needs no account. A free account carries it through scope, plan and benefits within a weekly allowance.",
  ],
  [
    "What can I drop in?",
    "Excel and CSV files, Word and PowerPoint, PDFs, meeting transcripts, Visio, draw.io and BPMN maps, and pictures, including a photo of a whiteboard.",
  ],
  [
    "Does it replace my consultant?",
    "No. It does the typing up and keeps the trail. Someone still has to run the workshop, test the draft with the people who do the work and make the calls.",
  ],
  [
    "Will it recommend an ERP?",
    <>
      No. ezrp never names, ranks or scores a supplier. It gives you{" "}
      <Link
        to="/use-cases/$job"
        params={{ job: "erp-selection" }}
        className={`${TEXT_LINK} text-foreground`}
      >
        a selection pack
      </Link>{" "}
      so your panel can compare them fairly.
    </>,
  ],
  [
    "How do I know it hasn’t made something up?",
    "Every map step shows the sentence it came from, and anything the notes don’t cover is drawn as a gap. The rest is a draft for you to check and edit.",
  ],
];

/** The public homepage. Members see it too, with their projects one click away. */
export function Homepage() {
  return (
    <SiteShell>
      <Hero />
      <div className={`${WRAP} space-y-24 py-24 md:space-y-36 md:py-36`}>
        <section aria-labelledby="jobs">
          <SectionHead id="jobs" title="What do you need to get done?">
            Start at any of these. They share one project, so what you agree in one is already there
            in the next.
          </SectionHead>
          <div className="mt-10 md:mt-14">
            <JobTiles />
          </div>
        </section>
        <TraceTable />
        <Deliverables />
        <ChangeDemo />
      </div>
      <LibraryWall />
      <div className={`${WRAP} space-y-24 py-24 md:space-y-36 md:py-36`}>
        <section aria-labelledby="consultants">
          <SectionHead id="consultants" title="Run discovery for a living? Put your name on it.">
            For independent ERP consultants and small partners. Start from your own workshop notes
            and hand over maps, a scope and a plan your client can check line by line.
          </SectionHead>
          <div className="mt-10 md:mt-14">
            <FirmCover />
          </div>
          <p className="mt-6 text-[16px]">
            <Link to="/consultants" className={TEXT_LINK}>
              How consultants use it with clients
            </Link>
          </p>
        </section>
        <Security />
        <Questions title="Before you start." items={QUESTIONS}>
          The things people ask first.
        </Questions>
      </div>
      <section
        id="start"
        aria-labelledby="start-title"
        className="dark scroll-mt-24 bg-[#00402d] text-white"
      >
        <div
          className={`${WRAP} grid items-center gap-x-16 gap-y-10 py-20 md:py-28 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}
        >
          <div>
            <h2 id="start-title" className={H2}>
              Start from your own notes.
            </h2>
            <p className="mt-5 max-w-[440px] text-[17px] leading-[1.6] text-[#b7c7be]">
              A workshop spreadsheet, a transcript or a page of typed notes is enough. Your first
              map needs no account.
            </p>
          </div>
          <DropZone hero />
        </div>
      </section>
    </SiteShell>
  );
}
