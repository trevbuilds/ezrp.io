/** The Jira connection: signing, token storage, mapping and sending. No network. */
import { afterEach, beforeEach, expect, test } from "bun:test";

import {
  decryptToken,
  encryptToken,
  safeReturnPath,
  signState,
  verifyState,
  withParam,
} from "@/lib/connect/crypto.server";
import {
  adf,
  createFields,
  labels,
  pickTypes,
  updateBody,
  type SendTask,
} from "@/lib/connect/jira-map";
import { jiraProjects, pushTasks } from "@/lib/connect/jira.server";
import { finishConnect, freshToken, NONCE_COOKIE } from "@/lib/connect/oauth.server";
import { configured, liveProvider, PROVIDERS, providerState } from "@/lib/connect/providers";
import type {
  ConnectionRow,
  ConnectionStore,
  NewConnection,
  Push,
  PushStore,
} from "@/lib/connect/store.server";
import { tasksToSend } from "@/lib/connect/tasks-to-send";
import type { Plan } from "@/lib/import/phase2";

const realFetch = globalThis.fetch;
const env = { CONNECTOR_SECRET: "s1", ATLASSIAN_CLIENT_ID: "id", ATLASSIAN_CLIENT_SECRET: "sec" };
beforeEach(() => void Object.assign(process.env, env));
afterEach(() => {
  globalThis.fetch = realFetch;
  for (const k of Object.keys(env)) delete process.env[k];
});

type Call = { method: string; url: string; body: any; auth: string | null };
/** Answers with [status, body]; anything unexpected fails the test. */
function fakeFetch(answer: (c: Call) => [number, unknown]) {
  const calls: Call[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
    const call = {
      method: init.method ?? "GET",
      url: String(url),
      body: init.body ? JSON.parse(String(init.body)) : undefined,
      auth: new Headers(init.headers).get("authorization"),
    };
    calls.push(call);
    const [status, body] = answer(call);
    return new Response(status === 204 ? null : JSON.stringify(body), { status });
  }) as typeof fetch;
  return calls;
}

// ---------------------------------------------------------------- signing and storage

const from = {
  userId: "u1",
  provider: "jira",
  nonce: "n1",
  origin: "https://ezrp.io",
  returnTo: "/app/project",
};

test("state survives the round trip and nothing else does", async () => {
  const signed = await signState(from);
  expect(await verifyState(signed)).toMatchObject(from);

  const [payload, mac] = signed.split(".") as [string, string];
  const forged = Buffer.from(
    JSON.stringify({ ...JSON.parse(Buffer.from(payload, "base64url").toString()), userId: "u2" }),
  ).toString("base64url");
  expect(await verifyState(`${forged}.${mac}`)).toBeNull();
  expect(await verifyState(`${payload}.${mac.slice(0, -2)}AA`)).toBeNull();
  for (const junk of ["", ".", "a.b", `${signed}.x`, payload])
    expect(await verifyState(junk)).toBeNull();

  process.env["CONNECTOR_SECRET"] = "another";
  expect(await verifyState(signed)).toBeNull();
});

test("state runs out after ten minutes", async () => {
  const t = 1_000_000;
  const signed = await signState(from, t);
  expect(await verifyState(signed, t + 9 * 60_000)).not.toBeNull();
  expect(await verifyState(signed, t + 10 * 60_000)).toBeNull();
});

test("only paths on this site can be returned to", async () => {
  for (const bad of [
    "//evil.com",
    "https://evil.com",
    "/\\evil.com",
    "/\t/evil.com",
    "/.//evil.com",
    "project",
    "",
    null,
  ]) {
    expect(safeReturnPath(bad)).toBeNull();
    await expect(signState({ ...from, returnTo: bad as string })).rejects.toThrow();
  }
  expect(safeReturnPath("/app/plan?x=1#tasks")).toBe("/app/plan?x=1#tasks");
  expect(withParam("/app/plan?connect_error=denied&x=1#t", "connected", "jira")).toBe(
    "/app/plan?x=1&connected=jira#t",
  );
});

test("tokens are encrypted, differently each time, and can't be altered", async () => {
  const a = await encryptToken("secret-token");
  expect(a).not.toContain("secret-token");
  expect(await encryptToken("secret-token")).not.toBe(a);
  expect(await decryptToken(a)).toBe("secret-token");
  const parts = a.split(".");
  parts[2] = (parts[2]![0] === "A" ? "B" : "A") + parts[2]!.slice(1);
  await expect(decryptToken(parts.join("."))).rejects.toThrow();
  process.env["CONNECTOR_SECRET"] = "another";
  await expect(decryptToken(a)).rejects.toThrow();
});

test("a provider is on only when every secret is set", () => {
  const jira = liveProvider("jira")!;
  expect(configured(jira)).toBe(true);
  for (const k of Object.keys(env)) expect(configured(jira, { ...env, [k]: "" })).toBe(false);
  expect(liveProvider("miro")).toBeNull();
  expect(PROVIDERS.filter((p) => providerState(p) === "planned").map((p) => p.id)).toEqual([
    "miro",
    "google",
  ]);
});

// ---------------------------------------------------------------- mapping

const task = (id: string, more: Partial<SendTask> = {}): SendTask => ({
  id,
  ref: `T-${id}`,
  title: `Task ${id}`,
  about: "Gate 1: Mobilise\nOwner (role): Sponsor",
  priority: "High",
  status: "In progress",
  due: "2027-02-01",
  who: "Sam",
  workstream: "Data",
  gate: 1,
  gateName: "Gate 1: Mobilise",
  labels: ["gate-1", "procure to pay"],
  ...more,
});

test("a task becomes Jira fields", () => {
  const f = createFields(task("1"), { projectKey: "ERP", typeId: "10", parentId: "99" });
  expect(f).toMatchObject({
    project: { key: "ERP" },
    issuetype: { id: "10" },
    summary: "Task 1",
    priority: { name: "High" },
    duedate: "2027-02-01",
    parent: { id: "99" },
    labels: ["ezrp", "gate-1", "procure-to-pay"],
  });
  const text = JSON.stringify(f["description"]);
  for (const s of ["Workstream: Data", "Assigned to: Sam", "In progress", "T-1"])
    expect(text).toContain(s);

  const bare = createFields(task("2", { due: "soon", priority: "", title: "x\n".repeat(400) }), {
    projectKey: "ERP",
    typeId: "10",
  });
  expect(bare).not.toHaveProperty("duedate");
  expect(bare).not.toHaveProperty("priority");
  expect(bare).not.toHaveProperty("parent");
  expect((bare["summary"] as string).length).toBeLessThanOrEqual(255);
  expect(bare["summary"]).not.toContain("\n");

  // An update leaves what the team controls in Jira alone.
  const u = updateBody(task("1"));
  expect(Object.keys(u.fields).sort()).toEqual(["description", "duedate", "summary"]);
  expect(u.update?.labels[0]).toEqual({ add: "ezrp" });
  expect(labels({ labels: ["", "ezrp"] })).toEqual(["ezrp"]);
});

test("descriptions are one paragraph per line, with no empty text", () => {
  expect(adf("one\n\n  two\r\n")).toEqual({
    type: "doc",
    version: 1,
    content: [
      { type: "paragraph", content: [{ type: "text", text: "one" }] },
      { type: "paragraph", content: [{ type: "text", text: "two" }] },
    ],
  });
});

test("the plan's own rows carry through, matched on the task's lasting id", () => {
  const plan: Plan = {
    name: "P",
    risks: [],
    thread: { source: "", steps: [] },
    tasks: [
      {
        id: "abc",
        title: "Clean the vendor list",
        workstream: "Data",
        gate: 2,
        owner: "Data lead",
        kind: "task",
        from: "",
      } as Plan["tasks"][number],
    ],
  };
  const [t] = tasksToSend(
    plan,
    { tasks: { abc: { who: "Sam", priority: "Low" } }, risks: {} },
    new Map([["abc", new Date(2027, 1, 3)]]),
  );
  expect(t).toMatchObject({
    id: "abc",
    ref: "T-01",
    title: "Clean the vendor list",
    who: "Sam",
    priority: "Low",
    due: "2027-02-03",
    workstream: "Data",
    gate: 2,
    gateName: "Gate 2: Design signed off",
    labels: ["gate-2"],
  });
});

test("issue types fall back to the first ordinary one", () => {
  const sub = { id: "1", name: "Subtask", subtask: true, hierarchyLevel: -1 };
  const epic = { id: "2", name: "Epic", subtask: false, hierarchyLevel: 1 };
  const story = { id: "3", name: "Story", subtask: false, hierarchyLevel: 0 };
  expect(pickTypes([sub, epic, story])).toEqual({ epic, task: story });
  expect(pickTypes([sub])).toEqual({});
});

// ---------------------------------------------------------------- sending

const site = { siteId: "cloud-1", siteUrl: "https://acme.atlassian.net", accessToken: "tok" };
function memory() {
  const kept = new Map<string, Push>();
  const store: PushStore = {
    load: async (ids) => new Map(ids.flatMap((id) => (kept.has(id) ? [[id, kept.get(id)!]] : []))),
    save: async (id, push) => void kept.set(id, push),
  };
  return { kept, store };
}
const TYPES = [
  { id: "10", name: "Task" },
  { id: "11", name: "Epic", hierarchyLevel: 1 },
];
/** A small Jira. `refuse` can turn a create or an update down. */
function fakeJira(refuse: (c: Call) => [number, unknown] | null = () => null, types = TYPES) {
  const issues = new Map<string, any>();
  const calls = fakeFetch((c) => {
    if (c.url.includes("/createmeta/")) return [200, { issueTypes: types }];
    const no = refuse(c);
    if (no) return no;
    if (c.method === "POST") {
      const id = String(1000 + issues.size);
      issues.set(id, { ...c.body.fields });
      return [201, { id, key: `ERP-${id}` }];
    }
    const id = c.url.match(/\/issue\/(\d+)/)![1]!;
    if (!issues.has(id)) return [404, { errorMessages: ["Issue does not exist"] }];
    if (c.method === "PUT") Object.assign(issues.get(id), c.body.fields);
    return c.method === "PUT" ? [204, null] : [200, {}];
  });
  return { issues, calls };
}

test("a second send updates instead of creating again", async () => {
  const { issues, calls } = fakeJira();
  const { kept, store } = memory();
  const tasks = [task("1"), task("2"), task("3", { gate: 2, gateName: "Gate 2: Design" })];

  const first = await pushTasks(site, "ERP", tasks, store);
  expect(first).toMatchObject({ created: 3, updated: 0, failed: [] });
  expect(first.browseUrl).toBe("https://acme.atlassian.net/browse/ERP");
  expect(first.notes.join(" ")).toContain("status in Jira was not changed");
  expect(issues.size).toBe(5); // three tasks and two epics
  expect(issues.get(kept.get("3")!.remoteId).parent).toEqual({
    id: kept.get("epic:gate-2")!.remoteId,
  });
  expect(calls.every((c) => c.auth === "Bearer tok")).toBe(true);
  expect(calls[0]!.url).toStartWith("https://api.atlassian.com/ex/jira/cloud-1/rest/api/3/");

  const again = await pushTasks(
    site,
    "ERP",
    [task("1", { title: "Renamed" }), ...tasks.slice(1)],
    store,
  );
  expect(again).toMatchObject({ created: 0, updated: 3, failed: [] });
  expect(issues.size).toBe(5);
  expect(issues.get(kept.get("1")!.remoteId).summary).toBe("Renamed");

  // One deleted in Jira is made again; a new task joins the epic already there.
  issues.delete(kept.get("2")!.remoteId);
  const third = await pushTasks(site, "ERP", [task("2"), task("4")], store);
  expect(third).toMatchObject({ created: 2, updated: 0 });
  expect([...issues.values()].filter((i) => i.issuetype.id === "11")).toHaveLength(2);
});

test("a refused field is dropped and tried once more", async () => {
  const { issues, calls } = fakeJira((c) =>
    c.body?.fields?.priority
      ? [400, { errors: { priority: "Field 'priority' cannot be set." } }]
      : null,
  );
  const r = await pushTasks(site, "ERP", [task("1")], memory().store);
  expect(r).toMatchObject({ created: 1, failed: [] });
  expect(r.notes).toHaveLength(2);
  const made = [...issues.values()].find((i) => i.issuetype.id === "10");
  expect(made).not.toHaveProperty("priority");
  expect(made).not.toHaveProperty("duedate");
  expect(made.parent).toBeDefined();
  expect(calls.filter((c) => c.method === "POST")).toHaveLength(3); // epic, refused, accepted
});

test("one bad task doesn't sink the rest, and says why", async () => {
  fakeJira(
    (c) =>
      c.body?.fields?.summary === "Task 2"
        ? [400, { errors: { customfield_1: "Team is required." } }]
        : null,
    [TYPES[0]!],
  );
  const r = await pushTasks(site, "ERP", [task("1"), task("2"), task("3")], memory().store);
  expect(r.created).toBe(2);
  expect(r.failed).toEqual([{ title: "Task 2", reason: "Jira said: Team is required." }]);
});

test("nothing is created when the record can't be read, and sending stops when it can't be written", async () => {
  const { issues } = fakeJira(undefined, [TYPES[0]!]);
  const { store } = memory();
  const load = () => Promise.reject(new Error("down"));
  await expect(pushTasks(site, "ERP", [task("1")], { ...store, load })).rejects.toThrow();
  expect(issues.size).toBe(0);

  const save = () => Promise.reject(new Error("down"));
  const many = Array.from({ length: 30 }, (_, i) => task(String(i)));
  const r = await pushTasks(site, "ERP", many, { ...store, save });
  expect(r.stopped).toBeDefined();
  expect(issues.size).toBeLessThanOrEqual(4);
  expect(r.created).toBe(0);
  expect(r.failed).toHaveLength(30);
});

test("projects are read a page at a time", async () => {
  fakeFetch((c) =>
    c.url.includes("startAt=0")
      ? [200, { isLast: false, values: [{ key: "A", name: "Alpha", id: "1" }] }]
      : [200, { isLast: true, values: [{ key: "B", name: "Beta", id: "2" }] }],
  );
  expect(await jiraProjects(site)).toEqual([
    { key: "A", name: "Alpha" },
    { key: "B", name: "Beta" },
  ]);
});

// ---------------------------------------------------------------- tokens and the way back

function connections(rows: ConnectionRow[] = []) {
  const added: NewConnection[] = [];
  const store: ConnectionStore = {
    get: async (_u, id) => ({ ...rows.find((r) => r.id === id)! }),
    put: async (row) => void added.push(row),
    siteIds: async () => [],
    saveTokens: async (g, t) =>
      rows.filter((r) => r.grant_id === g).forEach((r) => Object.assign(r, t)),
    markReconnect: async (g) =>
      rows
        .filter((r) => r.grant_id === g)
        .forEach((r) =>
          Object.assign(r, { access_token: null, refresh_token: null, needs_reconnect_at: "now" }),
        ),
  };
  return { rows, added, store };
}
const row = async (id: string, minutesLeft: number) =>
  ({
    id,
    user_id: "u1",
    provider: "jira",
    grant_id: "g1",
    access_token: await encryptToken("old-access"),
    refresh_token: await encryptToken("old-refresh"),
    expires_at: new Date(Date.now() + minutesLeft * 60_000).toISOString(),
    needs_reconnect_at: null,
  }) as ConnectionRow;

test("a token near its end is refreshed, and every site on that sign-in gets the new one", async () => {
  const calls = fakeFetch(() => [
    200,
    { access_token: "new-access", refresh_token: "new-refresh", expires_in: 3600 },
  ]);
  const { rows, store } = connections([await row("a", 1), await row("b", 1)]);
  expect(await freshToken({ ...rows[0]! }, store)).toBe("new-access");
  expect(calls[0]!.body).toMatchObject({
    grant_type: "refresh_token",
    refresh_token: "old-refresh",
  });
  for (const r of rows) expect(await decryptToken(r.refresh_token!)).toBe("new-refresh");
  // Now it has an hour left, so it is used as it is.
  expect(await freshToken({ ...rows[1]! }, store)).toBe("new-access");
  expect(calls).toHaveLength(1);
});

test("a refused refresh asks the person to connect again", async () => {
  fakeFetch(() => [403, { error: "invalid_grant" }]);
  const { rows, store } = connections([await row("a", 0)]);
  await expect(freshToken({ ...rows[0]! }, store)).rejects.toThrow("Connect again");
  expect(rows[0]!.needs_reconnect_at).toBe("now");
});

const back = async (query: Record<string, string>, nonce = "n1") => {
  const state = await signState({ ...from, returnTo: "/app/project?x=1" });
  return new Request(
    `https://ezrp.io/api/connect/callback?${new URLSearchParams({ state, ...query })}`,
    { headers: { cookie: `other=1; ${NONCE_COOKIE}=${nonce}` } },
  );
};

test("coming back stores each Jira site, with no token in the address", async () => {
  const jira = { scopes: ["read:jira-work", "write:jira-work"] };
  const calls = fakeFetch((c) => {
    if (c.url.endsWith("/oauth/token"))
      return [200, { access_token: "acc", refresh_token: "ref", expires_in: 3600, scope: "s" }];
    if (c.url.endsWith("/accessible-resources"))
      return [
        200,
        [
          { id: "c1", name: "Acme", url: "https://acme.atlassian.net", ...jira },
          {
            id: "c1",
            name: "Acme",
            url: "https://acme.atlassian.net",
            scopes: ["read:confluence"],
          },
          { id: "c2", name: "Beta", url: "https://beta.atlassian.net", ...jira },
        ],
      ];
    return [200, { displayName: "Sam Lee" }];
  });
  const { added, store } = connections();
  const res = await finishConnect(await back({ code: "abc" }), store);
  expect(res.status).toBe(302);
  expect(res.headers.get("location")).toBe("/app/project?x=1&connected=jira");
  expect(calls[0]!.body.redirect_uri).toBe("https://ezrp.io/api/connect/callback");
  expect(added.map((a) => [a.site_id, a.user_id, a.account_label])).toEqual([
    ["c1", "u1", "Sam Lee"],
    ["c2", "u1", "Sam Lee"],
  ]);
  expect(added[0]!.grant_id).toBe(added[1]!.grant_id);
  expect(added[0]!.access_token).not.toContain("acc");
  expect(await decryptToken(added[0]!.refresh_token)).toBe("ref");
});

test("coming back fails with a short code and nothing stored", async () => {
  const calls = fakeFetch(() => [400, { error: "unauthorized_client", secret: "vendor words" }]);
  const { added, store } = connections();
  const where = async (r: Request) => (await finishConnect(r, store)).headers.get("location");
  // Someone else's browser: the link was started elsewhere.
  expect(await where(await back({ code: "abc" }, "other"))).toBe(
    "/app/project?connect_error=expired",
  );
  expect(await where(await back({ code: "abc", state: "x.y" }))).toBe(
    "/app/project?connect_error=expired",
  );
  expect(await where(await back({ error: "access_denied" }))).toBe(
    "/app/project?x=1&connect_error=denied",
  );
  expect(calls).toHaveLength(0);
  expect(await where(await back({ code: "abc" }))).toBe("/app/project?x=1&connect_error=exchange");
  expect(added).toHaveLength(0);
});
