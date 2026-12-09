/**
 * Lean Plan / Deliver subsections beyond the flat task list:
 * milestones, decisions, dependencies, risks, cutover/comms.
 * Brief lines persist per scenario via session.brief.
 */

import { Check, Plus, Trash2 } from "lucide-react";
import type { ReactNode } from "react";

import { Panel, levelCls, statusCls } from "@/components/delivery";
import { Commentable } from "@/components/StepChat";
import { Button } from "@/components/ui/button";
import type { BriefKey, BriefLine, PlanBrief } from "@/lib/import/brief";
import {
  setRisk,
  setTask,
  statusOf,
  TASK_STATUSES,
  type Plan,
  type PlanTask,
  type TaskStatus,
  type Tracker,
} from "@/lib/import/phase2";
import {
  addBriefLine,
  removeBriefLine,
  setBriefLine,
  toggleBriefDone,
} from "@/lib/import/scenarios";

const SECTIONS = [
  { id: "milestones", label: "Milestones" },
  { id: "workstreams", label: "Workstreams" },
  { id: "decisions", label: "Decisions" },
  { id: "dependencies", label: "Dependencies" },
  { id: "risks", label: "Risks" },
  { id: "resources", label: "Resources" },
  { id: "cutover", label: "Cutover & comms" },
  { id: "tasks", label: "Tasks" },
] as const;

export function SectionNav({
  hide,
}: {
  hide?: Partial<Record<(typeof SECTIONS)[number]["id"], boolean>>;
}) {
  const items = SECTIONS.filter((s) => !hide?.[s.id]);
  return (
    <nav
      aria-label="Plan sections"
      className="flex flex-wrap gap-x-4 gap-y-1 border-b border-border/70 pb-3 text-[13px] text-muted-foreground"
    >
      {items.map((s) => (
        <a
          key={s.id}
          href={`#${s.id}`}
          className="hover:text-foreground"
        >
          {s.label}
        </a>
      ))}
    </nav>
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
  cutover: "Go-live weekend, go/no-go, stakeholder and hypercare comms",
};

export function BriefLinesPanel({
  briefKey,
  lines,
  track,
  onSuggest,
  suggestLabel,
  empty,
}: {
  briefKey: BriefKey;
  lines: BriefLine[];
  /** Deliver mode: show done toggles. */
  track?: boolean;
  onSuggest?: (() => void) | undefined;
  suggestLabel?: string | undefined;
  empty?: string | undefined;
}) {
  const open = lines.filter((l) => !l.done).length;
  return (
    <Panel className="!p-0 overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-[#eef0f4] px-4 py-3">
        <Button type="button" size="sm" variant="outline" onClick={() => addBriefLine(briefKey)}>
          <Plus className="size-3.5" /> Add
        </Button>
        {onSuggest && !lines.length && (
          <Button type="button" size="sm" variant="ghost" onClick={onSuggest}>
            {suggestLabel ?? "Suggest"}
          </Button>
        )}
        {track && lines.length > 0 && (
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
        <ul className="divide-y divide-[#eef0f4]">
          {lines.map((row) => (
            <BriefRow
              key={row.id}
              briefKey={briefKey}
              row={row}
              {...(track ? { track: true } : {})}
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
}: {
  briefKey: BriefKey;
  row: BriefLine;
  track?: boolean;
}) {
  const done = !!row.done;
  return (
    <li
      className={`flex flex-wrap items-start gap-2 px-4 py-2.5 text-sm ${done ? "opacity-55" : ""}`}
    >
      {track && (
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
}: {
  decisions: PlanTask[];
  tracker: Tracker;
  track?: boolean;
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
  return (
    <Panel aside={`${decisions.length}`}>
      <ul className="divide-y divide-[#eef0f4]">
        {decisions.map((t) => {
          const st = statusOf(tracker, t.id);
          const done = st === "Done";
          return (
            <li
              key={t.id}
              className={`flex flex-wrap items-start gap-3 py-2.5 text-sm first:pt-0 last:pb-0 ${
                done ? "opacity-55" : ""
              }`}
            >
              <div className="min-w-0 flex-1">
                <Commentable kind="task" id={t.id} label={t.title} className="pr-8">
                  <p className={`font-medium ${done ? "line-through" : ""}`}>{t.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Gate {t.gate} · {t.workstream}
                    {t.owner ? ` · ${t.owner}` : ""}
                    {t.from ? ` · from ${t.from}` : ""}
                  </p>
                </Commentable>
              </div>
              {track ? (
                <div className="flex flex-wrap items-center gap-2">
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
                    aria-label={`Status of ${t.title}`}
                  >
                    {TASK_STATUSES.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </div>
              ) : (
                <span className="rounded-full bg-[#fff1c2] px-2 py-0.5 text-[11px] text-[#7a5a00]">
                  Decision
                </span>
              )}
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
  const open = plan.risks.filter((r) => !tracker.risks[r.id]?.closed).length;
  if (!plan.risks.length) {
    return (
      <Panel>
        <p className="text-sm text-muted-foreground">No risks recorded on this plan yet.</p>
      </Panel>
    );
  }
  return (
    <Panel aside={track ? `${open} open` : `${plan.risks.length}`}>
      <ul className="space-y-3 text-sm">
        {plan.risks.map((r) => {
          const closed = !!tracker.risks[r.id]?.closed;
          return (
            <li
              key={r.id}
              data-search-id={`risk:${r.id}`}
              className={`border-b border-[#eef0f4] pb-3 last:border-0 ${closed ? "opacity-50" : ""}`}
            >
              <Commentable kind="risk" id={r.id} label={r.title} className="pr-8">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs capitalize ${levelCls[r.level] ?? ""}`}
                  >
                    {r.level}
                  </span>
                  {track && (
                    <button
                      type="button"
                      onClick={() => setRisk(r.id, { closed: !closed })}
                      className="text-xs text-muted-foreground underline hover:text-foreground print:hidden"
                    >
                      {closed ? "Reopen" : "Close"}
                    </button>
                  )}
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
    cutover: brief.cutover.length,
    cutoverOpen: brief.cutover.filter((x) => !x.done).length,
    milestonesOpen: brief.milestones.filter((x) => !x.done).length,
    dependenciesOpen: brief.dependencies.filter((x) => !x.done).length,
  };
}
