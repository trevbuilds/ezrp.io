import { Link } from "@tanstack/react-router";
import {
  ClipboardCheck,
  Flag,
  MessageSquareQuote,
  TrendingUp,
  TriangleAlert,
  UserRound,
} from "lucide-react";
import { useRef, useState, type ReactNode } from "react";

import { OpenSample } from "@/components/sample/OpenSample";
import { THREADS } from "@/components/sample/threads";
import { Arrow, CARD, GO, PRIMARY, SectionHead } from "@/components/site/parts";
import { usePinned, useTrack } from "@/components/site/scroll";
import { block, jobs, tint, type JobId } from "@/content/jobs";

import { IMPACT } from "./ChangeDemo";

const scans = THREADS[0]!;

/** A person, as a small coloured disc. Who they are is said in words beside it. */
export function Face({ hue, className = "size-7" }: { hue: JobId; className?: string }) {
  return (
    <span
      aria-hidden
      style={tint(hue)}
      className={`grid shrink-0 place-items-center rounded-full ring-2 ring-white ${className}`}
    >
      <UserRound className="size-[58%]" strokeWidth={2.2} />
    </span>
  );
}

const TRAIL: [typeof MessageSquareQuote, JobId, string, { text: string; ref: string }][] = [
  [MessageSquareQuote, "choose", "Said in the interview", scans.says.notes],
  [TriangleAlert, "change", "On the map", scans.says.map],
  [ClipboardCheck, "scope", "In the scope", scans.says.scope],
  [Flag, "plan", "In the plan", scans.says.plan],
  [TrendingUp, "benefits", "In the benefits", scans.says.benefit],
];

/** Stage three: one sentence followed all the way to the benefit it became. */
function Trail() {
  return (
    <ol className="rounded-[12px] bg-white p-3 text-[#16181a] shadow-[0_1px_12px_rgba(0,0,0,.06)] sm:p-5">
      {TRAIL.map(([Icon, hue, where, says], n) => (
        <li key={where} className="grid grid-cols-[40px_minmax(0,1fr)] gap-x-4">
          <div className="grid justify-items-center">
            <span style={tint(hue)} className="grid size-10 place-items-center rounded-[11px]">
              <Icon aria-hidden className="size-5" strokeWidth={2} />
            </span>
            {n < TRAIL.length - 1 && <span aria-hidden className="h-5 w-px bg-[#16181a]/25" />}
          </div>
          <div className="pb-3">
            <p className="text-[12.5px] text-[#5b616b]">
              {where} <span className="tabular-nums">· {says.ref}</span>
            </p>
            <p className="text-[15.5px] font-medium leading-[1.4]">{says.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/**
 * Every stage from here is one big card about one thing: the sentence about
 * scans fixed by hand, as it turns up in each document. The small line on top
 * says where it came from, so each stage visibly grows out of the one before.
 */
function Big({ from, tag, children }: { from: string; tag?: string; children: ReactNode }) {
  return (
    <div className="rounded-[16px] bg-white p-6 text-[#16181a] shadow-[0_2px_24px_rgba(0,0,0,.08)] md:p-8">
      <p className="flex flex-wrap items-center gap-x-2 text-[13px] text-[#5b616b]">
        <span className="font-medium text-[#16181a]">{from}</span>
        {tag && <span className="tabular-nums">· {tag}</span>}
      </p>
      <div className="mt-4">{children}</div>
    </div>
  );
}

const BIG =
  "text-balance text-[26px] font-semibold leading-[1.12] tracking-[-0.03em] md:text-[34px]";

function Chip({ hue, children }: { hue: JobId; children: ReactNode }) {
  return (
    <span style={tint(hue)} className="rounded-full px-3 py-1 text-[13px] font-medium">
      {children}
    </span>
  );
}

const SCAN = scans.says.notes;

function MapBig() {
  return (
    <Big from="From the notes" tag="Interviews, cell C3">
      <div className="grid gap-3">
        <p className="rounded-[10px] border border-[#d8dae0] px-4 py-3 text-[15px] font-medium">
          2. Read the invoice in
        </p>
        <span aria-hidden className="ml-6 h-4 w-px bg-[#16181a]/30" />
        <p style={tint("change")} className="rounded-[10px] px-4 py-4">
          <span className="block text-[20px] font-semibold tracking-[-0.02em] md:text-[24px]">
            3. Check and fix the scan
          </span>
          <span className="mt-0.5 block text-[14px] opacity-90">About 1 in 5 fixed by hand</span>
        </p>
      </div>
    </Big>
  );
}

function NotesBig() {
  return (
    <Big from="Said in the interview" tag={SCAN.ref}>
      <p className={BIG}>
        <span className="rounded-[4px] bg-[var(--marker)] px-1.5 py-0.5 [box-decoration-break:clone]">
          {SCAN.text}
        </span>
      </p>
      <p className="mt-4 text-[14px] text-[#5b616b]">Accounts payable officer</p>
    </Big>
  );
}

function ScopeBig() {
  return (
    <Big from="Carried into the scope" tag="S-01">
      <p className={BIG}>{scans.says.scope.text}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Chip hue="scope">Needs configuring</Chip>
        <Chip hue="change">From step 3</Chip>
      </div>
    </Big>
  );
}

function SelectionBig() {
  return (
    <Big from="Carried into the selection pack" tag="S-01 becomes a requirement">
      <p className={BIG}>A shortlist can be asked the same question.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {[
          "Requirements register",
          "Tender request",
          "Demo scripts",
          "Scoring sheet, left blank",
        ].map((t) => (
          <Chip key={t} hue="choose">
            {t}
          </Chip>
        ))}
      </div>
    </Big>
  );
}

function PlanBig() {
  return (
    <Big from="Carried into the plan" tag="T-12 · Built and tested">
      <p className={BIG}>{scans.says.plan.text}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Chip hue="plan">Accounts payable team leader</Chip>
        <Chip hue="scope">From S-01</Chip>
      </div>
    </Big>
  );
}

function ChangeBig() {
  const top = IMPACT.slice(0, 3);
  return (
    <Big from="A change arrives" tag="Verify the bank account before paying">
      <p className={BIG}>See what it does to the plan before anyone agrees.</p>
      <ul className="mt-5 grid grid-cols-3 gap-2.5">
        {top.map((t) => (
          <li key={t.what} style={tint(t.hue)} className="rounded-[12px] px-3 py-3">
            <span className="block text-[12.5px] opacity-90">{t.what}</span>
            <span className="mt-1 block text-[18px] font-semibold tracking-[-0.02em] md:text-[22px]">
              {t.value}
            </span>
          </li>
        ))}
      </ul>
    </Big>
  );
}

function BenefitsBig() {
  return (
    <Big from="Carried into the benefits" tag="B-01">
      <p className={BIG}>Fewer invoices fixed by hand</p>
      <p className="mt-5 flex items-baseline gap-3 tabular-nums">
        <span className="text-[44px] font-semibold tracking-[-0.04em] text-[#5b616b] md:text-[60px]">
          20%
        </span>
        <span aria-hidden className="text-[28px] text-[#5b616b]">
          →
        </span>
        <span
          style={{ color: "var(--job-benefits)" }}
          className="text-[44px] font-semibold tracking-[-0.04em] md:text-[60px]"
        >
          5%
        </span>
      </p>
      <p className="mt-1 text-[13px] text-[#5b616b]">Today, and the target once it is live</p>
    </Big>
  );
}

type Stage = {
  id: string;
  name: string;
  hue: JobId;
  title: string;
  get: string[];
  picture: ReactNode;
  open?: (typeof jobs)[number];
};

const job = (id: JobId) => jobs.find((j) => j.id === id)!;
const fromJob = (id: JobId, name: string, picture: ReactNode): Stage => {
  const j = job(id);
  return { id, name, hue: id, title: j.title, get: j.get.slice(0, 3), picture, open: j };
};

const STAGES: Stage[] = [
  {
    id: "notes",
    name: "Notes",
    hue: "choose",
    title: "It starts with what people said.",
    get: [
      "Interview notes, workshop sheets and transcripts, just as they are",
      "Nothing to fill in or reformat first",
      "Each line keeps who said it, where the notes record that",
    ],
    picture: <NotesBig />,
  },
  fromJob("map", "Map", <MapBig />),
  {
    id: "trail",
    name: "Trail",
    hue: "change",
    title: "One sentence. All the way through.",
    get: [
      "Open a step on the map to see the words it came from",
      "The same step carries into a scope line, a task and a benefit",
      "Change the notes and you can see what else moves",
    ],
    picture: <Trail />,
  },
  fromJob("scope", "Scope", <ScopeBig />),
  fromJob("choose", "Selection", <SelectionBig />),
  fromJob("plan", "Plan", <PlanBig />),
  fromJob("change", "Change", <ChangeBig />),
  fromJob("benefits", "Benefits", <BenefitsBig />),
];

/**
 * The sample project, played in order: notes, map, the trail from a sentence to
 * a benefit, then each document it makes. On a wide screen the section holds
 * still and the page's scroll walks the stages; elsewhere they are tabs.
 */
export function Journey() {
  const [at, setAt] = useState(0);
  const stage = STAGES[at]!;
  const pinned = usePinned();
  const track = useRef<HTMLDivElement>(null);
  const last = STAGES.length - 1;
  useTrack(track, (p) => setAt(Math.min(last, Math.floor(p * STAGES.length))), pinned);
  const pick = (n: number) => {
    const el = track.current;
    if (!pinned || !el) return setAt(n);
    const top = el.getBoundingClientRect().top + window.scrollY;
    const run = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + ((n + 0.5) / STAGES.length) * run, behavior: "smooth" });
  };
  if (!pinned) return <Stack />;
  return (
    <section aria-labelledby="journey">
      <div
        ref={track}
        style={pinned ? { height: `calc(100vh + ${STAGES.length * 50}vh)` } : undefined}
      >
        <div className={pinned ? "sticky top-0 flex h-screen flex-col pb-8 pt-16" : ""}>
          <SectionHead id="journey" title="Notes in. Benefits out.">
            One sample project, in the order the work happens. Each stage builds on the last.
          </SectionHead>
          <ol
            aria-label="Stages"
            className={`${CARD} relative mx-auto grid max-w-full grid-cols-2 gap-1 overflow-hidden p-1.5 sm:grid-cols-4 lg:flex lg:w-fit ${
              pinned ? "mt-7" : "mt-10 md:mt-12"
            }`}
          >
            {STAGES.map((s, n) => (
              <li key={s.id} className="contents">
                <button
                  type="button"
                  aria-current={n === at ? "step" : undefined}
                  onClick={() => pick(n)}
                  style={n === at ? tint(s.hue) : undefined}
                  className={`flex items-center gap-2 rounded-[9px] px-3 py-2 text-[14px] font-medium leading-[1.25] transition-colors duration-300 lg:whitespace-nowrap ${
                    n === at
                      ? ""
                      : n < at
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`grid size-5 shrink-0 place-items-center rounded-full text-[11px] tabular-nums ${
                      n === at ? "bg-white/85 text-[#16181a]" : "bg-muted"
                    }`}
                  >
                    {n + 1}
                  </span>
                  {s.name}
                </button>
              </li>
            ))}
            {pinned && (
              <li aria-hidden className="contents">
                <span className="scene-rail absolute inset-x-0 bottom-0 h-[2px] bg-foreground/70" />
              </li>
            )}
          </ol>
          <div
            className={`grid items-start gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-center ${
              pinned
                ? "mt-6 max-h-[640px] min-h-0 flex-1 grid-rows-1 min-[1800px]:max-h-[860px] min-[1200px]:mx-[calc((100%-min(94vw,1500px))/2)]"
                : "mt-10 md:mt-14"
            }`}
          >
            <div key={stage.id} className="scene-in pt-2 min-[1800px]:[zoom:1.25]">
              <h3 className="text-balance text-[26px] font-semibold leading-[1.12] tracking-[-0.03em] md:text-[32px]">
                {stage.title}
              </h3>
              <ul className="mt-5 space-y-2.5 text-[16px] leading-[1.5] text-muted-foreground">
                {stage.get.map((g) => (
                  <li key={g} className="grid grid-cols-[14px_minmax(0,1fr)] gap-2.5">
                    <span
                      aria-hidden
                      className="mt-[9px] size-1.5 rounded-full"
                      style={tint(stage.hue)}
                    />
                    {g}
                  </li>
                ))}
              </ul>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                {stage.open ? (
                  <>
                    <OpenSample to={stage.open.open} className={PRIMARY}>
                      {stage.open.openLabel}
                    </OpenSample>
                    <Link to="/use-cases/$job" params={{ job: stage.open.slug }} className={GO}>
                      How it works <Arrow />
                    </Link>
                  </>
                ) : (
                  <OpenSample className={PRIMARY}>Open the sample project</OpenSample>
                )}
              </div>
            </div>
            <div
              style={block(stage.hue)}
              className={`order-first ${pinned ? "h-full min-h-0" : "h-[min(580px,calc(100vh-430px))]"} overflow-hidden rounded-[20px] transition-colors duration-500 lg:order-none ${stage.id === "change" ? "p-5" : "p-10"}`}
            >
              <div className="flex h-full flex-col overflow-hidden [mask-image:linear-gradient(to_bottom,#000_calc(100%-40px),transparent)]">
                <div key={stage.id} className="scene-in my-auto pb-10 min-[1800px]:[zoom:1.5]">
                  {stage.picture}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * The same eight stages where the screen is too small to hold a scene: one
 * card a stage, each sliding up over the last and leaving its top edge
 * showing, so the pile grows as the work does.
 */
function Stack() {
  return (
    <section aria-labelledby="journey">
      <SectionHead id="journey" title="Notes in. Benefits out.">
        One sample project, in the order the work happens. Each stage builds on the last.
      </SectionHead>
      <ol className="mx-auto mt-10 max-w-[760px] md:mt-12">
        {STAGES.map((s, n) => (
          <li key={s.id} className="stack-card mb-5" style={{ "--n": n } as React.CSSProperties}>
            <article
              className={`${CARD} overflow-hidden shadow-[0_-10px_30px_-18px_rgb(0_0_0/0.35)]`}
            >
              <header
                style={tint(s.hue)}
                className="flex items-center gap-2.5 px-4 py-2.5 text-[14px] font-semibold"
              >
                <span
                  aria-hidden
                  className="grid size-5 place-items-center rounded-full bg-white/85 text-[11px] tabular-nums text-[#16181a]"
                >
                  {n + 1}
                </span>
                {s.name}
                <span className="ml-auto text-[12px] font-medium tabular-nums opacity-80">
                  {n + 1} of {STAGES.length}
                </span>
              </header>
              <div
                style={block(s.hue)}
                className={`overflow-hidden p-3 sm:p-6 ${s.id === "change" ? "max-h-[470px]" : "max-h-[250px]"}`}
              >
                {s.picture}
              </div>
              <div className="p-5 sm:p-6">
                <h3 className="text-balance text-[22px] font-semibold leading-[1.15] tracking-[-0.03em] sm:text-[26px]">
                  {s.title}
                </h3>
                <ul className="mt-3 space-y-1.5 text-[15px] leading-[1.45] text-muted-foreground">
                  {s.get.slice(0, 2).map((g) => (
                    <li key={g} className="grid grid-cols-[14px_minmax(0,1fr)] gap-2">
                      <span
                        aria-hidden
                        className="mt-[8px] size-1.5 rounded-full"
                        style={tint(s.hue)}
                      />
                      {g}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex justify-center">
        <OpenSample className={PRIMARY}>Open the sample project</OpenSample>
      </div>
    </section>
  );
}
