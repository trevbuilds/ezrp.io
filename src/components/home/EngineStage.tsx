import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { useWidth } from "@/hooks/use-width";

/**
 * The homepage's moving picture: twenty sample workshop notes that reshape into
 * a map, a scope, a plan, delivery and benefits. One orange card (the first) can
 * be followed through every view. Northbank Water and its numbers are made up.
 */

type Kind = "task" | "pain" | "gap" | "dec";
/** note, step, lane, row, kind, fit, gate, delivery status */
type Card = [string, string, number, number, Kind, number, number, number];

const CARDS: Card[] = [
  ["We retype every scanned invoice", "Check the scan", 1, 1, "pain", 2, 2, 2],
  ["Invoices land in a shared inbox", "Capture invoice", 1, 0, "task", 1, 1, 2],
  ["Suppliers email PDFs", "Send invoice", 0, 0, "task", 0, 0, 2],
  ["Approvals sit in email for days", "Code the invoice", 2, 1, "pain", 1, 2, 2],
  ["Is it over my limit?", "Within authority?", 3, 2, "dec", 1, 1, 2],
  ["BSB checked by eye", "Confirm BSB", 4, 1, "task", 2, 2, 1],
  ["No PO, who owns it?", "Find budget owner", 2, 0, "gap", 2, 1, 2],
  ["Month end is a scramble", "Accrue unpaid", 3, 4, "task", 0, 3, 0],
  ["Duplicates slip through", "Match duplicates", 1, 2, "pain", 0, 2, 1],
  ["Two systems, two supplier lists", "Clean supplier list", 0, 1, "gap", 2, 0, 2],
  ["GL codes are guesswork", "Apply coding rules", 2, 2, "task", 1, 1, 2],
  ["We chase people to approve", "Approve", 3, 3, "task", 0, 2, 1],
  ["Payment run takes a day", "Build payment run", 1, 3, "task", 1, 2, 1],
  ["ABA file uploaded by hand", "Send ABA file", 4, 3, "task", 1, 3, 1],
  ["Remittances get forgotten", "Send remittance", 0, 3, "task", 0, 3, 0],
  ["Suppliers ring to ask", "Answer queries", 0, 4, "pain", 0, 4, 0],
  ["Reports are built in Excel", "Report on payables", 1, 4, "task", 1, 4, 0],
  ["Bank returns keyed in", "Load bank returns", 4, 4, "task", 0, 3, 0],
  ["Who can change bank details?", "Separate duties", 3, 1, "gap", 2, 1, 1],
  ["New staff learn by asking", "Train the team", 2, 4, "task", 0, 4, 0],
];

/** Hand-offs drawn on the map, as pairs of card indexes. */
const FLOWS: [number, number][] = [
  [2, 1],
  [1, 0],
  [0, 6],
  [6, 3],
  [3, 4],
  [4, 18],
  [18, 11],
  [0, 8],
  [8, 12],
  [12, 13],
  [13, 5],
  [12, 14],
  [14, 15],
  [13, 17],
  [17, 16],
];

const STAGES = ["Your notes", "Map", "Scope", "Plan", "Deliver", "Benefit"] as const;

const STORIES = [
  "It starts as a sticky note from a workshop: “We retype every scanned invoice.”",
  "The note becomes a pain point on a swimlane map, with the source kept.",
  "At scope it is a gap: standard capture will not fix it on its own.",
  "In the plan it is a task with an owner, inside a gate.",
  "In delivery it is done, and you can see what is still open around it.",
  "After go-live it is a number: rekeying fell from 1 in 5 invoices to 1 in 14.",
];

/** What the orange card says at each stage; stage 0 is the note itself. */
const THREAD = [
  "",
  "Pain: rekeying",
  "Gap: smarter capture",
  "Task: fix invoice capture",
  "✓ Capture rules live",
];

const PAPER = ["#ffe27a", "#bfe0ff", "#ffd0c2", "#cdeccb"];

const LOOK: Record<Kind, [string, string]> = {
  pain: ["#ffc6c6", "2px solid #ff6464"],
  gap: ["#fff5ed", "2px dashed #fe9f4d"],
  dec: ["#fff6b6", "2px solid #e6bf1f"],
  task: ["#ffffff", "1px solid #c9cfe4"],
};

type Pos = {
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  text: string;
  bg: string;
  border?: string;
  radius: number;
  size?: number;
};

type Zone = {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  bg: string;
  color: string;
};

/** Where every card and backdrop sits for a stage, in a box W by H. */
function layout(stage: number, W: number, H: number, narrow: boolean) {
  const m = narrow ? 8 : 16;
  const pos: Pos[] = [];
  const zones: Zone[] = [];
  const zone = (
    label: string,
    x: number,
    y: number,
    w: number,
    h: number,
    bg: string,
    color = "#aab3d4",
  ) => zones.push({ label, x, y, w, h, bg, color });
  const columns = (labels: string[], bgs?: string[]) => {
    const cw = (W - m * (labels.length + 1)) / labels.length;
    labels.forEach((l, i) =>
      zone(l, m + i * (cw + m), m, cw, H - 2 * m, bgs?.[i] ?? "rgba(255,255,255,.045)"),
    );
    return cw;
  };

  if (stage === 0) {
    const nc = narrow ? 3 : 5;
    const nr = Math.ceil(CARDS.length / nc);
    const cw = (W - 2 * m) / nc;
    const rh = (H - 2 * m) / nr;
    CARDS.forEach((c, i) => {
      // A fixed shuffle and jitter, so the pile looks the same every time.
      const k = (i * 7 + 7) % CARDS.length;
      const jitter = (n: number) => (Math.sin((i + 1) * n) * 43758.5) % 1;
      const w = Math.min(cw - (narrow ? 8 : 34), 170);
      const h = Math.min(rh - 8, 74);
      pos[i] = {
        x: m + (k % nc) * cw + (cw - w) / 2 + jitter(12.9) * (narrow ? 4 : 22),
        y: m + Math.floor(k / nc) * rh + (rh - h) / 2 + jitter(78.2) * 8,
        w,
        h,
        r: jitter(3.7) * 6,
        text: c[0],
        bg: PAPER[i % PAPER.length]!,
        radius: 3,
      };
    });
  } else if (stage === 1) {
    const cw = columns(
      narrow
        ? ["Supplier", "AP", "Budget", "Control", "Bank"]
        : ["Supplier", "Accounts payable", "Budget holder", "Financial controller", "Bank"],
    );
    const rh = (H - 2 * m - 40) / 5;
    CARDS.forEach(([, step, lane, row, kind], i) => {
      const w = Math.min(cw - (narrow ? 8 : 36), 168);
      const h = narrow ? 30 : 46;
      pos[i] = {
        x: m + lane * (cw + m) + (cw - w) / 2,
        y: m + 36 + row * rh + (rh - h) / 2,
        w,
        h,
        text: narrow ? "" : step,
        bg: LOOK[kind][0],
        border: LOOK[kind][1],
        radius: kind === "dec" ? 20 : 8,
      };
    });
  } else if (stage === 2 || stage === 4) {
    const scope = stage === 2;
    const cw = scope
      ? columns(
          narrow
            ? ["Standard", "Configure", "Gap"]
            : ["Fits as standard", "Configure", "Gap to close"],
          ["rgba(72,180,120,.13)", "rgba(120,160,255,.11)", "rgba(237,101,49,.14)"],
        )
      : columns(["To do", "In progress", "Done"]);
    const at = scope ? 5 : 7;
    const two = !narrow;
    const total = [0, 0, 0];
    CARDS.forEach((c) => total[c[at]]!++);
    const seen = [0, 0, 0];
    CARDS.forEach((c, i) => {
      const col = c[at];
      const k = seen[col]!++;
      const w = two ? (cw - 24) / 2 : cw - 10;
      const h = narrow ? Math.min(34, (H - 2 * m - 42) / total[col]! - 5) : 44;
      pos[i] = {
        x: m + col * (cw + m) + (two ? 8 + (k % 2) * (w + 8) : 5),
        y: m + 36 + Math.floor(k / (two ? 2 : 1)) * (h + (narrow ? 5 : 8)),
        w,
        h,
        text: (!scope && col === 2 ? "✓ " : "") + c[1],
        bg: "#fff",
        radius: 8,
      };
    });
  } else if (stage === 3) {
    const cw = columns(
      narrow
        ? ["Mobilise", "Design", "Build", "Cut over", "Benefits"]
        : [
            "Mobilise",
            "Design signed off",
            "Built and tested",
            "Ready to cut over",
            "Benefits owned",
          ],
    );
    const order = CARDS.map((_, i) => i).sort((a, b) => CARDS[a]![6] - CARDS[b]![6]);
    const rh = (H - 2 * m - 38) / CARDS.length;
    order.forEach((i, k) => {
      const c = CARDS[i]!;
      const x = m + c[6] * (cw + m) + 4 + (k % 4) * (narrow ? 1 : 9);
      pos[i] = {
        x,
        y: m + 34 + k * rh,
        w: Math.min(cw * (narrow ? 1.6 : 1.05) + (i % 3) * 14, W - m - x),
        h: rh - 4,
        text: c[1],
        bg: c[6] === 0 ? "#cfd8ff" : "#fff",
        radius: 5,
        size: narrow ? 9.5 : 11.5,
      };
    });
  } else {
    const cw = (W - m * 7) / 6;
    const bh = (H - 2 * m - 80) / 5;
    for (let i = 0; i < 6; i++) {
      const label = `${narrow ? "M" : "Month "}${i + 1}`;
      zone(label, m + i * (cw + m), H - m - 30, cw, 30, "transparent");
    }
    zone(
      narrow ? "Steps fixed" : "Improvements landing, month by month",
      m,
      m,
      W - 2 * m,
      30,
      "transparent",
      "#f6f1ea",
    );
    const slots: [number, number][] = [];
    [1, 2, 3, 4, 5, 5].forEach((count, col) => {
      for (let r = 0; r < count; r++) slots.push([col, r]);
    });
    CARDS.forEach((_, i) => {
      // The orange card takes the last, highest slot.
      const [col, r] = slots[i === 0 ? slots.length - 1 : i - 1]!;
      const w = Math.min(cw, 130);
      pos[i] = {
        x: m + col * (cw + m) + (cw - w) / 2,
        y: H - m - 34 - (r + 1) * bh,
        w,
        h: bh - 6,
        text: i === 0 ? (narrow ? "1 in 14" : "Rekeying 1 in 14") : "",
        bg: `rgba(110,200,150,${0.35 + col * 0.13})`,
        radius: 6,
      };
    });
  }
  return { pos, zones };
}

const EASE = "cubic-bezier(.7,0,.2,1)";

/** `run` restarts the sequence from the notes each time it changes. */
export function EngineStage({ run }: { run: number }) {
  const [box, width] = useWidth<HTMLDivElement>();
  const [rail, railWidth] = useWidth<HTMLDivElement>();
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [filling, setFilling] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStage(1);
      setPlaying(false);
      return;
    }
    setStage(0);
    setPlaying(true);
  }, [run]);

  const duration = stage === 0 ? 2600 : 4200;
  useEffect(() => {
    if (!playing) return;
    setFilling(false);
    const fill = setTimeout(() => setFilling(true), 40);
    const next = setTimeout(() => setStage((s) => (s + 1) % STAGES.length), duration);
    return () => {
      clearTimeout(fill);
      clearTimeout(next);
    };
  }, [stage, playing, duration, run]);

  const narrow = width > 0 && width < 700;
  const H = narrow ? 540 : 520;
  const { pos, zones } = width > 0 ? layout(stage, width, H, narrow) : { pos: [], zones: [] };
  const compactRail = railWidth > 0 && railWidth < 700;

  const pick = (i: number) => {
    setStage(i);
    setPlaying(false);
  };

  return (
    <div>
      <div ref={rail} className="grid grid-cols-6 gap-[5px] md:gap-3">
        {STAGES.map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => pick(i)}
            aria-pressed={i === stage}
            className={`min-h-11 pb-2.5 text-left text-[12px] md:text-[14px] ${
              i === stage ? "font-semibold text-white" : "text-[#9aa3c2] hover:text-white"
            }`}
          >
            <span className="mb-2.5 block h-[3px] overflow-hidden rounded-sm bg-white/15">
              <span
                className="block h-[3px] bg-[#ed6531]"
                style={{
                  width: i < stage || (i === stage && (!playing || filling)) ? "100%" : "0%",
                  transition:
                    i === stage && playing && filling ? `width ${duration}ms linear` : "none",
                }}
              />
            </span>
            {i === 0 && compactRail ? "Notes" : label}
          </button>
        ))}
      </div>

      <div
        ref={box}
        className="relative mt-2 overflow-hidden rounded-2xl bg-[#0d1738] bg-[radial-gradient(rgba(255,255,255,.09)_1px,transparent_1px)] bg-[length:22px_22px]"
        style={{ height: H }}
      >
        {zones.map((z, i) => (
          <div
            key={i}
            className="absolute rounded-[10px] motion-reduce:!transition-none"
            style={{
              left: z.x,
              top: z.y,
              width: z.w,
              height: z.h,
              background: z.bg,
              transition: "all .7s ease",
            }}
          >
            <div
              className="truncate px-1.5 py-2 text-center text-[10px] font-semibold md:text-[13px]"
              style={{ color: z.color }}
            >
              {z.label}
            </div>
          </div>
        ))}
        {stage === 1 && pos.length > 0 && (
          <svg width="100%" height="100%" aria-hidden="true" className="absolute inset-0">
            {FLOWS.map(([a, b]) => {
              const A = pos[a]!;
              const B = pos[b]!;
              const x1 = A.x + A.w / 2;
              const y1 = A.y + A.h / 2;
              const x2 = B.x + B.w / 2;
              const y2 = B.y + B.h / 2;
              const my = (y1 + y2) / 2;
              return (
                <path
                  key={`${a}-${b}`}
                  d={`M${x1} ${y1} C${x1} ${my} ${x2} ${my} ${x2} ${y2}`}
                  fill="none"
                  stroke={a === 0 || b === 0 ? "#ed6531" : "rgba(190,200,235,.45)"}
                  strokeWidth="1.5"
                />
              );
            })}
          </svg>
        )}
        {pos.map((p, i) => {
          const thread = i === 0;
          const delay = `${(i % 10) * 0.035}s`;
          const text =
            thread && stage > 0 && stage < 5
              ? narrow && stage === 1
                ? ""
                : narrow && stage === 3
                  ? "Fix capture"
                  : THREAD[stage]
              : p.text;
          return (
            <div
              key={i}
              className="absolute left-0 top-0 flex items-center overflow-hidden px-[7px] leading-tight motion-reduce:!transition-none"
              style={{
                transform: `translate(${p.x}px, ${p.y}px) rotate(${p.r ?? 0}deg)`,
                width: p.w,
                height: p.h,
                borderRadius: p.radius,
                background: thread ? "#ed6531" : p.bg,
                color: thread ? "#1a0a02" : "#0a1230",
                border: thread ? "2px solid #fff" : (p.border ?? "0"),
                boxShadow: thread
                  ? "0 0 0 6px rgba(237,101,49,.3), 0 12px 30px rgba(0,0,0,.45)"
                  : "0 4px 12px rgba(0,0,0,.28)",
                fontSize: p.size ?? (narrow ? 10 : stage === 0 ? 13 : 12),
                zIndex: thread ? 5 : 1,
                transition: `transform .9s ${EASE} ${delay}, width .9s ${EASE} ${delay}, height .9s ${EASE} ${delay}, background-color .5s ease ${delay}, border-radius .5s ease`,
              }}
            >
              {text}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex min-h-[52px] flex-wrap items-center gap-x-5 gap-y-2.5">
        <span className="size-3.5 flex-none rounded bg-[#ed6531]" aria-hidden="true" />
        <p aria-live={playing ? "off" : "polite"} className="m-0 flex-[1_1_260px] text-[16px]">
          {STORIES[stage]}
        </p>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="min-h-11 rounded-lg border border-white/25 px-4 text-[13px] text-[#c9cee0] hover:border-white/60"
        >
          {playing ? "Pause" : "Play"}
        </button>
      </div>
      <p className="mt-1.5 text-[12.5px] text-[#9aa3c2]">
        Sample programme: Northbank Water, which is made up. Follow the orange card from a sticky
        note to a result, or{" "}
        <Link to="/demo" className="text-[#f6f1ea] underline underline-offset-2">
          walk through the whole project
        </Link>
        .
      </p>
    </div>
  );
}
