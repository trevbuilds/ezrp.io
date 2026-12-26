import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ExternalLink, Send } from "lucide-react";
import { useState } from "react";

import { useConnections } from "@/components/Connections";
import { SignInButton } from "@/components/SignInButton";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { jiraTargets, sendTasksToJira } from "@/lib/connect/connect.functions";
import { MAX_TASKS, type PushResult, type SendTask } from "@/lib/connect/jira-map";
import { getSession } from "@/lib/import/session";
import { currentProjectId, flushProject } from "@/lib/saved-projects";

/**
 * Tasks go up a few at a time: the server is limited in how many calls it can
 * make for one request, and this way the count moves as they land.
 */
const BATCH = 15;

const messageOf = (error: unknown) =>
  error instanceof Error && error.message ? error.message : "That didn't work. Try again.";

async function planTasks(): Promise<SendTask[]> {
  const [{ tasksToSend }, { cleanPlan, dueDates, gateDates }] = await Promise.all([
    import("@/lib/connect/tasks-to-send"),
    import("@/lib/import/phase2"),
  ]);
  const s = getSession();
  const plan = cleanPlan(s.plan.data);
  if (!plan) return [];
  const from = new Date(s.startedAt ?? Date.now());
  const due = dueDates(plan, gateDates(s.intake.golive, from, s.constraints?.date), from);
  return tasksToSend(plan, s.tracker, due);
}

/** Sends the plan's tasks to a Jira project as issues. */
export function SendToJiraButton() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        <Send /> Send to Jira
      </Button>
      <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg grid-cols-[minmax(0,1fr)] overflow-y-auto rounded-lg">
          <DialogHeader>
            <DialogTitle>Send tasks to Jira</DialogTitle>
            <DialogDescription>
              Each task in the plan becomes an issue in the Jira project you pick.
            </DialogDescription>
          </DialogHeader>
          {open && <Body onBusy={setBusy} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Body({ onBusy }: { onBusy: (busy: boolean) => void }) {
  const auth = useAuth();
  const found = useConnections();
  const sites = found.data?.connections.filter((c) => c.provider === "jira") ?? [];

  if (auth.status === "signed-out")
    return (
      <div className="space-y-3 text-sm">
        <p>Sign in, then connect your Jira site on Project settings.</p>
        <SignInButton className="border border-border">Sign in to connect</SignInButton>
      </div>
    );
  if (found.isError || found.data?.problem)
    return (
      <p role="alert" className="text-sm">
        {found.data?.problem ?? messageOf(found.error)}
      </p>
    );
  if (!found.data)
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Looking for your Jira sites…
      </p>
    );
  if (found.data.providers.find((p) => p.id === "jira")?.state !== "ready")
    return (
      <p className="text-sm">
        The Jira connection isn&rsquo;t switched on yet. You can still download the tasks as a CSV
        and import that.
      </p>
    );
  const working = sites.filter((c) => !c.needsReconnect);
  if (!working.length)
    return (
      <div className="space-y-3 text-sm">
        <p>
          {sites.length
            ? "Your Jira connection has stopped working. Connect it again on Project settings."
            : "No Jira site is connected yet. Connect one on Project settings, then come back here."}
        </p>
        <Button asChild size="sm">
          <Link to="/project" hash="connections">
            Go to Connections
          </Link>
        </Button>
      </div>
    );
  return <Form sites={working} onBusy={onBusy} />;
}

type Total = Pick<PushResult, "created" | "updated" | "failed"> & {
  browseUrl: string;
  notes: string[];
  problem: string | null;
};

function Form({
  sites,
  onBusy,
}: {
  sites: { id: string; siteName: string }[];
  onBusy: (busy: boolean) => void;
}) {
  const [siteId, setSiteId] = useState(sites[0]!.id);
  const [projectKey, setProjectKey] = useState("");
  const [done, setDone] = useState<number | null>(null);
  const [total, setTotal] = useState<Total | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const tasks = useQuery({
    queryKey: ["jira-send-tasks"],
    queryFn: planTasks,
    staleTime: 0,
    gcTime: 0,
  });
  const targets = useQuery({
    queryKey: ["jira-targets", siteId],
    queryFn: () => jiraTargets({ data: { connectionId: siteId } }),
    staleTime: 60_000,
    retry: false,
  });
  const projects = targets.data?.projects ?? [];
  const all = tasks.data?.length ?? 0;
  const count = Math.min(all, MAX_TASKS);
  const sending = done !== null;

  const send = async () => {
    setProblem(null);
    // What was sent is remembered against the saved project, so it needs one.
    flushProject();
    const project = currentProjectId();
    if (!project) {
      setProblem("This project is still being saved. Try again in a few seconds.");
      return;
    }
    onBusy(true);
    setDone(0);
    const sum: Total = {
      created: 0,
      updated: 0,
      failed: [],
      browseUrl: "",
      notes: [],
      problem: null,
    };
    let tried = 0;
    try {
      const list = (await planTasks()).slice(0, MAX_TASKS);
      for (let i = 0; i < list.length; i += BATCH) {
        const batch = list.slice(i, i + BATCH);
        const r = await sendTasksToJira({
          data: { connectionId: siteId, project, projectKey, tasks: batch },
        });
        tried += batch.length;
        sum.created += r.created;
        sum.updated += r.updated;
        sum.failed.push(...r.failed);
        sum.browseUrl = r.browseUrl;
        sum.notes = [...new Set([...sum.notes, ...r.notes])];
        setDone(tried);
        if (r.stopped) {
          sum.problem = r.stopped;
          break;
        }
      }
    } catch (error) {
      sum.problem = messageOf(error);
    }
    setTotal(sum);
    setDone(null);
    onBusy(false);
  };

  if (total) return <Result total={total} count={count} onAgain={() => setTotal(null)} />;

  return (
    <div className="space-y-4 text-sm">
      {sites.length > 1 && (
        <label className="block">
          <span className="font-medium">Jira site</span>
          <select
            value={siteId}
            disabled={sending}
            onChange={(e) => {
              setSiteId(e.target.value);
              setProjectKey("");
            }}
            className={field}
          >
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.siteName}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="block">
        <span className="font-medium">
          Jira project{sites.length === 1 ? ` on ${sites[0]!.siteName}` : ""}
        </span>
        <select
          value={projectKey}
          disabled={sending || !projects.length}
          onChange={(e) => setProjectKey(e.target.value)}
          className={field}
        >
          <option value="">{targets.isPending ? "Loading projects…" : "Pick a project"}</option>
          {projects.map((p) => (
            <option key={p.key} value={p.key}>
              {p.name} ({p.key})
            </option>
          ))}
        </select>
      </label>
      {targets.isError && (
        <p role="alert" className="text-destructive">
          {messageOf(targets.error)}
        </p>
      )}
      {targets.data && !projects.length && (
        <p>Your Jira account can&rsquo;t create issues in any project on this site.</p>
      )}
      <div className="space-y-1.5 text-muted-foreground">
        <p>
          <b className="font-semibold text-foreground">
            {count} task{count === 1 ? "" : "s"}
          </b>{" "}
          will be sent
          {all > count ? `, the first ${count} of ${all}` : ""}. Where the project has epics, each
          gate gets one.
        </p>
        <p>
          Sending again updates the issues made last time instead of adding new ones. It replaces
          their summary and description, so keep Jira notes in comments. Status in Jira is never
          changed.
        </p>
      </div>
      {problem && (
        <p role="alert" className="text-destructive">
          {problem}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={!projectKey || !count || sending} onClick={() => void send()}>
          <Send /> {sending ? "Sending…" : "Send"}
        </Button>
        {sending && (
          <span role="status" className="text-muted-foreground">
            {done} of {count} done. Keep this page open.
          </span>
        )}
      </div>
    </div>
  );
}

function Result({ total, count, onAgain }: { total: Total; count: number; onAgain: () => void }) {
  const reached = total.created + total.updated + total.failed.length;
  return (
    <div className="space-y-3 text-sm">
      {total.problem && (
        <p role="alert" className="rounded-md bg-[#fff7e6] px-3 py-2">
          {total.problem}{" "}
          {reached < count &&
            `Sending stopped with ${count - reached} task${count - reached === 1 ? "" : "s"} not confirmed. `}
          Sending again picks up where this left off.
        </p>
      )}
      <p role="status">
        <b className="font-semibold">{total.created}</b> created,{" "}
        <b className="font-semibold">{total.updated}</b> updated,{" "}
        <b className="font-semibold">{total.failed.length}</b> failed.
      </p>
      {total.failed.length > 0 && (
        <ul className="max-h-48 space-y-1.5 overflow-y-auto rounded-md border border-border p-3 text-xs">
          {total.failed.map((f, i) => (
            <li key={i} className="break-words">
              <span className="font-medium">{f.title}</span>
              <span className="block text-muted-foreground">{f.reason}</span>
            </li>
          ))}
        </ul>
      )}
      {total.notes.map((n) => (
        <p key={n} className="break-words text-xs text-muted-foreground">
          {n}
        </p>
      ))}
      <div className="flex flex-wrap gap-2">
        {total.browseUrl && (
          <Button asChild size="sm">
            <a href={total.browseUrl} target="_blank" rel="noreferrer">
              <ExternalLink /> Open in Jira
            </a>
          </Button>
        )}
        <Button size="sm" variant="outline" onClick={onAgain}>
          Send again
        </Button>
      </div>
    </div>
  );
}

const field =
  "mt-1 w-full min-w-0 rounded-md border border-border bg-white px-2 py-1.5 text-sm text-[#1a1a1a]";
