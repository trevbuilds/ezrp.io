import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, ChevronDown, Loader2, RotateCcw, X } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { CurrentStateMap } from "@/components/CurrentStateMap";
import { DropZone } from "@/components/DropZone";
import { SiteShell } from "@/components/SiteShell";
import { Button } from "@/components/ui/button";
import {
  allCountries,
  allIndustries,
  allOrgTypes,
  allSizes,
  dialUpFor,
  type Industry,
} from "@/content/context";
import { jurisdictions } from "@/content/jurisdictions";
import { guessFromNotes, VENDORS } from "@/lib/import/guesses";
import { counts } from "@/lib/import/process-map";
import {
  onFinding,
  resetOutline,
  retryMap,
  startMaps,
  startOutline,
  type Finding,
} from "@/lib/import/run";
import {
  pickedSheets,
  resetSession,
  setSession,
  sheetKey,
  useSession,
  type Intake,
  type MapRun,
  type Session,
} from "@/lib/import/session";
import { makeCellLookup, sheetsToText } from "@/lib/import/workbook";

export const Route = createFileRoute("/map")({
  head: () => ({
    meta: [
      { title: "Map your current state — EZRP" },
      {
        name: "description",
        content:
          "Drop your workshop notes and get current-state swimlane maps back, with pain points, gaps and every step traced to the row it came from.",
      },
      { property: "og:title", content: "Map your current state — EZRP" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MapPage,
});

function MapPage() {
  const s = useSession();
  return (
    <SiteShell>
      <div className="mx-auto max-w-6xl px-5 py-10">
        <Steps at={s.runs.length ? 2 : s.workbooks.length ? 1 : 0} />
        {!s.workbooks.length ? <Empty /> : s.runs.length ? <Results s={s} /> : <Questions s={s} />}
      </div>
    </SiteShell>
  );
}

function Steps({ at }: { at: number }) {
  const labels = ["Drop your notes", "A few questions", "Your maps"];
  return (
    <ol className="mb-8 flex flex-wrap items-center gap-2 text-sm print:hidden">
      {labels.map((l, i) => (
        <li key={l} className="flex items-center gap-2">
          <span
            className={`inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold ${
              i < at
                ? "bg-primary text-primary-foreground"
                : i === at
                  ? "border-2 border-primary text-primary"
                  : "border border-border text-muted-foreground"
            }`}
          >
            {i < at ? <Check className="size-3.5" /> : i + 1}
          </span>
          <span className={i === at ? "font-medium" : "text-muted-foreground"}>{l}</span>
          {i < labels.length - 1 && <span className="mx-1 text-border">—</span>}
        </li>
      ))}
    </ol>
  );
}

function Empty() {
  return (
    <div className="max-w-3xl">
      <p className="label-xs">Map · current state</p>
      <h1 className="mt-2 font-display text-4xl font-bold">
        Start with the notes you already have.
      </h1>
      <p className="mt-3 text-muted-foreground">
        Drop in workshop notes or interview write-ups and we&rsquo;ll draw how the work happens
        today, lane by lane, with the pain points and the gaps.
      </p>
      <div className="mt-6">
        <DropZone />
      </div>
      <Privacy />
    </div>
  );
}

function Privacy() {
  return (
    <p className="mt-4 text-xs text-muted-foreground">
      Your files are read in your browser. Only their text is sent to our AI model to draw the maps,
      and nothing is stored once you close this tab.
    </p>
  );
}

// ---------------------------------------------------------------- questions

const ROLES = [
  "Finance lead",
  "Operations lead",
  "Programme or project lead",
  "IT or systems",
  "Consultant",
  "Something else",
];
const GOLIVE = ["Within 6 months", "6 to 12 months", "12 to 24 months", "Not set yet"];

function Questions({ s }: { s: Session }) {
  const intake = s.intake;
  const set = (patch: Partial<Intake>) =>
    setSession((cur) => ({ intake: { ...cur.intake, ...patch } }));
  const setMore = (k: string, v: string) =>
    setSession((cur) => ({ intake: { ...cur.intake, more: { ...cur.intake.more, [k]: v } } }));
  const guesses = useMemo(() => guessFromNotes(s.workbooks), [s.workbooks]);
  const { rows, truncated } = useMemo(
    () => sheetsToText(pickedSheets(s)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.workbooks, s.excluded],
  );

  // Offer the guesses once, without overriding anything already chosen.
  useEffect(() => {
    if (!intake.industry && guesses.industry) set({ industry: guesses.industry.value });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guesses]);

  const outline = s.outline;
  const ready = s.outlineStatus === "done" && s.chosen.length > 0;

  const go = () => {
    void startMaps();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold">A few questions while we read.</h1>
          <p className="mt-2 text-muted-foreground">
            They sharpen the maps. Everything is optional, and you can skip straight to drawing.
          </p>
        </div>

        <Card title="Who you are">
          <Field label="Your role">
            <Chips options={ROLES} value={intake.role} onChange={(role) => set({ role })} />
          </Field>
          <Field label="Organisation">
            <input
              value={intake.organisation}
              onChange={(e) => set({ organisation: e.target.value })}
              placeholder="For the map headers, for example Northbank Water"
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
          </Field>
          <div className="grid gap-4 md:grid-cols-2">
            <Field
              label="Industry"
              hint={
                guesses.industry && intake.industry === guesses.industry.value
                  ? `Our guess: ${guesses.industry.why}`
                  : undefined
              }
            >
              <select
                value={intake.industry}
                onChange={(e) => set({ industry: e.target.value })}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              >
                <option value="">Choose…</option>
                {allIndustries.map((i) => (
                  <option key={i}>{i}</option>
                ))}
              </select>
            </Field>
            <Field label="People in the organisation">
              <Chips options={allSizes} value={intake.size} onChange={(size) => set({ size })} />
            </Field>
          </div>
        </Card>

        <Card title="Where you're heading">
          <Field
            label="ERP vendor"
            hint={
              guesses.vendor
                ? `Your notes mention it: ${guesses.vendor.why}`
                : "If you've chosen one, we'll look for its common gotchas later."
            }
          >
            <Chips
              options={[...VENDORS, "Another vendor", "Not chosen yet"]}
              value={intake.vendor}
              onChange={(vendor) => set({ vendor })}
              suggested={guesses.vendor?.value}
            />
          </Field>
          <Field label="Planned go-live">
            <Chips options={GOLIVE} value={intake.golive} onChange={(golive) => set({ golive })} />
          </Field>
        </Card>

        <Card title="Which processes to map">
          <Processes s={s} />
        </Card>

        <MoreQuestions intake={intake} setMore={setMore} />

        <div className="flex flex-wrap items-center gap-4">
          <Button size="lg" onClick={go} disabled={!ready}>
            {s.outlineStatus === "reading" ? (
              <>
                <Loader2 className="animate-spin" /> Still reading your notes…
              </>
            ) : (
              <>
                Draw {s.chosen.length === 1 ? "my map" : `${s.chosen.length || ""} maps`}{" "}
                <ArrowRight />
              </>
            )}
          </Button>
          {ready && (
            <button
              type="button"
              onClick={go}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Skip the questions
            </button>
          )}
        </div>
      </div>

      <aside className="space-y-4">
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="label-xs">Your files</p>
          <ul className="mt-3 space-y-3 text-sm">
            {s.workbooks.map((wb) => (
              <li key={wb.fileName}>
                <p className="truncate font-medium" title={wb.fileName}>
                  {wb.fileName}
                </p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {wb.sheets
                    .filter((sh) => sh.rows.length)
                    .map((sh) => {
                      const key = sheetKey(wb.fileName, sh.name);
                      const off = s.excluded.includes(key);
                      return (
                        <button
                          type="button"
                          key={key}
                          onClick={() => {
                            setSession((cur) => ({
                              excluded: off
                                ? cur.excluded.filter((k) => k !== key)
                                : [...cur.excluded, key],
                            }));
                            resetOutline();
                            void startOutline();
                          }}
                          className={`rounded border px-2 py-0.5 text-xs ${
                            off
                              ? "border-border text-muted-foreground line-through"
                              : "border-primary/50 text-foreground"
                          }`}
                          title={
                            off ? "Left out. Click to include." : "Included. Click to leave out."
                          }
                        >
                          {sh.name} · {sh.rows.length} rows
                        </button>
                      );
                    })}
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">
            {rows.toLocaleString("en-AU")} rows with text.
            {truncated &&
              " That's more than we can read in one go, so the last rows are left out. Leave out a sheet you don't need."}
          </p>
          <div className="mt-3">
            <DropZone compact append />
          </div>
          <button
            type="button"
            onClick={() => {
              resetSession();
              resetOutline();
            }}
            className="mt-3 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-3" /> Start again with different files
          </button>
        </div>
        <Privacy />
      </aside>
    </div>
  );
}

function Processes({ s }: { s: Session }) {
  const procs = s.outline?.processes ?? [];
  const toggle = (id: string) =>
    setSession((cur) => ({
      chosen: cur.chosen.includes(id) ? cur.chosen.filter((c) => c !== id) : [...cur.chosen, id],
    }));

  if (s.outlineStatus === "error") {
    return (
      <div className="text-sm">
        <p className="text-destructive">{s.outlineError}</p>
        <Button
          size="sm"
          variant="outline"
          className="mt-2"
          onClick={() => {
            resetOutline();
            void startOutline();
          }}
        >
          Try again
        </Button>
      </div>
    );
  }
  return (
    <div>
      {s.outlineStatus === "reading" && (
        <p className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Reading your notes for the processes they
          cover…
        </p>
      )}
      {s.outlineStatus === "done" && !procs.length && (
        <p className="text-sm text-muted-foreground">
          We couldn&rsquo;t find a process in these notes. Try a file with more detail about how the
          work is done.
        </p>
      )}
      <div className="grid gap-2 md:grid-cols-2">
        {procs.map((p) =>
          p?.name ? (
            <button
              type="button"
              key={p.id}
              onClick={() => toggle(p.id)}
              className={`rounded-lg border p-3 text-left text-sm transition ${
                s.chosen.includes(p.id)
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              }`}
            >
              <span className="flex items-start justify-between gap-2">
                <span className="font-medium">{p.name}</span>
                {s.chosen.includes(p.id) && <Check className="size-4 shrink-0 text-primary" />}
              </span>
              {p.valueStream && (
                <span className="block text-xs text-muted-foreground">{p.valueStream}</span>
              )}
              {p.covers && (
                <span className="mt-1 block text-xs text-muted-foreground">{p.covers}</span>
              )}
              {p.enough === false && (
                <span className="mt-1 inline-block rounded bg-muted px-1.5 py-0.5 text-[0.6875rem] text-muted-foreground">
                  Thin: only mentioned in passing
                </span>
              )}
            </button>
          ) : null,
        )}
      </div>
    </div>
  );
}

function MoreQuestions({
  intake,
  setMore,
}: {
  intake: Intake;
  setMore: (k: string, v: string) => void;
}) {
  const m = intake.more;
  const answered = Object.values(m).filter((v) => v.trim()).length;
  const integrations = intake.industry
    ? (dialUpFor(intake.industry as Industry)?.integrations ?? [])
    : [];
  const states = (m["States and territories"] ?? "").split(", ").filter(Boolean);
  const chosenIntegrations = (m["Integrations in play"] ?? "").split(", ").filter(Boolean);
  const toggleList = (key: string, list: string[], v: string) =>
    setMore(key, (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]).join(", "));

  return (
    <details className="group rounded-xl border border-border bg-surface">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5">
        <span>
          <span className="font-semibold">Answer more questions</span>
          <span className="ml-2 text-sm text-muted-foreground">Optional · {answered} answered</span>
          <span className="block text-sm text-muted-foreground">
            The more we know, the sharper the scope and plan that follow.
          </span>
        </span>
        <ChevronDown className="size-4 transition group-open:rotate-180" />
      </summary>
      <div className="space-y-5 border-t border-border p-5">
        <Field label="Type of organisation" hint="Shapes governance and approvals in the plan.">
          <Chips
            options={allOrgTypes}
            value={m["Organisation type"] ?? ""}
            onChange={(v) => setMore("Organisation type", v)}
          />
        </Field>
        <Field
          label="Where you operate"
          hint="Feeds local obligations: payroll tax, long service leave, reporting."
        >
          <Chips
            options={allCountries}
            value={m["Country"] ?? ""}
            onChange={(v) => setMore("Country", v)}
          />
          {m["Country"] === "Australia" && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {jurisdictions.map((j) => (
                <button
                  type="button"
                  key={j.code}
                  onClick={() => toggleList("States and territories", states, j.code)}
                  className={chip(states.includes(j.code))}
                  title={j.name}
                >
                  {j.code}
                </button>
              ))}
            </div>
          )}
        </Field>
        {integrations.length > 0 && (
          <Field
            label="Integrations in play"
            hint={`Common in ${intake.industry}. Feeds the integration list in your scope.`}
          >
            <div className="flex flex-wrap gap-1.5">
              {integrations.map((i) => (
                <button
                  type="button"
                  key={i}
                  onClick={() => toggleList("Integrations in play", chosenIntegrations, i)}
                  className={chip(chosenIntegrations.includes(i))}
                >
                  {i}
                </button>
              ))}
            </div>
          </Field>
        )}
        <Field label="Systems you're replacing" hint="Feeds the data migration and cutover steps.">
          <input
            value={m["Systems being replaced"] ?? ""}
            onChange={(e) => setMore("Systems being replaced", e.target.value)}
            placeholder="For example Finance One, an Access database, spreadsheets"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          />
        </Field>
        <Field label="Why now?" hint="Feeds the benefits and the case for change.">
          <input
            value={m["Why now"] ?? ""}
            onChange={(e) => setMore("Why now", e.target.value)}
            placeholder="For example end of support, audit findings, growth"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          />
        </Field>
        <Field label="Anything else we should know?">
          <textarea
            value={m["Other context"] ?? ""}
            onChange={(e) => setMore("Other context", e.target.value)}
            rows={3}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          />
        </Field>
      </div>
    </details>
  );
}

const chip = (on: boolean) =>
  `rounded-full border px-3 py-1 text-sm transition ${
    on
      ? "border-primary bg-primary text-primary-foreground"
      : "border-border hover:border-primary/60"
  }`;

function Chips({
  options,
  value,
  onChange,
  suggested,
}: {
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  suggested?: string | undefined;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          type="button"
          key={o}
          onClick={() => onChange(value === o ? "" : o)}
          className={chip(value === o)}
        >
          {o}
          {suggested === o && value !== o && (
            <span className="ml-1 text-xs text-primary">· in your notes</span>
          )}
        </button>
      ))}
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-xl border border-border bg-surface p-5">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      {children}
      {hint && <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

// ---------------------------------------------------------------- results

const QUIRKS = [
  "Reading between the rows…",
  "Working out who actually touches the invoice…",
  "Following the email chains…",
  "Looking for the step everyone forgot to mention…",
  "Untangling which spreadsheet is the real one…",
  "Counting the hand-offs…",
  "Checking each step against the cell it came from…",
];

function Results({ s }: { s: Session }) {
  const [view, setView] = useState<string | null>(null);
  const [feed, setFeed] = useState<Finding[]>([]);
  const [quirk, setQuirk] = useState(0);
  const running = s.runs.some((r) => r.status === "queued" || r.status === "drawing");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const picked = useMemo(() => pickedSheets(s), [s.workbooks, s.excluded]);
  const lookup = useMemo(() => makeCellLookup(picked), [picked]);
  const { rows } = useMemo(() => sheetsToText(picked), [picked]);

  useEffect(() => {
    const off = onFinding((f) => setFeed((cur) => [f, ...cur].slice(0, 60)));
    return () => void off();
  }, []);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setQuirk((q) => (q + 1) % QUIRKS.length), 2600);
    return () => clearInterval(t);
  }, [running]);

  // While drawing, follow the map being drawn unless the person picked one.
  const live = s.runs.find((r) => r.status === "drawing");
  const shown = s.runs.find((r) => r.id === view) ?? (running ? (live ?? s.runs[0]) : null);
  const done = s.runs.filter((r) => r.status === "done").length;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <h1 className="font-display text-3xl font-bold">
            {running ? "Drawing your maps" : "Your current-state maps"}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {running
              ? `${done} of ${s.runs.length} done. They draw in as we read, so you can start looking now.`
              : `${done} map${done === 1 ? "" : "s"} from ${s.workbooks.length} file${s.workbooks.length === 1 ? "" : "s"}. Click a step to see the note it came from.`}
          </p>
        </div>
        {!running && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setSession({ runs: [] })}>
              Map more processes
            </Button>
            <Button asChild>
              <Link to="/scope">
                Next: scope it <ArrowRight />
              </Link>
            </Button>
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
        {s.runs.map((r) => (
          <RunCard key={r.id} run={r} active={shown?.id === r.id} onClick={() => setView(r.id)} />
        ))}
      </div>

      {running && (
        <div className="mt-4 rounded-xl border border-border bg-surface p-4 print:hidden">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Loader2 className="size-4 animate-spin text-primary" /> {QUIRKS[quirk]}
          </p>
          <ul className="mt-3 max-h-40 space-y-1 overflow-y-auto text-xs">
            {feed.slice(0, 14).map((f) => (
              <li key={`${f.at}-${f.text}`} className="flex gap-2">
                <span
                  className={`mt-1.5 inline-block size-1.5 shrink-0 rounded-full ${
                    f.kind === "pain"
                      ? "bg-[#ff6464]"
                      : f.kind === "gap"
                        ? "bg-[#fe9f4d]"
                        : f.kind === "lane"
                          ? "bg-[#659df2]"
                          : f.kind === "error"
                            ? "bg-destructive"
                            : f.kind === "done"
                              ? "bg-[#2dc75c]"
                              : "bg-muted-foreground"
                  }`}
                />
                <span className="text-muted-foreground">
                  <span className="text-foreground">{f.run}:</span> {f.text}
                </span>
              </li>
            ))}
            {!feed.length && <li className="text-muted-foreground">Starting…</li>}
          </ul>
        </div>
      )}

      {shown ? (
        <div className="mt-6">
          {!running && (
            <button
              type="button"
              onClick={() => setView(null)}
              className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground print:hidden"
            >
              <X className="size-3.5" /> Close map
            </button>
          )}
          {shown.status === "error" ? (
            <div className="rounded-xl border border-destructive/40 p-5 text-sm">
              <p className="text-destructive">{shown.error}</p>
              <Button
                size="sm"
                variant="outline"
                className="mt-3"
                onClick={() => retryMap(shown.id)}
              >
                Try this one again
              </Button>
            </div>
          ) : (
            <CurrentStateMap
              map={shown.map}
              organisation={s.intake.organisation}
              files={s.workbooks.map((w) => w.fileName)}
              rows={rows}
              preparedAt={s.startedAt ?? new Date().toISOString()}
              lookup={lookup}
              live={shown.status !== "done"}
            />
          )}
        </div>
      ) : (
        !running && (
          <p className="mt-6 text-sm text-muted-foreground print:hidden">
            Pick a map above to open it.
          </p>
        )
      )}
    </div>
  );
}

function RunCard({ run, active, onClick }: { run: MapRun; active: boolean; onClick: () => void }) {
  const c = counts(run.map);
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border p-4 text-left transition ${active ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="text-sm font-semibold">{run.name}</span>
        {run.status === "drawing" && (
          <Loader2 className="size-4 shrink-0 animate-spin text-primary" />
        )}
        {run.status === "done" && <Check className="size-4 shrink-0 text-[#2dc75c]" />}
      </span>
      <span className="mt-2 block text-xs text-muted-foreground">
        {run.status === "queued"
          ? "Waiting its turn"
          : run.status === "error"
            ? "Didn't finish"
            : `${c.steps} steps · ${c.pains} pain points · ${c.gaps} gaps · ${c.roles} lanes`}
      </span>
    </button>
  );
}
