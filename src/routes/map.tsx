import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { openProject } from "@/lib/saved-projects";
import { doSteer, mapNames, readSteer, type Steer } from "@/lib/import/steer";
import { ArrowRight, Check, ChevronDown, Loader2, RotateCcw, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { CurrentStateMap } from "@/components/CurrentStateMap";
import { Activity, StepsMark } from "@/components/Activity";
import { DropZone } from "@/components/DropZone";
import { ProcessOverview, sharedRoles } from "@/components/ProcessOverview";
import { SignInButton } from "@/components/SignInButton";
import { SiteShell } from "@/components/SiteShell";
import { useAuth } from "@/lib/auth";
import { Versions } from "@/components/Versions";
import { Swimlane } from "@/components/Swimlane";
import { Button } from "@/components/ui/button";
import { StopButton } from "@/components/AiWorking";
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
import { GOLIVE, ROLES } from "@/lib/import/intake-options";
import {
  asQuestions,
  counts,
  drawable,
  type Company,
  type ErpFit,
} from "@/lib/import/process-map";
import {
  lookupOrg,
  onFinding,
  resetOutline,
  mapInputsNow,
  redrawMaps,
  restoreMap,
  retryMap,
  SIGNED_OUT_MAPS,
  startMaps,
  startOutline,
  stopMaps,
  type Finding,
  type OrgGuess,
} from "@/lib/import/run";
import {
  getSession,
  pickedSheets,
  resetSession,
  setSession,
  sheetKey,
  useSession,
  type Intake,
  type MapRun,
  type Session,
} from "@/lib/import/session";
import { describeSheet, makeCellLookup, sheetsToText, type Workbook } from "@/lib/import/workbook";

type MapSearch = { map?: string | undefined; step?: string | undefined };

export const Route = createFileRoute("/map")({
  validateSearch: (search: Record<string, unknown>): MapSearch => {
    const map = typeof search["map"] === "string" && search["map"] ? search["map"] : undefined;
    const step =
      typeof search["step"] === "string" && search["step"] ? search["step"].trim() : undefined;
    return { ...(map ? { map } : {}), ...(step ? { step } : {}) };
  },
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
      {
        property: "og:description",
        content:
          "Drop your workshop notes and get current-state swimlane maps back, with pain points, gaps and every step traced to the row it came from.",
      },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MapPage,
});

function MapPage() {
  const s = useSession();
  // Wide once notes are in: outline, gaps and maps all use the same real estate.
  const wide = s.runs.length > 0 || s.workbooks.length > 0;
  return (
    <SiteShell wide={wide}>
      <div className={wide ? "w-full max-w-none px-4 py-4 md:px-6" : "mx-auto max-w-6xl px-5 py-10"}>
        {!s.runs.length && <Steps at={s.workbooks.length ? 1 : 0} />}
        {s.runs.length ? <Results s={s} /> : !s.workbooks.length ? <Empty /> : <Questions s={s} />}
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
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.028em]">
        Start with the notes you already have.
      </h1>
      <p className="mt-4 max-w-2xl text-muted-foreground leading-relaxed">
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
      and nothing is stored once you close this tab. Signed in, your maps, scope and plan are saved
      to your account; your original files never are.
    </p>
  );
}

// ---------------------------------------------------------------- questions

/** Which intake answers came from looking up the organisation, so we can say so. */
type Auto = Partial<Record<"industry" | "size" | "orgType" | "country" | "states", string>>;

function Questions({ s }: { s: Session }) {
  const intake = s.intake;
  const set = (patch: Partial<Intake>) =>
    setSession((cur) => ({ intake: { ...cur.intake, ...patch } }));
  const setMore = (k: string, v: string) =>
    setSession((cur) => ({ intake: { ...cur.intake, more: { ...cur.intake.more, [k]: v } } }));
  const guesses = useMemo(() => guessFromNotes(s.workbooks), [s.workbooks]);
  const [auto, setAuto] = useState<Auto>({});
  const [org, setOrg] = useState<{ status: "idle" | "looking" | "done"; guess?: OrgGuess }>({
    status: "idle",
  });

  // Offer the guesses once, without overriding anything already chosen.
  useEffect(() => {
    if (!intake.industry && guesses.industry) set({ industry: guesses.industry.value });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guesses]);

  // Typing the organisation fills in the rest: industry, size, type and where
  // it operates. Only empty answers, or ones we filled before, are replaced.
  useEffect(() => {
    const name = intake.organisation.trim();
    if (name.length < 3) {
      setOrg({ status: "idle" });
      return;
    }
    let stale = false;
    const t = setTimeout(() => {
      setOrg({ status: "looking" });
      lookupOrg(name)
        .catch((): OrgGuess => ({ known: false }))
        .then((g) => {
          if (stale) return;
          setOrg({ status: "done", guess: g });
          if (!g.known) return;
          const cur = getSession().intake;
          const more = { ...cur.more };
          const patch: Partial<Intake> = {};
          const next: Auto = { ...auto };
          const take = (k: keyof Auto, now: string, value: string | undefined, also?: string) => {
            if (!value) return false;
            if (now && now !== auto[k] && now !== also) return false;
            next[k] = value;
            return true;
          };
          if (take("industry", cur.industry, g.industry, guesses.industry?.value))
            patch.industry = g.industry!;
          if (take("size", cur.size, g.size)) patch.size = g.size!;
          if (take("orgType", more["Organisation type"] ?? "", g.orgType))
            more["Organisation type"] = g.orgType!;
          if (take("country", more["Country"] ?? "", g.country)) more["Country"] = g.country!;
          const states = (g.states ?? []).join(", ");
          if (take("states", more["States and territories"] ?? "", states))
            more["States and territories"] = states;
          setAuto(next);
          setSession((c) => ({ intake: { ...c.intake, ...patch, more } }));
        });
    }, 800);
    return () => {
      stale = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intake.organisation]);

  const fromOrg = (k: keyof Auto, value: string) =>
    auto[k] && auto[k] === value ? "from the organisation name" : undefined;
  // Details the files themselves state, filled in when the outline lands.
  const company = s.outline?.company;
  const fromFiles = (k: keyof Company, value: string) =>
    company && value && company[k] === value
      ? `from your files${company.evidence ? ` (${company.evidence})` : ""}`
      : undefined;

  const ready = s.outlineStatus === "done" && s.chosen.length > 0;
  const signedIn = useAuth().status === "signed-in";
  const capped = !signedIn && s.chosen.length > SIGNED_OUT_MAPS;
  const fit = s.outline?.fit;
  const offTopic = fit?.erp === "no" && !s.fitOk;
  const go = () => {
    if (offTopic) return;
    void startMaps();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div>
      {fit && fit.erp !== "yes" && <FitWarning fit={fit} ok={!!s.fitOk} />}
      <h1 className="font-display text-3xl font-semibold tracking-[-0.028em] md:text-4xl">
        A few questions while we read your files
      </h1>
      <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">
        We guess what we can and fill it in. Fix anything that is wrong. Reading carries on while
        you answer, and you can skip straight to the maps.
      </p>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <ReadingPanel s={s} />

        <div className="space-y-4">
          <Card n={1} time="About 20 seconds" title="Who you are">
            <Field label="Your role" why={fromFiles("role", intake.role)}>
              <Chips options={ROLES} value={intake.role} onChange={(role) => set({ role })} />
            </Field>
            <Field label="Organisation" why={fromFiles("organisation", intake.organisation)}>
              <input
                value={intake.organisation}
                onChange={(e) => set({ organisation: e.target.value })}
                placeholder="For example Northbank Water"
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              />
              <OrgStatus org={org} name={intake.organisation} />
            </Field>
            <div className="grid gap-4 md:grid-cols-2">
              <Field
                label="Industry"
                why={
                  fromFiles("industry", intake.industry) ??
                  fromOrg("industry", intake.industry) ??
                  (guesses.industry && intake.industry === guesses.industry.value
                    ? guesses.industry.why
                    : undefined)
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
              <Field
                label="People in the organisation"
                why={fromFiles("size", intake.size) ?? fromOrg("size", intake.size)}
              >
                <Chips options={allSizes} value={intake.size} onChange={(size) => set({ size })} />
              </Field>
            </div>
          </Card>

          <Card n={2} time="About 10 seconds" title="Where you're heading">
            <Field
              label="Have you chosen a system?"
              why={
                fromFiles("vendor", intake.vendor) ??
                (guesses.vendor ? `${guesses.vendor.why} in your notes` : undefined)
              }
              hint="Naming a system lets us flag its known gotchas for your processes. If you haven't chosen, everything stays vendor-neutral."
            >
              <Chips
                options={[...VENDORS, "Another system", "Not chosen yet"]}
                value={intake.vendor}
                onChange={(vendor) => set({ vendor })}
                suggested={guesses.vendor?.value}
              />
            </Field>
            <Field label="When do you want to be live?" why={fromFiles("golive", intake.golive)}>
              <Chips
                options={GOLIVE}
                value={intake.golive}
                onChange={(golive) => set({ golive })}
              />
            </Field>
          </Card>

          <MoreQuestions intake={intake} setMore={setMore} auto={auto} />

          <Card n={3} time="About 10 seconds" title="Which processes to map">
            <Processes s={s} />
          </Card>

          <div className="flex flex-wrap items-center gap-4">
            <Button size="lg" onClick={go} disabled={!ready || offTopic}>
              {s.outlineStatus === "reading" ? (
                <>
                  <Loader2 className="animate-spin" /> Still reading your notes…
                </>
              ) : (
                <>
                  Draw{" "}
                  {capped
                    ? SIGNED_OUT_MAPS === 1
                      ? "my first map"
                      : `${SIGNED_OUT_MAPS} maps`
                    : s.chosen.length === 1
                      ? "my map"
                      : `${s.chosen.length || ""} maps`}{" "}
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
          {capped && ready && (
            <p className="text-sm text-muted-foreground">
              Free without an account: one map, so you can see how it works. We&rsquo;ll start with
              the first.{" "}
              <SignInButton className="h-auto p-0 align-baseline text-sm font-semibold text-primary underline underline-offset-2 hover:bg-transparent">
                Sign in (free)
              </SignInButton>{" "}
              to draw all {s.chosen.length}.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * A fair warning when the files don't look like ERP work: say what the tool is
 * for, and let the person carry on anyway.
 */
function FitWarning({ fit, ok }: { fit: ErpFit; ok: boolean }) {
  const hard = fit.erp === "no";
  return (
    <div
      role={hard && !ok ? "alert" : undefined}
      className={`mb-6 rounded-xl border px-5 py-4 ${
        hard && !ok ? "border-[#e0a23a] bg-[#fff7e6]" : "border-border bg-white"
      }`}
    >
      <p className="font-semibold">
        {hard
          ? `These files don't look like ERP work${fit.about ? `: they seem to be about ${fit.about.replace(/\.$/, "")}` : ""}.`
          : `Only part of these files looks like ERP work${fit.about ? ` (mainly ${fit.about.replace(/\.$/, "")})` : ""}.`}
      </p>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
        {fit.why ? `${fit.why} ` : ""}This tool is built for enterprise change: finance,
        procurement, HCM, payroll, assets, projects and the systems around them. It maps those
        processes and scopes, plans and tracks the move. Other kinds of work can still be mapped,
        but the scope, gotchas and plan assume that kind of programme, so expect them to fit less
        well.
      </p>
      {hard && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {ok ? (
            <span className="text-sm text-muted-foreground">You chose to carry on.</span>
          ) : (
            <>
              <Button size="sm" onClick={() => setSession({ fitOk: true })}>
                Proceed anyway
              </Button>
              <Button size="sm" variant="outline" asChild>
                <Link to="/">Use different files</Link>
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function OrgStatus({
  org,
  name,
}: {
  org: { status: "idle" | "looking" | "done"; guess?: OrgGuess };
  name: string;
}) {
  if (org.status === "looking")
    return (
      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Loader2 className="size-3 animate-spin" /> Looking up {name.trim()} to fill in the rest…
      </p>
    );
  if (org.status === "done" && org.guess?.known)
    return (
      <p className="mt-1.5 text-xs text-muted-foreground">
        <span className="text-primary">✻</span> {org.guess.why || "We know this one."} We&rsquo;ve
        filled in what we could. Fix anything that&rsquo;s wrong.
      </p>
    );
  if (org.status === "done")
    return (
      <p className="mt-1.5 text-xs text-muted-foreground">
        We don&rsquo;t know this one well enough to guess, so fill in the rest below.
      </p>
    );
  return null;
}

const BADGE: Record<string, string> = {
  XLSX: "bg-[#1f7a45]",
  XLSM: "bg-[#1f7a45]",
  CSV: "bg-[#3d6db5]",
  TSV: "bg-[#3d6db5]",
  TXT: "bg-[#5b6478]",
  MD: "bg-[#5b6478]",
  DOCX: "bg-[#24427f]",
  PDF: "bg-[#b3261e]",
  PPTX: "bg-[#c2491d]",
  VTT: "bg-[#6b4fa0]",
  SRT: "bg-[#6b4fa0]",
  VSDX: "bg-[#3955a3]",
  DRAWIO: "bg-[#d9771f]",
  BPMN: "bg-[#2f6f6f]",
  XML: "bg-[#2f6f6f]",
  PNG: "bg-[#2a7f7f]",
  JPG: "bg-[#2a7f7f]",
  JPEG: "bg-[#2a7f7f]",
};

const KIND_WORD: Record<Workbook["kind"], string> = {
  xlsx: "",
  csv: "",
  docx: "document",
  text: "document",
  pptx: "deck",
  pdf: "read",
  image: "read",
  transcript: "transcript",
  diagram: "process map",
};

/** What we're reading, front and centre: the files, their sheets, and the processes as they turn up. */
function ReadingPanel({ s }: { s: Session }) {
  const { rows, truncated } = useMemo(
    () => sheetsToText(pickedSheets(s)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.workbooks, s.excluded],
  );
  const [since, setSince] = useState(() => Date.now());
  const [, tick] = useState(0);
  useEffect(() => {
    if (s.outlineStatus !== "reading") return;
    setSince(Date.now());
    const t = setInterval(() => tick((n) => n + 1), 400);
    return () => clearInterval(t);
  }, [s.outlineStatus]);
  const found = (s.outline?.processes ?? []).filter((p) => p?.name);
  const reading = s.outlineStatus === "reading";
  // An honest-looking estimate: most outlines take 15 to 25 seconds.
  const pct =
    s.outlineStatus === "done"
      ? 100
      : reading
        ? Math.min(94, Math.round(100 * (1 - Math.exp(-(Date.now() - since) / 9000))))
        : 0;

  return (
    <aside className="rounded-xl border border-border bg-surface p-5 lg:sticky lg:top-6">
      <p className="label-xs">Your files</p>
      <ul className="mt-3 divide-y divide-border">
        {s.workbooks.map((wb) => {
          const ext = (wb.fileName.split(".").pop() ?? "").toUpperCase();
          const sheets = wb.sheets.filter((sh) => sh.rows.length);
          const n = sheets.reduce((a, sh) => a + sh.rows.length, 0);
          return (
            <li key={wb.fileName} className="flex gap-3 py-3 first:pt-0">
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-md text-[0.625rem] font-bold text-white ${
                  BADGE[ext] ?? "bg-[#5b6478]"
                }`}
              >
                {ext || "FILE"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium" title={wb.fileName}>
                  {wb.fileName}
                </p>
                <p className="text-xs text-[#1f7a45]">
                  ✓ {wb.kind === "pdf" || wb.kind === "image" ? "Read" : "Opened"} ·{" "}
                  {wb.kind === "xlsx" || wb.kind === "csv"
                    ? `${sheets.length === 1 ? "1 sheet" : `${sheets.length} sheets`}, ${n.toLocaleString("en-AU")} rows`
                    : [KIND_WORD[wb.kind], ...sheets.map((sh) => describeSheet(sh))]
                        .filter((x) => x && x !== "read")
                        .join(", ")}
                </p>
                {wb.notes?.map((note) => (
                  <p key={note} className="mt-0.5 text-xs text-muted-foreground">
                    {note}
                  </p>
                ))}
                {sheets.length > 1 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {sheets.map((sh) => {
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
                          className={`rounded border px-1.5 py-0.5 text-[0.6875rem] ${
                            off
                              ? "border-border text-muted-foreground line-through"
                              : "border-primary/50 text-foreground"
                          }`}
                          title={
                            off ? "Left out. Click to include." : "Included. Click to leave out."
                          }
                        >
                          {sh.name} · {describeSheet(sh)}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-2 border-t border-border pt-4">
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5 font-medium">
            {reading && <StepsMark className="size-3.5" />}
            {s.outlineStatus === "done"
              ? `Read · ${found.length === 1 ? "1 process" : `${found.length} processes`} found`
              : s.outlineStatus === "error"
                ? "Reading stopped"
                : "Reading your notes"}
          </span>
          {reading && <span className="tabular-nums text-muted-foreground">{pct}%</span>}
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              s.outlineStatus === "done" ? "bg-[#2dc75c]" : "bg-primary"
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {rows.toLocaleString("en-AU")} lines with text.
          {truncated &&
            " That's more than we can read in one go, so each file keeps a fair share and the rest is left out. Leave out anything you don't need."}
        </p>
        {(reading || found.length > 0) && (
          <ul className="mt-3 space-y-1.5 text-sm">
            {found.map((p, i) => (
              <li key={p.id ?? i} className="ezrp-fade flex items-start gap-2">
                <span
                  className={`mt-1.5 inline-block size-1.5 shrink-0 rounded-full ${
                    p.enough === false ? "bg-muted-foreground/50" : "bg-[#2dc75c]"
                  }`}
                />
                <span className="min-w-0">
                  {p.name}
                  {p.evidence && (
                    <span className="block truncate text-xs text-muted-foreground">
                      {p.evidence}
                    </span>
                  )}
                </span>
              </li>
            ))}
            {reading && (
              <li className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="inline-block size-1.5 animate-pulse rounded-full bg-primary" />
                {found.length ? "Looking for more…" : "Finding the processes in your notes…"}
              </li>
            )}
          </ul>
        )}
      </div>

      <div className="mt-4">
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
      <Privacy />
    </aside>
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
        <Activity className="mb-3" text="Reading your notes for the processes they cover" />
      )}
      {s.outlineStatus === "done" && !procs.length && (
        <p className="text-sm text-muted-foreground">
          We couldn&rsquo;t find a process in these notes. Try a file with more detail about how the
          work is done.
        </p>
      )}
      <div className="space-y-4">
        {streamsOf(procs).map((g) => {
          const ids = g.procs.filter((p) => !mapped(s.runs, p)).map((p) => p.id);
          const all = ids.length > 0 && ids.every((id) => s.chosen.includes(id));
          return (
            <section key={g.stream}>
              <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-base font-semibold tracking-[-0.02em]">
                  {g.stream}{" "}
                  <span className="font-sans text-sm font-normal text-muted-foreground">
                    {g.procs.filter((p) => s.chosen.includes(p.id)).length} of {g.procs.length}{" "}
                    picked
                  </span>
                </h3>
                {ids.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSession((cur) => ({
                        chosen: all
                          ? cur.chosen.filter((c) => !ids.includes(c))
                          : [...cur.chosen, ...ids.filter((id) => !cur.chosen.includes(id))],
                      }))
                    }
                    className="text-xs text-muted-foreground underline hover:text-foreground"
                  >
                    {all ? "Clear this stream" : "Pick all in this stream"}
                  </button>
                )}
              </div>
              <div className="grid gap-2 [grid-template-columns:repeat(auto-fill,minmax(min(100%,16rem),1fr))]">
                {g.procs.map((p) =>
                  p?.name ? (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => toggle(p.id)}
                      className={`rounded-lg border p-2.5 text-left text-sm transition ${
                        s.chosen.includes(p.id)
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <span className="flex items-start justify-between gap-2">
                        <span className="font-medium">{p.name}</span>
                        {mapped(s.runs, p) ? (
                          <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[0.6875rem] text-muted-foreground">
                            Already mapped
                          </span>
                        ) : (
                          s.chosen.includes(p.id) && (
                            <Check className="size-4 shrink-0 text-primary" />
                          )
                        )}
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
            </section>
          );
        })}
      </div>
    </div>
  );
}

function MoreQuestions({
  intake,
  setMore,
  auto,
}: {
  intake: Intake;
  setMore: (k: string, v: string) => void;
  auto: Auto;
}) {
  const fromOrg = (k: keyof Auto, v: string | undefined) =>
    v && auto[k] === v ? "from the organisation name" : undefined;
  const m = intake.more;
  const answered = Object.values(m).filter((v) => v.trim()).length;
  const integrations = intake.industry
    ? (dialUpFor(intake.industry as Industry)?.integrations ?? [])
    : [];
  const states = (m["States and territories"] ?? "").split(", ").filter(Boolean);
  const chosenIntegrations = (m["Integrations in play"] ?? "").split(", ").filter(Boolean);
  // Systems your own files name come first: from the outline, the maps and
  // the integrations step, then the ones common in the industry.
  const s = useSession();
  const strip = (x: string) => x.replace(/\s*\(.*\)\s*$/, "").trim();
  const found: string[] = [];
  const addFound = (x: string | undefined) => {
    const v = (x ?? "").trim();
    if (
      v &&
      v.toLowerCase() !== "erp" &&
      !found.some((f) => strip(f).toLowerCase() === strip(v).toLowerCase())
    )
      found.push(v);
  };
  for (const x of s.outline?.company?.systems ?? []) addFound(x);
  for (const r of s.runs) for (const x of r.map.systems ?? []) addFound(x);
  for (const x of s.connects.data?.systems ?? []) if (x?.id !== "erp") addFound(x?.name);
  for (const x of chosenIntegrations) addFound(x);
  const integrationOptions = [
    ...found,
    ...integrations.filter((i) => !found.some((f) => strip(f).toLowerCase() === i.toLowerCase())),
  ];
  const toggleList = (key: string, list: string[], v: string) =>
    setMore(key, (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]).join(", "));

  return (
    <details open className="group rounded-xl border border-border bg-surface">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5">
        <span>
          <span className="font-display text-2xl">Answer more questions</span>
          <span className="ml-3 rounded-full border border-border px-2 py-0.5 align-middle text-xs text-muted-foreground">
            Optional · {answered} answered
          </span>
          <span className="block text-sm text-muted-foreground">
            The more we know, the sharper the scope and plan that follow.
          </span>
        </span>
        <ChevronDown className="size-4 transition group-open:rotate-180" />
      </summary>
      <div className="space-y-5 border-t border-border p-5">
        <Field
          label="Type of organisation"
          hint="Shapes governance and approvals in the plan."
          why={fromOrg("orgType", m["Organisation type"])}
        >
          <Chips
            options={allOrgTypes}
            value={m["Organisation type"] ?? ""}
            onChange={(v) => setMore("Organisation type", v)}
          />
        </Field>
        <Field
          label="Where you operate"
          hint="Feeds local obligations: payroll tax, long service leave, reporting."
          why={fromOrg("country", m["Country"])}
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
        {integrationOptions.length > 0 && (
          <Field
            label="Systems and integrations in play"
            hint={`${found.length ? "Named in your files first" : ""}${found.length && integrations.length ? ", then ones " : ""}${integrations.length ? `common in ${intake.industry}` : ""}. Feeds the integration list in your scope.`}
            why={found.length ? "from your files" : undefined}
          >
            <div className="flex flex-wrap gap-1.5">
              {integrationOptions.map((i) => (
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

function Card({
  n,
  time,
  title,
  children,
}: {
  n: number;
  time: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex gap-5 rounded-2xl border border-border/80 bg-surface/60 p-6 md:p-7">
      <span className="font-display text-3xl font-semibold leading-none tracking-[-0.03em] text-primary">
        {n}
      </span>
      <div className="min-w-0 flex-1 space-y-4">
        <div>
          <p className="label-xs">{time}</p>
          <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-[-0.02em]">{title}</h2>
        </div>
        {children}
      </div>
    </section>
  );
}

function Field({
  label,
  hint,
  why,
  children,
}: {
  label: string;
  hint?: string | undefined;
  /** Where a filled-in answer came from, shown as a small tag by the label. */
  why?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div>
      <p className="mb-1.5 flex flex-wrap items-center gap-2 text-sm font-medium">
        {label}
        {why && (
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[0.6875rem] font-normal text-primary">
            ✻ {why}
          </span>
        )}
      </p>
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

/**
 * Keeps the left rail inside the screen at every scroll position, so the
 * chat's input and Send button are always in view on wide screens. The rail
 * sticks under the header once scrolled; before that it starts lower down,
 * so its height is worked out from where it actually is.
 */
function useRailFit() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1280px)");
    let frame = 0;
    const fit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        if (!wide.matches) {
          el.style.height = "";
          return;
        }
        const top = Math.max(el.getBoundingClientRect().top, 108);
        el.style.height = `${Math.max(240, window.innerHeight - top - 12)}px`;
      });
    };
    fit();
    window.addEventListener("scroll", fit, { passive: true });
    window.addEventListener("resize", fit);
    wide.addEventListener("change", fit);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", fit);
      window.removeEventListener("resize", fit);
      wide.removeEventListener("change", fit);
    };
  }, []);
  return ref;
}

function Results({ s }: { s: Session }) {
  const navigate = useNavigate({ from: Route.fullPath });
  const focus = Route.useSearch();
  const [view, setView] = useState<string | null>(focus.map ?? null);
  const [adding, setAdding] = useState(false);
  // The overview folds away when a map is opened, to give the map the room.
  const [ovOpen, setOvOpen] = useState(true);
  useEffect(() => setOvOpen(!view), [view]);
  const [feed, setFeed] = useState<Finding[]>([]);
  const [quirk, setQuirk] = useState(0);
  const rail = useRailFit();
  const running = s.runs.some((r) => r.status === "queued" || r.status === "drawing");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const picked = useMemo(() => pickedSheets(s), [s.workbooks, s.excluded]);
  const lookup = useMemo(() => makeCellLookup(picked), [picked]);
  const { rows } = useMemo(() => sheetsToText(picked), [picked]);

  // Deep-link from Step/G tags on design, gotchas, scope, benefits.
  useEffect(() => {
    if (!focus.map) return;
    if (s.runs.some((r) => r.id === focus.map)) setView(focus.map);
  }, [focus.map, s.runs]);

  useEffect(() => {
    const off = onFinding((f) => setFeed((cur) => [f, ...cur].slice(0, 80)));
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
  const shared = sharedRoles(s.runs.filter((r) => r.status === "done"));
  const files = s.workbooks.map((w) => w.fileName);
  // Maps drawn from notes or answers that have since changed. Only knowable
  // while the files are loaded: they're never saved.
  const stale = files.length
    ? s.runs.filter((r) => {
        if (r.status !== "done" || !r.inputs) return false;
        return r.inputs !== mapInputsNow(r);
      })
    : [];
  const groups = groupRuns(s);
  const toDraw = (s.outline?.processes ?? []).filter(
    (p) => p?.id && s.chosen.includes(p.id) && !mapped(s.runs, p),
  ).length;
  const signedIn = useAuth().status === "signed-in";
  const waiting = !running && toDraw > 0;
  // Maps held back while signed out draw as soon as the person signs in, if
  // their files are still loaded (they're never saved).
  useEffect(() => {
    if (signedIn && waiting && files.length) void startMaps();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn]);

  const overview = s.outline && (
    <section className="rounded-xl border border-border bg-white px-4 py-3 print:hidden">
      <button
        type="button"
        onClick={() => setOvOpen((o) => !o)}
        aria-expanded={ovOpen}
        className="flex w-full flex-wrap items-baseline justify-between gap-2 text-left"
      >
        <span className="flex items-center gap-2">
          <ChevronDown
            className={`size-4 self-center text-muted-foreground transition ${ovOpen ? "rotate-180" : ""}`}
          />
          <span className="font-display text-lg font-semibold tracking-[-0.02em] text-[#1a1a1a]">
            How your processes tie together
          </span>
          {!ovOpen && (
            <span className="text-xs text-muted-foreground">
              {(s.outline.processes ?? []).length} processes · {(s.outline.links ?? []).length}{" "}
              hand-offs
            </span>
          )}
        </span>
        {ovOpen && (
          <span className="text-xs text-muted-foreground">
            Pick a process to see its hand-offs. Mapped ones open their map.
          </span>
        )}
      </button>
      {ovOpen && (
        <div className="mt-2">
          <ProcessOverview
            outline={s.outline}
            runs={s.runs}
            active={shown?.id ?? null}
            onOpen={setView}
          />
          {shared.length > 0 && (
            <p className="mt-2 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">Shared across processes: </span>
              {shared
                .slice(0, 6)
                .map((r) => `${r.name} (${r.maps.length})`)
                .join(" · ")}
            </p>
          )}
        </div>
      )}
    </section>
  );

  const held = waiting && (!signedIn || !files.length) && (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-primary/30 bg-primary/5 px-4 py-2.5 text-sm print:hidden">
      {!signedIn ? (
        <>
          <span>
            {toDraw} more process{toDraw === 1 ? "" : "es"} to map. Free without an account covers
            one map. Sign in (free) to map the rest and take them on to Scope and Plan.
          </span>
          {done > 0 && (
            <Link to="/scope" className="font-semibold text-primary underline underline-offset-2">
              Take it to Scope
            </Link>
          )}
          <SignInButton className="h-auto p-0 font-semibold text-primary underline underline-offset-2 hover:bg-transparent">
            Sign in (free) to map these
          </SignInButton>
        </>
      ) : (
        <span>
          {toDraw} more process{toDraw === 1 ? "" : "es"} to map. Add your files again with
          &ldquo;Add files or map more&rdquo; to draw {toDraw === 1 ? "it" : "them"}.
        </span>
      )}
    </div>
  );

  // A guest's free process is mapped: point them on to the rest of the journey.
  const nudge = !signedIn && !running && !waiting && done > 0 && (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border border-primary/30 bg-primary/5 px-4 py-2.5 text-sm print:hidden">
      <span>
        Your map is ready. Take this process on to Scope and Plan: it&rsquo;s included free, all the
        way through.
      </span>
      <Button size="sm" asChild>
        <Link to="/scope">
          Take it to Scope <ArrowRight />
        </Link>
      </Button>
    </div>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 print:hidden">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="font-display text-2xl font-semibold tracking-[-0.024em]">
            {running ? "Drawing your maps" : "Your current-state maps"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {running
              ? `${done} of ${s.runs.length} done. They draw in as we read, so you can start looking now.`
              : `${done} map${done === 1 ? "" : "s"} in ${groups.length} value stream${groups.length === 1 ? "" : "s"}${files.length ? `, from ${files.length} file${files.length === 1 ? "" : "s"}` : ", saved"}. Open one for the full map, or click any step to see the note it came from.`}
          </p>
        </div>
        {!running && (
          <div className="flex flex-wrap gap-2">
            {stale.length > 0 && (
              <Button
                size="sm"
                onClick={() => void redrawMaps(stale.map((r) => r.id))}
                title="Draws a new version of each. The current ones are kept in Versions."
              >
                Regenerate {stale.length} out-of-date map{stale.length === 1 ? "" : "s"}
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={() => setAdding((a) => !a)}>
              {adding ? "Done adding" : "Add files or map more"}
            </Button>
            <Button size="sm" asChild>
              <Link to="/scope">
                Next: scope it <ArrowRight />
              </Link>
            </Button>
          </div>
        )}
      </div>

      {held}
      {nudge}
      {adding && !running && (
        <section className="mt-4 rounded-xl border border-border bg-surface p-4 print:hidden">
          <p className="text-sm">
            Add files or pick more processes. Maps you already have are kept as they are, so only
            the new ones are drawn. If new files change an existing map, it shows as out of date for
            you to regenerate when you choose.
          </p>
          <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
            <DropZone compact append />
            <div className="min-w-0">
              {s.outline ? (
                <Processes s={s} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  Add a file to see the processes it covers.
                </p>
              )}
            </div>
          </div>
          <Button
            size="sm"
            className="mt-3"
            disabled={!toDraw || !files.length}
            onClick={() => {
              setAdding(false);
              void startMaps();
            }}
          >
            Draw {toDraw} new map{toDraw === 1 ? "" : "s"}
          </Button>
          {!files.length && (
            <span className="ml-3 text-xs text-muted-foreground">
              Your files aren&rsquo;t kept, so add them again to draw more.
            </span>
          )}
        </section>
      )}

      <div className="mt-4 grid grid-cols-1 gap-5 print:block xl:grid-cols-[300px_minmax(0,1fr)]">
        {/* ------------------------------------------------ left rail */}
        <aside
          ref={rail}
          className="flex flex-col gap-3 print:hidden xl:sticky xl:top-[108px] xl:self-start"
        >
          <div className="min-h-[4rem] shrink space-y-1.5 overflow-y-auto pr-1">
            {groups.map((g) => (
              <div key={g.stream} className="space-y-1.5">
                <p className="sticky top-0 z-[1] bg-background px-1 pb-0.5 pt-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                  {g.stream} · {g.runs.length}
                </p>
                {g.runs.map((r) => (
                  <RunCard
                    key={r.id}
                    run={r}
                    stale={stale.includes(r)}
                    active={shown?.id === r.id}
                    onClick={() => setView(r.id)}
                  />
                ))}
              </div>
            ))}
          </div>
          {(running || feed.length > 0) && (
            <div
              className={`flex flex-col rounded-xl border border-border bg-surface p-3 ${running ? "min-h-48 flex-1" : "shrink-0"}`}
            >
              <div className="flex shrink-0 items-start justify-between gap-2 text-sm font-medium">
                {running ? <Activity text={QUIRKS[quirk]} since={s.startedAt} /> : "What we found"}
                {running && <StopButton onClick={stopMaps} />}
              </div>
              <ul
                className={`mt-2 space-y-1.5 overflow-y-auto text-xs ${running ? "min-h-0 flex-1" : "max-h-24"}`}
              >
                {feed.slice(0, 40).map((f) => (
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
          {!running && s.runs.some((r) => r.status === "done") && (
            <MissedChat runs={s.runs} focus={shown?.id ?? null} />
          )}
        </aside>

        {/* ------------------------------------------------ main */}
        <div className="min-w-0 space-y-6">
          {overview}

          {shown ? (
            <div>
              {!running && (
                <button
                  type="button"
                  onClick={() => setView(null)}
                  className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground print:hidden"
                >
                  <X className="size-3.5" /> Back to all maps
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
                <>
                  {shown.status === "done" && (
                    <div className="mb-3 flex justify-end">
                      <Versions
                        what="this map"
                        madeAt={shown.madeAt}
                        history={shown.history}
                        data={shown.map}
                        inputs={shown.inputs}
                        now={files.length ? mapInputsNow(shown) : null}
                        error={shown.error}
                        onRegenerate={() => retryMap(shown.id)}
                        onRestore={(i) => restoreMap(shown.id, i)}
                        cannot={files.length ? undefined : "Add your files again to regenerate it."}
                      />
                    </div>
                  )}
                  <CurrentStateMap
                    map={shown.map}
                    organisation={s.intake.organisation}
                    files={files}
                    rows={rows}
                    preparedAt={s.startedAt ?? new Date().toISOString()}
                    lookup={lookup}
                    live={shown.status !== "done"}
                    focusNum={
                      shown.status === "done" && focus.map === shown.id ? (focus.step ?? null) : null
                    }
                    onFocusHandled={() => {
                      if (!focus.step && !focus.map) return;
                      void navigate({ search: {}, replace: true });
                    }}
                    {...(shown.status === "done" ? { runId: shown.id } : {})}
                  />
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-start gap-x-6 gap-y-8">
              {groups.map((g) => {
                const ready = g.runs.filter((r) => r.status === "done");
                if (!ready.length) return null;
                // Each stream takes width for its own maps, so streams with one
                // map sit side by side instead of leaving the screen empty.
                const span = Math.min(3, ready.length);
                return (
                  <section
                    key={g.stream}
                    className="min-w-0"
                    style={{ flex: `${span} 1 ${span * 26}rem` }}
                  >
                    <h2 className="mb-4 flex items-baseline gap-3 font-display text-xl font-semibold tracking-[-0.02em]">
                      {g.stream}
                      <span className="font-sans text-sm font-normal text-muted-foreground">
                        {ready.length} map{ready.length === 1 ? "" : "s"}
                      </span>
                    </h2>
                    <div className="grid gap-5 [grid-template-columns:repeat(auto-fill,minmax(min(100%,24rem),1fr))]">
                      {ready.map((r) => (
                        <MapSummary key={r.id} run={r} onOpen={() => setView(r.id)} />
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** The high-level read of one finished map: what it is, the numbers, the main problems. */
function MapSummary({ run, onOpen }: { run: MapRun; onOpen?: () => void }) {
  const m = run.map;
  const c = counts(m);
  const problems = (m.whereItGoesWrong ?? []).filter((w) => w?.title).slice(0, 3);
  const { lanes, steps, flows } = useMemo(() => drawable(m), [m]);
  return (
    <div
      className={`overflow-hidden rounded-2xl border border-border/80 bg-white text-[#1a1a1a] ${onOpen ? "" : "mb-4"}`}
    >
      {onOpen && steps.length > 0 && (
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Open the map: ${m.name ?? run.name}`}
          className="relative block h-64 w-full overflow-hidden border-b border-border/70 bg-white"
        >
          {/* One scale for every thumbnail, so the cards read as a set. */}
          <div className="pointer-events-none flex justify-center pt-3" style={{ zoom: 0.33 }}>
            <Swimlane lanes={lanes} steps={steps} flows={flows} />
          </div>
          <span className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-b from-transparent to-white" />
        </button>
      )}
      <div className="p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
              {m.valueStream || "Process"}
            </p>
            <h3 className="mt-1.5 font-display text-xl font-semibold tracking-[-0.02em]">
              {m.name ?? run.name}
            </h3>
          </div>
          {onOpen && (
            <Button size="sm" onClick={onOpen} className="shrink-0">
              Open <ArrowRight />
            </Button>
          )}
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{tally(c)}</p>
        {problems.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm">
            {problems.map((w, i) => (
              <li key={i} className="flex gap-2" title={w.text}>
                <span className="mt-1.5 inline-block size-2 shrink-0 rounded-sm border border-[#ff6464] bg-[#ffc6c6]" />
                <span>{w.title}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

type ChatLine = {
  from: "us" | "you";
  text: string;
  /** A change waiting for the person's yes. */
  steer?: Steer;
  /** What happened to that proposal. */
  settled?: "done" | "cancelled";
  /** A project to open, after maps were moved into it. */
  openId?: string;
};
const MISSED_KEY = "Added after the first draw";

/**
 * "Did we miss anything?": asks the maps' own open questions, takes the
 * answers (or anything else), adds them to the context and redraws.
 */
function MissedChat({ runs, focus }: { runs: MapRun[]; focus: string | null }) {
  const done = runs.filter((r) => r.status === "done");
  const [lines, setLines] = useState<ChatLine[]>([
    {
      from: "us",
      text: "Answer a question below, or tell us what's wrong or missing, and we'll redraw.",
    },
  ]);
  const [asked, setAsked] = useState<string[]>([]);
  const [replyTo, setReplyTo] = useState<{ run: MapRun; q: string } | null>(null);
  const [text, setText] = useState("");

  const questions = done
    .flatMap((r) =>
      asQuestions(r.map.openQuestions)
        .filter((q) => (q.status ?? "open") === "open")
        .map((q) => ({ run: r, q: q.text })),
    )
    .filter((x) => !asked.includes(x.q))
    .sort((a, b) => Number(b.run.id === focus) - Number(a.run.id === focus))
    .slice(0, 3);

  const [thinking, setThinking] = useState(false);
  const navigate = useNavigate();
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [lines.length, thinking]);

  // A fact or an answer: kept as context, and the map it's about is redrawn.
  const keepAsNote = (answer: string, reply?: string) => {
    const entry = replyTo ? `${replyTo.run.name}: Q: ${replyTo.q} A: ${answer}` : answer;
    setSession((cur) => {
      const prev = cur.intake.more[MISSED_KEY] ?? "";
      return {
        intake: {
          ...cur.intake,
          more: { ...cur.intake.more, [MISSED_KEY]: prev ? `${prev}\n${entry}` : entry },
        },
      };
    });
    // Redraw only the map the answer is about. A general note is kept as
    // context; every map then shows as out of date, to regenerate by choice.
    const targets = replyTo ? [replyTo.run] : focus ? done.filter((r) => r.id === focus) : [];
    for (const r of targets) retryMap(r.id);
    return targets.length === 1
      ? `Thanks. Redrawing "${targets[0]!.name}" with that. The last version is kept.`
      : reply ||
          "Thanks, added to your context. Open a map to redraw it with this, or use Regenerate at the top for the maps it affects.";
  };

  const send = async () => {
    const answer = text.trim();
    if (!answer || thinking) return;
    setText("");
    if (replyTo) {
      const reply = keepAsNote(answer);
      setLines((cur) => [
        ...cur,
        { from: "us", text: replyTo.q },
        { from: "you", text: answer },
        { from: "us", text: reply },
      ]);
      setAsked((cur) => [...cur, replyTo.q]);
      setReplyTo(null);
      return;
    }
    setLines((cur) => [...cur, { from: "you", text: answer }]);
    setThinking(true);
    let steer: Steer | null = null;
    try {
      steer = await readSteer(answer);
    } catch {
      steer = null;
    } finally {
      setThinking(false);
    }
    if (!steer || steer.action === "note" || (!steer.maps.length && !steer.sources.length)) {
      const reply = keepAsNote(answer, steer?.action === "note" ? steer.reply : undefined);
      setLines((cur) => [...cur, { from: "us", text: reply }]);
      return;
    }
    setLines((cur) => [
      ...cur,
      { from: "us", text: steer.reply || "Here's what I'd change.", steer },
    ]);
  };

  const decide = async (index: number, go: boolean) => {
    const line = lines[index];
    if (!line?.steer || line.settled) return;
    setLines((cur) =>
      cur.map((l, i) => (i === index ? { ...l, settled: go ? "done" : "cancelled" } : l)),
    );
    if (!go) {
      setLines((cur) => [...cur, { from: "us", text: "Left it as it was." }]);
      return;
    }
    try {
      const out = await doSteer(line.steer);
      setLines((cur) => [
        ...cur,
        { from: "us", text: out.text, ...(out.openId ? { openId: out.openId } : {}) },
      ]);
    } catch (err) {
      setLines((cur) => [
        ...cur,
        {
          from: "us",
          text: `That didn't work: ${err instanceof Error ? err.message : String(err)}. Nothing was changed.`,
        },
      ]);
    }
  };

  return (
    <div className="flex min-h-[17rem] flex-1 flex-col rounded-xl border border-border bg-surface p-3 xl:min-h-[12rem]">
      <p className="shrink-0 text-sm font-medium">Did we miss anything?</p>
      <div ref={scroller} className="mt-2 min-h-0 flex-1 overflow-y-auto">
        <ul className="space-y-2 text-sm">
          {lines.map((l, i) => (
            <li
              key={i}
              className={`rounded-lg px-3 py-2 ${
                l.from === "you"
                  ? "ml-6 bg-primary text-primary-foreground"
                  : "mr-6 bg-background text-foreground"
              }`}
            >
              {l.text}
              {l.steer && <SteerCard steer={l.steer} />}
              {l.steer && !l.settled && (
                <span className="mt-2 flex gap-2">
                  <Button type="button" size="sm" onClick={() => void decide(i, true)}>
                    Do it
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void decide(i, false)}
                  >
                    Cancel
                  </Button>
                </span>
              )}
              {l.openId && (
                <button
                  type="button"
                  onClick={() => {
                    void openProject(l.openId!).then(() => navigate({ to: "/map" }));
                  }}
                  className="mt-1.5 block text-xs font-medium text-primary underline underline-offset-2"
                >
                  Open the new project
                </button>
              )}
            </li>
          ))}
          {thinking && (
            <li className="mr-6 rounded-lg bg-background px-3 py-2">
              <Activity
                compact
                words={[
                  "Reading that",
                  "Mulling it over",
                  "Checking your maps",
                  "Joining the dots",
                ]}
              />
            </li>
          )}
        </ul>
        {questions.length > 0 && !replyTo && (
          <div className="mt-3 space-y-1.5">
            <p className="text-xs text-muted-foreground">Open questions from your maps</p>
            {questions.map((x) => (
              <button
                type="button"
                key={x.q}
                onClick={() => setReplyTo(x)}
                className="block w-full rounded-lg border border-border bg-background px-3 py-2 text-left text-xs hover:border-primary/60"
              >
                {x.q}
                <span className="mt-0.5 block text-[0.6875rem] text-muted-foreground">
                  {x.run.name}
                </span>
              </button>
            ))}
          </div>
        )}
        {replyTo && (
          <p className="mt-3 rounded-lg bg-background px-3 py-2 text-xs">
            <span className="text-muted-foreground">Answering: </span>
            {replyTo.q}{" "}
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              className="text-muted-foreground underline hover:text-foreground"
            >
              cancel
            </button>
          </p>
        )}
      </div>
      <form
        className="sticky bottom-0 z-10 -mx-3 -mb-3 mt-2 shrink-0 rounded-b-xl border-t border-border bg-surface px-3 pb-3 pt-2 shadow-[0_-6px_12px_-8px_rgba(0,0,0,0.15)]"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          rows={2}
          placeholder={
            replyTo ? "Your answer" : 'Add a fact, or ask for a change: "remove the safety files"'
          }
          className="w-full resize-none rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
        <Button type="submit" size="sm" className="mt-2 w-full" disabled={!text.trim() || thinking}>
          {replyTo ? "Add and redraw this map" : "Send"}
        </Button>
      </form>
    </div>
  );
}

/** What a proposed change touches, so the person knows what "Do it" does. */
function SteerCard({ steer }: { steer: Steer }) {
  const maps = steer.labels ?? mapNames(steer.maps);
  const verb =
    steer.action === "remove_sources"
      ? "Take out"
      : steer.action === "remove_maps"
        ? "Take out"
        : steer.action === "split"
          ? `Move to "${steer.newProject || "a new project"}"`
          : "Redraw";
  return (
    <span className="mt-2 block rounded-md border border-border bg-surface px-2.5 py-2 text-xs">
      <span className="font-medium">{verb}</span>
      <span className="mt-1 block space-y-0.5 text-muted-foreground">
        {maps.map((m) => (
          <span key={m} className="block">
            Map: {m}
          </span>
        ))}
        {steer.sources.map((src) => (
          <span key={src} className="block">
            Source: {src}
          </span>
        ))}
      </span>
    </span>
  );
}

function RunCard({
  run,
  active,
  stale,
  onClick,
}: {
  run: MapRun;
  active: boolean;
  stale?: boolean;
  onClick: () => void;
}) {
  const c = counts(run.map);
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-lg border px-3 py-2 text-left transition ${
        active
          ? "border-primary bg-primary/5"
          : "border-border bg-background hover:border-primary/50"
      }`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="truncate text-sm font-semibold" title={run.name}>
          {run.name}
        </span>
        {run.status === "drawing" && (
          <Loader2 className="size-3.5 shrink-0 animate-spin text-primary" />
        )}
        {run.status === "done" &&
          (stale ? (
            <span
              className="shrink-0 rounded-full bg-[oklch(0.94_0.07_85)] px-1.5 text-[10px] font-medium text-[oklch(0.42_0.1_70)]"
              title="Your files or answers changed since this was drawn"
            >
              Out of date
            </span>
          ) : (
            <Check className="size-3.5 shrink-0 text-[#2dc75c]" />
          ))}
      </span>
      <span className="block text-xs text-muted-foreground">
        {run.status === "queued"
          ? "Waiting its turn"
          : run.status === "error"
            ? "Didn't finish"
            : tally(c)}
      </span>
    </button>
  );
}

/** "14 steps · 5 pain points · 1 gap · 5 roles", with the plurals right. */
function tally(c: { steps: number; pains: number; gaps: number; roles: number }) {
  const n = (k: number, w: string) => `${k} ${w}${k === 1 ? "" : "s"}`;
  return `${n(c.steps, "step")} · ${n(c.pains, "pain point")} · ${n(c.gaps, "gap")} · ${n(c.roles, "role")}`;
}

/** True when a process already has a finished map (by id, or by the same name). */
function mapped(runs: MapRun[], p: { id: string; name: string }) {
  const n = (x: string) =>
    x
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  return runs.some((r) => r.status === "done" && (r.id === p.id || n(r.name) === n(p.name)));
}

/** Maps grouped by value stream, in the order the streams first appear. */
function groupRuns(s: Session): { stream: string; runs: MapRun[] }[] {
  const fromOutline = new Map(
    (s.outline?.processes ?? []).filter((p) => p?.id).map((p) => [p.id, p.valueStream ?? ""]),
  );
  const out: { stream: string; runs: MapRun[] }[] = [];
  for (const r of s.runs) {
    const stream = (r.map.valueStream || fromOutline.get(r.id) || "Other processes").trim();
    const g = out.find((x) => x.stream.toLowerCase() === stream.toLowerCase());
    if (g) g.runs.push(r);
    else out.push({ stream, runs: [r] });
  }
  return out;
}

/** Processes grouped by value stream, in the order the streams first appear. */
function streamsOf<P extends { valueStream?: string }>(
  procs: P[],
): { stream: string; procs: P[] }[] {
  const out: { stream: string; procs: P[] }[] = [];
  for (const p of procs) {
    if (!p) continue;
    const stream = (p.valueStream || "Other processes").trim();
    const g = out.find((x) => x.stream.toLowerCase() === stream.toLowerCase());
    if (g) g.procs.push(p);
    else out.push({ stream, procs: [p] });
  }
  return out;
}
