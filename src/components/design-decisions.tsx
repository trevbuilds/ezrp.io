import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { StepChips, type stepIndex } from "@/components/delivery";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { decisionKey, type DesignDecision, type FutureStep } from "@/lib/import/phase2";
import { setSession, useSession } from "@/lib/import/session";

/** What the service blueprint and the future state maps share: what they rest on, and what is left to decide. */

const CONF: Record<DesignDecision["confidence"], string> = {
  high: "Strong evidence",
  medium: "Some evidence",
  low: "Little evidence",
};

/** Says plainly what the future-state rows rest on, so nobody mistakes them for their design. */
export function BasisBanner({ stream, basis }: { stream: string; basis?: string }) {
  return (
    <div className="basis">
      <b>Best-practice starting point, not your design.</b>{" "}
      {basis ||
        `The future-state rows show generic good practice for ${stream} in a modern ERP. They are not drawn from your current state, and your team decides the real future state.`}
    </div>
  );
}

/** The real-world steps an organisation takes to settle its own future state. */
export function DecideSteps({ steps }: { steps: FutureStep[] }) {
  return (
    <>
      <div className="sech">
        <h2>Decide your future state</h2>
        <span>Steps your team takes in the real world</span>
      </div>
      <ol className="decide">
        {steps.map((s, i) => (
          <li key={i}>
            <small>STEP {i + 1}</small>
            <b>{s.step}</b>
            {s.who && (
              <span>
                <em>Who</em> {s.who}
              </span>
            )}
            {s.output && (
              <span>
                <em>You end with</em> {s.output}
              </span>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}

/** Each open design choice, with what we'd recommend from the evidence we have. */
export function DecisionTable({
  stream,
  decisions,
  info,
  focus,
  onFocus,
}: {
  stream: string;
  decisions: DesignDecision[];
  info: ReturnType<typeof stepIndex>;
  focus?: string | undefined;
  onFocus?: ((key: string | undefined) => void) | undefined;
}) {
  const s = useSession();
  const mapName = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of s.runs) if (r.status === "done") m.set(r.id, r.map.name ?? r.name);
    return m;
  }, [s.runs]);
  const stages = s.blueprints[stream]?.data?.stages ?? [];
  const openKey = focus ?? null;
  const setOpenKey = (key: string | null) => onFocus?.(key ?? undefined);
  const [altDraft, setAltDraft] = useState("");

  useEffect(() => {
    if (!openKey) {
      setAltDraft("");
      return;
    }
    const d = decisions.find((x) => decisionKey(stream, x) === openKey);
    const choice = d ? s.decisionChoice?.[openKey] : undefined;
    setAltDraft(choice?.status === "alternative" ? (choice.note ?? "") : "");
  }, [openKey, stream, decisions, s.decisionChoice]);

  const setChoice = (key: string, status: "accepted" | "alternative", note?: string) => {
    const trimmed = note?.trim();
    const entry =
      status === "alternative"
        ? trimmed
          ? ({ status, note: trimmed } as const)
          : ({ status } as const)
        : ({ status } as const);
    setSession((cur) => ({
      decisionChoice: {
        ...cur.decisionChoice,
        [key]: entry,
      },
    }));
  };

  const scrollToStage = (stageName: string) => {
    const i = stages.findIndex((st) => st.name === stageName);
    if (i < 0) return;
    document
      .getElementById(`bp-stage-${i}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const open = openKey ? (decisions.find((d) => decisionKey(stream, d) === openKey) ?? null) : null;

  return (
    <>
      <div className="sech">
        <h2>Decisions and our recommendation</h2>
        <span>From what your files tell us. Yours to confirm.</span>
      </div>
      <div className="decs">
        {decisions.map((d, i) => {
          const key = decisionKey(stream, d);
          const choice = s.decisionChoice?.[key];
          const sourceName = d.map ? mapName.get(d.map) : undefined;
          return (
            <div
              key={i}
              role="button"
              tabIndex={0}
              className={`dec text-left transition hover:border-[oklch(0.19_0.03_165)]/50 ${
                choice ? "ring-1 ring-[oklch(0.19_0.03_165)]/25" : ""
              }`}
              onClick={() => {
                setOpenKey(key);
                setAltDraft(choice?.status === "alternative" ? (choice.note ?? "") : "");
              }}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                setOpenKey(key);
                setAltDraft(choice?.status === "alternative" ? (choice.note ?? "") : "");
              }}
            >
              <div className="dq">
                {d.stage && (
                  <small
                    className="cursor-pointer underline-offset-2 hover:underline"
                    onClick={(e) => {
                      e.stopPropagation();
                      scrollToStage(d.stage);
                    }}
                  >
                    {d.stage}
                  </small>
                )}
                <b>{d.question}</b>
                {choice && (
                  <span className="mt-1.5 inline-block rounded-full bg-[oklch(0.19_0.03_165)]/8 px-2 py-0.5 text-[11px] font-medium text-[oklch(0.19_0.03_165)]">
                    {choice.status === "accepted"
                      ? "Accepted our suggestion"
                      : `Your choice${choice.note ? `: ${choice.note}` : ""}`}
                  </span>
                )}
              </div>
              <div className="dr">
                <span className={`conf ${d.confidence}`}>{CONF[d.confidence] ?? d.confidence}</span>
                <p>
                  <em>We'd suggest</em> {d.recommendation}
                </p>
                {d.why && <p className="why2">{d.why}</p>}
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {(d.steps ?? []).length > 0 && (
                    <StepChips steps={d.steps} info={info.get(d.map)} mapId={d.map || undefined} />
                  )}
                  {d.map && (
                    <Link
                      to="/app/map"
                      search={{ map: d.map }}
                      onClick={(e) => e.stopPropagation()}
                      className="rounded border border-[#1a1a1a]/20 px-1.5 py-0.5 font-mono text-[11px] text-[#645185] underline-offset-2 hover:underline"
                      title="Open the source map"
                    >
                      Source{sourceName ? `: ${sourceName}` : ""}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Dialog
        open={!!open}
        onOpenChange={(next) => {
          if (!next) setOpenKey(null);
        }}
      >
        <DialogContent className="max-w-lg">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-xl leading-snug">
                  {open.question}
                </DialogTitle>
                <DialogDescription>
                  {open.stage ? `${open.stage} · ` : ""}
                  {CONF[open.confidence] ?? open.confidence}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <p>
                  <em className="not-italic font-semibold">We'd suggest</em> {open.recommendation}
                </p>
                {open.why && <p className="text-muted-foreground">{open.why}</p>}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(open.steps ?? []).length > 0 && (
                    <StepChips
                      steps={open.steps}
                      info={info.get(open.map)}
                      mapId={open.map || undefined}
                    />
                  )}
                  {open.map && (
                    <Link
                      to="/app/map"
                      search={{ map: open.map }}
                      className="rounded border border-[#1a1a1a]/20 px-1.5 py-0.5 font-mono text-[11px] text-[#645185] underline-offset-2 hover:underline"
                    >
                      Source{mapName.get(open.map) ? `: ${mapName.get(open.map)}` : ""}
                    </Link>
                  )}
                </div>
                {stages.some((st) => st.name === open.stage) && (
                  <button
                    type="button"
                    className="text-xs text-[#645185] underline-offset-2 hover:underline"
                    onClick={() => {
                      scrollToStage(open.stage);
                      setOpenKey(null);
                    }}
                  >
                    Jump to stage on the blueprint
                  </button>
                )}
                <div>
                  <label
                    htmlFor="dec-alt"
                    className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground"
                  >
                    Your alternative (optional)
                  </label>
                  <Textarea
                    id="dec-alt"
                    value={altDraft}
                    onChange={(e) => setAltDraft(e.target.value)}
                    placeholder="If you choose differently, write it here"
                    className="mt-1.5 min-h-[72px]"
                  />
                </div>
              </div>
              <DialogFooter className="gap-2 sm:gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setChoice(decisionKey(stream, open), "alternative", altDraft);
                    setOpenKey(null);
                  }}
                >
                  Choose differently
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setChoice(decisionKey(stream, open), "accepted");
                    setOpenKey(null);
                  }}
                >
                  Accept recommendation
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
