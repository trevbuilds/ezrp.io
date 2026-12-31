/**
 * Lean Plan / Deliver subsections beyond the flat task list:
 * milestones, decisions, dependencies, risks, cutover/comms.
 * Brief lines persist per scenario via session.brief.
 * Left section nav scrolls the stack; decisions/deps/risks carry status.
 * Active section can live in `?section=` for share and browser history.
 */

import { Check, Plus, Trash2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Panel, levelCls, statusCls } from "@/components/delivery";
import { Commentable } from "@/components/StepChat";
import { Button } from "@/components/ui/button";
import {
  DEP_STATUSES,
  type BriefKey,
  type BriefLine,
  type DepStatus,
  type PlanBrief,
} from "@/lib/import/brief";
import {
  DECISION_STATUSES,
  RISK_STATUSES,
  decisionStatusOf,
  isRiskOpen,
  riskStatusOf,
  setRisk,
  setTask,
  statusOf,
  TASK_STATUSES,
  type DecisionStatus,
  type Plan,
  type PlanTask,
  type RiskStatus,
  type TaskStatus,
  type Tracker,
} from "@/lib/import/phase2";
import { PLAN_SECTIONS, type PlanSectionId } from "@/lib/import/programme-url";
import {
  addBriefLine,
  removeBriefLine,
  setBriefLine,
  toggleBriefDone,
} from "@/lib/import/scenarios";

const SECTION_LABEL: Record<PlanSectionId, string> = {
  milestones: "Milestones",
  workstreams: "Workstreams",
  analysis: "Analysis",
  decisions: "Decisions",
  dependencies: "Dependencies",
  risks: "Risks",
  resources: "Resources",
  cutover: "Cutover",
  tasks: "Tasks",
};

const SECTIONS = PLAN_SECTIONS.map((id) => ({ id, label: SECTION_LABEL[id] }));

export type SectionId = PlanSectionId;

const DEP_STATUS_CLS: Record<DepStatus, string> = {
  Open: "bg-[#fff1c2] text-[#7a5a00]",
  Addressing: "bg-[#f0e9ff] text-[#645185]",
  Addressed: "bg-[#e7f6ec] text-[#1f7a45]",
};

const DECISION_STATUS_CLS: Record<DecisionStatus, string> = {
  Open: "bg-[#fff1c2] text-[#7a5a00]",
  Made: "bg-[#e7f6ec] text-[#1f7a45]",
};

const RISK_STATUS_CLS: Record<RiskStatus, string> = {
  Open: "bg-[#ffe1e1] text-[#b42323]",
  Mitigating: "bg-[#fff1c2] text-[#7a5a00]",
  Closed: "bg-[#e7f6ec] text-[#1f7a45]",
};

function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0] ?? "");
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const seen = new Map<string, number>();
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          seen.set(e.target.id, e.intersectionRatio);
        }
        let best = ids[0] ?? "";
        let bestR = -1;
        for (const id of ids) {
          const r = seen.get(id) ?? 0;
          if (r > bestR) {
            bestR = r;
            best = id;
          }
        }
        if (bestR > 0) setActive(best);
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    }
    return () => obs.disconnect();
  }, [ids.join("|")]);
  return active;
}

export function SectionNav({
  hide,
  section,
  onSection,
}: {
  hide?: Partial<Record<SectionId, boolean>>;
  /** URL-backed section (`?section=`). When set, wins over scroll spy for highlight. */
  section?: SectionId | undefined;
  /** Push section into the address bar and scroll. */
  onSection?: ((id: SectionId) => void) | undefined;
}) {
  const items = SECTIONS.filter((s) => !hide?.[s.id]);
  const observed = useActiveSection(items.map((s) => s.id));
  const active =
    section && items.some((s) => s.id === section) ? section : observed;
  return (
    <nav
      aria-label="Plan sections"
      className="flex shrink-0 gap-1 overflow-x-auto pb-1 print:hidden lg:sticky lg:top-24 lg:w-40 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0 lg:self-start"
    >
      {items.map((s) => {
        const on = active === s.id;
        return (
          <a
            key={s.id}
            href={`?section=${s.id}#${s.id}`}
            onClick={(e) => {
              if (!onSection) return;
              e.preventDefault();
              onSection(s.id);
              document.getElementById(s.id)?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              });
            }}
            className={`shrink-0 rounded-md px-3 py-1.5 text-sm font-medium lg:w-full ${
              on
                ? "bg-[oklch(0.19_0.03_165)] text-white"
                : "text-muted-foreground hover:bg-[oklch(0.96_0.003_165)] hover:text-foreground"
            }`}
          >
            {s.label}
          </a>
        );
      })}
    </nav>
  );
}

/** Left nav + stacked section content (Plan and Deliver share this shell). */
export function PlanSectionShell({
  hide,
  section,
  onSection,
  children,
}: {
  hide?: Partial<Record<SectionId, boolean>>;
  section?: SectionId | undefined;
  onSection?: ((id: SectionId) => void) | undefined;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-6">
      <SectionNav
        {...(hide ? { hide } : {})}
        {...(section ? { section } : {})}
        {...(onSection ? { onSection } : {})}
      />
      <div className="min-w-0 flex-1 space-y-8">{children}</div>
    </div>
  );
}

export function SectionAnchor({
  id,
  title,
  aside,
  children,
}: {
  id: string;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-28 space-y-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-[13px] font-medium tracking-[0.04em] text-muted-foreground uppercase">
          {title}
        </h2>
        {aside != null && aside !== "" && (
          <span className="text-sm text-muted-foreground">{aside}</span>
        )}
      </div>
      {children}
    </section>
  );
}

const HINTS: Record<BriefKey, string> = {
  milestones: "Gate outcomes and checkpoints for this scenario",
  dependencies: "What must land before other work can move",
  analysis:
    "BA initiation, planning and elicitation: workshops, RACI, personas, requirements, change impact",
  cutover: "Go-live on a work day, go/no-go, stakeholder and hypercare comms",
};

export function BriefLinesPanel({
  briefKey,
  lines,
  track,
  onSuggest,
  suggestLabel,
  empty,
  tasks,
}: {
  briefKey: BriefKey;
  lines: BriefLine[];
  /** Deliver mode: show done toggles. */
  track?: boolean;
  onSuggest?: (() => void) | undefined;
  suggestLabel?: string | undefined;
  empty?: string | undefined;
  /** Plan tasks — used on Dependencies to link resolving work. */
  tasks?: PlanTask[] | undefined;
}) {
  const open = lines.filter((l) => !l.done && l.status !== "Addressed").length;
  const deps = briefKey === "dependencies";
  return (
    <Panel className="!p-0 overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-[#eef1ef] px-4 py-3">
        <Button type="button" size="sm" variant="outline" onClick={() => addBriefLine(briefKey)}>
          <Plus className="size-3.5" /> Add
        </Button>
        {onSuggest && !lines.length && (
          <Button type="button" size="sm" variant="ghost" onClick={onSuggest}>
            {suggestLabel ?? "Suggest"}
          </Button>
        )}
        {(track || deps) && lines.length > 0 && (
          <span className="ml-auto text-xs text-muted-foreground">
            {open} open · {lines.length - open} done
          </span>
        )}
      </div>
      {lines.length === 0 ? (
        <p className="px-4 py-5 text-sm text-muted-foreground">
          {empty ?? HINTS[briefKey]}
        </p>
      ) : (
        <ul className="divide-y divide-[#eef1ef]">
          {lines.map((row) => (
            <BriefRow
              key={row.id}
              briefKey={briefKey}
              row={row}
              {...(track ? { track: true } : {})}
              {...(tasks ? { tasks } : {})}
            />
          ))}
        </ul>
      )}
    </Panel>
  );
}

function BriefRow({
  briefKey,
  row,
  track,
  tasks,
}: {
  briefKey: BriefKey;
  row: BriefLine;
  track?: boolean;
  tasks?: PlanTask[];
}) {
  const deps = briefKey === "dependencies";
  const depStatus: DepStatus = row.status ?? (row.done ? "Addressed" : "Open");
  const done = !!row.done || depStatus === "Addressed";
  const linked = tasks?.find((t) => t.id === row.taskId);
  return (
    <li
      className={`flex flex-wrap items-start gap-2 px-4 py-2.5 text-sm ${done ? "opacity-55" : ""}`}
    >
      {track && !deps && (
        <button
          type="button"
          onClick={() => toggleBriefDone(briefKey, row.id)}
          className={`mt-1 grid size-5 shrink-0 place-items-center rounded-full border ${
            done
              ? "border-foreground bg-foreground text-background"
              : "border-border text-transparent hover:border-foreground"
          }`}
          aria-label={done ? "Mark open" : "Mark done"}
        >
          <Check className="size-3" />
        </button>
      )}
      <div className="min-w-0 flex-1 space-y-1.5">
        <input
          value={row.text}
          onChange={(e) => setBriefLine(briefKey, row.id, { text: e.target.value })}
          placeholder="What needs to happen"
          className={`w-full bg-transparent font-medium outline-none placeholder:text-muted-foreground/70 ${
            done ? "line-through" : ""
          }`}
        />
        <div className="flex flex-wrap gap-2">
          {deps && (
            <select
              value={depStatus}
              onChange={(e) =>
                setBriefLine(briefKey, row.id, { status: e.target.value as DepStatus })
              }
              className={`rounded-full border-0 px-2 py-0.5 text-xs ${DEP_STATUS_CLS[depStatus]}`}
              aria-label={`Status of ${row.text || "dependency"}`}
            >
              {DEP_STATUSES.map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>
          )}
          {deps && tasks && tasks.length > 0 && (
            <select
              value={row.taskId ?? ""}
              onChange={(e) => setBriefLine(briefKey, row.id, { taskId: e.target.value })}
              className="max-w-[16rem] rounded border border-transparent bg-transparent px-1 py-0.5 text-xs text-[#4a4a4a] hover:border-border focus:border-border"
              aria-label="Resolving work"
            >
              <option value="">Link resolving work…</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id} · {t.title.length > 48 ? `${t.title.slice(0, 48)}…` : t.title}
                </option>
              ))}
            </select>
          )}
          {deps && linked && (
            <a
              href={`#tasks`}
              className="rounded border border-border/70 px-1.5 py-0.5 font-mono text-[11px] text-[#645185] underline-offset-2 hover:underline"
              title={linked.title}
            >
              {linked.id}
            </a>
          )}
          <input
            value={row.owner ?? ""}
            onChange={(e) => setBriefLine(briefKey, row.id, { owner: e.target.value })}
            placeholder="Owner"
            className="w-36 rounded border border-transparent bg-transparent px-1 py-0.5 text-xs text-[#4a4a4a] hover:border-border focus:border-border"
          />
          <input
            value={row.due ?? ""}
            onChange={(e) => setBriefLine(briefKey, row.id, { due: e.target.value })}
            placeholder="Due"
            className="w-32 rounded border border-transparent bg-transparent px-1 py-0.5 text-xs text-[#4a4a4a] hover:border-border focus:border-border"
          />
          <input
            value={row.note ?? ""}
            onChange={(e) => setBriefLine(briefKey, row.id, { note: e.target.value })}
            placeholder="Note"
            className="min-w-[8rem] flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 text-xs text-[#4a4a4a] hover:border-border focus:border-border"
          />
        </div>
      </div>
      <button
        type="button"
        onClick={() => removeBriefLine(briefKey, row.id)}
        className="mt-0.5 rounded p-1 text-muted-foreground hover:bg-[#f4f5f7]"
        aria-label="Remove"
      >
        <Trash2 className="size-3.5" />
      </button>
    </li>
  );
}

export function DecisionsPanel({
  decisions,
  tracker,
  track,
  focus,
  onFocus,
}: {
  decisions: PlanTask[];
  tracker: Tracker;
  track?: boolean;
  /** Deep-link focus from `?decision=`. */
  focus?: string | undefined;
  onFocus?: ((id: string | undefined) => void) | undefined;
}) {
  if (!decisions.length) {
    return (
      <Panel>
        <p className="text-sm text-muted-foreground">
          No decisions in this plan yet. Decision tasks appear here when the plan is built.
        </p>
      </Panel>
    );
  }
  const open = decisions.filter((t) => decisionStatusOf(tracker, t.id) === "Open").length;
  return (
    <Panel aside={`${open} open · ${decisions.length}`}>
      <ul className="divide-y divide-[#eef1ef]">
        {decisions.map((t) => {
          const dec = decisionStatusOf(tracker, t.id);
          const made = dec === "Made";
          const st = statusOf(tracker, t.id);
          const lit = focus === t.id;
          return (
            <li
              key={t.id}
              data-search-id={`decision:${t.id}`}
              role={onFocus ? "button" : undefined}
              tabIndex={onFocus ? 0 : undefined}
              onClick={
                onFocus
                  ? () => onFocus(focus === t.id ? undefined : t.id)
                  : undefined
              }
              onKeyDown={
                onFocus
                  ? (e) => {
                      // Typing in a field inside the row is typing, not choosing the row.
                      if (e.target !== e.currentTarget) return;
                      if (e.key !== "Enter" && e.key !== " ") return;
                      e.preventDefault();
                      onFocus(focus === t.id ? undefined : t.id);
                    }
                  : undefined
              }
              className={`flex flex-wrap items-start gap-3 py-2.5 text-sm first:pt-0 last:pb-0 ${
                made ? "opacity-55" : ""
              } ${lit ? "rounded-md ring-2 ring-[oklch(0.19_0.03_165)]/35" : ""} ${
                onFocus ? "cursor-pointer" : ""
              }`}
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <Commentable kind="task" id={t.id} label={t.title} className="pr-8">
                  <p className={`font-medium ${made ? "line-through" : ""}`}>{t.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Gate {t.gate} · {t.workstream}
                    {t.owner ? ` · ${t.owner}` : ""}
                    {t.from ? ` · from ${t.from}` : ""}
                  </p>
                </Commentable>
                {made && (
                  <input
                    value={tracker.tasks[t.id]?.choice ?? ""}
                    onChange={(e) => setTask(t.id, { choice: e.target.value })}
                    onClick={(e) => e.stopPropagation()}
                    placeholder="Choice made…"
                    className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-xs text-[#4a4a4a] hover:border-border focus:border-border"
                    aria-label={`Choice for ${t.title}`}
                  />
                )}
                {(tracker.tasks[t.id]?.comments?.length ?? 0) > 0 && (
                  <ul className="space-y-0.5 text-[11px] text-muted-foreground">
                    {[...(tracker.tasks[t.id]?.comments ?? [])]
                      .slice(-3)
                      .reverse()
                      .map((c) => (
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
                )}
              </div>
              <div
                className="flex flex-wrap items-center gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                <select
                  value={dec}
                  onChange={(e) =>
                    setTask(t.id, { decision: e.target.value as DecisionStatus })
                  }
                  className={`rounded-full border-0 px-2 py-0.5 text-xs ${DECISION_STATUS_CLS[dec]}`}
                  aria-label={`Decision status of ${t.title}`}
                >
                  {DECISION_STATUSES.map((x) => (
                    <option key={x} value={x}>
                      {x}
                    </option>
                  ))}
                </select>
                {track && (
                  <>
                    <input
                      value={tracker.tasks[t.id]?.who ?? ""}
                      onChange={(e) => setTask(t.id, { who: e.target.value })}
                      placeholder="Who"
                      className="w-28 rounded border border-transparent bg-transparent px-1.5 py-0.5 text-xs hover:border-border focus:border-border"
                    />
                    <select
                      value={st}
                      onChange={(e) => setTask(t.id, { status: e.target.value as TaskStatus })}
                      className={`rounded-full border-0 px-2 py-0.5 text-xs ${statusCls[st] ?? ""}`}
                      aria-label={`Workflow status of ${t.title}`}
                    >
                      {TASK_STATUSES.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

export function RisksPanel({
  plan,
  tracker,
  track,
}: {
  plan: Plan;
  tracker: Tracker;
  track?: boolean;
}) {
  const open = plan.risks.filter((r) => isRiskOpen(tracker, r.id)).length;
  if (!plan.risks.length) {
    return (
      <Panel>
        <p className="text-sm text-muted-foreground">No risks recorded on this plan yet.</p>
      </Panel>
    );
  }
  return (
    <Panel aside={`${open} open · ${plan.risks.length}`}>
      <ul className="space-y-3 text-sm">
        {plan.risks.map((r) => {
          const st = riskStatusOf(tracker, r.id);
          const closed = st === "Closed";
          return (
            <li
              key={r.id}
              data-search-id={`risk:${r.id}`}
              className={`border-b border-[#eef1ef] pb-3 last:border-0 ${closed ? "opacity-50" : ""}`}
            >
              <Commentable kind="risk" id={r.id} label={r.title} className="pr-8">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs capitalize ${levelCls[r.level] ?? ""}`}
                  >
                    {r.level}
                  </span>
                  <select
                    value={st}
                    onChange={(e) =>
                      setRisk(r.id, { status: e.target.value as RiskStatus })
                    }
                    className={`rounded-full border-0 px-2 py-0.5 text-xs ${RISK_STATUS_CLS[st]}`}
                    aria-label={`Status of risk ${r.title}`}
                  >
                    {RISK_STATUSES.map((x) => (
                      <option key={x} value={x}>
                        {x}
                      </option>
                    ))}
                  </select>
                </div>
                <p className={`mt-1 font-medium ${closed ? "line-through" : ""}`}>
                  {r.id} {r.title}
                </p>
                {track ? (
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    Owner:
                    <input
                      value={tracker.risks[r.id]?.who ?? ""}
                      onChange={(e) => setRisk(r.id, { who: e.target.value })}
                      placeholder={r.owner ? `${r.owner} (name)` : "No owner yet"}
                      className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 hover:border-border focus:border-border"
                    />
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {r.owner} · from {r.from}
                  </p>
                )}
                {r.mitigation && <p className="mt-1 text-xs text-[#4a4a4a]">{r.mitigation}</p>}
                {track && <p className="text-xs text-muted-foreground">from {r.from}</p>}
              </Commentable>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

export function briefCounts(brief: PlanBrief) {
  return {
    milestones: brief.milestones.length,
    dependencies: brief.dependencies.length,
    analysis: brief.analysis.length,
    cutover: brief.cutover.length,
    cutoverOpen: brief.cutover.filter((x) => !x.done).length,
    milestonesOpen: brief.milestones.filter((x) => !x.done).length,
    analysisOpen: brief.analysis.filter((x) => !x.done).length,
    dependenciesOpen: brief.dependencies.filter(
      (x) => !x.done && x.status !== "Addressed",
    ).length,
  };
}
