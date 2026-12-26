import { useEffect, useMemo, useState, type ReactNode } from "react";

import {
  asImpacts,
  asPersonas,
  asRequirements,
  asStakeholders,
  asWorkshops,
  type PartialMap,
} from "@/lib/import/process-map";
import { comesFrom, stepNumbers } from "@/lib/import/phase2";

/**
 * BA elicitation layers that sit under the process swimlanes: stakeholders
 * (with RACI), personas, change impact, workshops and requirements. Process
 * swimlanes stay the primary diagram; these bands make the map more than a
 * process picture.
 */

export const MAP_LAYER_IDS = [
  "stakeholders",
  "personas",
  "impacts",
  "workshops",
  "requirements",
] as const;

export type MapLayerId = (typeof MAP_LAYER_IDS)[number];

const LABELS: Record<MapLayerId, string> = {
  stakeholders: "Stakeholders & RACI",
  personas: "Personas",
  impacts: "Change impact",
  workshops: "Workshops",
  requirements: "Requirements",
};

const RACI_LABEL: Record<"R" | "A" | "C" | "I", string> = {
  R: "Responsible",
  A: "Accountable",
  C: "Consulted",
  I: "Informed",
};

const PHASE_LABEL: Record<string, string> = {
  initiation: "Initiation",
  planning: "Planning",
  elicitation: "Elicitation",
  validation: "Validation",
};

const sevCls = (s: string) =>
  s === "high"
    ? "border-[#ff6464]/50 bg-[#ffc6c6]/50 text-[#8a1f1f]"
    : s === "medium"
      ? "border-[#fe9f4d]/50 bg-[#fff5ed] text-[#b25a12]"
      : s === "low"
        ? "border-[#2dc75c]/40 bg-[#adf0c7]/40 text-[#0c4a22]"
        : "border-[#d0d7e2] bg-[#f7f8fa] text-[#4a4a4a]";

type Props = {
  map: PartialMap;
  /** While the map is still streaming, keep bands quiet. */
  live?: boolean;
};

export function MapLayers({ map, live = false }: Props) {
  const stakeholders = useMemo(() => asStakeholders(map), [map]);
  const personas = useMemo(() => asPersonas(map), [map]);
  const impacts = useMemo(() => asImpacts(map), [map]);
  const workshops = useMemo(() => asWorkshops(map), [map]);
  const requirements = useMemo(() => {
    const nums = stepNumbers(map);
    return asRequirements(map).map((r) => ({ ...r, from: comesFrom(r.from, nums) }));
  }, [map]);

  const available = useMemo(() => {
    const n: Record<MapLayerId, number> = {
      stakeholders: stakeholders.length,
      personas: personas.length,
      impacts: impacts.length,
      workshops: workshops.length,
      requirements: requirements.length,
    };
    return MAP_LAYER_IDS.filter((id) => n[id] > 0);
  }, [stakeholders, personas, impacts, workshops, requirements]);

  const [on, setOn] = useState<Set<MapLayerId>>(() => new Set());
  const [primed, setPrimed] = useState(false);
  useEffect(() => {
    if (primed || !available.length) return;
    setOn(new Set(available.filter((id) => id === "stakeholders" || id === "impacts" || id === "workshops")));
    setPrimed(true);
  }, [available, primed]);

  if (!available.length) {
    if (live) return null;
    return (
      <div className="mt-4 rounded-lg border border-dashed border-[#d0d7e2] bg-[#fafbfc] px-4 py-3 text-sm text-[#6b6b6b]">
        Stakeholders, personas, change impact, workshops and requirements will appear here once
        the notes support them — process swimlanes stay above.
      </div>
    );
  }

  const toggle = (id: MapLayerId) =>
    setOn((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const shown = available.filter((id) => on.has(id));

  return (
    <div className="mt-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#33415c]">
          Map layers
        </p>
        <span className="text-xs text-[#6b6b6b]">
          Process swimlanes stay above · BA elicitation beside them
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5 print:hidden">
        {available.map((id) => {
          const active = on.has(id);
          const count =
            id === "stakeholders"
              ? stakeholders.length
              : id === "personas"
                ? personas.length
                : id === "impacts"
                  ? impacts.length
                  : id === "workshops"
                    ? workshops.length
                    : requirements.length;
          return (
            <button
              key={id}
              type="button"
              onClick={() => toggle(id)}
              aria-pressed={active}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                active
                  ? "border-[#659df2] bg-[#f0f5fd] text-[#1a1a1a]"
                  : "border-[#d0d7e2] bg-white text-[#4a4a4a] hover:border-[#659df2]"
              }`}
            >
              {LABELS[id]}
              <span className="ml-1.5 text-[#6b6b6b]">{count}</span>
            </button>
          );
        })}
      </div>

      {shown.length === 0 ? (
        <p className="text-sm text-[#6b6b6b]">Turn on a layer to see it under the swimlanes.</p>
      ) : (
        <div className="space-y-3">
          {shown.includes("stakeholders") && (
            <LayerBand title="Stakeholders & RACI" count={stakeholders.length}>
              <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {stakeholders.map((s) => (
                  <li
                    key={s.id}
                    className="rounded-md border border-[#c6dcff] bg-[#f0f5fd]/70 px-3 py-2.5 text-sm"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-[#1a1a1a]">{s.name}</span>
                      {s.raci === "R" || s.raci === "A" || s.raci === "C" || s.raci === "I" ? (
                        <span
                          className="rounded border border-[#659df2]/60 bg-white px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-[#33415c]"
                          title={RACI_LABEL[s.raci]}
                        >
                          {s.raci}
                        </span>
                      ) : null}
                      {s.impact ? (
                        <span
                          className={`rounded-full border px-1.5 py-0.5 text-[10px] capitalize ${sevCls(s.impact)}`}
                        >
                          {s.impact} impact
                        </span>
                      ) : null}
                    </div>
                    {s.area ? <p className="mt-0.5 text-xs text-[#4a4a4a]">{s.area}</p> : null}
                    {s.does ? <p className="mt-1 text-[#4a4a4a]">{s.does}</p> : null}
                    {s.note ? <p className="mt-1 text-xs text-[#6b6b6b]">{s.note}</p> : null}
                  </li>
                ))}
              </ul>
            </LayerBand>
          )}

          {shown.includes("personas") && (
            <LayerBand title="Personas" count={personas.length}>
              <ul className="grid gap-2 md:grid-cols-2">
                {personas.map((p) => (
                  <li
                    key={p.id}
                    className="rounded-md border border-[#8f7fee]/35 bg-[#dedaff]/35 px-3 py-2.5 text-sm"
                  >
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-semibold">{p.name}</span>
                      {p.role ? <span className="text-xs text-[#4a4a4a]">{p.role}</span> : null}
                      {p.attitude ? (
                        <span className="text-[10px] capitalize text-[#6b6b6b]">{p.attitude}</span>
                      ) : null}
                    </div>
                    {p.represents ? (
                      <p className="mt-0.5 text-xs text-[#6b6b6b]">Represents {p.represents}</p>
                    ) : null}
                    {p.today ? (
                      <p className="mt-1 text-[#4a4a4a]">
                        <span className="font-medium text-[#1a1a1a]">Today: </span>
                        {p.today}
                      </p>
                    ) : null}
                    {p.needs ? (
                      <p className="mt-0.5 text-[#4a4a4a]">
                        <span className="font-medium text-[#1a1a1a]">Needs: </span>
                        {p.needs}
                      </p>
                    ) : null}
                    {p.change ? (
                      <p className="mt-0.5 text-[#4a4a4a]">
                        <span className="font-medium text-[#1a1a1a]">Change: </span>
                        {p.change}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </LayerBand>
          )}

          {shown.includes("impacts") && (
            <LayerBand title="Change impact" count={impacts.length}>
              {map.changeImpact?.trim() && impacts.some((i) => i.id !== "impact-summary") ? (
                <p className="mb-2 text-sm leading-relaxed text-[#4a4a4a]">{map.changeImpact}</p>
              ) : null}
              <ul className="space-y-2">
                {impacts.map((i) => (
                  <li
                    key={i.id}
                    className="rounded-md border border-[#ffdc4a]/70 bg-[#fff6b6]/40 px-3 py-2.5 text-sm"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{i.who}</span>
                      {i.area ? <span className="text-xs text-[#4a4a4a]">{i.area}</span> : null}
                      {i.severity ? (
                        <span
                          className={`rounded-full border px-1.5 py-0.5 text-[10px] capitalize ${sevCls(i.severity)}`}
                        >
                          {i.severity}
                        </span>
                      ) : null}
                    </div>
                    {i.today ? (
                      <p className="mt-1 text-[#4a4a4a]">
                        <span className="font-medium">Today: </span>
                        {i.today}
                      </p>
                    ) : null}
                    {i.tomorrow ? (
                      <p className="mt-0.5 text-[#4a4a4a]">
                        <span className="font-medium">With the ERP: </span>
                        {i.tomorrow}
                      </p>
                    ) : null}
                    {(i.training || i.readiness) && (
                      <p className="mt-1 text-xs text-[#6b6b6b]">
                        {[i.training && `Training: ${i.training}`, i.readiness && `Readiness: ${i.readiness}`]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </LayerBand>
          )}

          {shown.includes("workshops") && (
            <LayerBand title="Workshops & elicitation" count={workshops.length}>
              <ul className="space-y-2">
                {workshops.map((w) => (
                  <li
                    key={w.id}
                    className="rounded-md border border-[#d0d7e2] bg-white px-3 py-2.5 text-sm"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{w.name}</span>
                      {w.phase ? (
                        <span className="rounded-full border border-[#d0d7e2] bg-[#f7f8fa] px-1.5 py-0.5 text-[10px] font-medium text-[#33415c]">
                          {PHASE_LABEL[w.phase] ?? w.phase}
                        </span>
                      ) : null}
                    </div>
                    {w.purpose ? <p className="mt-1 text-[#4a4a4a]">{w.purpose}</p> : null}
                    <p className="mt-1 text-xs text-[#6b6b6b]">
                      {[w.attendees && `Who: ${w.attendees}`, w.outputs && `Leaves with: ${w.outputs}`]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            </LayerBand>
          )}

          {shown.includes("requirements") && (
            <LayerBand title="Requirements from the notes" count={requirements.length}>
              <ul className="space-y-1.5">
                {requirements.map((r) => (
                  <li
                    key={r.id}
                    className="flex flex-wrap items-start gap-2 rounded-md border border-[#d0d7e2] bg-white px-3 py-2 text-sm"
                  >
                    <span className="min-w-0 flex-1">{r.text}</span>
                    <span className="shrink-0 text-[10px] uppercase tracking-wide text-[#6b6b6b]">
                      {[r.kind, r.status, r.from].filter(Boolean).join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
            </LayerBand>
          )}
        </div>
      )}
    </div>
  );
}

function LayerBand({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-lg border border-[#e3e8f0] bg-white">
      <header className="flex items-baseline justify-between gap-2 border-b border-[#e3e8f0] bg-[#f7f8fa] px-3 py-2">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#33415c]">{title}</h3>
        <span className="text-[11px] text-[#6b6b6b]">{count}</span>
      </header>
      <div className="p-3">{children}</div>
    </section>
  );
}
