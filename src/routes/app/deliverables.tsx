import { createFileRoute, Link } from "@tanstack/react-router";
import { FileSpreadsheet } from "lucide-react";
import { useMemo, useState } from "react";

import { NeedsMaps, PageHead, Panel } from "@/components/delivery";
import { ScopeTabs } from "@/components/ScopeTabs";
import { SiteShell } from "@/components/SiteShell";
import { Button } from "@/components/ui/button";
import {
  choose,
  deliverables,
  MADE,
  NEED_STATES,
  needLabel,
  tally,
  type Deliverable,
  type InArea,
  type NeedState,
} from "@/lib/import/deliverables";
import { useLens } from "@/lib/import/lens";
import { getSession, setSession, useSession } from "@/lib/import/session";

export const Route = createFileRoute("/app/deliverables")({
  head: () => ({ meta: [{ title: "Deliverables · ezrp" }] }),
  component: DeliverablesPage,
});

type Show = NeedState | "all";

async function excel(inArea: InArea) {
  const [{ deliverablesBook }, { downloadXlsx, exportStem }] = await Promise.all([
    import("@/lib/import/books"),
    import("@/lib/xlsx-write"),
  ]);
  const s = getSession();
  const book = deliverablesBook(s, inArea);
  if (!book) return;
  const stem = exportStem(s.intake.organisation || "project", "deliverables");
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
  const { inLens, all } = useLens();
  const list = useMemo(() => deliverables(s, inLens), [s, inLens]);
  const counts = tally(list);
  const [show, setShow] = useState<Show>("needed");
  const shown = list.filter((d) => show === "all" || d.state === show);
  const groups = [...new Set(shown.map((d) => d.group))];
  const n: Record<Show, number> = { ...counts, all: list.length };
  return (
    <div className="space-y-5">
      <PageHead
        eyebrow="Scope"
        title="Deliverables"
        sub="Everything an ERP programme normally produces, sorted by what your project needs. The reason for each one is beside it, and you can change any of them."
        actions={
          <Button size="sm" variant="outline" onClick={() => void excel(inLens)}>
            <FileSpreadsheet /> Excel
          </Button>
        }
      />
      <ScopeTabs on="deliverables" />
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        {([...NEED_STATES, "all"] as const).map((x) => (
          <button
            key={x}
            type="button"
            aria-pressed={show === x}
            onClick={() => setShow(x)}
            className={`rounded-full border px-3 py-1.5 text-[13px] font-medium ${
              show === x
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-white text-muted-foreground hover:text-foreground"
            }`}
          >
            {x === "all" ? "All" : needLabel[x]}
            <span className="ml-1.5 font-mono text-[11px] opacity-70">{n[x]}</span>
          </button>
        ))}
        <span className="text-sm text-muted-foreground">
          ezrp makes {counts.made} of the {counts.needed} you need. The rest are yours to write.
        </span>
      </div>
      {!s.scope.data && (
        <p className="rounded-lg border border-border bg-white p-4 text-sm">
          Your scope isn&rsquo;t made yet, so this is read from your maps and intake answers only.
        </p>
      )}
      {!all && (
        <p className="text-sm text-muted-foreground">
          Showing what the chosen areas need. Programme-wide items are always listed.
        </p>
      )}
      {!shown.length && <p className="text-sm text-muted-foreground">Nothing in this list.</p>}
      {groups.map((g) => (
        <Panel key={g} title={g} aside={shown.filter((d) => d.group === g).length}>
          <ul className="divide-y divide-border/70">
            {shown
              .filter((d) => d.group === g)
              .map((d) => (
                <Row key={d.id} d={d} />
              ))}
          </ul>
        </Panel>
      ))}
    </div>
  );
}

function Row({ d }: { d: Deliverable }) {
  const s = useSession();
  const made = d.made ? MADE[d.made] : null;
  const set = (patch: { state?: NeedState | undefined; owner?: string }) =>
    setSession((x) => ({ deliverables: choose(x.deliverables, d.id, patch) }));
  const changed = d.state !== d.suggestedState;
  return (
    <li className="grid grid-cols-1 gap-x-4 gap-y-2 py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,13rem)_minmax(0,11rem)_minmax(0,9rem)] md:items-start">
      <div className="min-w-0">
        <p className="text-[14.5px] font-medium">{d.name}</p>
        <p className="text-[13px] text-muted-foreground">
          {changed
            ? `You set this. The rules said ${needLabel[d.suggestedState].toLowerCase()}.`
            : d.why}
        </p>
      </div>
      <label className="min-w-0 text-[12px] text-muted-foreground">
        Owner
        <input
          className="mt-0.5 w-full rounded-md border border-border bg-white px-2 py-1.5 text-[13.5px] text-foreground"
          value={d.ownerName}
          placeholder={d.owner}
          onChange={(e) => set({ owner: e.target.value })}
        />
      </label>
      <div className="min-w-0 text-[13px]">
        <p className="text-[12px] text-muted-foreground">Due: {d.stage}</p>
        {made ? (
          <Link
            to={made.to}
            {...(made.search ? { search: made.search as never } : {})}
            className="mt-0.5 block font-medium text-primary underline underline-offset-2"
          >
            {made.ready(s) ? `Made in ${made.label}` : `Make it in ${made.label}`}
          </Link>
        ) : d.draft ? (
          <Link
            to="/app/build/$slug"
            params={{ slug: d.draft }}
            className="mt-0.5 block text-primary underline underline-offset-2"
          >
            Open in Build
          </Link>
        ) : d.topic ? (
          <Link
            to="/guides/$slug"
            params={{ slug: d.topic }}
            className="mt-0.5 block text-primary underline underline-offset-2"
          >
            Read the guide
          </Link>
        ) : null}
      </div>
      <label className="min-w-0 text-[12px] text-muted-foreground">
        Status
        <select
          className="mt-0.5 w-full rounded-md border border-border bg-white px-2 py-1.5 text-[13.5px] text-foreground"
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
