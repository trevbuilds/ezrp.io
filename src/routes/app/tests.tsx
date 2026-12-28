import { createFileRoute, Link } from "@tanstack/react-router";
import { FileSpreadsheet } from "lucide-react";
import { useState } from "react";

import { AiWorking, GenerateCard } from "@/components/AiWorking";
import { ErrorNote, NeedsMaps, PageHead, Panel } from "@/components/delivery";
import { SiteShell } from "@/components/SiteShell";
import { Commentable } from "@/components/StepChat";
import { Button } from "@/components/ui/button";
import { Versions } from "@/components/Versions";
import {
  inputsNow,
  mapRequirements,
  restorePhase,
  stampPhase,
  startTests,
  TEST_KINDS,
  TEST_PRIORITIES,
  testKindLabel,
  type TestScenario,
} from "@/lib/import/phase2";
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
  const [priority, setPriority] = useState<"all" | TestScenario["priority"]>("all");
  const shown = list.filter((t) => priority === "all" || t.priority === priority);
  const done = s.runs.filter((r) => r.status === "done");
  const reqs = mapRequirements(s.runs);
  const covered = new Set(list.flatMap((t) => t.requirements ?? []));
  const uncovered = reqs.filter((r) => !covered.has(r.id));
  const groups = [
    ...done.map((r) => ({ id: r.id, name: r.map.name ?? r.name })),
    { id: "", name: "From the scope" },
  ];
  const known = new Set(done.map((r) => r.id));
  return (
    <div className="space-y-5">
      <PageHead
        eyebrow="Plan"
        title="Test scenarios"
        sub="Business acceptance scenarios drawn from your maps and requirements. A first draft: check them with the people who do the work."
        actions={
          list.length > 0 && (
            <Button size="sm" variant="outline" onClick={() => void excel()}>
              <FileSpreadsheet /> Excel
            </Button>
          )
        }
      />
      <p className="text-sm text-muted-foreground">
        <Link to="/app/deliverables" className="text-primary underline underline-offset-2">
          All deliverables
        </Link>
      </p>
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
      {list.length > 0 && (
        <>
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
                <ul className="divide-y divide-border/70">
                  {rows.map((t) => (
                    <Row key={t.id} t={t} />
                  ))}
                </ul>
              </Panel>
            ) : null;
          })}
          {priority === "all" && uncovered.length > 0 && (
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

const box =
  "mt-0.5 w-full rounded-md border border-border bg-white px-2 py-1.5 text-[13.5px] text-foreground";

/** Saved when you leave the box, so typing never fights a redraw. */
function Field({
  label,
  value,
  rows,
  onSave,
}: {
  label: string;
  value: string;
  rows?: number;
  onSave: (v: string) => void;
}) {
  const props = {
    defaultValue: value,
    placeholder: `Add ${label.toLowerCase()}`,
    className: box,
    onBlur: (e: { currentTarget: { value: string } }) => {
      const v = e.currentTarget.value.trim();
      if (v !== value) onSave(v);
    },
  };
  return (
    <label className="block min-w-0 text-[12px] text-muted-foreground">
      {label}
      {rows ? <textarea key={value} {...props} rows={rows} /> : <input key={value} {...props} />}
    </label>
  );
}

function Row({ t }: { t: TestScenario }) {
  return (
    <li className="py-3">
      <Commentable kind="test_scenario" id={t.id} label={t.title} className="pr-8">
        <p className="text-[14.5px] font-medium">
          <span className="mr-2 font-mono text-[12px] text-muted-foreground">{t.id}</span>
          {t.title}
        </p>
      </Commentable>
      <p className="mt-0.5 text-[13px] text-muted-foreground">
        {testKindLabel[t.kind] ?? t.kind} · {t.priority} priority · {t.tester || "Tester to name"}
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
      </details>
    </li>
  );
}
