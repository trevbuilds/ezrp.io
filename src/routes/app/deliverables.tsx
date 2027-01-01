import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FileSpreadsheet, X } from "lucide-react";
import { useMemo, type ReactNode } from "react";

import { NeedsMaps, PageHead, Panel } from "@/components/delivery";
import { SiteShell } from "@/components/SiteShell";
import { AreasBar, StageTabs } from "@/components/StageTabs";
import { Button } from "@/components/ui/button";
import { GATE_OF, STAGES } from "@/content/deliverable-catalogue";
import {
  BY,
  byOf,
  choose,
  deliverables,
  MADE,
  NEED_STATES,
  needLabel,
  passes,
  ROLE_GROUPS,
  rolesOf,
  stageOf,
  type By,
  type Deliverable,
  type Filters,
  type InArea,
  type NeedState,
} from "@/lib/import/deliverables";
import { useLens } from "@/lib/import/lens";
import { getSession, setSession, useSession } from "@/lib/import/session";
import { isStage, JOURNEY, stageById } from "@/lib/journey";

const SHOWS = [...NEED_STATES, "all"] as const;
const ROLES = ROLE_GROUPS.map(([r]) => r);

/** Filters live in the address, so a filtered list can be bookmarked or sent to someone. */
function readFilters(raw: Record<string, unknown>): Filters {
  const one = <T extends string>(v: unknown, of: readonly T[]) =>
    of.includes(v as T) ? (v as T) : undefined;
  const text = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined);
  const show = one(raw["show"], SHOWS);
  return {
    stage: isStage(raw["stage"]) ? raw["stage"] : undefined,
    show: show === "needed" ? undefined : show,
    role: one(raw["role"], ROLES),
    due: one(raw["due"], STAGES),
    work: text(raw["work"]),
    by: one(raw["by"], Object.keys(BY) as By[]),
    q: text(raw["q"]),
  };
}

export const Route = createFileRoute("/app/deliverables")({
  validateSearch: readFilters,
  head: () => ({ meta: [{ title: "Deliverables · ezrp" }] }),
  component: DeliverablesPage,
});

async function excel(inArea: InArea, f: Filters) {
  const [{ deliverablesBook }, { downloadXlsx, exportStem }] = await Promise.all([
    import("@/lib/import/books"),
    import("@/lib/xlsx-write"),
  ]);
  const s = getSession();
  // The workbook keeps a sheet for each status, so that filter doesn't narrow it.
  const book = deliverablesBook(s, inArea, (d) => passes(s, d, f, "show"));
  if (!book) return;
  const what = f.stage ? `${f.stage}-deliverables` : "deliverables";
  const stem = exportStem(s.intake.organisation || "project", what);
  downloadXlsx(`${stem}.xlsx`, book.sheets, book.readme);
}

function DeliverablesPage() {
  const s = useSession();
  const mapped = s.runs.some((r) => r.status === "done");
  return (
    <SiteShell wide>
      <div className="ezrp-stream w-full max-w-none px-4 py-4 md:px-6">
        {mapped ? <Deliverables /> : <NeedsMaps />}
      </div>
    </SiteShell>
  );
}

function Deliverables() {
  const s = useSession();
  const f = Route.useSearch();
  const navigate = useNavigate();
  const { inLens, all: allAreas } = useLens();
  const list = useMemo(() => deliverables(s, inLens), [s, inLens]);
  const go = (patch: Filters) =>
    void navigate({
      to: "/app/deliverables",
      search: { ...f, ...patch },
      replace: true,
      resetScroll: false,
    });

  const shown = list.filter((d) => passes(s, d, f));
  /** How many a choice would show, with every other filter left as it is. */
  const count = (key: keyof Filters, patch: Filters) =>
    list.filter((d) => passes(s, d, { ...f, [key]: undefined, ...patch })).length;
  const filtered = !!(f.show || f.role || f.due || f.work || f.by || f.q);
  const made = shown.filter((d) => byOf(s, d) === "made").length;
  const canMake = shown.filter((d) => byOf(s, d) === "tomake").length;
  const standard = shown.filter((d) => d.when === "always" && d.state === d.suggestedState);
  const stage = f.stage ? stageById(f.stage) : null;

  // Across every stage the list runs in journey order; inside one, by when each is due.
  const panels = stage
    ? STAGES.map((x) => ({
        key: x,
        title: `Due by: ${GATE_OF[x]}`,
        rows: shown.filter((d) => d.stage === x),
      }))
    : JOURNEY.map((x) => ({
        key: x.id,
        title: x.label,
        rows: shown.filter((d) => stageOf(d) === x.id),
      }));
  const works = [...new Set(list.map((d) => d.group))];
  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1.5 text-[13px] font-medium no-underline ${
      on
        ? "border-foreground bg-foreground text-background"
        : "border-border bg-white text-muted-foreground hover:text-foreground"
    }`;

  return (
    <div className="space-y-5">
      <PageHead
        eyebrow={stage?.label ?? "Every stage"}
        title={stage ? "Deliverables" : "All deliverables"}
        sub={
          stage
            ? `What the programme has to produce in ${stage.label}, sorted by what your project needs.`
            : "Everything the programme has to produce, from first map to benefits, sorted by what your project needs."
        }
        actions={
          <Button size="sm" variant="outline" onClick={() => void excel(inLens, f)}>
            <FileSpreadsheet /> Excel
          </Button>
        }
      />
      {f.stage ? <StageTabs on="deliverables" stage={f.stage} /> : <AreasBar />}

      <div className="space-y-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Stage">
          <button
            type="button"
            aria-pressed={!f.stage}
            className={chip(!f.stage)}
            onClick={() => go({ stage: undefined })}
          >
            All stages
            <Small n={count("stage", {})} />
          </button>
          {JOURNEY.map((x) => (
            <button
              key={x.id}
              type="button"
              aria-pressed={f.stage === x.id}
              className={chip(f.stage === x.id)}
              onClick={() => go({ stage: x.id })}
            >
              {x.label}
              <Small n={count("stage", { stage: x.id })} />
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
          <Pick
            label="Status"
            value={f.show ?? "needed"}
            onChange={(v) => go({ show: v === "needed" ? undefined : (v as NeedState | "all") })}
          >
            {SHOWS.map((x) => (
              <option key={x} value={x}>
                {x === "all" ? "Any status" : needLabel[x]} ({count("show", { show: x })})
              </option>
            ))}
          </Pick>
          <Pick
            label="Role"
            value={f.role ?? ""}
            onChange={(v) => go({ role: (v || undefined) as Filters["role"] })}
          >
            <option value="">Any role</option>
            {ROLES.map((x) => (
              <option key={x} value={x}>
                {x} ({count("role", { role: x })})
              </option>
            ))}
          </Pick>
          <Pick
            label="Due by"
            value={f.due ?? ""}
            onChange={(v) => go({ due: (v || undefined) as Filters["due"] })}
          >
            <option value="">Any gate</option>
            {STAGES.map((x) => (
              <option key={x} value={x}>
                {GATE_OF[x]} ({count("due", { due: x })})
              </option>
            ))}
          </Pick>
          <Pick
            label="Work area"
            value={f.work ?? ""}
            onChange={(v) => go({ work: v || undefined })}
          >
            <option value="">Any work area</option>
            {works.map((x) => (
              <option key={x} value={x}>
                {x} ({count("work", { work: x })})
              </option>
            ))}
          </Pick>
          <Pick
            label="Who makes it"
            value={f.by ?? ""}
            onChange={(v) => go({ by: (v || undefined) as Filters["by"] })}
          >
            <option value="">Anyone</option>
            {(Object.keys(BY) as By[]).map((x) => (
              <option key={x} value={x}>
                {BY[x]} ({count("by", { by: x })})
              </option>
            ))}
          </Pick>
          <label className="min-w-0 text-[12px] text-muted-foreground">
            Find
            <input
              type="search"
              className={FIELD}
              value={f.q ?? ""}
              placeholder="Name or owner"
              onChange={(e) => go({ q: e.target.value || undefined })}
            />
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        <p aria-live="polite">
          {shown.length} {shown.length === 1 ? "deliverable" : "deliverables"}.
          {shown.length > 0 && (
            <>
              {" "}
              ezrp has made {made} and can make {canMake} more; {shown.length - made - canMake}{" "}
              {shown.length - made - canMake === 1 ? "is" : "are"} yours to write.
              {standard.length > 0 &&
                ` ${standard.length === shown.length ? "All" : standard.length} of them ${
                  standard.length === 1 ? "is" : "are"
                } standard on any ERP programme.`}
            </>
          )}
        </p>
        {filtered && (
          <button
            type="button"
            className="inline-flex items-center gap-1 font-medium text-primary underline underline-offset-2 print:hidden"
            onClick={() => void navigate({ to: "/app/deliverables", search: { stage: f.stage } })}
          >
            <X className="size-3.5" /> Clear filters
          </button>
        )}
      </div>
      {!s.scope.data && (
        <p className="rounded-lg border border-border bg-white p-4 text-sm">
          Your scope isn&rsquo;t made yet, so this is read from your maps and intake answers only.
        </p>
      )}
      {!allAreas && (
        <p className="text-sm text-muted-foreground">
          Showing what the chosen areas need. Programme-wide items are always listed.
        </p>
      )}
      {!shown.length && (
        <p className="rounded-lg border border-dashed border-border p-6 text-sm text-muted-foreground">
          {filtered
            ? "Nothing matches these filters."
            : "Your project doesn’t need anything here yet. Choose Any status to see what was left out, and why."}
        </p>
      )}
      {panels
        .filter((p) => p.rows.length)
        .map((p) => (
          <Panel key={p.key} title={p.title} aside={p.rows.length}>
            <ul className="divide-y divide-border/70">
              {p.rows.map((d) => (
                <Row key={d.id} d={d} due={!stage} />
              ))}
            </ul>
          </Panel>
        ))}
    </div>
  );
}

const FIELD =
  "mt-0.5 w-full min-w-0 rounded-md border border-border bg-white px-2 py-1.5 text-[13.5px] text-foreground";

const Small = ({ n }: { n: number }) => (
  <span className="ml-1.5 font-mono text-[11px] opacity-70">{n}</span>
);

function Pick({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="min-w-0 text-[12px] text-muted-foreground">
      {label}
      <select className={FIELD} value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </label>
  );
}

function Row({ d, due }: { d: Deliverable; due: boolean }) {
  const s = useSession();
  const made = d.made ? MADE[d.made] : null;
  const set = (patch: { state?: NeedState | undefined; owner?: string }) =>
    setSession((x) => ({ deliverables: choose(x.deliverables, d.id, patch) }));
  const changed = d.state !== d.suggestedState;
  // "Every programme needs it" is said once above the list, not on each row.
  const why = changed
    ? `You set this. The rules said ${needLabel[d.suggestedState].toLowerCase()}.`
    : d.when === "always" && !d.group.startsWith("Your sector")
      ? ""
      : d.why;
  const link = "mt-0.5 block text-primary underline underline-offset-2";
  return (
    <li className="grid grid-cols-1 gap-x-4 gap-y-2 py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,13rem)_minmax(0,11rem)_minmax(0,9rem)] md:items-start">
      <div className="min-w-0">
        <p className="text-[14.5px] font-medium">{d.name}</p>
        <p className="text-[12.5px] text-muted-foreground">
          {d.group} · {rolesOf(d.owner).join(" and ")}
        </p>
        {why && <p className="mt-0.5 text-[13px] text-muted-foreground">{why}</p>}
      </div>
      <label className="min-w-0 text-[12px] text-muted-foreground">
        Owner
        <input
          className={FIELD}
          value={d.ownerName}
          placeholder={d.owner}
          onChange={(e) => set({ owner: e.target.value })}
        />
      </label>
      <div className="min-w-0 text-[13px]">
        <p className="text-[12px] text-muted-foreground">
          {due ? `Due by: ${GATE_OF[d.stage]}` : BY[byOf(s, d)]}
        </p>
        {made ? (
          <Link
            to={made.to}
            {...(made.search ? { search: made.search as never } : {})}
            className={`${link} font-medium`}
          >
            {made.ready(s) ? `Made in ${made.label}` : `Make it in ${made.label}`}
          </Link>
        ) : d.draft ? (
          <Link to="/app/build/$slug" params={{ slug: d.draft }} className={link}>
            Open a starter draft
          </Link>
        ) : d.topic ? (
          <Link to="/guides/$slug" params={{ slug: d.topic }} className={link}>
            Read the guide
          </Link>
        ) : null}
      </div>
      <label className="min-w-0 text-[12px] text-muted-foreground">
        Status
        <select
          className={FIELD}
          value={d.state}
          onChange={(e) => {
            const v = e.target.value as NeedState;
            set({ state: v === d.suggestedState ? undefined : v });
          }}
        >
          {NEED_STATES.map((x) => (
            <option key={x} value={x}>
              {needLabel[x]}
            </option>
          ))}
        </select>
      </label>
    </li>
  );
}
