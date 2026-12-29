import { createFileRoute } from "@tanstack/react-router";
import { FileSpreadsheet, FileText } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { NeedsMaps, NextBanner, PageHead, Panel } from "@/components/delivery";
import { ScopeTabs } from "@/components/ScopeTabs";
import { SiteShell } from "@/components/SiteShell";
import { FoundAnswers, StillUnknown } from "@/components/Unknowns";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { COST_LINES, REFERENCE_QUESTIONS, RFX } from "@/content/selection";
import {
  addOwn,
  criteria,
  demoRuns,
  exampleWeights,
  included,
  markChecked,
  originLabel,
  PRIORITIES,
  priorityLabel,
  requirements,
  rfxOf,
  setDetail,
  setPriority,
  setRfx,
  setWeight,
  takeExampleWeights,
  toggleDemo,
  weightTotal,
  type Priority,
  type Requirement,
} from "@/lib/import/selection";
import { getSession, useSession } from "@/lib/import/session";
import {
  canDraft,
  creditsFor,
  draftCriteria,
  draftOnOpen,
  incomplete,
  useCriteriaRun,
} from "@/lib/import/criteria";
import { harvestExisting } from "@/lib/import/unknowns";
import { exportStem } from "@/lib/xlsx-write";

export const Route = createFileRoute("/app/select")({
  head: () => ({
    meta: [
      { title: "Selection pack — EZRP" },
      {
        name: "description",
        content:
          "Turn your maps and scope into a requirements register, weighted criteria, a request for proposal, demo scripts and blank scoring sheets for choosing an ERP.",
      },
      { property: "og:title", content: "Selection pack — EZRP" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        property: "og:description",
        content:
          "Turn your maps and scope into a requirements register, weighted criteria, a request for proposal, demo scripts and blank scoring sheets for choosing an ERP.",
      },
    ],
  }),
  component: SelectPage,
});

const fileName = (what: string) => exportStem(getSession().intake.organisation || "", what);

async function word(kind: "rfxDoc" | "demoDoc", what: string) {
  const [docs, { downloadDocx }] = await Promise.all([
    import("@/lib/import/selection-docs"),
    import("@/lib/docx-write"),
  ]);
  downloadDocx(`${fileName(what)}.docx`, docs[kind](getSession()));
}

async function workbook(kind: "selectionBook" | "supplierBook", what: string) {
  const [docs, { downloadXlsx }] = await Promise.all([
    import("@/lib/import/selection-docs"),
    import("@/lib/xlsx-write"),
  ]);
  const { sheets, readme } = docs[kind](getSession());
  downloadXlsx(`${fileName(what)}.xlsx`, sheets, readme);
}

function SelectPage() {
  const s = useSession();
  const mapped = s.runs.some((r) => r.status === "done");
  return (
    <SiteShell wide>
      <div className="ezrp-stream w-full max-w-none px-4 py-4 md:px-6">
        {mapped ? <Pack /> : <NeedsMaps />}
      </div>
    </SiteShell>
  );
}

function Pack() {
  const s = useSession();
  const list = useMemo(() => requirements(s), [s]);
  const demos = demoRuns(s);
  const demosOut = new Set(s.selection?.demosOut ?? []);
  const total = weightTotal(s);
  const example = exampleWeights(s);
  const rfx = rfxOf(s);
  // Facts already sitting in the project's own files are looked up without asking.
  const auth = useAuth().status;
  useEffect(() => harvestExisting(), [auth]);
  const scoped = s.scope.status;
  useEffect(() => draftOnOpen(), [auth, scoped]);
  const unset = list.filter((r) => !r.priority).length;
  return (
    <div className="space-y-5">
      <PageHead
        eyebrow="Scope"
        title="Selection pack"
        sub="Everything you need to run an ERP selection, built from your own maps and scope. It never rates or recommends a supplier."
        actions={
          <>
            <Button size="sm" variant="outline" onClick={() => void word("rfxDoc", rfx.file)}>
              <FileText /> {rfx.name} (Word)
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void workbook("supplierBook", "supplier-response")}
            >
              <FileSpreadsheet /> Supplier response sheet (Excel)
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void word("demoDoc", "demo-scripts")}
            >
              <FileText /> Demo scripts (Word)
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void workbook("selectionBook", "selection-evaluation")}
            >
              <FileSpreadsheet /> Evaluation workbook (Excel)
            </Button>
          </>
        }
      />
      <ScopeTabs on="select" />
      <FoundAnswers />
      {!s.scope.data && (
        <p className="rounded-lg border border-border bg-white p-4 text-sm">
          Your scope isn&rsquo;t made yet, so the register holds only what your notes say and the
          Australian must-haves. Make the scope first for a full list.
        </p>
      )}

      <Panel title="What are you sending?">
        <div
          role="radiogroup"
          aria-label="Kind of request"
          className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4"
        >
          {RFX.map((r) => (
            <label
              key={r.id}
              className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-sm ${
                r.id === rfx.id ? "border-primary bg-primary/5" : "border-border"
              }`}
            >
              <input
                type="radio"
                name="rfx"
                className="mt-0.5 size-4 shrink-0 accent-primary"
                checked={r.id === rfx.id}
                onChange={() => setRfx(r.id)}
              />
              <span className="min-w-0">
                <span className="block font-medium">
                  {r.name} ({r.id.toUpperCase()})
                </span>
                <span className="text-xs text-muted-foreground">{r.when}</span>
              </span>
            </label>
          ))}
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel
          title="Criteria and weights"
          aside={
            <span className={total === 100 ? "text-[#1f7a45]" : ""}>
              {total === 100 ? "Total 100%" : `Total ${total}%, needs to be 100%`}
            </span>
          }
        >
          <p className="text-sm text-muted-foreground">
            Agree these before any supplier sees the requirements, and don&rsquo;t change them after
            a demonstration.
            {rfx.id === "rfi" && " A request for information isn\u2019t scored, so these can wait."}
          </p>
          {Object.keys(example).length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
              <Button size="sm" variant="outline" onClick={takeExampleWeights}>
                {total ? `Share out the other ${100 - total}%` : "Start from the example"}
              </Button>
              <span className="text-xs text-muted-foreground">
                Grey numbers are our example, not a standard. They count only once you use them.
              </span>
            </div>
          )}
          <ul className="mt-2 divide-y divide-[#eef1ef]">
            {criteria(s).map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-4 py-2.5">
                <label htmlFor={`w-${c.id}`} className="min-w-0 text-sm">
                  <span className="block font-medium">{c.name}</span>
                  <span className="text-xs text-muted-foreground">{c.what}</span>
                </label>
                <span className="flex shrink-0 items-center gap-1 text-sm">
                  <input
                    id={`w-${c.id}`}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={100}
                    value={c.weight ?? ""}
                    placeholder={String(example[c.id] ?? 0)}
                    onChange={(e) =>
                      setWeight(c.id, e.target.value === "" ? null : Number(e.target.value))
                    }
                    className="w-16 rounded-md border border-border bg-background px-2 py-1.5 text-right"
                  />
                  %
                </span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel
          title="Demo scripts"
          aside={`${demos.length - demosOut.size} of ${demos.length} processes`}
        >
          <p className="text-sm text-muted-foreground">
            Each script walks a supplier through your own steps and asks them to show how they
            handle today&rsquo;s problems. Scripts quote your pain points, so read them before
            sending.
          </p>
          <ul className="mt-2 space-y-1">
            {demos.map((r) => (
              <li key={r.id}>
                <label className="flex items-start gap-2 py-1 text-sm">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 shrink-0"
                    checked={!demosOut.has(r.id)}
                    onChange={() => toggleDemo(r.id)}
                  />
                  <span className="min-w-0">
                    {r.map.name ?? r.name}
                    <span className="block text-xs text-muted-foreground">{r.map.valueStream}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <StillUnknown />

      <Panel
        title="Requirements"
        aside={`${included(list).length} going to suppliers${unset ? ` · ${unset} without a priority` : ""}`}
      >
        <Complete list={list} />
        <Register list={list} />
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title="Ask every reference">
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            {REFERENCE_QUESTIONS.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </Panel>
        <Panel title="Ten-year cost questions">
          <ul className="space-y-1.5 text-sm">
            {COST_LINES.map((c) => (
              <li key={c.name}>
                <b>{c.name}.</b> <span className="text-muted-foreground">{c.ask}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <NextBanner
        title="Next: the plan"
        sub="Turn the scope into gates, tasks and owners."
        to="/app/plan"
        label="Open the plan"
      />
    </div>
  );
}

/** How complete the register is, and what is left to do about it. */
function Complete({ list }: { list: Requirement[] }) {
  const run = useCriteriaRun();
  useAuth();
  const missing = incomplete(list);
  const drafts = included(list).filter((r) => r.state === "draft");
  const credits = creditsFor(missing.length);
  if (!missing.length && !drafts.length && !run.error) return null;
  return (
    <div className="mb-3 space-y-2 rounded-lg border border-border bg-[#f6f8f6] p-3 text-sm">
      {missing.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span>
            <b className="font-medium">{missing.length}</b> without acceptance criteria.
          </span>
          <Button
            size="sm"
            disabled={run.working || !canDraft()}
            onClick={() => void draftCriteria()}
          >
            {run.working ? "Writing…" : `Write them (${credits} credit${credits === 1 ? "" : "s"})`}
          </Button>
          {!canDraft() && (
            <span className="text-xs text-muted-foreground">
              Sign in to have them written, or open one and type your own.
            </span>
          )}
        </div>
      )}
      {drafts.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span>
            <b className="font-medium">{drafts.length}</b> drafted from your maps and not checked.
            Text in [square brackets] is still to be agreed.
          </span>
          <Button size="sm" variant="outline" onClick={() => markChecked(drafts)}>
            Mark all as checked
          </Button>
        </div>
      )}
      {run.error && (
        <p role="alert" className="text-destructive">
          {run.error}
        </p>
      )}
    </div>
  );
}

/** One requirement in full: wording, acceptance criteria, and where it came from. */
function Item({ r }: { r: Requirement }) {
  const [edit, setEdit] = useState<{ statement: string; accept: string } | null>(null);
  const box = "w-full rounded-md border border-border bg-background px-3 py-2 text-sm";
  const accept = edit?.accept
    .split("\n")
    .map((a) => a.replace(/^\s*(?:\d+[.)]|[-•])\s+/, "").trim())
    .filter(Boolean);
  return (
    <div className={`min-w-0 text-sm ${r.priority === "out" ? "opacity-60" : ""}`}>
      {edit ? (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            setDetail(r, { statement: edit.statement.trim() || r.text, accept: accept ?? [] });
            setEdit(null);
          }}
        >
          <label className="block">
            <span className="text-xs text-muted-foreground">{r.ref} requirement</span>
            <textarea
              rows={2}
              value={edit.statement}
              placeholder="The system must…"
              onChange={(e) => setEdit({ ...edit, statement: e.target.value })}
              className={box}
            />
          </label>
          <label className="block">
            <span className="text-xs text-muted-foreground">Acceptance criteria, one per line</span>
            <textarea
              rows={Math.max(4, edit.accept.split("\n").length + 1)}
              value={edit.accept}
              placeholder="An invoice over the limit can't be paid until a second person approves it."
              onChange={(e) => setEdit({ ...edit, accept: e.target.value })}
              className={box}
            />
          </label>
          <div className="flex gap-2">
            <Button size="sm" type="submit">
              Save
            </Button>
            <Button size="sm" variant="outline" type="button" onClick={() => setEdit(null)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <>
          <p>
            <span className="mr-2 font-mono text-xs text-muted-foreground">{r.ref}</span>
            {r.statement}
          </p>
          {r.accept.length > 0 ? (
            <>
              <p className="mt-1.5 text-xs font-medium">Accepted when</p>
              <ol className="mt-0.5 list-decimal space-y-0.5 pl-5 text-[13px]">
                {r.accept.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ol>
            </>
          ) : (
            <p className="mt-1 text-xs text-muted-foreground">No acceptance criteria yet.</p>
          )}
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {r.state === "draft" && (
              <button
                type="button"
                aria-label={`Mark ${r.ref} as checked`}
                onClick={() => markChecked([r])}
                className="font-medium text-primary underline underline-offset-2"
              >
                Draft: mark as checked
              </button>
            )}
            <button
              type="button"
              aria-label={`Edit ${r.ref}`}
              onClick={() => setEdit({ statement: r.statement, accept: r.accept.join("\n") })}
              className="underline underline-offset-2"
            >
              Edit
            </button>
          </div>
        </>
      )}
      <span className="mt-1 block break-words text-xs text-muted-foreground">
        {r.source ? (
          <>
            {r.from}.{" "}
            <a href={r.source.url} target="_blank" rel="noreferrer" className="underline">
              {r.source.label}
            </a>
          </>
        ) : (
          [originLabel[r.origin], r.from, r.evidence].filter(Boolean).join(" · ")
        )}
      </span>
    </div>
  );
}

function Register({ list }: { list: Requirement[] }) {
  const [own, setOwn] = useState("");
  const areas = [...new Set(list.map((r) => r.area))];
  return (
    <>
      <p className="text-sm text-muted-foreground">
        Check the wording, acceptance criteria and priorities before suppliers see them. Australian
        must-haves come from published guidance and are picked by what your maps cover. Check which
        apply to you. Their acceptance criteria are ours.
      </p>
      <div className="mt-3 space-y-2">
        {areas.map((area) => {
          const mine = list.filter((r) => r.area === area);
          const on = included(mine).length;
          return (
            <details key={area} className="rounded-lg border border-border">
              <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium">
                {area}
                <span className="text-xs font-normal text-muted-foreground">
                  {on} of {mine.length} included
                </span>
              </summary>
              <label className="flex flex-wrap items-center gap-2 border-t border-border px-3 py-2 text-sm text-muted-foreground sm:justify-end">
                Set all included here to
                <select
                  value=""
                  onChange={(e) =>
                    setPriority(
                      included(mine).map((r) => r.id),
                      e.target.value as Priority,
                    )
                  }
                  className="w-[8.5rem] rounded-md border border-border bg-background px-2 py-1.5"
                >
                  <option value="" disabled>
                    Choose
                  </option>
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {priorityLabel[p]}
                    </option>
                  ))}
                </select>
              </label>
              <ul className="divide-y divide-[#eef1ef] border-t border-border px-3">
                {mine.map((r) => (
                  <li
                    key={r.id}
                    className="grid grid-cols-1 gap-2 py-2.5 sm:grid-cols-[minmax(0,1fr)_8.5rem] sm:items-start"
                  >
                    <Item r={r} />
                    <div>
                      <select
                        aria-label={`Priority of ${r.ref}`}
                        value={r.priority}
                        onChange={(e) => setPriority(r.id, e.target.value as Priority | "")}
                        className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm"
                      >
                        {(["", "must", "should", "could", "out"] as const).map((p) => (
                          <option key={p} value={p}>
                            {priorityLabel[p]}
                          </option>
                        ))}
                      </select>
                      {r.why && r.priority && (
                        <p className="mt-1 text-xs text-muted-foreground">Suggested: {r.why}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
      </div>
      <form
        className="mt-3 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          addOwn(own);
          setOwn("");
        }}
      >
        <input
          aria-label="Add a requirement"
          value={own}
          onChange={(e) => setOwn(e.target.value)}
          placeholder="Add a requirement: the system must…"
          className="min-w-0 flex-1 basis-64 rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
        <Button size="sm" variant="outline" type="submit" disabled={!own.trim()}>
          Add
        </Button>
      </form>
    </>
  );
}
