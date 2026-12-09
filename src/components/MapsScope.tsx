import { Download } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { ErrorNote, NextBanner, PageHead, stepIndex, StepChips } from "@/components/delivery";
import { ScopeTabs } from "@/components/ScopeTabs";
import { useLens } from "@/lib/import/lens";
import { Button } from "@/components/ui/button";
import {
  fitLabel,
  FITS,
  inputsNow,
  restorePhase,
  stampPhase,
  startScope,
  type Fit,
  type Scope,
  type ScopeLine,
} from "@/lib/import/phase2";
import { setSession, useSession } from "@/lib/import/session";
import { downloadXlsx, exportStem } from "@/lib/xlsx-write";
import { Versions } from "@/components/Versions";
import { AiWorking, GenerateCard } from "@/components/AiWorking";
import { stopGenerating } from "@/lib/import/versions";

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

  const lens = useLens();
  const lensKey = lens.picked.join("|");
  const lines = useMemo(
    () => (scope?.lines ?? []).filter((l) => l?.id && l.text && l.module && lens.inLens(l.map)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scope, lensKey, s.runs],
  );
  const modules = useMemo(
    () =>
      (scope?.modules ?? []).filter(
        (m) => m?.id && m.name && (lens.all || lines.some((l) => l.module === m.id)),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scope, lines],
  );
  const [picked, setPicked] = useState<string | null>(null);
  const [hoverMap, setHoverMap] = useState<string | null>(null);
  const module = modules.find((m) => m.id === picked) ?? modules[0];
  const info = useMemo(() => stepIndex(s.runs), [s.runs]);
  const tally = FITS.map((f) => ({ f, n: lines.filter((l) => l.fit === f).length }));
  const vendor =
    s.intake.vendor && !/not chosen|another/i.test(s.intake.vendor) ? s.intake.vendor : "";

  const setFit = (id: string, fit: Fit) =>
    setSession((cur) =>
      cur.scope.data
        ? {
            scope: {
              ...cur.scope,
              data: {
                ...cur.scope.data,
                lines: cur.scope.data.lines.map((l) => (l.id === id ? { ...l, fit } : l)),
              },
            },
          }
        : {},
    );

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
          ],
          widths: [8, 22, 60, 36, 14, 20, 50],
          rows: [
            [
              "ID",
              "Module",
              "Scope line",
              "Comes from (map)",
              "Steps",
              "First-pass fit",
              "What to do",
            ],
            ...lines.map((l) => [
              l.id,
              modName.get(l.module) ?? l.module,
              l.text,
              mapName.get(l.map) ?? l.map,
              (l.steps ?? []).join(", "),
              fitLabel[l.fit] ?? l.fit,
              l.todo ?? "",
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
    <div className="space-y-6">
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

      {(modules.length > 0 || working) && (
        <ScopeWeb
          scope={scope ? { ...scope, modules } : scope}
          lines={lines}
          picked={module?.id ?? null}
          hoverMap={hoverMap}
          onModule={setPicked}
          onHoverMap={setHoverMap}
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
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-[#f6f1ea] text-left font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#6b6b6b]">
                <tr>
                  <th className="px-4 py-3 font-normal">Scope line</th>
                  <th className="px-3 py-3 font-normal">Comes from</th>
                  <th className="px-3 py-3 font-normal">First-pass fit</th>
                  <th className="px-4 py-3 font-normal">What to do about it</th>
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
                      onFit={setFit}
                    />
                  ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            First-pass fit is general ERP knowledge, a starting point and not a vendor commitment.
            Change any line, then confirm with your implementer.
          </p>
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
  onFit,
}: {
  l: ScopeLine;
  info: Parameters<typeof StepChips>[0]["info"];
  mapName?: string | undefined;
  onFit: (id: string, fit: Fit) => void;
}) {
  return (
    <tr className="border-t border-[#eef0f4] align-top">
      <td className="px-4 py-3">{l.text}</td>
      <td className="px-3 py-3">
        <StepChips steps={l.steps ?? []} info={info} />
        {mapName && <span className="mt-1 block text-[11px] text-muted-foreground">{mapName}</span>}
      </td>
      <td className="px-3 py-3">
        <select
          value={l.fit}
          onChange={(e) => onFit(l.id, e.target.value as Fit)}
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
      <td className="px-4 py-3 text-[#4a4a4a]">{l.todo}</td>
    </tr>
  );
}

/** Maps on the left, modules on the right, a curve for every map that pulls a module in. */
function ScopeWeb({
  scope,
  lines,
  picked,
  hoverMap,
  onModule,
  onHoverMap,
}: {
  scope: Partial<Scope> | null;
  lines: ScopeLine[];
  picked: string | null;
  hoverMap: string | null;
  onModule: (id: string) => void;
  onHoverMap: (id: string | null) => void;
}) {
  const s = useSession();
  const lens = useLens();
  const done = s.runs.filter((r) => r.status === "done" && lens.inLens(r.id));
  const modules = (scope?.modules ?? []).filter((m) => m?.id && m.name);
  const box = useRef<HTMLDivElement>(null);
  const left = useRef(new Map<string, HTMLElement>());
  const right = useRef(new Map<string, HTMLElement>());
  const [paths, setPaths] = useState<{ map: string; mod: string; d: string }[]>([]);

  const pairs = useMemo(() => {
    const seen = new Set<string>();
    const out: { map: string; mod: string }[] = [];
    for (const l of lines) {
      const k = `${l.map}>${l.module}`;
      if (!seen.has(k)) {
        seen.add(k);
        out.push({ map: l.map, mod: l.module });
      }
    }
    return out;
  }, [lines]);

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

  return (
    <div
      ref={box}
      className="relative grid gap-x-40 gap-y-4 rounded-xl border border-border bg-white p-6 text-[#1a1a1a] lg:grid-cols-2"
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
                <div
                  key={r.id}
                  ref={(el) => {
                    if (el) left.current.set(r.id, el);
                  }}
                  onMouseEnter={() => onHoverMap(r.id)}
                  onMouseLeave={() => onHoverMap(null)}
                  className={`rounded-md border px-3 py-2 text-sm transition ${
                    hoverMap === r.id ? "border-primary bg-primary/10" : "border-border bg-white"
                  }`}
                >
                  {r.map.name ?? r.name}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="relative">
        <p className="label-xs">
          {modules.length} modules in scope · {lines.length} scope lines
        </p>
        <div className="mt-3 space-y-2">
          {modules.map((m) => {
            const ls = lines.filter((l) => l.module === m.id);
            const maps = new Set(ls.map((l) => l.map)).size;
            const lit = picked === m.id || pairs.some((p) => p.mod === m.id && p.map === hoverMap);
            return (
              <button
                type="button"
                key={m.id}
                ref={(el) => {
                  if (el) right.current.set(m.id, el);
                }}
                onClick={() => onModule(m.id)}
                className={`grid w-full grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_minmax(8rem,14rem)] sm:gap-4 rounded-lg border px-4 py-3 text-left transition ${
                  lit
                    ? "border-primary bg-primary/5"
                    : "border-border bg-white hover:border-primary/50"
                }`}
              >
                <span>
                  <span className="block font-medium">{m.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {ls.length} scope line{ls.length === 1 ? "" : "s"} · pulled in by {maps} map
                    {maps === 1 ? "" : "s"}
                  </span>
                </span>
                <span className="flex h-1.5 overflow-hidden rounded-full bg-[#e3e8f0]">
                  {FITS.map((f) => {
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
              </button>
            );
          })}
        </div>
      </div>
      {(scope?.outside ?? []).filter((o) => o?.name).length > 0 && (
        <div className="relative grid gap-3 md:grid-cols-3 lg:col-span-2">
          {(scope?.outside ?? [])
            .filter((o) => o?.name)
            .map((o) => (
              <div
                key={o.name}
                className="rounded-lg border border-dashed border-border p-4 text-sm"
              >
                <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                  {o.kind === "stays" ? "Stays as it is" : "Not decided"}
                </p>
                <p className="mt-1 font-semibold">{o.name}</p>
                <p className="mt-0.5 text-muted-foreground">{o.note}</p>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
