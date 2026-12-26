/** Talking to Jira Cloud. Mapping lives in jira-map.ts, tokens in oauth.server.ts. */
import { ConnectError, RECONNECT } from "./errors";
import {
  createFields,
  epicFields,
  pickTypes,
  reason,
  updateBody,
  withoutRefused,
  type Fields,
  type IssueType,
  type JiraErrors,
  type PushResult,
  type SendTask,
  type UpdateBody,
} from "./jira-map";
import type { Account, Site } from "./oauth.server";
import type { PushStore } from "./store.server";

/** A connected site with a token that works now. */
export type JiraSite = { siteId: string; siteUrl: string; accessToken: string };

type Reply<T> = { status: number; ok: boolean; data: T };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function call<T>(
  token: string,
  url: string,
  init: { method?: string; body?: unknown } = {},
): Promise<Reply<T>> {
  for (let attempt = 0; ; attempt++) {
    let res: Response;
    try {
      res = await fetch(url, {
        method: init.method ?? "GET",
        headers: {
          authorization: `Bearer ${token}`,
          accept: "application/json",
          ...(init.body ? { "content-type": "application/json" } : {}),
        },
        ...(init.body ? { body: JSON.stringify(init.body) } : {}),
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      throw new ConnectError("busy", "Jira didn't answer. Try again in a minute.");
    }
    // A refused request did nothing, so it is safe to ask again after the wait Jira names.
    const wait = Number(res.headers.get("retry-after") ?? 2);
    if (res.status === 429 && attempt < 2 && wait <= 10) {
      await sleep(wait * 1000);
      continue;
    }
    if (res.status === 401) throw new ConnectError("reconnect", RECONNECT);
    if (res.status === 429)
      throw new ConnectError("busy", "Jira is busy. Send again in a few minutes.");
    return { status: res.status, ok: res.ok, data: (await res.json().catch(() => ({}))) as T };
  }
}

const api = <T>(site: JiraSite, path: string, init?: { method?: string; body?: unknown }) =>
  call<T>(
    site.accessToken,
    `https://api.atlassian.com/ex/jira/${encodeURIComponent(site.siteId)}/rest/api/3${path}`,
    init,
  );

// ---------------------------------------------------------------- who connected

/** The Jira sites this sign-in can reach, and the name on the account. */
export async function jiraAccount(accessToken: string): Promise<Account> {
  const { ok, data } = await call<(Site & { scopes?: string[] })[]>(
    accessToken,
    "https://api.atlassian.com/oauth/token/accessible-resources",
  );
  if (!ok || !Array.isArray(data))
    throw new ConnectError("exchange", "Jira didn't list any sites. Try again in a minute.");
  // The list can hold the same site once per product, so keep the Jira entries.
  const sites = new Map<string, Site>();
  for (const s of data)
    if (s.id && s.url?.startsWith("https://") && (s.scopes ?? []).includes("write:jira-work"))
      sites.set(s.id, { id: s.id, name: s.name || s.url, url: s.url.replace(/\/+$/, "") });
  const list = [...sites.values()];
  let label: string | null = null;
  if (list[0]) {
    // Only for showing who connected, so a failure here doesn't matter.
    const me = await api<{ displayName?: string }>(
      { siteId: list[0].id, siteUrl: list[0].url, accessToken },
      "/myself",
    ).catch(() => null);
    label = me?.ok ? (me.data.displayName ?? null) : null;
  }
  return { sites: list, label };
}

// ---------------------------------------------------------------- reading

export type JiraProject = { key: string; name: string };

/** Projects this person can create issues in, by name, up to 500. */
export async function jiraProjects(site: JiraSite): Promise<JiraProject[]> {
  const out: JiraProject[] = [];
  for (let page = 0; page < 10; page++) {
    const { ok, status, data } = await api<
      { values?: JiraProject[]; isLast?: boolean } & JiraErrors
    >(site, `/project/search?maxResults=50&startAt=${out.length}&orderBy=name&action=create`);
    if (!ok) throw new ConnectError("refused", reason(status, data));
    const values = data.values ?? [];
    out.push(...values.map(({ key, name }) => ({ key, name })));
    if (data.isLast !== false || !values.length) break;
  }
  return out;
}

async function issueTypes(site: JiraSite, projectKey: string): Promise<IssueType[]> {
  const { ok, status, data } = await api<{ issueTypes?: IssueType[] } & JiraErrors>(
    site,
    `/issue/createmeta/${encodeURIComponent(projectKey)}/issuetypes?maxResults=200`,
  );
  if (!ok) throw new ConnectError("refused", reason(status, data));
  return data.issueTypes ?? [];
}

// ---------------------------------------------------------------- sending

type Created = { id: string; key: string } & JiraErrors;

/** Creates an issue, trying once more without the fields Jira may refuse. */
async function create(site: JiraSite, fields: Fields) {
  const post = (f: Fields) => api<Created>(site, "/issue", { method: "POST", body: { fields: f } });
  const first = await post(fields);
  if (first.status !== 400) return { ...first, trimmed: false };
  const fewer = withoutRefused(fields, first.data);
  if (!fewer) return { ...first, trimmed: false };
  return { ...(await post(fewer)), trimmed: true };
}

async function update(site: JiraSite, id: string, body: UpdateBody) {
  const put = (b: UpdateBody) =>
    api<JiraErrors>(site, `/issue/${encodeURIComponent(id)}`, { method: "PUT", body: b });
  const first = await put(body);
  if (first.status !== 400) return { ...first, trimmed: false };
  const { duedate, ...fields } = body.fields;
  const noLabels = "labels" in (first.data.errors ?? {});
  if (duedate === undefined && !noLabels) return { ...first, trimmed: false };
  const fewer = { fields, ...(noLabels || !body.update ? {} : { update: body.update }) };
  return { ...(await put(fewer)), trimmed: true };
}

const AT_ONCE = 4;

/**
 * Sends tasks to one Jira project. Ones sent before are updated, found through
 * the push store; the rest are created and recorded one by one as they land, so
 * a send that stops half way can be run again without making doubles.
 */
export async function pushTasks(
  site: JiraSite,
  projectKey: string,
  tasks: SendTask[],
  store: PushStore,
): Promise<PushResult> {
  const result: PushResult = {
    created: 0,
    updated: 0,
    failed: [],
    browseUrl: `${site.siteUrl}/browse/${encodeURIComponent(projectKey)}`,
    notes: ["Issue status in Jira was not changed, because workflows differ on every site."],
  };
  const gates = new Map(tasks.map((t) => [t.gate, t.gateName]));
  const epicId = (gate: number) => `epic:gate-${gate}`;
  // Read first: if the record can't be reached, nothing has been created yet.
  const sent = await store.load([...tasks.map((t) => t.id), ...[...gates.keys()].map(epicId)]);
  const types = pickTypes(await issueTypes(site, projectKey));
  if (!types.task)
    throw new ConnectError("refused", "That Jira project has no issue type a task can use.");
  const taskType = types.task;

  const parents = new Map<number, string>();
  if (types.epic)
    for (const [gate, name] of [...gates].sort((a, b) => a[0] - b[0])) {
      const before = sent.get(epicId(gate));
      // Tasks already in Jira keep their parent, so only new ones need the epic.
      if (!tasks.some((t) => t.gate === gate && !sent.has(t.id))) {
        if (before) parents.set(gate, before.remoteId);
        continue;
      }
      if (before) {
        const there = await api(
          site,
          `/issue/${encodeURIComponent(before.remoteId)}?fields=summary`,
        );
        if (there.ok) {
          parents.set(gate, before.remoteId);
          continue;
        }
      }
      const made = await create(
        site,
        epicFields(gate, name, { projectKey, typeId: types.epic.id }),
      );
      if (!made.ok) {
        result.notes.push(
          `The epic for ${name} couldn't be made, so its tasks have no epic. ${reason(made.status, made.data)}`,
        );
        continue;
      }
      await store.save(epicId(gate), { remoteId: made.data.id, remoteKey: made.data.key });
      parents.set(gate, made.data.id);
    }

  let trimmed = 0;
  const sendOne = async (task: SendTask) => {
    const before = sent.get(task.id);
    if (before) {
      const done = await update(site, before.remoteId, updateBody(task));
      if (done.ok) {
        result.updated++;
        if (done.trimmed) trimmed++;
        return;
      }
      if (done.status !== 404) {
        result.failed.push({ title: task.title, reason: reason(done.status, done.data) });
        return;
      }
      // Deleted in Jira since the last send: fall through and make it again.
    }
    const made = await create(
      site,
      createFields(task, { projectKey, typeId: taskType.id, parentId: parents.get(task.gate) }),
    );
    if (!made.ok) {
      result.failed.push({ title: task.title, reason: reason(made.status, made.data) });
      return;
    }
    const push = { remoteId: made.data.id, remoteKey: made.data.key };
    try {
      await store.save(task.id, push).catch(() => store.save(task.id, push));
    } catch {
      result.stopped = "Sending stopped because we couldn't record what was sent.";
      result.failed.push({
        title: task.title,
        reason: `Created in Jira as ${push.remoteKey}, but we couldn't record it. Delete it there before sending again, or there will be two.`,
      });
      return;
    }
    result.created++;
    if (made.trimmed) trimmed++;
  };

  const queue = [...tasks];
  const work = async () => {
    while (!result.stopped) {
      const task = queue.shift();
      if (!task) return;
      try {
        await sendOne(task);
      } catch (error) {
        // The connection, Jira or our own record is down: more tries would only
        // fail too, or make issues nobody has a record of.
        if (!(error instanceof ConnectError)) console.error("jira push", error);
        result.stopped =
          error instanceof ConnectError ? error.message : "Sending stopped. Try again in a minute.";
        result.failed.push({ title: task.title, reason: "Stopped while sending this one." });
      }
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  for (const t of queue) result.failed.push({ title: t.title, reason: "Not sent." });
  if (trimmed)
    result.notes.push(
      "Some issues were saved without a due date, priority or other field this Jira project doesn't accept.",
    );
  return result;
}
