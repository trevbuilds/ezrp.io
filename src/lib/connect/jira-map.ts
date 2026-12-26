/** How one of our tasks becomes a Jira issue. Nothing here talks to a server. */
import { z } from "zod";

export const MAX_TASKS = 500;

export const sendTaskSchema = z.object({
  /** Our own id for the task. It never changes, so it is what a second send matches on. */
  id: z.string().min(1).max(200),
  /** The short reference people see, such as T-04. */
  ref: z.string().max(40),
  title: z.string().trim().min(1).max(2000),
  about: z.string().max(8000),
  priority: z.string().max(40),
  status: z.string().max(60),
  /** yyyy-MM-dd, or empty. */
  due: z.string().max(10),
  who: z.string().max(300),
  workstream: z.string().max(300),
  gate: z.number().int().min(1).max(5),
  /** Such as "Gate 2: Design signed off". */
  gateName: z.string().trim().min(1).max(200),
  labels: z.array(z.string().max(300)).max(10),
});
export type SendTask = z.infer<typeof sendTaskSchema>;

type AdfText = { type: "text"; text: string };
export type Adf = {
  type: "doc";
  version: 1;
  content: { type: "paragraph"; content: AdfText[] }[];
};

/** Atlassian Document Format, one paragraph per line. It rejects empty text, so blanks go. */
export const adf = (text: string): Adf => ({
  type: "doc",
  version: 1,
  content: text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })),
});

/** Jira summaries are one line of at most 255 characters. */
export function summary(title: string): string {
  const line = title.replace(/\s+/g, " ").trim();
  return line.length <= 255 ? line : `${line.slice(0, 254).trimEnd()}…`;
}

/** Labels can't hold spaces. */
const label = (s: string) => s.trim().replace(/\s+/g, "-").slice(0, 255);
export const labels = (task: Pick<SendTask, "labels">): string[] => [
  ...new Set(["ezrp", ...task.labels.map(label).filter(Boolean)]),
];

const dueDate = (due: string) => (/^\d{4}-\d{2}-\d{2}$/.test(due) ? due : null);

/** Assignee and status stay as words: people and workflows differ on every site. */
const description = (t: SendTask) =>
  adf(
    [
      t.about,
      t.workstream && `Workstream: ${t.workstream}`,
      t.who && `Assigned to: ${t.who}`,
      `Status in EZRP when sent: ${t.status}`,
      `EZRP reference: ${t.ref}`,
    ]
      .filter(Boolean)
      .join("\n"),
  );

export type Fields = Record<string, unknown>;

export function createFields(
  task: SendTask,
  to: { projectKey: string; typeId: string; parentId?: string | undefined },
): Fields {
  const due = dueDate(task.due);
  return {
    project: { key: to.projectKey },
    issuetype: { id: to.typeId },
    summary: summary(task.title),
    description: description(task),
    labels: labels(task),
    ...(task.priority ? { priority: { name: task.priority } } : {}),
    ...(due ? { duedate: due } : {}),
    ...(to.parentId ? { parent: { id: to.parentId } } : {}),
  };
}

export type UpdateBody = { fields: Fields; update?: { labels: { add: string }[] } };

/**
 * For an issue we made earlier. Labels are added, never replaced, so ones the
 * team put on in Jira stay. Priority, status, assignee and parent are left alone.
 */
export function updateBody(task: SendTask): UpdateBody {
  const due = dueDate(task.due);
  return {
    fields: {
      summary: summary(task.title),
      description: description(task),
      ...(due ? { duedate: due } : {}),
    },
    update: { labels: labels(task).map((add) => ({ add })) },
  };
}

export const epicFields = (
  gate: number,
  gateName: string,
  to: { projectKey: string; typeId: string },
): Fields => ({
  project: { key: to.projectKey },
  issuetype: { id: to.typeId },
  summary: summary(gateName),
  labels: ["ezrp", `gate-${gate}`],
});

export type IssueType = { id: string; name: string; subtask?: boolean; hierarchyLevel?: number };

/** Epic when the project has one, and Task or the first ordinary type for the rest. */
export function pickTypes(types: IssueType[]): { epic?: IssueType; task?: IssueType } {
  const named = (n: string) => types.find((t) => !t.subtask && t.name.toLowerCase() === n);
  const epic = named("epic") ?? types.find((t) => t.hierarchyLevel === 1);
  const task =
    named("task") ??
    types.find((t) => !t.subtask && t.id !== epic?.id && (t.hierarchyLevel ?? 0) === 0);
  return { ...(epic ? { epic } : {}), ...(task ? { task } : {}) };
}

/** What Jira says when it turns an issue down. */
export type JiraErrors = { errorMessages?: string[]; errors?: Record<string, string> };

/**
 * The same issue without the fields Jira may refuse. Priority and due date
 * always go; labels and parent only when Jira names them. Older projects also
 * insist on an "Epic Name", which gets the summary. Null when nothing changed,
 * so there is no point trying again.
 */
export function withoutRefused(fields: Fields, why: JiraErrors): Fields | null {
  const errors = why.errors ?? {};
  const next = { ...fields };
  for (const k of ["priority", "duedate"]) delete next[k];
  for (const k of ["labels", "parent"]) if (k in errors) delete next[k];
  let named = false;
  for (const [k, message] of Object.entries(errors))
    if (/epic name/i.test(message) && !(k in fields)) {
      next[k] = fields["summary"];
      named = true;
    }
  return named || Object.keys(next).length < Object.keys(fields).length ? next : null;
}

export function reason(status: number, why: JiraErrors): string {
  const said = [...(why.errorMessages ?? []), ...Object.values(why.errors ?? {})]
    .filter((m) => typeof m === "string" && m.trim())
    .join(" ");
  if (said) return `Jira said: ${said.slice(0, 240)}`;
  if (status === 403) return "Your Jira account isn't allowed to do that in this project.";
  if (status === 429) return "Jira is busy. Send again in a few minutes.";
  return `Jira didn't accept it (error ${status}).`;
}

/** How a send went. */
export type PushResult = {
  created: number;
  updated: number;
  failed: { title: string; reason: string }[];
  browseUrl: string;
  /** Things worth knowing that aren't failures. */
  notes: string[];
  /** Set when sending had to stop part way. */
  stopped?: string;
};
