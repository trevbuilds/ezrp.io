import { Check, FileSpreadsheet, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";

import { AiWorking, GenerateCard } from "@/components/AiWorking";
import { ErrorNote, NeedsMaps, PageHead, Panel } from "@/components/delivery";
import { Chip, Field, Pick, SignerBox, useSigner } from "@/components/fields";
import { NextPage } from "@/components/StageTabs";
import { SiteShell } from "@/components/SiteShell";
import { Commentable } from "@/components/StepChat";
import { Button } from "@/components/ui/button";
import { Versions } from "@/components/Versions";
import { useLens } from "@/lib/import/lens";
import {
  PAPERS,
  rowKind,
  type Field as Spec,
  type PaperKey,
  type Table,
} from "@/lib/import/paper-spec";
import {
  addRow,
  agreeRows,
  goneRows,
  many,
  paperInputsNow,
  paperOf,
  putBack,
  restorePaper,
  rowsOf,
  setRow,
  shown,
  stampPaper,
  startPaper,
  takeOut,
  unagree,
  val,
  type PaperData,
  type Row,
} from "@/lib/import/papers";
import { getSession, useSession, type Session } from "@/lib/import/session";
import { stopGenerating } from "@/lib/import/versions";

async function excel(key: PaperKey) {
  const [{ paperBook }, { downloadXlsx, exportStem }] = await Promise.all([
    import("@/lib/import/books"),
    import("@/lib/xlsx-write"),
  ]);
  const s = getSession();
  const book = paperBook(s, key);
  if (!book) return;
  const stem = exportStem(s.intake.organisation || "project", PAPERS[key].file);
  downloadXlsx(`${stem}.xlsx`, book.sheets, book.readme);
}

/** The page for one document: its versions, a tab for each table, and the rows. */
export function PaperPage({
  paper,
  tab,
  onTab,
  nav,
  extras,
}: {
  paper: PaperKey;
  tab: string | undefined;
  onTab: (key: string) => void;
  nav: ReactNode;
  /** What to show above a table, worked out from its rows. */
  extras?: (table: string, data: PaperData | null) => ReactNode;
}) {
  const s = useSession();
  const mapped = s.runs.some((r) => r.status === "done");
  const spec = PAPERS[paper];
  const phase = paperOf(s, paper);
  const table = spec.tables.find((t) => t.key === tab) ?? spec.tables[0]!;
  const any = spec.tables.some((t) => rowsOf(phase.data, t.key).length);
  const made = !!spec.task && !!phase.madeAt;
  const maps = s.runs.filter((r) => r.status === "done").length;
  return (
    <SiteShell wide>
      <div className="ezrp-stream w-full max-w-none space-y-4 px-4 py-4 md:px-6">
        {!mapped ? (
          <NeedsMaps />
        ) : (
          <>
            <PageHead
              eyebrow={spec.eyebrow}
              title={spec.title}
              sub={spec.sub}
              actions={
                any && (
                  <Button size="sm" variant="outline" onClick={() => void excel(paper)}>
                    <FileSpreadsheet /> Excel
                  </Button>
                )
              }
            />
            {nav}
            {made && phase.status === "done" && (
              <Versions
                what={spec.what}
                madeAt={phase.madeAt}
                history={phase.history}
                data={phase.data}
                basis={phase.basis}
                inputs={phase.inputs}
                now={paperInputsNow(paper)}
                error={phase.error}
                cut={phase.cut}
                onRegenerate={() => void startPaper(paper)}
                onRestore={(i) => restorePaper(paper, i)}
                onStamp={(n) => stampPaper(paper, n)}
              />
            )}
            {phase.status === "error" && (
              <ErrorNote
                text={phase.error ?? `Couldn't write ${spec.what}.`}
                onRetry={() => void startPaper(paper)}
              />
            )}
            {phase.status === "working" && (
              <AiWorking
                text={spec.working ?? "Writing…"}
                phase={phase}
                onStop={() => stopGenerating("paper", paper)}
                reads={`${maps} maps, the scope and your decisions`}
              />
            )}
            {spec.task && !made && phase.status !== "working" && phase.status !== "error" && (
              <GenerateCard
                what={spec.what.replace(/^the /, "")}
                why={
                  phase.stopped
                    ? "Stopped. Nothing was saved."
                    : `Drafts it from ${maps} maps, the scope and your decisions. Anything you add yourself is kept. Uses 1 credit.`
                }
                onGenerate={() => void startPaper(paper)}
              />
            )}
            <div className="flex flex-wrap gap-2 print:hidden" role="group" aria-label="Sections">
              {spec.tables.map((t) => (
                <Chip
                  key={t.key}
                  on={t.key === table.key}
                  n={rowsOf(phase.data, t.key).length}
                  onClick={() => onTab(t.key)}
                >
                  {t.name}
                </Chip>
              ))}
            </div>
            {extras?.(table.key, phase.data)}
            <PaperTable key={table.key} paper={paper} table={table} />
            {(paper === "access" ||
              paper === "config" ||
              paper === "people" ||
              paper === "cutover") && <NextPage from={paper} />}
          </>
        )}
      </div>
    </SiteShell>
  );
}

const mapName = (s: Session, id: string | undefined) => {
  const r = s.runs.find((x) => x.id === id);
  return r ? (r.map.name ?? r.name) : "";
};

/** One table of a document, grouped, with everything on a row open to change. */
export function PaperTable({ paper, table }: { paper: PaperKey; table: Table }) {
  const s = useSession();
  const lens = useLens();
  const signer = useSigner();
  const [fresh, setFresh] = useState("");
  const [only, setOnly] = useState<"all" | "open" | "agreed">("all");
  const data = paperOf(s, paper).data;
  const all = rowsOf(data, table.key);
  const inView = all.filter((r) => !table.trace || lens.inLens(r.map));
  const rows = inView.filter((r) => only === "all" || (only === "agreed") === !!r.agreed);
  const gone = goneRows(data, table.key);
  const by = table.group ? table.fields.find((f) => f.key === table.group) : undefined;
  const groups = new Map<string, Row[]>();
  if (by?.options) for (const [, label] of by.options) groups.set(label, []);
  for (const r of rows) {
    const g = by ? shown(paper, data, by, r) || `No ${by.label.toLowerCase()} yet` : "";
    groups.set(g, [...(groups.get(g) ?? []), r]);
  }
  const open = inView.filter((r) => !r.agreed);
  const name = signer.name.trim();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
        <p className="min-w-0 flex-1 basis-64">{table.about}.</p>
        <Button
          size="sm"
          variant="outline"
          className="print:hidden"
          onClick={() => {
            setOnly("all");
            setFresh(addRow(paper, table.key));
          }}
        >
          <Plus /> Add {table.one}
        </Button>
      </div>
      {table.agree && inView.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {(
            [
              ["all", "All", inView.length],
              ["open", "To agree", open.length],
              ["agreed", "Agreed", inView.length - open.length],
            ] as const
          ).map(([k, l, n]) => (
            <Chip key={k} on={only === k} n={n} onClick={() => setOnly(k)}>
              {l}
            </Chip>
          ))}
          <SignerBox {...signer} />
          {open.length > 0 && only !== "agreed" && (
            <Button
              size="sm"
              variant="outline"
              disabled={!name}
              onClick={() =>
                agreeRows(
                  paper,
                  table.key,
                  open.map((r) => r.id),
                  name,
                )
              }
            >
              <Check /> Agree all {open.length}
            </Button>
          )}
        </div>
      )}
      {!rows.length && (
        <Panel>
          <p className="text-sm text-muted-foreground">
            {all.length
              ? "Nothing here with that filter or area."
              : table.ask
                ? `Nothing here yet. Generate the draft above, or add ${table.one} yourself.`
                : `Nothing here yet. Add ${table.one} when you have one.`}
          </p>
        </Panel>
      )}
      {[...groups].map(([g, list]) =>
        list.length ? (
          <Panel key={g || "rows"} title={g || undefined} aside={g ? list.length : undefined}>
            <ul className="divide-y divide-border/70">
              {list.map((r) => (
                <PaperRow
                  key={r.id}
                  s={s}
                  paper={paper}
                  table={table}
                  data={data}
                  row={r}
                  startOpen={r.id === fresh}
                  name={name}
                />
              ))}
            </ul>
          </Panel>
        ) : null,
      )}
      {gone.length > 0 && (
        <details className="text-sm print:hidden">
          <summary className="cursor-pointer text-muted-foreground">
            Taken out ({gone.length})
          </summary>
          <ul className="mt-2 space-y-1.5">
            {gone.map((r) => (
              <li key={r.id} className="flex flex-wrap items-baseline gap-x-3">
                <span className="min-w-0 break-words">{val(r, table.title) || r.id}</span>
                <button
                  type="button"
                  className="text-primary underline underline-offset-2"
                  onClick={() => putBack(paper, table.key, r.id)}
                >
                  Put back
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function PaperRow({
  s,
  paper,
  table,
  data,
  row,
  startOpen,
  name,
}: {
  s: Session;
  paper: PaperKey;
  table: Table;
  data: PaperData | null;
  row: Row;
  startOpen: boolean;
  name: string;
}) {
  const title = val(row, table.title);
  const brief = table.brief.flatMap((k) => {
    const f = table.fields.find((x) => x.key === k);
    const v = f && k !== table.group ? shown(paper, data, f, row) : "";
    return v ? [v] : [];
  });
  const from = mapName(s, row.map);
  const steps = many(row, "steps");
  const save = (patch: Partial<Row>) => setRow(paper, table.key, row.id, patch);
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-1.5">
        <div className="min-w-0 flex-1 basis-64">
          <Commentable
            kind={rowKind(paper, table.key)}
            id={row.id}
            label={title || table.one}
            className="pr-8"
          >
            <p className="break-words text-[14.5px] font-medium">
              <span className="mr-2 font-mono text-[12px] text-muted-foreground">{row.id}</span>
              {title || `New: ${table.one.replace(/^an? /, "")}`}
            </p>
          </Commentable>
          {(brief.length > 0 || from) && (
            <p className="mt-0.5 break-words text-[13px] text-muted-foreground">
              {[...brief, from && `${from}${steps.length ? `, step ${steps.join(", ")}` : ""}`]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
        </div>
        {table.agree && (
          <div className="text-[13px] print:hidden">
            {row.agreed ? (
              <button
                type="button"
                title="Take the agreement back"
                onClick={() => unagree(paper, table.key, row.id)}
                className="rounded-full bg-primary/10 px-3 py-1 font-medium text-primary"
              >
                Agreed by {row.agreed.by}
              </button>
            ) : (
              <button
                type="button"
                disabled={!name || !title}
                title={name ? undefined : "Type who is agreeing above"}
                onClick={() => agreeRows(paper, table.key, [row.id], name)}
                className="rounded-full border border-border px-3 py-1 font-medium disabled:opacity-50"
              >
                Agree
              </button>
            )}
          </div>
        )}
      </div>
      <details className="mt-1" open={startOpen || undefined}>
        <summary className="cursor-pointer text-[13px] text-primary">Details</summary>
        <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-2">
          {table.fields.map((f) => (
            <Input key={f.key} paper={paper} data={data} row={row} f={f} save={save} />
          ))}
        </div>
        <button
          type="button"
          className="mt-3 text-[13px] text-muted-foreground underline underline-offset-2"
          onClick={() => takeOut(paper, table.key, row.id)}
        >
          Take out
        </button>
      </details>
    </li>
  );
}

const linesOf = (v: string) =>
  v
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);

function Input({
  paper,
  data,
  row,
  f,
  save,
}: {
  paper: PaperKey;
  data: PaperData | null;
  row: Row;
  f: Spec;
  save: (patch: Partial<Row>) => void;
}) {
  if (f.kind === "pick")
    return (
      <Pick
        label={f.label}
        value={val(row, f.key)}
        options={f.options ?? []}
        empty="Not set"
        onSave={(v) => save({ [f.key]: v })}
      />
    );
  if (f.kind === "refs") {
    const t = PAPERS[paper].tables.find((x) => x.key === f.of)!;
    const on = many(row, f.key);
    const choices = rowsOf(data, t.key).filter((r) => r.id !== row.id);
    const named = shown(paper, data, f, row);
    return (
      <div className="min-w-0 text-[12px] text-muted-foreground">
        {f.label}
        <p className="mt-0.5 whitespace-pre-line break-words text-[13.5px] text-foreground">
          {named || "None yet"}
        </p>
        {choices.length > 0 && (
          <details className="mt-1 print:hidden">
            <summary className="cursor-pointer text-primary">Change</summary>
            <ul className="mt-1 max-h-56 space-y-1 overflow-y-auto rounded-md border border-border p-2">
              {choices.map((r) => (
                <li key={r.id}>
                  <label className="flex items-start gap-2 text-[13px] text-foreground">
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={on.includes(r.id)}
                      onChange={(e) =>
                        save({
                          [f.key]: e.target.checked ? [...on, r.id] : on.filter((x) => x !== r.id),
                        })
                      }
                    />
                    <span className="min-w-0 break-words">
                      {r.id} {val(r, t.title)}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    );
  }
  return (
    <Field
      label={f.kind === "list" && !/per line/.test(f.label) ? `${f.label}, one per line` : f.label}
      value={val(row, f.key)}
      rows={f.kind === "list" ? 4 : f.kind === "text" ? 2 : undefined}
      type={f.kind === "date" ? "date" : f.kind === "number" ? "number" : "text"}
      hint={f.hint}
      onSave={(v) => save({ [f.key]: f.kind === "list" ? linesOf(v) : v })}
    />
  );
}
