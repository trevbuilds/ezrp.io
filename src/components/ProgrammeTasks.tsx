/**
 * Jira-like programme tasks: workflow status, assignee, priority, comments,
 * list/board views, filters, and deep-linkable keys. Tracker fields persist
 * per scenario via setTask / addTaskComment.
 */

import { Link } from "@tanstack/react-router";
import { Check, Copy, Link2, MessageSquare, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { Panel, priorityCls, statusCls } from "@/components/delivery";
import { Commentable } from "@/components/StepChat";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  addTaskComment,
  findTask,
  GATES,
  priorityOf,
  projectOf,
  removeTaskComment,
  roleOf,
  setTask,
  statusOf,
  TASK_PRIORITIES,
  TASK_STATUSES,
  taskKey,
  orderClashes,
  waitsFor,
  type Plan,
  type PlanTask,
  type TaskPriority,
  type TaskStatus,
  type Tracker,
  WORKSTREAMS,
} from "@/lib/import/phase2";
import type { MapRun } from "@/lib/import/session";
import { useSession } from "@/lib/import/session";

type ViewMode = "list" | "board";

export type ProgrammeTasksProps = {
  plan: Plan;
  tracker: Tracker;
  /** Default due ISO by task id (from gate windows). */
  dueOf: (id: string) => string;
  /** When set, open that task (id or display key). */
  focus?: string | undefined;
  /** Clear or set the deep-link focus. */
  onFocusChange?: (id: string | undefined) => void;
  /** Limit to one gate; omit for every gate. */
  gate?: number;
  /** Quieter chrome when nested under Plan's gate accordion. */
  compact?: boolean;
  /** Path used when copying a shareable link. */
  linkPath?: "/app/plan" | "/app/deliver";
};

const pill = (on: boolean) =>
  `rounded-full px-3 py-1 text-[13px] font-medium transition ${
    on ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
  }`;

const selectQuiet =
  "rounded border border-transparent bg-transparent px-1.5 py-0.5 text-sm hover:border-border focus:border-border";

function fmtWhen(iso: string): string {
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

export function ProgrammeTasks({
  plan,
  tracker,
  dueOf,
  focus,
  onFocusChange,
  gate,
  compact,
  linkPath = "/app/deliver",
}: ProgrammeTasksProps) {
  const s = useSession();
  const [view, setView] = useState<ViewMode>("list");
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "">("");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "">("");
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [streamFilter, setStreamFilter] = useState("");
  const [gateFilter, setGateFilter] = useState(gate ? String(gate) : "");
  const [copied, setCopied] = useState(false);

  const focused = focus ? findTask(plan, focus) : undefined;

  useEffect(() => {
    if (gate) setGateFilter(String(gate));
  }, [gate]);

  const assignees = useMemo(() => {
    const names = new Set<string>();
    for (const t of plan.tasks) {
      const who = tracker.tasks[t.id]?.who?.trim();
      if (who) names.add(who);
    }
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [plan.tasks, tracker.tasks]);

  const pool = useMemo(
    () => (gate ? plan.tasks.filter((t) => t.gate === gate) : plan.tasks),
    [plan.tasks, gate],
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return pool
      .filter((t) => {
        if (statusFilter && statusOf(tracker, t.id) !== statusFilter) return false;
        if (priorityFilter && priorityOf(tracker, t.id) !== priorityFilter) return false;
        if (assigneeFilter) {
          const who = tracker.tasks[t.id]?.who?.trim() || "";
          if (assigneeFilter === "__unassigned__") {
            if (who) return false;
          } else if (who !== assigneeFilter) return false;
        }
        if (streamFilter && t.workstream !== streamFilter) return false;
        if (gateFilter && String(t.gate) !== gateFilter) return false;
        if (!needle) return true;
        const key = taskKey(plan, t.id).toLowerCase();
        const who = (tracker.tasks[t.id]?.who ?? "").toLowerCase();
        return (
          key.includes(needle) ||
          t.title.toLowerCase().includes(needle) ||
          t.workstream.toLowerCase().includes(needle) ||
          t.from.toLowerCase().includes(needle) ||
          who.includes(needle) ||
          t.id.toLowerCase().includes(needle)
        );
      })
      .slice()
      .sort(
        (a, b) =>
          a.gate - b.gate ||
          TASK_PRIORITIES.indexOf(priorityOf(tracker, a.id)) -
            TASK_PRIORITIES.indexOf(priorityOf(tracker, b.id)) ||
          dueOf(a.id).localeCompare(dueOf(b.id)),
      );
  }, [
    pool,
    tracker,
    plan,
    q,
    statusFilter,
    priorityFilter,
    assigneeFilter,
    streamFilter,
    gateFilter,
    dueOf,
  ]);

  const open = (t: PlanTask) => onFocusChange?.(t.id);
  const close = () => onFocusChange?.(undefined);

  const copyLink = async (t: PlanTask) => {
    const key = taskKey(plan, t.id);
    const params = new URLSearchParams();
    if (s.activeScenarioId) params.set("scenario", s.activeScenarioId);
    params.set("section", "tasks");
    params.set("task", key);
    const url = `${window.location.origin}${linkPath}?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  };

  const filters = (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex rounded-full border border-border p-0.5" role="group" aria-label="View">
        <button type="button" className={pill(view === "list")} onClick={() => setView("list")}>
          List
        </button>
        <button type="button" className={pill(view === "board")} onClick={() => setView("board")}>
          Board
        </button>
      </div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Filter tasks…"
        aria-label="Filter tasks"
        className="h-8 min-w-[10rem] flex-1 rounded-lg border border-border/80 bg-white px-3 text-sm outline-none focus:border-foreground/40"
      />
      <select
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value as TaskStatus | "")}
        className="h-8 rounded-lg border border-border/80 bg-white px-2 text-sm"
        aria-label="Filter by status"
      >
        <option value="">All statuses</option>
        {TASK_STATUSES.map((x) => (
          <option key={x} value={x}>
            {x}
          </option>
        ))}
      </select>
      <select
        value={priorityFilter}
        onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | "")}
        className="h-8 rounded-lg border border-border/80 bg-white px-2 text-sm"
        aria-label="Filter by priority"
      >
        <option value="">All priorities</option>
        {TASK_PRIORITIES.map((x) => (
          <option key={x} value={x}>
            {x}
          </option>
        ))}
      </select>
      <select
        value={assigneeFilter}
        onChange={(e) => setAssigneeFilter(e.target.value)}
        className="h-8 rounded-lg border border-border/80 bg-white px-2 text-sm"
        aria-label="Filter by assignee"
      >
        <option value="">All assignees</option>
        <option value="__unassigned__">Unassigned</option>
        {assignees.map((a) => (
          <option key={a} value={a}>
            {a}
          </option>
        ))}
      </select>
      {!gate && (
        <select
          value={gateFilter}
          onChange={(e) => setGateFilter(e.target.value)}
          className="h-8 rounded-lg border border-border/80 bg-white px-2 text-sm"
          aria-label="Filter by gate"
        >
          <option value="">All gates</option>
          {GATES.map((g, i) => (
            <option key={g} value={String(i + 1)}>
              {i + 1}. {g}
            </option>
          ))}
        </select>
      )}
      <select
        value={streamFilter}
        onChange={(e) => setStreamFilter(e.target.value)}
        className="h-8 rounded-lg border border-border/80 bg-white px-2 text-sm"
        aria-label="Filter by workstream"
      >
        <option value="">All workstreams</option>
        {WORKSTREAMS.map((w) => (
          <option key={w} value={w}>
            {w}
          </option>
        ))}
      </select>
    </div>
  );

  const body =
    view === "board" ? (
      <Board
        tasks={filtered}
        plan={plan}
        tracker={tracker}
        dueOf={dueOf}
        runs={s.runs}
        onOpen={open}
      />
    ) : (
      <TaskTable
        tasks={filtered}
        plan={plan}
        tracker={tracker}
        dueOf={dueOf}
        runs={s.runs}
        showGate={!gate && !gateFilter}
        onOpen={open}
      />
    );

  const sheet = focused ? (
    <TaskSheet
      task={focused}
      plan={plan}
      tracker={tracker}
      dueOf={dueOf}
      runs={s.runs}
      open={!!focused}
      onClose={close}
      onCopy={() => void copyLink(focused)}
      copied={copied}
      linkPath={linkPath}
    />
  ) : null;

  if (compact) {
    return (
      <div className="space-y-3">
        {filters}
        <p className="text-xs text-muted-foreground">
          {filtered.length} of {pool.length} tasks
        </p>
        {body}
        {sheet}
      </div>
    );
  }

  return (
    <Panel aside={`${filtered.length} of ${pool.length}`}>
      <div className="mb-4 space-y-3">{filters}</div>
      {body}
      {sheet}
    </Panel>
  );
}

function TaskTable({
  tasks,
  plan,
  tracker,
  dueOf,
  runs,
  showGate,
  onOpen,
}: {
  tasks: PlanTask[];
  plan: Plan;
  tracker: Tracker;
  dueOf: (id: string) => string;
  runs: MapRun[];
  showGate: boolean;
  onOpen: (t: PlanTask) => void;
}) {
  if (!tasks.length) {
    return <p className="px-1 py-6 text-sm text-muted-foreground">No tasks match these filters.</p>;
  }
  return (
    <div className="-mx-1 overflow-x-auto sm:-mx-0">
      <table className="w-full min-w-[980px] text-sm">
        <thead className="text-left font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#6b6b6b]">
          <tr>
            <th className="px-3 py-2 font-normal">Key</th>
            <th className="px-3 py-2 font-normal">Task</th>
            {showGate && <th className="px-2 py-2 font-normal">Gate</th>}
            <th className="px-2 py-2 font-normal">Priority</th>
            <th className="px-2 py-2 font-normal">Assignee</th>
            <th className="px-2 py-2 font-normal">Due</th>
            <th className="px-2 py-2 font-normal">Status</th>
            <th className="px-3 py-2 font-normal" aria-label="Comments" />
          </tr>
        </thead>
        <tbody>
          {tasks.map((t) => {
            const st = statusOf(tracker, t.id);
            const pri = priorityOf(tracker, t.id);
            const comments = tracker.tasks[t.id]?.comments?.length ?? 0;
            return (
              <tr key={t.id} className="border-t border-[#eef1ef] align-top hover:bg-[#fafafa]">
                <td className="px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => onOpen(t)}
                    className="font-mono text-xs text-[#5a6860] underline-offset-2 hover:underline"
                  >
                    {taskKey(plan, t.id)}
                  </button>
                </td>
                <td className="px-3 py-2.5">
                  <Commentable kind="task" id={t.id} label={t.title} className="pr-8">
                    <button
                      type="button"
                      onClick={() => onOpen(t)}
                      className="text-left font-medium hover:underline"
                    >
                      {t.title}
                    </button>
                    {t.kind !== "task" && (
                      <span className="ml-2 rounded-full bg-[#fff1c2] px-1.5 py-0.5 text-[11px] text-[#7a5a00]">
                        {t.kind === "decision" ? "Decision" : "Test"}
                      </span>
                    )}
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {t.workstream}
                      {t.from ? ` · ${t.from}` : ""}
                      {" · "}
                      {projectOf(t, runs)}
                    </span>
                  </Commentable>
                </td>
                {showGate && <td className="px-2 py-2.5 text-[#4a4a4a]">{t.gate}</td>}
                <td className="px-2 py-2">
                  <select
                    value={pri}
                    onChange={(e) => setTask(t.id, { priority: e.target.value as TaskPriority })}
                    className={`${selectQuiet} font-medium ${priorityCls[pri] ?? ""}`}
                    aria-label={`Priority of ${t.title}`}
                  >
                    {TASK_PRIORITIES.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </td>
                <td className="px-2 py-2">
                  <input
                    key={tracker.tasks[t.id]?.who ?? ""}
                    defaultValue={tracker.tasks[t.id]?.who ?? ""}
                    onBlur={(e) => {
                      const who = e.target.value.trim();
                      if (who !== (tracker.tasks[t.id]?.who ?? "")) setTask(t.id, { who });
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                    }}
                    placeholder={t.owner || "Name"}
                    className="w-32 rounded border border-transparent bg-transparent px-1.5 py-0.5 hover:border-border focus:border-border"
                  />
                </td>
                <td className="px-2 py-2">
                  <input
                    type="date"
                    value={dueOf(t.id)}
                    onChange={(e) => setTask(t.id, { due: e.target.value })}
                    className="rounded border border-transparent bg-transparent px-1 py-0.5 text-sm hover:border-border focus:border-border"
                  />
                </td>
                <td className="px-2 py-2">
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
                </td>
                <td className="px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => onOpen(t)}
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                    aria-label={`Comments on ${taskKey(plan, t.id)}`}
                  >
                    <MessageSquare className="size-3.5" />
                    {comments || ""}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Board({
  tasks,
  plan,
  tracker,
  dueOf,
  runs,
  onOpen,
}: {
  tasks: PlanTask[];
  plan: Plan;
  tracker: Tracker;
  dueOf: (id: string) => string;
  runs: MapRun[];
  onOpen: (t: PlanTask) => void;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
      {TASK_STATUSES.map((st) => {
        const col = tasks.filter((t) => statusOf(tracker, t.id) === st);
        return (
          <div key={st} className="min-w-0">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${statusCls[st] ?? ""}`}
              >
                {st}
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">{col.length}</span>
            </div>
            <ul className="space-y-2">
              {col.map((t) => {
                const pri = priorityOf(tracker, t.id);
                const who = tracker.tasks[t.id]?.who?.trim();
                const comments = tracker.tasks[t.id]?.comments?.length ?? 0;
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => onOpen(t)}
                      className="w-full rounded-lg border border-border/70 bg-white px-3 py-2.5 text-left transition hover:border-foreground/25"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-[#5a6860]">
                          {taskKey(plan, t.id)}
                        </span>
                        <span className={`text-[11px] font-medium ${priorityCls[pri] ?? ""}`}>
                          {pri}
                        </span>
                      </div>
                      <Commentable kind="task" id={t.id} label={t.title} className="pr-8">
                        <p className="mt-1 text-sm font-medium leading-snug tracking-[-0.01em]">
                          {t.title}
                        </p>
                      </Commentable>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                        <span>G{t.gate}</span>
                        <span>{projectOf(t, runs)}</span>
                        {dueOf(t.id) && <span>{dueOf(t.id)}</span>}
                        {who && <span>{who}</span>}
                        {comments > 0 && (
                          <span className="inline-flex items-center gap-0.5">
                            <MessageSquare className="size-3" />
                            {comments}
                          </span>
                        )}
                      </p>
                    </button>
                  </li>
                );
              })}
              {!col.length && (
                <li className="rounded-lg border border-dashed border-border/60 px-3 py-6 text-center text-xs text-muted-foreground">
                  None
                </li>
              )}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function TaskSheet({
  task,
  plan,
  tracker,
  dueOf,
  runs,
  open,
  onClose,
  onCopy,
  copied,
  linkPath,
}: {
  task: PlanTask;
  plan: Plan;
  tracker: Tracker;
  dueOf: (id: string) => string;
  runs: MapRun[];
  open: boolean;
  onClose: () => void;
  onCopy: () => void;
  copied: boolean;
  linkPath: "/app/plan" | "/app/deliver";
}) {
  const [draft, setDraft] = useState("");
  const [whoDraft, setWhoDraft] = useState("");
  const st = statusOf(tracker, task.id);
  const pri = priorityOf(tracker, task.id);
  const comments = tracker.tasks[task.id]?.comments ?? [];
  const key = taskKey(plan, task.id);

  useEffect(() => {
    setDraft("");
    setWhoDraft(tracker.tasks[task.id]?.who ?? "");
    // Only reset drafts when switching tasks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task.id]);

  const submit = () => {
    addTaskComment(task.id, draft, whoDraft || tracker.tasks[task.id]?.who);
    setDraft("");
  };

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-md"
      >
        <SheetHeader className="space-y-1 border-b border-border/70 px-5 py-4 text-left">
          <p className="font-mono text-xs text-muted-foreground">{key}</p>
          <SheetTitle className="pr-8 text-xl font-semibold tracking-[-0.02em]">
            {task.title}
          </SheetTitle>
          <SheetDescription className="text-sm text-muted-foreground">
            Gate {task.gate} · {task.workstream} · {projectOf(task, runs)} · {roleOf(task)}
            {task.from ? ` · from ${task.from}` : ""}
          </SheetDescription>
          <div className="flex flex-wrap gap-2 pt-2">
            <Button type="button" size="sm" variant="outline" onClick={onCopy}>
              {copied ? <Check className="size-3.5" /> : <Link2 className="size-3.5" />}
              {copied ? "Copied" : "Copy link"}
            </Button>
            <Button type="button" size="sm" variant="ghost" asChild>
              <Link to={linkPath} search={{ task: key }}>
                Open as URL
              </Link>
            </Button>
          </div>
        </SheetHeader>

        <div className="space-y-5 px-5 py-5">
          <Field label="Status">
            <select
              value={st}
              onChange={(e) => setTask(task.id, { status: e.target.value as TaskStatus })}
              className={`w-full rounded-lg border border-border/80 px-3 py-2 text-sm ${statusCls[st] ?? ""}`}
            >
              {TASK_STATUSES.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Priority">
            <select
              value={pri}
              onChange={(e) => setTask(task.id, { priority: e.target.value as TaskPriority })}
              className={`w-full rounded-lg border border-border/80 px-3 py-2 text-sm font-medium ${priorityCls[pri] ?? ""}`}
            >
              {TASK_PRIORITIES.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Assignee">
            <input
              value={tracker.tasks[task.id]?.who ?? ""}
              onChange={(e) => setTask(task.id, { who: e.target.value })}
              placeholder={task.owner || "Name"}
              className="w-full rounded-lg border border-border/80 px-3 py-2 text-sm"
            />
          </Field>
          <Field label="Due">
            <input
              type="date"
              value={dueOf(task.id)}
              onChange={(e) => setTask(task.id, { due: e.target.value })}
              className="w-full rounded-lg border border-border/80 px-3 py-2 text-sm"
            />
          </Field>
          <Field label="Days of work">
            <input
              type="number"
              min={0}
              step={0.5}
              value={tracker.tasks[task.id]?.effort ?? ""}
              onChange={(e) =>
                setTask(task.id, {
                  effort: e.target.value === "" ? null : Math.max(0, Number(e.target.value)),
                })
              }
              placeholder="Ask whoever does it"
              className="w-full rounded-lg border border-border/80 px-3 py-2 text-sm"
            />
          </Field>
          <Waits task={task} plan={plan} tracker={tracker} dueOf={dueOf} />

          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <h3 className="text-sm font-semibold tracking-[-0.01em]">Comments</h3>
              <span className="font-mono text-[11px] text-muted-foreground">{comments.length}</span>
            </div>
            <ul className="space-y-3">
              {comments.map((c) => (
                <li key={c.id} className="rounded-lg border border-border/60 px-3 py-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{c.text}</p>
                    <button
                      type="button"
                      onClick={() => removeTaskComment(task.id, c.id)}
                      className="shrink-0 text-muted-foreground hover:text-foreground"
                      aria-label="Remove comment"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    {c.who ? `${c.who} · ` : ""}
                    {fmtWhen(c.at)}
                  </p>
                </li>
              ))}
              {!comments.length && (
                <li className="text-sm text-muted-foreground">No comments yet.</li>
              )}
            </ul>
            <div className="mt-3 space-y-2">
              <input
                value={whoDraft}
                onChange={(e) => setWhoDraft(e.target.value)}
                placeholder="Your name (optional)"
                className="w-full rounded-lg border border-border/80 px-3 py-2 text-sm"
              />
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={3}
                placeholder="Add a comment…"
                className="w-full resize-y rounded-lg border border-border/80 px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setDraft("")}
                  disabled={!draft}
                >
                  <X className="size-3.5" />
                  Clear
                </Button>
                <Button type="button" size="sm" onClick={submit} disabled={!draft.trim()}>
                  Comment
                </Button>
              </div>
            </div>
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Copy className="size-3" />
            Key {key} · id {task.id}
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** What has to finish first, and what is waiting on this. */
function Waits({
  task,
  plan,
  tracker,
  dueOf,
}: {
  task: PlanTask;
  plan: Plan;
  tracker: Tracker;
  dueOf: (id: string) => string;
}) {
  const first = waitsFor(plan, tracker, task.id);
  const next = plan.tasks.filter((t) =>
    waitsFor(plan, tracker, t.id).some((x) => x.id === task.id),
  );
  const clash = orderClashes(plan, tracker, dueOf).filter((c) => c.task.id === task.id);
  const picked = new Set(first.map((t) => t.id));
  const set = (ids: string[]) => setTask(task.id, { after: ids });
  return (
    <div className="space-y-1.5 text-sm">
      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
        Starts after
      </p>
      {first.length > 0 && (
        <ul className="space-y-1">
          {first.map((t) => (
            <li key={t.id} className="flex items-start justify-between gap-2">
              <span className="min-w-0 break-words">
                {taskKey(plan, t.id)} {t.title}
              </span>
              <button
                type="button"
                aria-label={`Stop waiting for ${t.title}`}
                className="shrink-0 text-muted-foreground hover:text-foreground"
                onClick={() => set([...picked].filter((x) => x !== t.id))}
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <select
        value=""
        aria-label="Add a task that must finish first"
        onChange={(e) => e.target.value && set([...picked, e.target.value])}
        className="w-full rounded-lg border border-border/80 px-3 py-2 text-sm"
      >
        <option value="">Add a task that must finish first</option>
        {plan.tasks
          .filter((t) => t.id !== task.id && !picked.has(t.id) && t.gate <= task.gate)
          .map((t) => (
            <option key={t.id} value={t.id}>
              {taskKey(plan, t.id)} {t.title}
            </option>
          ))}
      </select>
      {clash.map((c) => (
        <p key={c.first.id} className="text-destructive">
          {c.why === "loop"
            ? `This and ${taskKey(plan, c.first.id)} wait for each other.`
            : `Due before ${taskKey(plan, c.first.id)}, which has to finish first.`}
        </p>
      ))}
      {next.length > 0 && (
        <p className="text-muted-foreground">
          Waiting on this: {next.map((t) => taskKey(plan, t.id)).join(", ")}
        </p>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}
