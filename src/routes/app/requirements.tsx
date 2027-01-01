import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, FileSpreadsheet, Plus } from "lucide-react";
import { useMemo, useState } from "react";

import { NeedsMaps, PageHead, Panel } from "@/components/delivery";
import { Chip, Field, Pick, SignerBox, useSigner } from "@/components/fields";
import { NextPage, StageTabs } from "@/components/StageTabs";
import { SiteShell } from "@/components/SiteShell";
import { Button } from "@/components/ui/button";
import { logActivity } from "@/lib/import/activity";
import { useLens } from "@/lib/import/lens";
import {
  agreeRequirements,
  requirementCounts,
  requirementStateLabel,
  setRequirementTrack,
  tracedRequirements,
  unagreeRequirement,
  type Traced,
} from "@/lib/import/requirements";
import {
  addOwn,
  originLabel,
  priorityLabel,
  setDetail,
  setPriority,
  type Priority,
} from "@/lib/import/selection";
import { getSession, useSession } from "@/lib/import/session";

export const Route = createFileRoute("/app/requirements")({
  head: () => ({ meta: [{ title: "Requirements · ezrp" }] }),
  component: Page,
});

async function excel() {
  const [{ requirementsBook }, { downloadXlsx, exportStem }] = await Promise.all([
    import("@/lib/import/books"),
    import("@/lib/xlsx-write"),
  ]);
  const s = getSession();
  const book = requirementsBook(s);
  if (!book) return;
  const stem = exportStem(s.intake.organisation || "project", "requirements");
  downloadXlsx(`${stem}.xlsx`, book.sheets, book.readme);
}

const SHOW = [
  ["all", "All"],
  ["open", "To agree"],
  ["agreed", "Agreed"],
  ["untested", "No test yet"],
  ["out", "Left out"],
] as const;
type Show = (typeof SHOW)[number][0];

const fits = (r: Traced, show: Show) =>
  show === "out"
    ? r.status === "out"
    : r.status !== "out" &&
      (show === "all" ||
        (show === "untested"
          ? !r.tests.length
          : show === "agreed"
            ? r.status === "agreed"
            : r.status !== "agreed"));

function Page() {
  const s = useSession();
  return (
    <SiteShell wide>
      <div className="ezrp-stream w-full max-w-none space-y-4 px-4 py-4 md:px-6">
        {s.runs.some((r) => r.status === "done") ? <Requirements /> : <NeedsMaps />}
      </div>
    </SiteShell>
  );
}

function Requirements() {
  const s = useSession();
  const lens = useLens();
  const signer = useSigner();
  const [show, setShow] = useState<Show>("all");
  const [adding, setAdding] = useState("");
  const all = useMemo(() => tracedRequirements(s), [s]);
  const list = all.filter((r) => lens.inLens(r.map));
  const counts = requirementCounts(list);
  const rows = list.filter((r) => fits(r, show));
  const toAgree = rows.filter((r) => r.status === "open" || r.status === "changed");
  const areas = [...new Set(rows.map((r) => r.area))];
  const name = signer.name.trim();
  const agree = (which: Traced[]) => {
    agreeRequirements(which, name);
    logActivity(
      "row-edited",
      "Scope",
      `${name} agreed ${which.length} requirement${which.length === 1 ? "" : "s"}`,
      which.map((r) => `${r.ref} ${r.statement}`).join("\n"),
    );
  };
  const n: Record<Show, number> = {
    all: counts.all,
    open: counts.open + counts.changed,
    agreed: counts.agreed,
    untested: counts.untested,
    out: counts.out,
  };
  return (
    <>
      <PageHead
        eyebrow="Scope"
        title="Requirements"
        sub="One list, gathered from your maps, the scope, Australian must-haves and what you add. The selection pack, the design and the tests all read it."
        actions={
          <Button size="sm" variant="outline" onClick={() => void excel()}>
            <FileSpreadsheet /> Excel
          </Button>
        }
      />
      <StageTabs on="requirements" />
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        {SHOW.map(([k, l]) => (
          <Chip key={k} on={show === k} n={n[k]} onClick={() => setShow(k)}>
            {l}
          </Chip>
        ))}
        <SignerBox {...signer} />
        {toAgree.length > 0 && show !== "out" && (
          <Button size="sm" variant="outline" disabled={!name} onClick={() => agree(toAgree)}>
            <Check /> Agree all {toAgree.length}
          </Button>
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        Change the wording here and the selection pack, design and tests follow it. Acceptance
        criteria can be drafted for you in the{" "}
        <Link to="/app/select" className="text-primary underline underline-offset-2">
          selection pack
        </Link>
        .
      </p>
      <form
        className="flex flex-wrap gap-2 print:hidden"
        onSubmit={(e) => {
          e.preventDefault();
          if (!adding.trim()) return;
          addOwn(adding);
          logActivity("row-edited", "Scope", `Added a requirement: ${adding.trim()}`);
          setAdding("");
        }}
      >
        <input
          value={adding}
          onChange={(e) => setAdding(e.target.value)}
          aria-label="New requirement"
          placeholder="Add a requirement the maps don't show"
          className="min-w-0 flex-1 basis-56 rounded-md border border-border bg-white px-3 py-1.5 text-sm"
        />
        <Button type="submit" size="sm" variant="outline" disabled={!adding.trim()}>
          <Plus /> Add
        </Button>
      </form>
      {!rows.length && (
        <Panel>
          <p className="text-sm text-muted-foreground">Nothing here with that filter or area.</p>
        </Panel>
      )}
      {areas.map((a) => {
        const mine = rows.filter((r) => r.area === a);
        return (
          <Panel key={a} title={a} aside={mine.length}>
            <ul className="divide-y divide-border/70">
              {mine.map((r) => (
                <Item key={r.id} r={r} name={name} onAgree={() => agree([r])} />
              ))}
            </ul>
          </Panel>
        );
      })}
      <NextPage from="requirements" />
    </>
  );
}

const PRIORITIES = (["must", "should", "could", "out"] as const).map(
  (p) => [p, priorityLabel[p]] as const,
);

function Item({ r, name, onAgree }: { r: Traced; name: string; onAgree: () => void }) {
  const made = r.design.filter((d) => d.made).length;
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-1.5">
        <div className="min-w-0 flex-1 basis-64">
          <p className="break-words text-[14.5px] font-medium">
            <span className="mr-2 font-mono text-[12px] text-muted-foreground">{r.ref}</span>
            {r.statement}
          </p>
          <p className="mt-0.5 break-words text-[13px] text-muted-foreground">
            {[
              priorityLabel[r.priority],
              r.from || originLabel[r.origin],
              r.status !== "out" &&
                `${r.scope.length ? `${r.scope.length} in scope` : "no scope line"}`,
              r.design.length > 0 && `${made} of ${r.design.length} decisions made`,
              r.status !== "out" &&
                (r.tests.length
                  ? `${r.tests.length} test${r.tests.length === 1 ? "" : "s"}`
                  : "no test yet"),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        {r.status !== "out" && (
          <div className="text-[13px] print:hidden">
            {r.status === "agreed" ? (
              <button
                type="button"
                title="Take the agreement back"
                onClick={() => unagreeRequirement(r.id)}
                className="rounded-full bg-primary/10 px-3 py-1 font-medium text-primary"
              >
                Agreed by {r.track.agreed!.by}
              </button>
            ) : (
              <button
                type="button"
                disabled={!name}
                title={name ? undefined : "Type who is agreeing above"}
                onClick={onAgree}
                className="rounded-full border border-border px-3 py-1 font-medium disabled:opacity-50"
              >
                {r.status === "changed" ? "Agree again" : "Agree"}
              </button>
            )}
          </div>
        )}
      </div>
      {r.status === "changed" && (
        <p className="mt-1 break-words text-[13px] text-destructive">
          {requirementStateLabel.changed}. {r.track.agreed!.by} agreed to: {r.track.agreed!.text}
        </p>
      )}
      <details className="mt-1">
        <summary className="cursor-pointer text-[13px] text-primary">Details</summary>
        <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-2">
          <Field
            label="Requirement"
            value={r.statement}
            rows={3}
            onSave={(v) => v && setDetail(r, { statement: v })}
          />
          <Field
            label={`How to tell it is met, one per line${r.state === "draft" ? " (draft, not checked)" : ""}`}
            value={r.accept.join("\n")}
            rows={3}
            hint="What someone must see to accept it"
            onSave={(v) =>
              setDetail(r, {
                accept: v
                  .split("\n")
                  .map((x) => x.trim())
                  .filter(Boolean),
              })
            }
          />
          <Pick
            label="Priority"
            value={r.priority}
            options={PRIORITIES}
            empty="Not set"
            onSave={(v) => setPriority(r.id, v as Priority | "")}
          />
          <Field
            label="Owner"
            value={r.track.owner ?? ""}
            hint="The person or role who answers for it"
            onSave={(v) => setRequirementTrack(r.id, { owner: v })}
          />
          <Field
            label="Notes"
            value={r.track.note ?? ""}
            rows={2}
            hint="Anything to remember"
            onSave={(v) => setRequirementTrack(r.id, { note: v })}
          />
          <div className="space-y-2 text-[13px]">
            <Trace title="Scope" items={r.scope.map((l) => l.text)} none="No scope line yet." />
            <Trace
              title="Design decisions on the same steps"
              items={r.design.map((d) => `${d.question} (${d.made ? "decided" : "open"})`)}
              none="None on these steps."
            />
            <Trace
              title="Tests"
              items={r.tests.map((t) => `${t.id} ${t.title}`)}
              none="No scenario proves it yet."
            />
            {r.source && (
              <p>
                <a
                  href={r.source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary underline underline-offset-2"
                >
                  {r.source.label}
                </a>
              </p>
            )}
          </div>
        </div>
      </details>
    </li>
  );
}

function Trace({ title, items, none }: { title: string; items: string[]; none: string }) {
  return (
    <div>
      <p className="text-[12px] text-muted-foreground">{title}</p>
      {items.length ? (
        <ul className="list-disc space-y-0.5 pl-4">
          {items.map((x, i) => (
            <li key={i} className="break-words">
              {x}
            </li>
          ))}
        </ul>
      ) : (
        <p>{none}</p>
      )}
    </div>
  );
}
