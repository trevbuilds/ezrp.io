import { Link } from "@tanstack/react-router";
import { Upload } from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type DragEvent,
  type ReactNode,
} from "react";

import { DropZone } from "@/components/DropZone";
import { OpenSample } from "@/components/sample/OpenSample";
import { THREADS } from "@/components/sample/threads";
import { SiteShell } from "@/components/SiteShell";
import { LOGOS, type LogoId } from "@/components/site/logos";
import { Questions } from "@/components/site/Questions";
import {
  Arrow,
  Aurora,
  CARD,
  GO,
  LEAD,
  PRIMARY,
  Row,
  SECTIONS,
  SectionHead,
  TEXT_LINK,
  WRAP,
} from "@/components/site/parts";
import { Swimlane } from "@/components/Swimlane";
import { block, jobs, tint, type JobId } from "@/content/jobs";
import { sampleMaps } from "@/content/sample-project/maps";
import { benefits, plan, scope } from "@/content/sample-project/programme";

import { ChangePanel } from "./ChangeDemo";
import { DocSheet } from "./Deliverables";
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

const [scans, overtime] = THREADS as [(typeof THREADS)[number], (typeof THREADS)[number]];

/**
 * The first screen plays the product's story in three scenes: a kind of note
 * goes in on the left, and what ezrp makes of it builds on the right, a piece
 * at a time. Each scene lasts `BEATS` beats. With reduced motion nothing
 * moves: the first scene stands finished.
 */
const BEATS = 7;
const BEAT_MS = 850;
const STILL = { scene: 0, beat: BEATS, live: false };
const Story = createContext(STILL);

function useStory(scenes: number) {
  const [t, setT] = useState<number | null>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setT(0);
    const id = window.setInterval(() => setT((x) => ((x ?? 0) + 1) % (BEATS * scenes)), BEAT_MS);
    return () => window.clearInterval(id);
  }, [scenes]);
  return t === null ? STILL : { scene: Math.floor(t / BEATS), beat: t % BEATS, live: true };
}

/** A piece of a scrap that arrives on its beat. */
function Piece({
  at,
  className = "",
  children,
}: {
  at: number;
  className?: string;
  children: ReactNode;
}) {
  const { beat } = useContext(Story);
  return (
    <div
      className={`transition-[opacity,transform] duration-500 ease-out ${
        beat >= at ? "" : "translate-y-1.5 opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

/** A scrap of the product, standing on the hero's board. */
const SCRAP =
  "rounded-[12px] bg-[var(--panel)] text-left shadow-[0_1px_2px_rgba(0,0,0,.06),0_8px_28px_-12px_rgba(0,0,0,.16)]";
const TAB = "rounded-t-[12px] px-3.5 py-2 text-[12px] font-medium";
const LINE = "grid grid-cols-[38px_minmax(0,1fr)] gap-2 px-3.5 py-2.5 text-[13px] leading-[1.4]";

function Tag({ job, children }: { job: Parameters<typeof tint>[0]; children: ReactNode }) {
  return (
    <span
      style={tint(job)}
      className="inline-block rounded-full px-2 py-0.5 text-[11px] font-medium"
    >
      {children}
    </span>
  );
}

function MapScrap() {
  const box = "rounded-[7px] border px-2.5 py-2 text-[12px] leading-[1.3]";
  return (
    <div className={SCRAP}>
      <p className={TAB} style={tint("map")}>
        Pay a supplier without an order
      </p>
      <div className="p-3.5">
        <Piece at={1}>
          <p
            style={tint("map")}
            className="rounded-[6px] px-2.5 py-1.5 text-center text-[12px] font-medium"
          >
            Accounts payable
          </p>
        </Piece>
        <div className="mt-3 grid justify-items-center gap-1">
          <Piece at={1} className="w-[78%]">
            <p className={`${box} border-foreground/25 text-center`}>2. Read the invoice in</p>
          </Piece>
          <Piece at={2} className="grid w-[78%] justify-items-center gap-1">
            <span aria-hidden className="h-3.5 w-px bg-foreground/50" />
            <p
              className={`${box} w-full border-transparent bg-[var(--job-change)] text-center text-[var(--job-change-ink)]`}
            >
              <span className="font-medium">3. Check and fix the scan</span>
              <span className="block text-[11px]">About 1 in 5 fixed by hand</span>
            </p>
          </Piece>
        </div>
        <Piece at={3}>
          <p className="mt-3 flex items-center justify-between gap-2 text-[12px] text-muted-foreground">
            {scans.says.map.ref}, pain point <Tag job="choose">AP officer</Tag>
          </p>
        </Piece>
      </div>
    </div>
  );
}

function LineScrap() {
  return (
    <div className={SCRAP}>
      <p className={TAB} style={tint("choose")}>
        Scope, plan and benefit
      </p>
      <Piece at={3}>
        <p className={`${LINE} border-b border-border`}>
          <span className="tabular-nums text-muted-foreground">{scans.says.scope.ref}</span>
          <span>
            {scans.says.scope.text} <Tag job="scope">Needs configuring</Tag>
          </span>
        </p>
      </Piece>
      <Piece at={4}>
        <p className={`${LINE} border-b border-border`}>
          <span className="tabular-nums text-muted-foreground">{scans.says.plan.ref}</span>
          <span>{scans.says.plan.text}</span>
        </p>
      </Piece>
      <Piece at={5}>
        <p className={LINE}>
          <span className="tabular-nums text-muted-foreground">{scans.says.benefit.ref}</span>
          <span>
            {scans.says.benefit.text} <Tag job="benefits">Benefit</Tag>
          </span>
        </p>
      </Piece>
    </div>
  );
}

const pick = <T extends { id: string }>(list: T[], ids: string[]) =>
  ids.map((id) => list.find((x) => x.id === id)!);
const FIT = { standard: "Standard", configure: "Needs configuring" } as const;

/** Scene two, above: lines of the sample project's scope. */
function ScopeScrap() {
  return (
    <div className={SCRAP}>
      <p className={TAB} style={tint("scope")}>
        Scope, with fit and gaps
      </p>
      {pick(scope.lines, ["S-02", "S-03", "S-05"]).map((l, n) => (
        <Piece key={l.id} at={n + 1}>
          <p className={`${LINE} ${n < 2 ? "border-b border-border" : ""}`}>
            <span className="tabular-nums text-muted-foreground">{l.id}</span>
            <span>
              {l.text}{" "}
              <Tag job={l.fit === "standard" ? "map" : "scope"}>
                {FIT[l.fit as keyof typeof FIT] ?? "Gap"}
              </Tag>
            </span>
          </p>
        </Piece>
      ))}
    </div>
  );
}

const PACK: [LogoId, string][] = [
  ["excel", "Requirements register"],
  ["word", "Tender request"],
  ["word", "Demo scripts"],
  ["excel", "Scoring sheet, left blank"],
];

/** Scene two, below: the documents a selection runs on. */
function PackScrap() {
  return (
    <div className={SCRAP}>
      <p className={TAB} style={tint("choose")}>
        Selection pack
      </p>
      <div className="p-2">
        {PACK.map(([id, name], n) => (
          <Piece key={name} at={Math.min(n + 3, 5)}>
            <p className="flex items-center gap-2.5 rounded-[7px] px-2 py-[7px] text-[13px]">
              <Mark id={id} className="size-[18px]" />
              {name}
            </p>
          </Piece>
        ))}
      </div>
    </div>
  );
}

/** Scene three, above: tasks from the sample project's plan, by gate. */
function PlanScrap() {
  return (
    <div className={SCRAP}>
      <p className={TAB} style={tint("plan")}>
        Programme plan
      </p>
      {pick(plan.tasks, ["T-01", "T-05", "T-12"]).map((t, n) => (
        <Piece key={t.id} at={n + 1}>
          <p className={`${LINE} ${n < 2 ? "border-b border-border" : ""}`}>
            <span className="tabular-nums text-muted-foreground">{t.id}</span>
            <span>
              {t.title} <Tag job="plan">Gate {t.gate}</Tag>
            </span>
          </p>
        </Piece>
      ))}
    </div>
  );
}

/** Scene three, below: benefits with where they start and where they should end. */
function BenefitScrap() {
  return (
    <div className={SCRAP}>
      <p className={TAB} style={tint("benefits")}>
        Benefits register
      </p>
      {pick(benefits.benefits, ["B-01", "B-03"]).map((b, n) => (
        <Piece key={b.id} at={n + 4}>
          <div
            className={`px-3.5 py-2.5 text-[13px] leading-[1.4] ${n ? "" : "border-b border-border"}`}
          >
            <p>{b.title}</p>
            <p className="mt-1 flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <span className="tabular-nums">{b.baseline}</span>
              <Arrow />
              <span className="tabular-nums font-medium text-foreground">{b.target}</span>
              <span className="ml-auto truncate">{b.owner}</span>
            </p>
          </div>
        </Piece>
      ))}
    </div>
  );
}

/** What stands on the right in each scene: one scrap above, one below. */
const SCENES = [
  [MapScrap, LineScrap],
  [ScopeScrap, PackScrap],
  [PlanScrap, BenefitScrap],
] as const;

/** A tool's own mark, in its own colour. */
function Mark({ id, className = "size-5" }: { id: LogoId; className?: string }) {
  const logo = LOGOS[id];
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill={logo.hex}>
      <path d={logo.d} />
    </svg>
  );
}

const PILL =
  "inline-flex items-center gap-2.5 rounded-full bg-white py-2 pl-2.5 pr-4 text-[14px] font-medium text-[#16181a] shadow-[0_1px_2px_rgba(0,0,0,.08),0_6px_20px_-10px_rgba(0,0,0,.25)]";

/** A tool by its mark and name. `note` says what it is to ezrp. */
function Tool({ id, note }: { id: LogoId; note?: string }) {
  return (
    <span className={PILL}>
      <Mark id={id} />
      {note ?? LOGOS[id].name}
    </span>
  );
}

/**
 * A vendor or publisher by its own mark, kept as a small picture in
 * public/logos. Government bodies have no `logo`: their mark carries the
 * Commonwealth Coat of Arms, which is not ours to show, so they are named in
 * words.
 */
function Named({ name, logo }: { name: string; logo?: string }) {
  if (!logo) return <span className={`${PILL} pl-4`}>{name}</span>;
  return (
    <span className={PILL}>
      <img
        src={`/logos/${logo}.png`}
        alt=""
        width={20}
        height={20}
        loading="lazy"
        className="size-5 shrink-0 rounded-[5px]"
      />
      {name}
    </span>
  );
}

/** What the drop box reads, named for the session or record it came from, not its file type. */
const READS: [string, LogoId[]][] = [
  ["Workshops and interviews", ["teams", "zoom", "excel"]],
  ["Procedures, policies and reports", ["word", "pdf", "powerpoint"]],
  ["Process maps you already have", ["visio", "drawio"]],
];
const READ_Y = [150, 290, 430];

/** Several tools that carry the same kind of note, as one box. */
function Group({
  label,
  ids,
  small,
  lit,
}: {
  label: string;
  ids: LogoId[];
  small?: boolean;
  lit?: boolean;
}) {
  return (
    <div
      className={`rounded-[14px] bg-white text-left text-[#16181a] shadow-[0_1px_2px_rgba(0,0,0,.08),0_6px_20px_-10px_rgba(0,0,0,.25)] outline outline-2 transition-[outline-color] duration-500 ${
        lit ? "outline-[#0923ae]" : "outline-transparent"
      } ${small ? "px-2.5 py-2.5 sm:px-3.5 sm:py-3" : "px-4 py-3.5"}`}
    >
      <div className={`flex ${small ? "gap-1.5 sm:gap-2" : "gap-2.5"}`}>
        {ids.map((id) => (
          <Mark key={id} id={id} className={small ? "size-[18px] sm:size-5" : "size-6"} />
        ))}
      </div>
      <p
        className={`font-medium ${small ? "mt-2 text-[11.5px] leading-[1.25] sm:text-[13px]" : "mt-2.5 text-[14px] leading-[1.3]"}`}
      >
        {label}
      </p>
    </div>
  );
}

/** A thin line from a scrap to the drop box. Heights are in the panel's own pixels. */
function Thread({
  side,
  from,
  to,
  flow,
}: {
  side: "left" | "right";
  from: number;
  to: number;
  flow?: boolean;
}) {
  const [a, b] = side === "left" ? [from, to] : [to, from];
  return (
    <div
      aria-hidden
      className={`thread-in pointer-events-none absolute inset-y-0 hidden text-[#0923ae] min-[1200px]:block ${
        side === "left"
          ? "left-[calc(2.5%+264px)] right-[calc(50%+226px)]"
          : "left-[calc(50%+226px)] right-[calc(2.5%+264px)]"
      }`}
    >
      <svg viewBox="0 0 100 720" preserveAspectRatio="none" className="size-full">
        <path
          d={`M0 ${a} C55 ${a} 45 ${b} 100 ${b}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={flow ? 2.5 : 1.5}
          vectorEffect="non-scaling-stroke"
          className={flow ? "thread-flow" : undefined}
        />
      </svg>
    </div>
  );
}

/** Narrower screens: the same lines, drawn downwards, so the picture stays wired. */
function Fan({
  from,
  to,
  flow,
  className = "",
}: {
  from: number[];
  to: number[];
  /** Which line is carrying something, if any. */
  flow?: number | undefined;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 300 44"
      preserveAspectRatio="none"
      className={`h-11 w-full text-[#0923ae] ${className}`}
    >
      {from.map((a, n) => (
        <path
          key={a}
          d={`M${a} 0 C${a} 26 ${to[n]} 18 ${to[n]} 44`}
          fill="none"
          stroke="currentColor"
          strokeWidth={flow === n ? 2.5 : 1.5}
          vectorEffect="non-scaling-stroke"
          className={flow === n ? "thread-flow" : undefined}
        />
      ))}
    </svg>
  );
}

/** The kinds of programme ezrp is used on, taking turns in the headline. */
const KINDS: [string, JobId][] = [
  ["ERP", "scope"],
  ["finance", "map"],
  ["payroll", "choose"],
  ["HR", "change"],
];

function Swap() {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setN((x) => (x + 1) % KINDS.length), 2400);
    return () => window.clearInterval(t);
  }, []);
  const [word, job] = KINDS[n]!;
  return (
    <span
      key={word}
      style={tint(job)}
      className="swap-in inline-block rounded-[0.22em] px-[0.2em] pb-[0.06em]"
    >
      {word}
    </span>
  );
}

function Hero() {
  const [over, setOver] = useState(false);
  const story = useStory(SCENES.length);
  const { scene, beat, live } = story;
  const [Upper, Lower] = SCENES[scene]!;
  // A note travels in for the first beats, then what it became travels out.
  const goingIn = live && beat <= 1;
  const comingOut = live && beat >= 1 && beat <= 5;
  return (
    <Story.Provider value={story}>
      <section className="px-2 pt-2 md:px-3" aria-labelledby="top">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            setOver(false);
            dropOnHero(e);
          }}
          className="dot-grid relative isolate overflow-hidden rounded-[28px] bg-[var(--panel)] shadow-[0_1px_24px_rgba(0,0,0,.03)] min-[1200px]:h-[720px]"
        >
          <Aurora quiet />
          <div className="mx-auto max-w-[660px] px-5 pb-10 pt-16 text-center md:pt-20 min-[1200px]:pt-[84px]">
            <h1
              id="top"
              aria-label="Run the ERP programme everyone signed up for."
              className="statement text-balance text-[40px] leading-[1.02] sm:text-[54px] md:text-[64px]"
            >
              <span aria-hidden className="block">
                Run the <Swap />
              </span>
              <span aria-hidden className="block text-balance">
                programme everyone signed up for.
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-[500px] text-pretty text-[18px] leading-[1.5] text-muted-foreground md:text-[19px]">
              ezrp turns your workshops and interviews into the maps, scope and plan that client,
              partner and vendor all work from.
            </p>
            <div className="mx-auto mt-8 max-w-[452px] min-[1200px]:hidden">
              <div className="grid grid-cols-3 gap-2">
                {READS.map(([label, ids], n) => (
                  <Group key={label} label={label} ids={ids} small lit={live && scene === n} />
                ))}
              </div>
              <Fan from={[50, 150, 250]} to={[128, 150, 172]} flow={goingIn ? scene : undefined} />
            </div>
            <div
              role="button"
              tabIndex={0}
              onClick={chooseFiles}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && chooseFiles()}
              className={`mx-auto max-w-[452px] cursor-pointer min-[1200px]:mt-9 rounded-[16px] border border-dashed bg-[var(--panel)] px-6 py-7 shadow-[0_0_60px_10px_color-mix(in_oklab,var(--job-map)_45%,transparent)] transition-colors ${
                over ? "border-foreground" : "border-foreground/30 hover:border-foreground/60"
              }`}
            >
              <span
                className="mx-auto grid size-11 place-items-center rounded-full"
                style={tint("map")}
              >
                <Upload className="size-5" strokeWidth={1.75} />
              </span>
              <p className="mt-3 text-[17px] font-medium">Drop your notes here</p>
              <p className="mt-1 text-[14px] text-muted-foreground">
                Workshop notes, interview transcripts, procedures, existing maps, or a photo of the
                whiteboard
              </p>
              <span className={`${PRIMARY} mt-5`}>Choose files</span>
            </div>
            <p className="mt-5 hidden text-[15px] text-muted-foreground min-[1200px]:block">
              Your first map needs no account.{" "}
              <OpenSample className={`${TEXT_LINK} text-foreground`}>
                Open the sample project
              </OpenSample>
            </p>
            <div className="mx-auto max-w-[452px] min-[1200px]:hidden">
              <Fan from={[150]} to={[150]} flow={comingOut ? 0 : undefined} className="sm:hidden" />
              <Fan
                from={[140, 160]}
                to={[75, 225]}
                flow={comingOut ? (beat <= 3 ? 0 : 1) : undefined}
                className="hidden sm:block"
              />
            </div>
          </div>

          {/* Wide screens: the tools feed the drop box on the left, and what it makes stands on the right. */}
          {READ_Y.map((y, n) => (
            <Thread
              key={y}
              side="left"
              from={y + 44}
              to={470 + n * 34}
              flow={goingIn && scene === n}
            />
          ))}
          <Thread side="right" from={212} to={488} flow={comingOut && beat <= 3} />
          <Thread side="right" from={536} to={528} flow={comingOut && beat >= 3} />
          <div className="hidden min-[1200px]:block">
            {READS.map(([label, ids], n) => (
              <div
                key={label}
                className="absolute left-[2.5%] w-[264px]"
                style={{ top: READ_Y[n] }}
              >
                <Group label={label} ids={ids} lit={live && scene === n} />
              </div>
            ))}
            <div key={`a${scene}`} className="absolute right-[2.5%] top-[92px] w-[264px]">
              <Upper />
            </div>
            <div key={`b${scene}`} className="absolute right-[2.5%] top-[440px] w-[264px]">
              <Lower />
            </div>
          </div>
          {/* Narrower screens: what it makes stands underneath, still joined to the box. */}
          <div
            key={scene}
            className="mx-auto -mt-10 grid min-h-[470px] max-w-[640px] content-start items-start gap-3 px-4 sm:min-h-[250px] sm:grid-cols-2 min-[1200px]:hidden"
          >
            <Upper />
            <Lower />
          </div>
          <p className="px-5 pb-8 pt-6 text-center text-[15px] text-muted-foreground min-[1200px]:hidden">
            Your first map needs no account.{" "}
            <OpenSample className={`${TEXT_LINK} text-foreground`}>
              Open the sample project
            </OpenSample>
          </p>
        </div>
      </section>
    </Story.Provider>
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

const first = sampleMaps[0]!;
const DOC = { scope: "scope", choose: "register", plan: "plan", benefits: "benefits" } as const;

/** The six jobs in one bar: pick one and see what it makes, on the sample project. */
function JobTabs() {
  const [at, setAt] = useState(jobs[0]!.id);
  const job = jobs.find((j) => j.id === at)!;
  return (
    <section aria-labelledby="jobs">
      <SectionHead id="jobs" title="What do you need to get done?">
        Start at any of these. They share one project, so what you agree in one is already there in
        the next.
      </SectionHead>
      <div
        role="tablist"
        aria-label="Jobs"
        className={`${CARD} mx-auto mt-10 grid max-w-full grid-cols-2 gap-1 p-1.5 sm:grid-cols-3 md:mt-12 lg:flex lg:w-fit`}
      >
        {jobs.map((j) => (
          <button
            key={j.id}
            type="button"
            role="tab"
            aria-selected={j.id === at}
            onClick={() => setAt(j.id)}
            style={j.id === at ? tint(j.id) : undefined}
            className={`rounded-[9px] px-3 py-2 text-[14px] leading-[1.25] lg:whitespace-nowrap lg:px-4 font-medium transition-colors ${
              j.id === at ? "" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {j.name}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        className="mt-10 grid items-center gap-x-14 gap-y-8 md:mt-14 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]"
      >
        <div>
          <h3 className="text-balance text-[26px] font-semibold leading-[1.12] tracking-[-0.03em] md:text-[32px]">
            {job.title}
          </h3>
          <ul className="mt-5 space-y-2.5 text-[16px] leading-[1.5] text-muted-foreground">
            {job.get.slice(0, 3).map((g) => (
              <li key={g} className="grid grid-cols-[14px_minmax(0,1fr)] gap-2.5">
                <span aria-hidden className="mt-[9px] size-1.5 rounded-full" style={tint(job.id)} />
                {g}
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <OpenSample to={job.open} className={PRIMARY}>
              {job.openLabel}
            </OpenSample>
            <Link to="/use-cases/$job" params={{ job: job.slug }} className={GO}>
              How it works <Arrow />
            </Link>
          </div>
        </div>
        <div
          style={block(job.id)}
          className="order-first max-h-[420px] overflow-hidden rounded-[20px] p-4 sm:p-10 lg:order-none lg:max-h-[580px]"
        >
          {job.id === "map" ? (
            <div className="w-max rounded-[10px] bg-white p-3 shadow-[0_1px_12px_rgba(0,0,0,.06)] [zoom:.7]">
              <Swimlane
                lanes={first.lanes}
                steps={first.steps}
                flows={first.steps.flatMap((s) =>
                  (s.next ?? []).map((n) => ({ from: s.id, ...n })),
                )}
              />
            </div>
          ) : job.id === "change" ? (
            <ChangePanel />
          ) : (
            <DocSheet id={DOC[job.id]} />
          )}
        </div>
      </div>
    </section>
  );
}

const SENDS: [LogoId, string, string][] = [
  ["jira", "Jira", "The plan’s tasks, as issues"],
  ["confluence", "Confluence", "The scope statement, as a page"],
  ["sharepoint", "SharePoint and OneDrive", "Files in, and the project pack back out"],
  ["drawio", "draw.io, Visio and BPMN", "Maps your process team can keep editing"],
  ["word", "Word, Excel and PowerPoint", "Every document as an ordinary file"],
];
const VENDOR_DOCS: LogoId[] = ["microsoft", "oracle", "sap"];
const NAMED: [string, string?][] = [
  ["Workday", "workday"],
  ["NetSuite", "netsuite"],
  ["Infor", "infor"],
  ["TechnologyOne", "technologyone"],
  ["APQC", "apqc"],
  ["ISO", "iso"],
  ["IFRS", "ifrs"],
  ["COSO", "coso"],
  ["PMI", "pmi"],
  ["ATO"],
  ["Fair Work"],
  ["AASB"],
];

/** Where ezrp sits among the tools a programme already uses. */
function Connections() {
  const head = "text-[14px] font-medium";
  return (
    <section aria-labelledby="connections">
      <SectionHead id="connections" title="It works with what you already use.">
        Workshops, interviews and procedures come in from the tools they were captured in. Finished
        work goes back out to the tools your team runs on.
      </SectionHead>
      <div className="mt-10 grid gap-3 md:mt-14 lg:grid-cols-3">
        <div className="rounded-[20px] p-7 md:p-8" style={tint("scope")}>
          <h3 className={head}>Reads from</h3>
          <p className="mt-1 text-[24px] font-semibold leading-[1.15] tracking-[-0.025em]">
            Your workshops, interviews and records
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {(
              ["excel", "word", "powerpoint", "teams", "zoom", "visio", "drawio", "pdf"] as const
            ).map((id) => (
              <Tool key={id} id={id} />
            ))}
            <Tool id="sharepoint" note="SharePoint" />
            <Tool id="onedrive" />
          </div>
        </div>
        <div className="rounded-[20px] p-7 md:p-8" style={tint("choose")}>
          <h3 className={head}>Sends to</h3>
          <p className="mt-1 text-[24px] font-semibold leading-[1.15] tracking-[-0.025em]">
            The tools your team already runs on
          </p>
          <ul className="mt-6 space-y-2">
            {SENDS.map(([id, name, what]) => (
              <li
                key={id}
                className="grid grid-cols-[22px_minmax(0,1fr)] items-start gap-3 rounded-[12px] bg-white px-3.5 py-3 text-[#16181a]"
              >
                <Mark id={id} className="mt-0.5 size-[22px]" />
                <span className="text-[14.5px] leading-[1.35]">
                  <span className="block font-medium">{name}</span>
                  <span className="text-[#5b616b]">{what}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-[20px] p-7 md:p-8" style={tint("map")}>
          <h3 className={head}>Checks against</h3>
          <p className="mt-1 text-[24px] font-semibold leading-[1.15] tracking-[-0.025em]">
            Published sources, not guesswork
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {VENDOR_DOCS.map((id) => (
              <Tool key={id} id={id} />
            ))}
            {NAMED.map(([name, logo]) => (
              <Named key={name} name={name} {...(logo ? { logo } : {})} />
            ))}
          </div>
          <p className="mt-5 text-[13.5px] leading-[1.5] opacity-80">
            Known problems are searched only on recognised publishers and the vendors’ own
            documentation.
          </p>
        </div>
      </div>
      <p className="mx-auto mt-6 max-w-[720px] text-center text-[13.5px] leading-[1.55] text-muted-foreground">
        Files work today. The Jira, Confluence and Microsoft 365 connections are being switched on.
        Names and marks belong to their owners. ezrp is not affiliated with or endorsed by them.
      </p>
    </section>
  );
}

function Security() {
  return (
    <section aria-labelledby="security">
      <SectionHead id="security" title="Straight answers for your security reviewer.">
        The full page names the suppliers that handle your data, and lists what isn’t in place yet.
      </SectionHead>
      <dl className="mt-10 grid gap-3 sm:grid-cols-2 md:mt-14 lg:grid-cols-4">
        {FACTS.map(([k, v], i) => (
          <div key={k} className={`${CARD} p-6`}>
            <span
              aria-hidden
              className="mb-5 block size-9 rounded-[9px]"
              style={tint(jobs[(i + 1) % jobs.length]!.id)}
            />
            <dt className="text-[19px] tracking-[-0.012em]">{k}</dt>
            <dd className="mt-2 text-[15px] leading-[1.55] text-muted-foreground">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-8 text-center">
        <Link to="/disclaimer" className={GO}>
          Read the security and privacy page <Arrow />
        </Link>
      </p>
    </section>
  );
}

/** The public homepage. Members see it too, with their projects one click away. */
export function Homepage() {
  return (
    <SiteShell>
      <Hero />
      <div className={`${WRAP} ${SECTIONS}`}>
        <section aria-labelledby="evidence">
          <SectionHead id="evidence" title="Every step shows the sentence it came from.">
            Click a step on the sample map. The words behind it are on the right, with what they
            became in scope, plan and benefits.
          </SectionHead>
          <div className="mt-10 md:mt-14">
            <ProcessEvidence onOwnNotes={chooseFiles} />
          </div>
        </section>
        <Connections />
        <JobTabs />
        <TraceTable />
        <LibraryWall />
        <Row
          id="consultants"
          title="Run discovery for a living? Put your name on it."
          action={
            <Link to="/consultants" className={GO}>
              How consultants use it with clients <Arrow />
            </Link>
          }
          picture={<FirmCover />}
        >
          For independent ERP consultants and small partners. Hand over maps, a scope and a plan
          your client can check line by line.
        </Row>
        <Security />
        <Questions title="Before you start." items={QUESTIONS} />
      </div>
      <section id="start" aria-labelledby="start-title" className="scroll-mt-24 px-2 md:px-3">
        <div className="dark relative isolate rounded-[28px] bg-[var(--hue-navy)] text-white">
          <Aurora />
          <div
            className={`${WRAP} grid items-center gap-x-16 gap-y-10 py-20 md:py-28 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}
          >
            <div>
              <h2
                id="start-title"
                className="statement text-balance text-[36px] leading-[1.08] md:text-[52px]"
              >
                Start from your own notes.
              </h2>
              <p className={`${LEAD} mt-5 max-w-[440px] text-white/85`}>
                A workshop spreadsheet, a transcript or a page of typed notes is enough. Your first
                map needs no account.
              </p>
            </div>
            <DropZone hero />
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
