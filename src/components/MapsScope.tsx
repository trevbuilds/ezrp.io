import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { Commentable } from "@/components/StepChat";
import { ErrorNote, NextBanner, PageHead, stepIndex, StepChips } from "@/components/delivery";
import { ScopeTabs } from "@/components/ScopeTabs";
import { useLens } from "@/lib/import/lens";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import {
  decisionStatusOf,
  editOutside,
  editScopeLine,
  fitLabel,
  FITS,
  inputsNow,
  outsideDecisionId,
  recommendActions,
  recommendComments,
  restorePhase,
  scopeActionTaskId,
  stampPhase,
  startScope,
  syncOutsideDecisions,
  type Fit,
  type Outside,
  type Scope,
  type ScopeLine,
  type ScopeNoteEntry,
} from "@/lib/import/phase2";
import { toggleModuleOut } from "@/lib/import/scenarios";
import { focusSearchTarget } from "@/lib/import/search-focus";
import { setSession, useSession } from "@/lib/import/session";
import { downloadXlsx, exportStem } from "@/lib/xlsx-write";
import { Versions } from "@/components/Versions";
import { AiWorking, GenerateCard } from "@/components/AiWorking";
import { stopGenerating } from "@/lib/import/versions";

type ScopePeek = "lines" | "maps";

/**
 * Scope from the maps: every scope line exists because of a step, a pain
 * point or a gap on one of the maps. Follows the 05 mock-up.
 */

const FIT_COLOUR: Record<Fit, string> = {
  standard: "#1f7a45",
  configure: "#3f5d8c",
  gap: "#c2410c",
  validate: "#f59e42",
};
const FIT_PILL: Record<Fit, string> = {
  standard: "bg-[#e7f6ec] text-[#1f7a45]",
  configure: "bg-[#e6eefc] text-[#3f5d8c]",
  gap: "bg-[#ffe7d9] text-[#c2410c]",
  validate: "bg-[#fff1c2] text-[#7a5a00]",
};

export function MapsScope() {
  const s = useSession();
  const done = s.runs.filter((r) => r.status === "done");
  const scope = s.scope.data;
  const working = s.scope.status === "working";

  useEffect(() => {
    if (s.scope.status === "idle" && !s.scope.stopped && done.length) void startScope();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Outside system cards link into Plan Decisions (open / stay-as-is).
  const outsideKey = (s.scope.data?.outside ?? [])
    .filter((o) => o?.name)
    .map((o) => `${o.name}:${o.kind}`)
    .join("|");
  useEffect(() => {
    if (s.scope.status === "done" && outsideKey) syncOutsideDecisions();
  }, [s.scope.status, outsideKey, s.plan.status]);

  const lens = useLens();
  const lensKey = lens.picked.join("|");
  const modulesOut = s.modulesOut ?? [];
  const outSet = useMemo(() => new Set(modulesOut), [modulesOut]);
  const allLines = useMemo(
    () => (scope?.lines ?? []).filter((l) => l?.id && l.text && l.module && lens.inLens(l.map)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scope, lensKey, s.runs],
  );
  const lines = useMemo(
    () => allLines.filter((l) => !outSet.has(l.module)),
    [allLines, outSet],
  );
  const allModules = useMemo(
    () =>
      (scope?.modules ?? []).filter(
        (m) => m?.id && m.name && (lens.all || allLines.some((l) => l.module === m.id)),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scope, allLines],
  );
  const modules = useMemo(
    () => allModules.filter((m) => !outSet.has(m.id)),
    [allModules, outSet],
  );
  const search = useSearch({ from: "/scope" });
  const navigate = useNavigate({ from: "/scope" });
  const [hoverMap, setHoverMap] = useState<string | null>(null);
  const picked =
    (search.mod && modules.some((m) => m.id === search.mod) ? search.mod : null) ??
    modules[0]?.id ??
    null;
  const peek: ScopePeek | null =
    search.peek && search.mod && search.mod === picked ? search.peek : null;
  const module = modules.find((m) => m.id === picked) ?? modules[0];
  const info = useMemo(() => stepIndex(s.runs), [s.runs]);
  const tally = FITS.map((f) => ({ f, n: lines.filter((l) => l.fit === f).length }));
  const vendor =
    s.intake.vendor && !/not chosen|another/i.test(s.intake.vendor) ? s.intake.vendor : "";

  /** Module + peek live in the address bar so back/forward opens and closes peeks. */
  const setSelection = (mod: string | null, nextPeek?: ScopePeek | null) => {
    void navigate({
      search: (prev) => {
        const out: {
          scenario?: string;
          pick?: string;
          mod?: string;
          peek?: ScopePeek;
          line?: string;
          view?: "fit";
        } = {};
        if (prev.view) out.view = prev.view;
        if (prev.scenario) out.scenario = prev.scenario;
        if (prev.pick) out.pick = prev.pick;
        if (prev.line) out.line = prev.line;
        if (mod) out.mod = mod;
        if (mod && nextPeek) out.peek = nextPeek;
        return out;
      },
      resetScroll: false,
    });
  };
  /** Drop a peek only when that kind is still the one in the URL (avoids races when switching). */
  const clearPeek = (kind: ScopePeek) => {
    void navigate({
      search: (prev) => {
        if (prev.peek !== kind) return prev;
        const out: {
          scenario?: string;
          pick?: string;
          mod?: string;
          peek?: ScopePeek;
          line?: string;
          view?: "fit";
        } = {};
        if (prev.view) out.view = prev.view;
        if (prev.scenario) out.scenario = prev.scenario;
        if (prev.pick) out.pick = prev.pick;
        if (prev.mod) out.mod = prev.mod;
        if (prev.line) out.line = prev.line;
        return out;
      },
      resetScroll: false,
    });
  };

  // Programme search: scroll to a scope line once the table is on screen.
  useEffect(() => {
    if (!search.line || working) return;
    focusSearchTarget(`scope:${search.line}`);
  }, [search.line, working, lines.length]);

  const notesLog = s.scopeNotes ?? [];

  const exportScope = () => {
    if (!scope) return;
    const modName = new Map(modules.map((m) => [m.id, m.name]));
    const mapName = new Map(done.map((r) => [r.id, r.map.name ?? r.name]));
    const org = s.intake.organisation || "";
    downloadXlsx(
      `${exportStem(org, "scope")}.xlsx`,
      [
        {
          name: "Scope lines",
          about: "Every line in scope, the map step it came from and a first-pass fit",
          columns: [
            [
              "ID",
              "Reference for the scope line. Quote it in workshops, the plan and change requests.",
            ],
            ["Module", "The ERP module the line sits in."],
            ["Scope line", "What the new system or process has to do."],
            ["Comes from (map)", "The current-state map that put this line in scope."],
            ["Steps", "Step numbers on that map. Open the map to see the evidence."],
            [
              "First-pass fit",
              "Fits as standard, Needs configuring, Gap, or Validate first. A first view to test with the vendor, not a verdict.",
            ],
            ["What to do", "The next action to settle the line."],
            ["Actions", "Actions agreed for the line, as recorded in ezrp."],
            ["Comments", "Comments on the line, as recorded in ezrp."],
          ],
          widths: [8, 22, 60, 36, 14, 20, 50, 40, 40],
          rows: [
            [
              "ID",
              "Module",
              "Scope line",
              "Comes from (map)",
              "Steps",
              "First-pass fit",
              "What to do",
              "Actions",
              "Comments",
            ],
            ...lines.map((l) => [
              l.id,
              modName.get(l.module) ?? l.module,
              l.text,
              mapName.get(l.map) ?? l.map,
              (l.steps ?? []).join(", "),
              fitLabel[l.fit] ?? l.fit,
              l.todo ?? "",
              l.actions ?? "",
              l.comments ?? "",
            ]),
          ],
        },
        {
          name: "Modules",
          about: "The modules in scope, why each is in and how many lines it holds",
          widths: [26, 60, 12],
          rows: [
            ["Module", "Why it's in", "Scope lines"],
            ...modules.map((m) => [m.name, m.why, lines.filter((l) => l.module === m.id).length]),
          ],
        },
        {
          name: "Outside the programme",
          about: "Areas that stay as they are or are still to be decided",
          widths: [26, 14, 60],
          rows: [
            ["Area", "Status", "Note"],
            ...(scope.outside ?? []).map((o) => [
              o.name,
              o.kind === "stays" ? "Stays as it is" : "Not decided",
              o.note,
            ]),
          ],
        },
        {
          name: "Actions and comments log",
          about: "Every action and comment recorded against a scope line",
          widths: [22, 12, 40, 50, 40],
          rows: [
            ["When", "Kind", "Scope line", "Entry", "Previous"],
            ...notesLog.map((n) => [n.at, n.kind, n.lineText, n.text, n.prev ?? ""]),
          ],
        },
      ],
      {
        title: "Scope pack",
        project: org,
        summary: `What your current-state maps pull into scope for the new ERP${vendor ? ` (${vendor})` : ""}. Every scope line traces back to a step, a pain point or a gap on one of your ${done.length} maps, with a first-pass view of how well a standard system fits it. Use it to brief vendors, run fit-gap workshops and agree the scope baseline.${lens.all ? "" : ` This export covers the areas you had selected: ${lens.shown.join(", ")}.`}`,
        stats: [
          ["Scope lines", lines.length],
          ["Modules", modules.length],
          ...tally.map(({ f, n }): [string, number] => [fitLabel[f], n]),
          ["Maps it is built from", done.length],
        ],
        howTo: [
          "Start with Modules to see the shape of the scope, then filter Scope lines by module.",
          "Walk each line with the people who own the process. Check the map steps it cites still hold.",
          "Take the Gap and Validate first lines to the vendor first: they carry the most risk and cost.",
          "Settle each line's fit and next action, then agree the scope with your sponsor. That becomes your scope baseline.",
          "After the baseline, change scope through a change request rather than by editing this file, so the plan and costs move with it.",
        ],
        notes: [
          "First-pass fit is a starting view from general ERP knowledge, not a vendor's answer. Confirm it in demos or fit-gap workshops.",
          "Outside the programme lists what stays as it is or is still to be decided. Undecided areas are scope risk until someone decides them.",
          "IDs stay the same when you export again, so you can compare versions line by line.",
        ],
      },
    );
  };

  return (
    <div className="space-y-4">
      <PageHead
        title="What your maps pull into scope"
        sub="Every scope line exists because of a step, a pain point or a gap on one of your maps. Nothing is here just because an ERP happens to include it."
        actions={
          lines.length > 0 && (
            <div className="w-full min-w-[22rem] max-w-md">
              <div className="flex h-2.5 overflow-hidden rounded-full bg-[#e3e8f0]">
                {tally.map(({ f, n }) => (
                  <span
                    key={f}
                    style={{ width: `${(100 * n) / lines.length}%`, background: FIT_COLOUR[f] }}
                  />
                ))}
              </div>
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {tally.map(({ f, n }) => (
                  <span key={f} className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full" style={{ background: FIT_COLOUR[f] }} />
                    <b className="text-foreground">{n}</b> {fitLabel[f].toLowerCase()}
                  </span>
                ))}
              </p>
            </div>
          )
        }
      />

      <ScopeTabs on="fit" />

      {s.scope.status === "error" && (
        <ErrorNote
          text={s.scope.error ?? "Couldn't work out the scope."}
          onRetry={() => void startScope()}
        />
      )}
      {working && (
        <AiWorking
          text="Reading your maps and working out what they pull into scope…"
          phase={s.scope}
          onStop={() => stopGenerating("scope")}
          reads={`${done.length} maps`}
        />
      )}
      {s.scope.status === "idle" && s.scope.stopped && (
        <GenerateCard what="the scope" onGenerate={() => void startScope()} />
      )}

      {(allModules.length > 0 || working) && (
        <ScopeWeb
          scope={scope ? { ...scope, modules: allModules } : scope}
          lines={allLines}
          modulesOut={modulesOut}
          picked={module?.id ?? null}
          peek={peek}
          hoverMap={hoverMap}
          onModule={(id) => setSelection(id, null)}
          onPeek={(id, kind) => setSelection(id, kind)}
          onClosePeek={clearPeek}
          onHoverMap={setHoverMap}
          onToggleModule={toggleModuleOut}
        />
      )}

      {module && (
        <section>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-baseline gap-x-3">
              <h2 className="font-display text-2xl font-bold">{module.name}: fit and gap</h2>
              <p className="text-sm text-muted-foreground">
                {lines.filter((l) => l.module === module.id).length} scope lines. {module.why}
                {vendor ? ` Target system: ${vendor}.` : ""}
              </p>
            </div>
            <div className="flex gap-2">
              <Versions
                what="the scope"
                madeAt={s.scope.madeAt}
                history={s.scope.history}
                data={s.scope.data}
                basis={s.scope.basis}
                inputs={s.scope.inputs}
                now={working ? null : inputsNow("scope")}
                error={s.scope.status === "done" ? s.scope.error : undefined}
                cut={s.scope.cut}
                working={working}
                onRegenerate={() => void startScope()}
                onRestore={(i) => restorePhase("scope", i)}
                onStamp={(n) => stampPhase("scope", n)}
              />
              <Button size="sm" variant="outline" onClick={exportScope} disabled={!lines.length}>
                <Download /> Export scope (Excel)
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto rounded-xl border border-border bg-white text-[#1a1a1a]">
            <table className="w-full min-w-[1100px] text-sm">
              <thead className="bg-[#f6f1ea] text-left font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#6b6b6b]">
                <tr>
                  <th className="px-3 py-2 font-normal">Scope line</th>
                  <th className="px-3 py-2 font-normal">Comes from</th>
                  <th className="px-3 py-2 font-normal">First-pass fit</th>
                  <th className="px-3 py-2 font-normal">What to do about it</th>
                  <th className="px-3 py-2 font-normal">Actions</th>
                  <th className="px-3 py-2 font-normal">Comments</th>
                </tr>
              </thead>
              <tbody>
                {lines
                  .filter((l) => l.module === module.id)
                  .map((l) => (
                    <LineRow
                      key={l.id}
                      l={l}
                      info={info.get(l.map)}
                      mapName={done.find((r) => r.id === l.map)?.name}
                    />
                  ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            First-pass fit is general ERP knowledge, a starting point and not a vendor commitment.
            Placeholders suggest a starting Action and Comment; accept a suggestion into Actions when
            it fits. Change fit, Actions and Comments on any line — they stay with this scenario.
            Actions with text also land on the programme actions register (Plan / Deliver) when a
            plan exists. Earlier versions keep the previous wording; the log below keeps every
            Actions and Comments edit. Leave a module out above to drop it from this scenario only.
          </p>
          {notesLog.length > 0 && <ScopeNotesLog notes={notesLog} />}
        </section>
      )}

      {!working && lines.length > 0 && (
        <NextBanner
          title={
            vendor
              ? `Next: gotchas to check on ${vendor}`
              : "Next: the questions to put to every vendor"
          }
          sub={
            vendor
              ? "You named a system, so we check your steps against its common trouble spots."
              : "No system chosen yet, so the gotchas stay vendor-neutral."
          }
          to="/gotchas"
          label="See the gotchas"
        />
      )}
    </div>
  );
}

function LineRow({
  l,
  info,
  mapName,
}: {
  l: ScopeLine;
  info: Parameters<typeof StepChips>[0]["info"];
  mapName?: string | undefined;
}) {
  const s = useSession();
  const actionHint = recommendActions(l);
  const commentHint = recommendComments(l);
  const canAccept = !(l.actions ?? "").trim() && !!actionHint.trim();
  const registerId = scopeActionTaskId(l.id);
  const onRegister = !!(l.actions ?? "").trim() &&
    !!(s.plan.data?.tasks ?? []).some((t) => t.id === registerId);

  return (
    <tr
      data-search-id={`scope:${l.id}`}
      className="border-t border-[#eef0f4] align-top"
    >
      <td className="px-3 py-2">
        <Commentable kind="scope_line" id={l.id} label={l.text} className="pr-8">
          {l.text}
        </Commentable>
      </td>
      <td className="px-3 py-2">
        <StepChips steps={l.steps ?? []} info={info} mapId={l.map || undefined} />
        {mapName && l.map ? (
          <Link
            to="/map"
            search={{ map: l.map }}
            className="mt-1 block text-[11px] text-[#3f5d8c] underline-offset-2 hover:underline"
          >
            {mapName}
          </Link>
        ) : mapName ? (
          <span className="mt-1 block text-[11px] text-muted-foreground">{mapName}</span>
        ) : null}
      </td>
      <td className="px-3 py-2">
        <select
          value={l.fit}
          onChange={(e) => editScopeLine(l.id, { fit: e.target.value as Fit })}
          className={`cursor-pointer rounded-full border-0 px-2 py-0.5 text-xs font-medium ${FIT_PILL[l.fit] ?? ""}`}
          aria-label="First-pass fit"
        >
          {FITS.map((f) => (
            <option key={f} value={f}>
              {fitLabel[f]}
            </option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2 text-[#4a4a4a]">{l.todo || "—"}</td>
      <td className="px-3 py-2">
        <LineField
          id={`${l.id}-actions`}
          label={`Actions for ${l.text}`}
          value={l.actions ?? ""}
          placeholder={actionHint}
          onSave={(v) => editScopeLine(l.id, { actions: v })}
        />
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          {canAccept && (
            <button
              type="button"
              onClick={() => editScopeLine(l.id, { actions: actionHint }, "Accepted recommendation")}
              className="text-[11px] text-[#3f5d8c] underline-offset-2 hover:underline"
            >
              Use recommendation
            </button>
          )}
          {onRegister && (
            <Link
              to="/plan"
              search={{ task: registerId }}
              className="text-[11px] text-muted-foreground underline-offset-2 hover:text-[#3f5d8c] hover:underline"
            >
              On actions register
            </Link>
          )}
        </div>
      </td>
      <td className="px-3 py-2">
        <LineField
          id={`${l.id}-comments`}
          label={`Comments for ${l.text}`}
          value={l.comments ?? ""}
          placeholder={commentHint}
          onSave={(v) => editScopeLine(l.id, { comments: v })}
        />
      </td>
    </tr>
  );
}

function fmtNoteWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-AU", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

const NOTE_KIND: Record<ScopeNoteEntry["kind"], string> = {
  actions: "Action",
  comments: "Comment",
  fit: "Fit",
};

/** Durable Actions / Comments log for the active scenario. */
function ScopeNotesLog({ notes }: { notes: ScopeNoteEntry[] }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="mt-4 rounded-xl border border-border bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
        aria-expanded={open}
      >
        <span>
          <span className="font-medium text-[#1a1a1a]">Actions and comments log</span>
          <span className="ml-2 text-xs text-muted-foreground">
            {notes.length} entr{notes.length === 1 ? "y" : "ies"} · kept with this scenario
          </span>
        </span>
        <span className="text-xs text-muted-foreground">{open ? "Hide" : "Show"}</span>
      </button>
      {open && (
        <ul className="max-h-72 divide-y divide-[#eef0f4] overflow-y-auto border-t border-border">
          {notes.map((n) => (
            <li key={n.id} className="px-4 py-2.5 text-sm">
              <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                <span className="font-mono uppercase tracking-[0.08em]">{NOTE_KIND[n.kind]}</span>
                <span>{fmtNoteWhen(n.at)}</span>
                <span className="text-[#1a1a1a]">{n.lineText}</span>
              </p>
              <p className="mt-0.5 text-[#1a1a1a]">
                {n.text.trim() ? n.text : <span className="text-muted-foreground">(cleared)</span>}
              </p>
              {n.prev?.trim() ? (
                <p className="mt-0.5 text-xs text-muted-foreground line-through">{n.prev}</p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Editable cell that commits on blur / Enter, kept in session + Versions history. */
function LineField({
  id,
  label,
  value,
  placeholder,
  onSave,
}: {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  onSave: (v: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => {
    setDraft(value);
  }, [value]);

  const commit = () => {
    if (draft.trim() === value.trim()) {
      setDraft(value);
      return;
    }
    onSave(draft);
  };

  return (
    <textarea
      id={id}
      aria-label={label}
      value={draft}
      rows={2}
      placeholder={placeholder}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          (e.target as HTMLTextAreaElement).blur();
        }
      }}
      className="w-full min-w-[10rem] resize-y rounded-md border border-transparent bg-transparent px-1.5 py-1 text-sm text-[#1a1a1a] outline-none placeholder:text-[#9a9a9a] hover:border-border focus:border-border focus:bg-white"
    />
  );
}

/** Maps on the left, modules on the right, a curve for every map that pulls a module in. */
function ScopeWeb({
  scope,
  lines,
  modulesOut,
  picked,
  peek,
  hoverMap,
  onModule,
  onPeek,
  onClosePeek,
  onHoverMap,
  onToggleModule,
}: {
  scope: Partial<Scope> | null;
  lines: ScopeLine[];
  modulesOut: string[];
  picked: string | null;
  peek: ScopePeek | null;
  hoverMap: string | null;
  onModule: (id: string) => void;
  onPeek: (id: string, kind: ScopePeek) => void;
  onClosePeek: (kind: ScopePeek) => void;
  onHoverMap: (id: string | null) => void;
  onToggleModule: (id: string) => void;
}) {
  const s = useSession();
  const lens = useLens();
  const done = s.runs.filter((r) => r.status === "done" && lens.inLens(r.id));
  const modules = (scope?.modules ?? []).filter((m) => m?.id && m.name);
  const outSet = useMemo(() => new Set(modulesOut), [modulesOut]);
  const inLines = useMemo(() => lines.filter((l) => !outSet.has(l.module)), [lines, outSet]);
  const box = useRef<HTMLDivElement>(null);
  const left = useRef(new Map<string, HTMLElement>());
  const right = useRef(new Map<string, HTMLElement>());
  const [paths, setPaths] = useState<{ map: string; mod: string; d: string }[]>([]);

  const pairs = useMemo(() => {
    const seen = new Set<string>();
    const out: { map: string; mod: string }[] = [];
    for (const l of inLines) {
      const k = `${l.map}>${l.module}`;
      if (!seen.has(k)) {
        seen.add(k);
        out.push({ map: l.map, mod: l.module });
      }
    }
    return out;
  }, [inLines]);

  useLayoutEffect(() => {
    const draw = () => {
      const b = box.current?.getBoundingClientRect();
      if (!b) return;
      setPaths(
        pairs.flatMap(({ map, mod }) => {
          const a = left.current.get(map)?.getBoundingClientRect();
          const z = right.current.get(mod)?.getBoundingClientRect();
          if (!a || !z) return [];
          const x1 = a.right - b.left;
          const y1 = a.top + a.height / 2 - b.top;
          const x2 = z.left - b.left;
          const y2 = z.top + z.height / 2 - b.top;
          const mx = (x1 + x2) / 2;
          return [{ map, mod, d: `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}` }];
        }),
      );
    };
    draw();
    const ro = new ResizeObserver(draw);
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, [pairs, modules.length, done.length]);

  const byStream = new Map<string, typeof done>();
  for (const r of done) {
    const v = r.map.valueStream || "Other";
    byStream.set(v, [...(byStream.get(v) ?? []), r]);
  }
  const hot = (p: { map: string; mod: string }) =>
    p.map === hoverMap || (!hoverMap && p.mod === picked);
  const mapName = (id: string) => done.find((r) => r.id === id)?.map.name ?? done.find((r) => r.id === id)?.name ?? id;

  return (
    <div
      ref={box}
      className="relative grid gap-x-10 gap-y-3 rounded-xl border border-border bg-white p-3 text-[#1a1a1a] lg:grid-cols-2 xl:gap-x-16 2xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
    >
      <svg
        className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
        aria-hidden
      >
        {paths
          .slice()
          .sort((a, b) => Number(hot(a)) - Number(hot(b)))
          .map((p) => (
            <path
              key={`${p.map}>${p.mod}`}
              d={p.d}
              fill="none"
              stroke={hot(p) ? "oklch(0.57 0.17 40)" : "#b9c6d8"}
              strokeWidth={hot(p) ? 2 : 1.3}
            />
          ))}
      </svg>
      <div className="relative">
        <p className="label-xs">Your {done.length} maps</p>
        {[...byStream].map(([v, rs]) => (
          <div key={v} className="mt-3">
            <p className="mb-1.5 text-xs text-muted-foreground">{v}</p>
            <div className="space-y-2">
              {rs.map((r) => (
                <Link
                  key={r.id}
                  to="/map"
                  search={{ map: r.id }}
                  ref={(el) => {
                    if (el) left.current.set(r.id, el);
                  }}
                  onMouseEnter={() => onHoverMap(r.id)}
                  onMouseLeave={() => onHoverMap(null)}
                  onFocus={() => onHoverMap(r.id)}
                  onBlur={() => onHoverMap(null)}
                  className={`block rounded-md border px-3 py-2 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    hoverMap === r.id ? "border-primary bg-primary/10" : "border-border bg-white"
                  }`}
                >
                  {r.map.name ?? r.name}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="relative">
        <p className="label-xs">
          {modules.filter((m) => !outSet.has(m.id)).length} modules in this scenario ·{" "}
          {inLines.length} scope lines
          {modulesOut.length > 0 ? ` · ${modulesOut.length} left out` : ""}
        </p>
        <div className="mt-3 space-y-2">
          {modules.map((m) => {
            const leftOut = outSet.has(m.id);
            const ls = lines.filter((l) => l.module === m.id);
            const mapIds = [...new Set(ls.map((l) => l.map).filter(Boolean))];
            const lit =
              !leftOut &&
              (picked === m.id || pairs.some((p) => p.mod === m.id && p.map === hoverMap));
            return (
              <div
                key={m.id}
                ref={(el) => {
                  if (el) right.current.set(m.id, el);
                }}
                className={`grid w-full grid-cols-1 items-center gap-2 rounded-lg border px-3 py-2 sm:grid-cols-[1fr_minmax(8rem,14rem)_auto] sm:gap-4 ${
                  leftOut
                    ? "border-dashed border-border/80 bg-[#f8f9fb] opacity-80"
                    : lit
                      ? "border-primary bg-primary/5"
                      : "border-border bg-white"
                }`}
              >
                <div className="min-w-0 text-left">
                  <button
                    type="button"
                    onClick={() => {
                      if (!leftOut) onModule(m.id);
                    }}
                    disabled={leftOut}
                    className={`block w-full text-left font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default ${
                      leftOut ? "text-muted-foreground line-through" : ""
                    }`}
                  >
                    {m.name}
                  </button>
                  <div className="text-xs text-muted-foreground">
                    {leftOut ? (
                      "Left out of this scenario"
                    ) : (
                      <>
                        <ModulePeek
                          kind="lines"
                          open={picked === m.id && peek === "lines"}
                          count={ls.length}
                          label={`${ls.length} scope line${ls.length === 1 ? "" : "s"}`}
                          title={`Scope lines in ${m.name}`}
                          onOpen={() => onPeek(m.id, "lines")}
                          onClose={() => onClosePeek("lines")}
                        >
                          <ul className="space-y-2">
                            {ls.map((l) => (
                              <li key={l.id} className="flex gap-2 text-sm leading-snug">
                                <span
                                  className={`mt-0.5 shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${FIT_PILL[l.fit] ?? ""}`}
                                >
                                  {fitLabel[l.fit] ?? l.fit}
                                </span>
                                <span>{l.text}</span>
                              </li>
                            ))}
                          </ul>
                        </ModulePeek>
                        <span aria-hidden> · </span>
                        <ModulePeek
                          kind="maps"
                          open={picked === m.id && peek === "maps"}
                          count={mapIds.length}
                          label={`pulled in by ${mapIds.length} map${mapIds.length === 1 ? "" : "s"}`}
                          title={`Maps that pull ${m.name} in`}
                          onOpen={() => onPeek(m.id, "maps")}
                          onClose={() => onClosePeek("maps")}
                        >
                          <ul className="space-y-2">
                            {mapIds.map((id) => {
                              const n = ls.filter((l) => l.map === id).length;
                              return (
                                <li
                                  key={id}
                                  className="flex items-baseline justify-between gap-3 text-sm"
                                >
                                  <Link
                                    to="/map"
                                    search={{ map: id }}
                                    className="text-[#3f5d8c] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                  >
                                    {mapName(id)}
                                  </Link>
                                  <span className="shrink-0 text-xs text-muted-foreground">
                                    {n} line{n === 1 ? "" : "s"}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        </ModulePeek>
                      </>
                    )}
                  </div>
                </div>
                <span className="flex h-1.5 overflow-hidden rounded-full bg-[#e3e8f0]">
                  {!leftOut &&
                    FITS.map((f) => {
                      const n = ls.filter((l) => l.fit === f).length;
                      return (
                        <span
                          key={f}
                          style={{
                            width: `${ls.length ? (100 * n) / ls.length : 0}%`,
                            background: FIT_COLOUR[f],
                          }}
                        />
                      );
                    })}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleModule(m.id)}
                  className="justify-self-start rounded-md border border-border bg-white px-2.5 py-1 text-xs font-medium text-[#3a3a3a] hover:bg-[#f4f5f7] sm:justify-self-end"
                  aria-pressed={!leftOut}
                  aria-label={
                    leftOut
                      ? `Include ${m.name} in this scenario`
                      : `Leave ${m.name} out of this scenario`
                  }
                >
                  {leftOut ? "Include" : "Leave out"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
      <OutsideCards outside={scope?.outside ?? []} />
    </div>
  );
}

/** Outside-the-programme system cards → Decisions (open or stay-as-is, reopenable). */
function OutsideCards({ outside }: { outside: Outside[] }) {
  const s = useSession();
  const items = outside
    .map((o, index) => ({ o, index }))
    .filter((x) => x.o?.name);
  const [openAt, setOpenAt] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const open = openAt != null ? items.find((x) => x.index === openAt) : undefined;
  const decisionId = open ? outsideDecisionId(open.o.name) : "";
  const dec = decisionId ? decisionStatusOf(s.tracker, decisionId) : "Open";
  const history = (s.tracker.tasks[decisionId]?.comments ?? []).slice().reverse();

  if (!items.length) return null;

  return (
    <>
      <div className="relative grid gap-3 md:grid-cols-3 lg:col-span-2">
        {items.map(({ o, index }) => {
          const id = outsideDecisionId(o.name);
          const status = decisionStatusOf(s.tracker, id);
          return (
            <button
              key={`${o.name}-${index}`}
              type="button"
              onClick={() => {
                setOpenAt(index);
                setNoteDraft(o.note ?? "");
              }}
              className={`rounded-lg border border-dashed border-border p-4 text-left text-sm transition hover:border-[oklch(0.19_0.055_265)]/45 hover:bg-[#fafbfd] ${
                status === "Made" ? "bg-[#f7faf8]" : "bg-white"
              }`}
              aria-label={`${o.name}: ${o.kind === "stays" ? "Stays as it is" : "Not decided"}. Open decision.`}
            >
              <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                {o.kind === "stays" ? "Stays as it is" : "Not decided"}
              </p>
              <p className="mt-1 font-semibold">{o.name}</p>
              <p className="mt-0.5 text-muted-foreground">{o.note}</p>
              <p className="mt-2 text-[11px] font-medium text-[#3f5d8c]">
                {o.kind === "undecided" ? "Open decision →" : "View / reopen decision →"}
              </p>
            </button>
          );
        })}
      </div>

      <Dialog
        open={openAt != null}
        onOpenChange={(next) => {
          if (!next) setOpenAt(null);
        }}
      >
        <DialogContent className="max-w-lg">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-xl leading-snug">
                  {open.o.name}
                </DialogTitle>
                <DialogDescription>
                  {open.o.kind === "stays"
                    ? "Decided: stays as it is. You can reopen or change the note; earlier wording is kept in history."
                    : "Not decided yet — this is an open decision on the plan. Record that it stays, or leave it open."}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <div>
                  <label
                    htmlFor="outside-note"
                    className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground"
                  >
                    Note
                  </label>
                  <Textarea
                    id="outside-note"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Why it stays, the interface it keeps, or what still needs deciding"
                    className="mt-1.5 min-h-[72px]"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Decision status:{" "}
                  <span className="font-medium text-foreground">
                    {dec === "Made" ? "Made · stays as it is" : "Open"}
                  </span>
                </p>
                {history.length > 0 && (
                  <div>
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                      History
                    </p>
                    <ul className="mt-1.5 max-h-32 space-y-1 overflow-y-auto text-xs text-muted-foreground">
                      {history.map((c) => (
                        <li key={c.id}>
                          <span className="tabular-nums text-[#8a8a8a]">
                            {new Date(c.at).toLocaleString("en-AU", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          {" · "}
                          {c.text}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <Link
                  to="/plan"
                  search={{ decision: decisionId, section: "decisions" }}
                  className="inline-flex text-xs font-medium text-[#3f5d8c] underline-offset-2 hover:underline"
                  onClick={() => setOpenAt(null)}
                >
                  Open in Decisions
                </Link>
              </div>
              <DialogFooter className="gap-2 sm:gap-2">
                {open.o.kind === "stays" ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        editOutside(open.index, { kind: "undecided", note: noteDraft });
                        setOpenAt(null);
                      }}
                    >
                      Reopen as not decided
                    </Button>
                    <Button
                      type="button"
                      onClick={() => {
                        editOutside(open.index, { note: noteDraft });
                        setOpenAt(null);
                      }}
                    >
                      Save note
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        editOutside(open.index, { note: noteDraft });
                        setOpenAt(null);
                      }}
                    >
                      Keep open
                    </Button>
                    <Button
                      type="button"
                      onClick={() => {
                        editOutside(open.index, { kind: "stays", note: noteDraft });
                        setOpenAt(null);
                      }}
                    >
                      Stays as it is
                    </Button>
                  </>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Clickable count that peeks the lines or maps behind a module card. */
function ModulePeek({
  kind,
  open,
  count,
  label,
  title,
  onOpen,
  onClose,
  children,
}: {
  kind: ScopePeek;
  open: boolean;
  count: number;
  label: string;
  title: string;
  onOpen: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) onOpen();
        else onClose();
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={count === 0}
          aria-label={title}
          aria-expanded={open}
          data-peek={kind}
          onClick={(e) => e.stopPropagation()}
          className="rounded-sm underline decoration-transparent underline-offset-2 transition hover:text-foreground hover:decoration-current focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:no-underline"
        >
          {label}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[min(22rem,calc(100vw-2rem))] p-3"
        onClick={(e) => e.stopPropagation()}
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <p className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
          {title}
        </p>
        {children}
      </PopoverContent>
    </Popover>
  );
}
