import { createFileRoute, Link } from "@tanstack/react-router";
import { FileSpreadsheet, Plus } from "lucide-react";

import { NeedsMaps, PageHead, Panel } from "@/components/delivery";
import { Field, Pick } from "@/components/fields";
import { NextPage, StageTabs } from "@/components/StageTabs";
import { SiteShell } from "@/components/SiteShell";
import { Button } from "@/components/ui/button";
import { baselineOf, targetText } from "@/lib/import/benefits";
import {
  addCaseLine,
  caseLines,
  caseSums,
  setCase,
  setCaseLine,
  takeOutLine,
  teamCost,
  yearsOf,
  type CaseLine,
} from "@/lib/import/business-case";
import { fmtAud } from "@/lib/import/scenarios";
import { getSession, useSession } from "@/lib/import/session";

export const Route = createFileRoute("/app/business-case")({
  head: () => ({ meta: [{ title: "Business case · ezrp" }] }),
  component: Page,
});

async function excel() {
  const [{ caseBook }, { downloadXlsx, exportStem }] = await Promise.all([
    import("@/lib/import/books"),
    import("@/lib/xlsx-write"),
  ]);
  const s = getSession();
  const book = caseBook(s);
  if (!book) return;
  const stem = exportStem(s.intake.organisation || "project", "business-case");
  downloadXlsx(`${stem}.xlsx`, book.sheets, book.readme);
}

function Page() {
  const s = useSession();
  return (
    <SiteShell wide>
      <div className="ezrp-stream w-full max-w-none space-y-4 px-4 py-4 md:px-6">
        {s.runs.some((r) => r.status === "done") ? <Case /> : <NeedsMaps />}
      </div>
    </SiteShell>
  );
}

/** "12,500" or "$12,500" as a number, or nothing. */
const amount = (v: string) => {
  const n = Number(v.replace(/[$,\s]/g, ""));
  return v.trim() && Number.isFinite(n) ? Math.max(0, n) : null;
};
const typed = (n: number | null | undefined) => (n == null ? "" : n.toLocaleString("en-AU"));

function Case() {
  const s = useSession();
  const lines = caseLines(s);
  const live = lines.filter((l) => !l.gone);
  const sums = caseSums(s);
  const any = sums.missing.length < live.length;
  const gone = lines.filter((l) => l.gone);
  return (
    <>
      <PageHead
        eyebrow="Plan"
        title="Business case"
        sub="What the programme costs and what it gives back, in Australian dollars. You enter every amount; ezrp only adds them up."
        actions={
          any && (
            <Button size="sm" variant="outline" onClick={() => void excel()}>
              <FileSpreadsheet /> Excel
            </Button>
          )
        }
      />
      <StageTabs on="case" />
      <Panel title={`Over ${yearsOf(s)} years from go-live`}>
        <dl className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          <Sum label="Total cost" value={any ? fmtAud(sums.cost) : "Not entered"} />
          <Sum label="Total benefit" value={any ? fmtAud(sums.benefit) : "Not entered"} />
          <Sum label="Comes off a budget" value={any ? fmtAud(sums.cash) : "Not entered"} />
          <Sum label="Net" value={any ? fmtAud(sums.net) : "Not entered"} />
          <Sum
            label="Pays for itself"
            value={
              !any
                ? "Not entered"
                : sums.payback === null
                  ? `Not within ${yearsOf(s)} years`
                  : `${sums.payback.toFixed(1)} years after go-live`
            }
          />
          <Sum
            label="Net in today's money"
            value={
              sums.npv === null ? "Set a discount rate" : any ? fmtAud(sums.npv) : "Not entered"
            }
          />
        </dl>
        {sums.missing.length > 0 && (
          <p className="mt-4 text-sm text-destructive">
            {sums.missing.length} of {live.length} lines have no amount yet, so these totals leave
            them out. Enter 0 where there is nothing to pay or gain.
          </p>
        )}
        {any && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[34rem] text-right text-[13px]">
              <thead>
                <tr className="text-muted-foreground">
                  <th className="py-1.5 text-left font-medium">Year</th>
                  {sums.years.map((y) => (
                    <th key={y.year} className="px-2 font-medium">
                      {y.year || "Before go-live"}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ["Costs", "cost"],
                    ["Benefits", "benefit"],
                    ["Net so far", "running"],
                  ] as const
                ).map(([l, k]) => (
                  <tr key={k} className="border-t border-border/60">
                    <th className="py-1.5 text-left font-normal">{l}</th>
                    {sums.years.map((y) => (
                      <td key={y.year} className="whitespace-nowrap px-2 tabular-nums">
                        {fmtAud(y[k])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field
            label="Years to count after go-live"
            type="number"
            value={String(yearsOf(s))}
            onSave={(v) => setCase({ years: Math.round(amount(v) ?? 5) || 5 })}
          />
          <Field
            label="Contingency on one-off costs, %"
            value={typed(s.bizCase?.contingency)}
            hint="Agree it with finance"
            onSave={(v) => setCase({ contingency: amount(v) })}
          />
          <Field
            label="Discount rate, %"
            value={typed(s.bizCase?.discount)}
            hint="Ask finance for the rate they use"
            onSave={(v) => setCase({ discount: amount(v) })}
          />
        </div>
        <div className="mt-3">
          <Field
            label="Recommendation"
            rows={2}
            value={s.bizCase?.recommendation ?? ""}
            hint="What you are asking the board to approve, and why now"
            onSave={(v) => setCase({ recommendation: v })}
          />
        </div>
      </Panel>
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        {(["cost", "benefit"] as const).map((side) => (
          <Panel
            key={side}
            title={side === "cost" ? "Costs" : "Benefits"}
            aside={live.filter((l) => l.side === side).length}
          >
            {side === "benefit" && !s.benefits.data && (
              <p className="mb-2 text-sm text-muted-foreground">
                Draft your{" "}
                <Link
                  to="/app/benefit"
                  search={{ view: "plan" }}
                  className="text-primary underline underline-offset-2"
                >
                  benefits register
                </Link>{" "}
                first and each benefit appears here to value.
              </p>
            )}
            <ul className="divide-y divide-border/70">
              {live
                .filter((l) => l.side === side)
                .map((l) => (
                  <Line key={l.id} l={l} team={l.id === "internal" ? teamCost(s) : 0} />
                ))}
            </ul>
            <Button
              size="sm"
              variant="outline"
              className="mt-3 print:hidden"
              onClick={() => addCaseLine(side)}
            >
              <Plus /> Add a {side}
            </Button>
          </Panel>
        ))}
      </div>
      {gone.length > 0 && (
        <details className="text-sm print:hidden">
          <summary className="cursor-pointer text-muted-foreground">
            Taken out ({gone.length})
          </summary>
          <ul className="mt-2 space-y-1.5">
            {gone.map((l) => (
              <li key={l.id}>
                {l.name || "Unnamed line"}{" "}
                <button
                  type="button"
                  className="text-primary underline underline-offset-2"
                  onClick={() => setCaseLine(l, { gone: false })}
                >
                  Put back
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      <NextPage from="case" />
    </>
  );
}

function Sum({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words text-lg font-semibold tracking-[-0.02em]">{value}</dd>
    </div>
  );
}

function Line({ l, team }: { l: CaseLine; team: number }) {
  const s = useSession();
  const set = (patch: Partial<CaseLine>) => setCaseLine(l, patch);
  const b = l.benefit && s.benefits.data?.benefits.find((x) => x.id === l.benefit);
  const track = b ? s.benefitTrack[b.id] : undefined;
  const base = b ? baselineOf(b, track) : null;
  return (
    <li className="space-y-2 py-3">
      {l.id.startsWith("own:") ? (
        <Field label="Name" value={l.name} onSave={(v) => set({ name: v })} />
      ) : (
        <p className="break-words text-[14.5px] font-medium">{l.name}</p>
      )}
      {b && (
        <p className="break-words text-[13px] text-muted-foreground">
          {b.measure}. Today:{" "}
          {base == null
            ? "no baseline yet"
            : `${base}${b.unit === "%" ? "%" : ` ${b.unit}`}`.trim()}
          . Target: {targetText(b, track) || "not set"}.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Field
          label="Once, $"
          value={typed(l.once)}
          hint={l.side === "cost" ? "Before go-live" : "One-off gain"}
          onSave={(v) => set({ once: amount(v) })}
        />
        <Field
          label="Each year, $"
          value={typed(l.yearly)}
          hint="After go-live"
          onSave={(v) => set({ yearly: amount(v) })}
        />
        {l.side === "benefit" && (
          <>
            <Field
              label="From year"
              value={typed(l.from)}
              hint="1"
              onSave={(v) => set({ from: amount(v) })}
            />
            <Field
              label="Count this much, %"
              value={typed(l.sure)}
              hint="100"
              onSave={(v) => set({ sure: amount(v) === null ? null : Math.min(100, amount(v)!) })}
            />
            <Pick
              label="Comes off a budget"
              value={l.cash ? "yes" : "no"}
              options={[
                ["yes", "Yes"],
                ["no", "No, frees up time"],
              ]}
              onSave={(v) => set({ cash: v === "yes" })}
            />
          </>
        )}
        <Field
          label="Where it comes from"
          value={l.source ?? ""}
          hint="Quote, contract or payroll"
          onSave={(v) => set({ source: v })}
        />
      </div>
      {team > 0 && l.once == null && (
        <p className="flex flex-wrap items-baseline gap-2 text-xs text-muted-foreground">
          Known from your plan's team costs: {fmtAud(team)}
          <button
            type="button"
            onClick={() => set({ once: team, source: l.source || "Team costs in the plan" })}
            className="rounded-full border border-border px-2 py-0.5 font-medium text-foreground hover:bg-muted"
          >
            Use this
          </button>
        </p>
      )}
      <button
        type="button"
        className="text-[13px] text-muted-foreground underline underline-offset-2 print:hidden"
        onClick={() => takeOutLine(l)}
      >
        Take out
      </button>
    </li>
  );
}
