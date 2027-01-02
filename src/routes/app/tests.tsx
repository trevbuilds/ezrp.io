import { createFileRoute } from "@tanstack/react-router";
import { FileSpreadsheet } from "lucide-react";
import { useState } from "react";

import { AiWorking, GenerateCard } from "@/components/AiWorking";
import { ErrorNote, NeedsMaps, PageHead, Panel } from "@/components/delivery";
import { box, Chip, Field, SignerBox, useSigner } from "@/components/fields";
import { PaperTable } from "@/components/PaperPage";
import { NextPage, StageTabs } from "@/components/StageTabs";
import { SiteShell } from "@/components/SiteShell";
import { Commentable } from "@/components/StepChat";
import { Button } from "@/components/ui/button";
import { Versions } from "@/components/Versions";
import {
  inputsNow,
  restorePhase,
  stampPhase,
  startTests,
  TEST_KINDS,
  TEST_PRIORITIES,
  testKindLabel,
  type TestScenario,
} from "@/lib/import/phase2";
import { tableOf } from "@/lib/import/paper-spec";
import { paperOf, rowsOf } from "@/lib/import/papers";
import { registerId, requirementsToTest } from "@/lib/import/requirements";
import {
  cycleOf,
  defectsFor,
  latest,
  openDefects,
  recordRun,
  RESULTS,
  resultLabel,
  runsOf,
  setCycle,
  signOff,
  signOffStale,
  takeBackSignOff,
  testTally,
  undoRun,
} from "@/lib/import/testing";
import { getSession, setSession, useSession } from "@/lib/import/session";
import { stopGenerating } from "@/lib/import/versions";

export const Route = createFileRoute("/app/tests")({
  head: () => ({ meta: [{ title: "Test scenarios · ezrp" }] }),
  component: TestsPage,
});

async function excel() {
  const [{ testBook }, { downloadXlsx, exportStem }] = await Promise.all([
    import("@/lib/import/books"),
    import("@/lib/xlsx-write"),
  ]);
  const s = getSession();
  const book = testBook(s);
  if (!book) return;
  const stem = exportStem(s.intake.organisation || "project", "test-scenarios");
  downloadXlsx(`${stem}.xlsx`, book.sheets, book.readme);
}

function TestsPage() {
  const s = useSession();
  const mapped = s.runs.some((r) => r.status === "done");
  return (
    <SiteShell wide>
      <div className="ezrp-stream w-full max-w-none px-4 py-4 md:px-6">
        {mapped ? <Tests /> : <NeedsMaps />}
      </div>
    </SiteShell>
  );
}

function Tests() {
  const s = useSession();
  const phase = s.tests;
  const list = (phase.data?.scenarios ?? []).filter((t) => t?.id && t.title);
  const [result, setResult] = useState<"all" | "todo" | "fail">("all");
  const [priority, setPriority] = useState<"all" | TestScenario["priority"]>("all");
  const shown = list.filter((t) => {
    if (priority !== "all" && t.priority !== priority) return false;
    const r = latest(s, t.id)?.result;
    return result === "all" || (result === "todo" ? !r : r === "fail" || r === "blocked");
  });
  const done = s.runs.filter((r) => r.status === "done");
  const reqs = requirementsToTest(s);
  const signer = useSigner();
  const [view, setView] = useState<"scenarios" | "defects">("scenarios");
  const all = testTally(s, list);
  const defects = rowsOf(paperOf(s, "defects").data, "defects");
  const covered = new Set(list.flatMap((t) => (t.requirements ?? []).map(registerId)));
  const uncovered = reqs.filter((r) => !covered.has(r.id));
  const groups = [
    ...done.map((r) => ({ id: r.id, name: r.map.name ?? r.name })),
    { id: "", name: "From the scope" },
  ];
  const known = new Set(done.map((r) => r.id));
  return (
    <div className="space-y-5">
      <PageHead
        eyebrow="Deliver"
        title="Testing"
        sub="Business acceptance scenarios drawn from your maps, design decisions and requirements, with the results, defects and sign-off. A first draft: check them with the people who do the work."
        actions={
          list.length > 0 && (
            <Button size="sm" variant="outline" onClick={() => void excel()}>
              <FileSpreadsheet /> Excel
            </Button>
          )
        }
      />
      <StageTabs on="tests" />
      {(list.length > 0 || defects.length > 0) && (
        <div className="flex flex-wrap gap-2 print:hidden">
          <Chip on={view === "scenarios"} n={list.length} onClick={() => setView("scenarios")}>
            Scenarios and results
          </Chip>
          <Chip on={view === "defects"} n={defects.length} onClick={() => setView("defects")}>
            Defects
          </Chip>
        </div>
      )}
      {phase.status === "done" && (
        <Versions
          what="the test scenarios"
          madeAt={phase.madeAt}
          history={phase.history}
          data={phase.data}
          basis={phase.basis}
          inputs={phase.inputs}
          now={inputsNow("tests")}
          error={phase.error}
          cut={phase.cut}
          onRegenerate={() => void startTests()}
          onRestore={(i) => restorePhase("tests", i)}
          onStamp={(n) => stampPhase("tests", n)}
        />
      )}
      {phase.status === "error" && (
        <ErrorNote
          text={phase.error ?? "Couldn't write the test scenarios."}
          onRetry={() => void startTests()}
        />
      )}
      {phase.status === "working" && (
        <AiWorking
          text="Writing test scenarios from your maps…"
          phase={phase}
          onStop={() => stopGenerating("tests")}
          reads={`${done.length} maps and ${reqs.length} requirements`}
        />
      )}
      {phase.status === "idle" && (
        <GenerateCard
          what="test scenarios"
          why={
            phase.stopped
              ? "Stopped. Nothing was saved."
              : `Drafts scenarios from ${done.length} maps and ${reqs.length} requirements. Uses 1 credit.`
          }
          onGenerate={() => void startTests()}
        />
      )}
      {view === "defects" && <PaperTable paper="defects" table={tableOf("defects", "defects")!} />}
      {view === "scenarios" && list.length > 0 && (
        <>
          <Panel title="Where testing stands" aside={cycleOf(s)}>
            <p className="text-sm">
              {all.passed} of {all.of} passed, {all.failed} failed, {all.blocked} blocked,{" "}
              {all.notRun} not run. {defectCount(openDefects(s).length)}.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3 print:hidden">
              <SignerBox {...signer} label="Tester or approver" />
              <label className="flex items-center gap-2 text-[13px] text-muted-foreground">
                Cycle
                <input
                  key={cycleOf(s)}
                  defaultValue={cycleOf(s)}
                  onBlur={(e) => {
                    const v = e.currentTarget.value.trim();
                    if (v && v !== cycleOf(s)) setCycle(v);
                  }}
                  className="w-32 rounded-md border border-border bg-white px-2 py-1 text-[13px] text-foreground"
                />
              </label>
              {(
                [
                  ["all", "All results"],
                  ["todo", "Not run"],
                  ["fail", "Failed or blocked"],
                ] as const
              ).map(([k, l]) => (
                <Chip key={k} on={result === k} onClick={() => setResult(k)}>
                  {l}
                </Chip>
              ))}
            </div>
          </Panel>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {(["all", ...TEST_PRIORITIES] as const).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={priority === p}
                onClick={() => setPriority(p)}
                className={`rounded-full border px-3 py-1.5 text-[13px] font-medium capitalize ${
                  priority === p
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-white text-muted-foreground hover:text-foreground"
                }`}
              >
                {p}
                <span className="ml-1.5 font-mono text-[11px] opacity-70">
                  {p === "all" ? list.length : list.filter((t) => t.priority === p).length}
                </span>
              </button>
            ))}
            {reqs.length > 0 && (
              <span className="text-sm text-muted-foreground">
                {reqs.length - uncovered.length} of {reqs.length} requirements have a scenario.
              </span>
            )}
          </div>
          {groups.map((g) => {
            const rows = shown.filter((t) => (known.has(t.map) ? t.map === g.id : g.id === ""));
            return rows.length ? (
              <Panel key={g.id || "scope"} title={g.name} aside={rows.length}>
                <SignOffLine
                  id={g.id}
                  name={g.name}
                  by={signer.name.trim()}
                  list={list.filter((t) => (known.has(t.map) ? t.map === g.id : g.id === ""))}
                />
                <ul className="divide-y divide-border/70">
                  {rows.map((t) => (
                    <Row key={t.id} t={t} by={signer.name.trim()} />
                  ))}
                </ul>
              </Panel>
            ) : null;
          })}
          {priority === "all" && result === "all" && uncovered.length > 0 && (
            <Panel title="Requirements with no scenario yet" aside={uncovered.length}>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {uncovered.map((r) => (
                  <li key={r.id}>{r.text}</li>
                ))}
              </ul>
            </Panel>
          )}
        </>
      )}
      <NextPage from="tests" />
    </div>
  );
}

function update(id: string, patch: Partial<TestScenario>) {
  setSession((cur) =>
    cur.tests.data
      ? {
          tests: {
            ...cur.tests,
            data: {
              scenarios: cur.tests.data.scenarios.map((x) =>
                x.id === id ? { ...x, ...patch } : x,
              ),
            },
          },
        }
      : {},
  );
}

const defectCount = (n: number) => `${n} defect${n === 1 ? "" : "s"} open`;

/** The process owner's word that testing is good enough, and the results it was given on. */
function SignOffLine({
  id,
  name,
  by,
  list,
}: {
  id: string;
  name: string;
  by: string;
  list: TestScenario[];
}) {
  const s = useSession();
  const tally = testTally(s, list);
  const signed = s.testing?.signoff?.[id];
  const waiting = list.reduce((n, t) => n + defectsFor(s, t.id).length, 0);
  return (
    <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-border/70 pb-3 text-[13px]">
      <span className="text-muted-foreground">
        {tally.passed} of {tally.of} passed{waiting ? `, ${defectCount(waiting)}` : ""}.
      </span>
      {signed ? (
        <>
          <span className={signOffStale(signed, tally) ? "text-destructive" : "text-primary"}>
            Signed off by {signed.by} with {signed.passed} of {signed.of} passed
            {signOffStale(signed, tally) ? ". Results have changed since." : "."}
          </span>
          <button
            type="button"
            className="underline underline-offset-2 print:hidden"
            onClick={() => takeBackSignOff(id, name)}
          >
            Take back
          </button>
        </>
      ) : (
        tally.passed + tally.failed + tally.blocked > 0 && (
          <button
            type="button"
            disabled={!by}
            title={by ? undefined : "Type who is signing off above"}
            className="rounded-full border border-border px-3 py-1 font-medium disabled:opacity-50 print:hidden"
            onClick={() => signOff(id, name, by, tally)}
          >
            {tally.passed === tally.of && !waiting
              ? "Sign off"
              : `Sign off with ${tally.of - tally.passed} not passed`}
          </button>
        )
      )}
    </div>
  );
}

function Results({ t, by }: { t: TestScenario; by: string }) {
  const s = useSession();
  const [notes, setNotes] = useState("");
  const runs = runsOf(s, t.id);
  return (
    <div className="mt-3 rounded-lg border border-border/70 p-3">
      <p className="text-[13px] font-medium">Record a result</p>
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        rows={2}
        aria-label="What was seen"
        placeholder="What you saw. A failure opens a defect with these words."
        className={box}
      />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {RESULTS.map(([r, l]) => (
          <Button
            key={r}
            size="sm"
            variant="outline"
            disabled={!by}
            onClick={() => {
              recordRun(t, { result: r, by, notes: notes.trim() });
              setNotes("");
            }}
          >
            {l}
          </Button>
        ))}
        {!by && (
          <span className="text-[12px] text-muted-foreground">Type the tester's name above.</span>
        )}
      </div>
      {runs.length > 0 && (
        <ul className="mt-3 space-y-1 text-[13px]">
          {[...runs].reverse().map((r, i) => (
            <li key={r.id} className="break-words">
              <strong className="font-medium">{resultLabel[r.result]}</strong>, {r.cycle},{" "}
              {new Date(r.at).toLocaleDateString("en-AU")}, {r.by}
              {r.defect ? `, ${r.defect}` : ""}
              {r.notes ? `: ${r.notes}` : ""}
              {i === 0 && (
                <button
                  type="button"
                  className="ml-2 text-muted-foreground underline underline-offset-2"
                  onClick={() => undoRun(t.id)}
                >
                  Take back
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const resultCls = {
  pass: "bg-primary/10 text-primary",
  fail: "bg-destructive/10 text-destructive",
  blocked: "bg-muted text-muted-foreground",
} as const;

function Row({ t, by }: { t: TestScenario; by: string }) {
  const last = latest(useSession(), t.id);
  return (
    <li className="py-3">
      <Commentable kind="test_scenario" id={t.id} label={t.title} className="pr-8">
        <p className="text-[14.5px] font-medium">
          <span className="mr-2 font-mono text-[12px] text-muted-foreground">{t.id}</span>
          {t.title}
          {last && (
            <span
              className={`ml-2 whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] ${resultCls[last.result]}`}
            >
              {resultLabel[last.result]}
            </span>
          )}
        </p>
      </Commentable>
      <p className="mt-0.5 text-[13px] text-muted-foreground">
        {testKindLabel[t.kind] ?? t.kind} · {t.priority} priority · {t.tester || "Tester to name"}
        {t.future?.length ? ` · proves future step ${t.future.join(", ")}` : ""}
      </p>
      <details className="mt-1">
        <summary className="cursor-pointer text-[13px] text-primary">Steps and result</summary>
        <div className="mt-2 grid grid-cols-1 gap-3 lg:grid-cols-2">
          <Field
            label="Given"
            value={t.given ?? ""}
            rows={2}
            onSave={(v) => update(t.id, { given: v })}
          />
          <Field
            label="Expected result"
            value={t.expected ?? ""}
            rows={2}
            onSave={(v) => update(t.id, { expected: v })}
          />
          <Field
            label="Steps, one per line"
            value={(t.actions ?? []).join("\n")}
            rows={5}
            onSave={(v) =>
              update(t.id, {
                actions: v
                  .split("\n")
                  .map((x) => x.trim())
                  .filter(Boolean),
              })
            }
          />
          <div className="space-y-3">
            <Field
              label="Test data"
              value={t.data ?? ""}
              onSave={(v) => update(t.id, { data: v })}
            />
            <Field
              label="Tester"
              value={t.tester ?? ""}
              onSave={(v) => update(t.id, { tester: v })}
            />
            <div className="grid grid-cols-2 gap-3">
              <label className="text-[12px] text-muted-foreground">
                Type
                <select
                  className={box}
                  value={t.kind}
                  onChange={(e) => update(t.id, { kind: e.target.value as TestScenario["kind"] })}
                >
                  {TEST_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {testKindLabel[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-[12px] text-muted-foreground">
                Priority
                <select
                  className={`${box} capitalize`}
                  value={t.priority}
                  onChange={(e) =>
                    update(t.id, { priority: e.target.value as TestScenario["priority"] })
                  }
                >
                  {TEST_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </div>
        <Results t={t} by={by} />
      </details>
    </li>
  );
}
