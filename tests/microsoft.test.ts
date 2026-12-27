/** The Microsoft 365 connection: signing in, browsing, bringing in and saving. No network. */
import { afterEach, beforeEach, expect, test } from "bun:test";

import { decryptToken, encryptToken, signState, verifyState } from "@/lib/connect/crypto.server";
import {
  CHUNK_BYTES,
  folderView,
  MAX_FILE_BYTES,
  microsoftReason,
  readable,
  safeFileName,
  sizeLimit,
  UPLOAD_UNIT,
} from "@/lib/connect/microsoft-map";
import {
  createUploadSession,
  downloadItem,
  driveOf,
  listChildren,
  MAX_PAGES,
  microsoftAccount,
  openUpload,
  searchSites,
  uploadChunk,
} from "@/lib/connect/microsoft.server";
import { authorizeUrl, finishConnect, freshToken, NONCE_COOKIE } from "@/lib/connect/oauth.server";
import { configured, liveProvider, sharingApp } from "@/lib/connect/providers";
import type { ConnectionRow, ConnectionStore, NewConnection } from "@/lib/connect/store.server";
import { ACCEPTED } from "@/lib/import/workbook";
import { getSession, setSession } from "@/lib/import/session";
import { projectPackBlob } from "@/lib/project-pack";

const realFetch = globalThis.fetch;
const env = {
  CONNECTOR_SECRET: "s1",
  MICROSOFT_CLIENT_ID: "ms-id",
  MICROSOFT_CLIENT_SECRET: "ms+sec/ret=",
  ATLASSIAN_CLIENT_ID: "id",
  ATLASSIAN_CLIENT_SECRET: "sec",
};
beforeEach(() => void Object.assign(process.env, env));
afterEach(() => {
  globalThis.fetch = realFetch;
  for (const k of Object.keys(env)) delete process.env[k];
});

type Call = { method: string; url: string; headers: Headers; body: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
function fakeFetch(answer: (c: Call) => Response | [number, unknown] | Promise<Response>) {
  const calls: Call[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
    const call = {
      method: init.method ?? "GET",
      url: String(url),
      headers: new Headers(init.headers),
      body: init.body,
    };
    calls.push(call);
    const out = await answer(call);
    return Array.isArray(out)
      ? new Response(out[0] === 204 ? null : JSON.stringify(out[1]), { status: out[0] })
      : out;
  }) as typeof fetch;
  return calls;
}
const G = "https://graph.microsoft.com/v1.0";
const microsoft = () => liveProvider("microsoft")!;

// ---------------------------------------------------------------- signing in

const ACCOUNT = (url: string): [number, unknown] | null =>
  url.startsWith(`${G}/me?`)
    ? [200, { id: "user-1", displayName: "Sam Lee", userPrincipalName: "sam@acme.com.au" }]
    : url.startsWith(`${G}/organization?`)
      ? [200, { value: [{ id: "tenant-1", displayName: "Acme Water" }] }]
      : null;

function connections(row?: ConnectionRow) {
  const added: NewConnection[] = [];
  const store: ConnectionStore = {
    get: async () => (row ? { ...row } : null),
    put: async (r) => void added.push(r),
    siteIds: async () => [],
    saveTokens: async (_g, t) => void Object.assign(row!, t),
    markReconnect: async () => void Object.assign(row!, { needs_reconnect_at: "now" }),
  };
  return { added, store };
}

test("Microsoft is on only with its own keys, and shares no app with Jira", () => {
  expect(configured(microsoft())).toBe(true);
  for (const k of ["MICROSOFT_CLIENT_ID", "MICROSOFT_CLIENT_SECRET", "CONNECTOR_SECRET"])
    expect(configured(microsoft(), { ...env, [k]: "" })).toBe(false);
  expect(sharingApp(microsoft())).toEqual([]);
  expect(sharingApp(liveProvider("jira")!).map((p) => p.id)).toEqual(["confluence"]);
});

test("the sign-in link asks for exactly what the features need", async () => {
  const { url, nonce } = await authorizeUrl(microsoft(), {
    userId: "u1",
    origin: "https://ezrp.io",
    returnTo: "/app/project",
  });
  const u = new URL(url);
  expect(u.origin + u.pathname).toBe(
    "https://login.microsoftonline.com/organizations/oauth2/v2.0/authorize",
  );
  expect(Object.fromEntries(u.searchParams)).toMatchObject({
    client_id: "ms-id",
    response_type: "code",
    response_mode: "query",
    prompt: "select_account",
    scope: "offline_access User.Read Files.ReadWrite.All Sites.Read.All",
    redirect_uri: "https://ezrp.io/api/connect/callback",
  });
  expect(await verifyState(u.searchParams.get("state")!)).toMatchObject({
    provider: "microsoft",
    userId: "u1",
    nonce,
  });
});

const back = async (query: Record<string, string>, nonce = "n1") => {
  const state = await signState({
    userId: "u1",
    provider: "microsoft",
    nonce: "n1",
    origin: "https://ezrp.io",
    returnTo: "/app/project",
  });
  return new Request(
    `https://ezrp.io/api/connect/callback?${new URLSearchParams({ state, ...query })}`,
    { headers: { cookie: `${NONCE_COOKIE}=${nonce}` } },
  );
};

test("coming back swaps the code as a form and stores one account", async () => {
  const calls = fakeFetch(
    (c) => ACCOUNT(c.url) ?? [200, { access_token: "acc", refresh_token: "ref", expires_in: 3600 }],
  );
  const { added, store } = connections();
  const res = await finishConnect(await back({ code: "a+b" }), store);
  expect(res.headers.get("location")).toBe("/app/project?connected=microsoft");
  expect(calls[0]!.url).toBe("https://login.microsoftonline.com/organizations/oauth2/v2.0/token");
  expect(calls[0]!.headers.get("content-type")).toBe("application/x-www-form-urlencoded");
  expect(Object.fromEntries(new URLSearchParams(calls[0]!.body))).toEqual({
    grant_type: "authorization_code",
    code: "a+b",
    redirect_uri: "https://ezrp.io/api/connect/callback",
    scope: "offline_access User.Read Files.ReadWrite.All Sites.Read.All",
    client_id: "ms-id",
    client_secret: "ms+sec/ret=",
  });
  expect(added).toHaveLength(1);
  expect(added[0]).toMatchObject({
    provider: "microsoft",
    site_id: "tenant-1:user-1",
    site_name: "Acme Water",
    account_label: "sam@acme.com.au",
  });
  expect(added[0]!.access_token).not.toContain("acc");
  expect(await decryptToken(added[0]!.refresh_token)).toBe("ref");
});

test("another browser or a refusal stores nothing", async () => {
  const calls = fakeFetch(() => [500, {}]);
  const { added, store } = connections();
  const where = async (r: Request) => (await finishConnect(r, store)).headers.get("location");
  expect(await where(await back({ code: "x" }, "other"))).toBe(
    "/app/project?connect_error=expired",
  );
  expect(await where(await back({ error: "access_denied" }))).toBe(
    "/app/project?connect_error=denied",
  );
  expect(calls).toHaveLength(0);
  expect(added).toHaveLength(0);
});

test("an account Graph won't name isn't connected", async () => {
  fakeFetch((c) => (c.url.includes("/organization") ? [403, {}] : [200, { id: "u" }]));
  await expect(microsoftAccount("tok")).rejects.toThrow("didn't say whose account");
});

const stored = async (provider: string) =>
  ({
    id: "a",
    user_id: "u1",
    provider,
    grant_id: "g1",
    access_token: await encryptToken("old-access"),
    refresh_token: await encryptToken("old-refresh"),
    expires_at: new Date(Date.now() + 1000).toISOString(),
    needs_reconnect_at: null,
  }) as ConnectionRow;

test("a refresh keeps the new token, as a form for Microsoft and JSON for Atlassian", async () => {
  for (const [provider, type] of [
    ["microsoft", "application/x-www-form-urlencoded"],
    ["jira", "application/json"],
  ] as const) {
    const calls = fakeFetch(() => [
      200,
      { access_token: "new-access", refresh_token: "new-refresh", expires_in: 3600 },
    ]);
    const row = await stored(provider);
    expect(await freshToken({ ...row }, connections(row).store)).toBe("new-access");
    expect(await decryptToken(row.refresh_token!)).toBe("new-refresh");
    expect(calls[0]!.headers.get("content-type")).toBe(type);
    const sent =
      provider === "jira"
        ? JSON.parse(calls[0]!.body)
        : Object.fromEntries(new URLSearchParams(calls[0]!.body));
    expect(sent).toMatchObject({ grant_type: "refresh_token", refresh_token: "old-refresh" });
    expect("scope" in sent).toBe(provider === "microsoft");
  }
});

test("when Microsoft wants the person there, they are asked to connect again", async () => {
  for (const error of ["invalid_grant", "interaction_required"]) {
    fakeFetch(() => [400, { error }]);
    const row = await stored("microsoft");
    await expect(freshToken({ ...row }, connections(row).store)).rejects.toThrow("Connect again");
    expect(row.needs_reconnect_at).toBe("now");
  }
});

// ---------------------------------------------------------------- browsing

test("a folder shows folders and readable files, and says what it left out", () => {
  const view = folderView(
    "d1",
    "root",
    [
      { id: "2", name: "Notes 10.docx", size: 5, file: { mimeType: "x" } },
      { id: "3", name: "notes 2.DOCX", size: 5, file: {} },
      { id: "4", name: "Workshop.mp4", size: 5, file: {} },
      { id: "5", name: "Big.pdf", size: 21 * 1024 * 1024, file: {} },
      { id: "6", name: "Big.xlsx", size: 21 * 1024 * 1024, file: {} },
      { id: "7", name: "Finance", folder: {} },
      { id: "8", name: "A notebook" },
      {
        id: "9",
        name: "Shared with me",
        remoteItem: { id: "r9", folder: {}, parentReference: { driveId: "d9" } },
      },
    ],
    false,
  );
  expect(view.folders).toEqual([
    { driveId: "d1", id: "7", name: "Finance" },
    { driveId: "d9", id: "r9", name: "Shared with me" },
  ]);
  expect(view.files.map((f) => [f.name, f.tooBig])).toEqual([
    ["Big.pdf", true],
    ["Big.xlsx", false],
    ["notes 2.DOCX", false],
    ["Notes 10.docx", false],
  ]);
  expect(view.unreadable).toBe(1);
  for (const end of ACCEPTED.split(",")) expect(readable(`file${end}`)).toBe(true);
  for (const no of ["docx", ".docx", "a.exe", "a"]) expect(readable(no)).toBe(false);
});

test("listing follows Graph's own next link, up to a limit, and nowhere else", async () => {
  const item = (id: string) => ({ id, name: `${id}.csv`, size: 1, file: {} });
  let calls = fakeFetch((c) =>
    c.url.includes("skiptoken")
      ? [200, { value: [item("b")] }]
      : [200, { value: [item("a")], "@odata.nextLink": `${G}/drives/x?$skiptoken=1` }],
  );
  const view = await listChildren("tok", "b!d/1", "root");
  expect(calls[0]!.url).toStartWith(`${G}/drives/b!d%2F1/root/children?`);
  expect(calls[0]!.headers.get("authorization")).toBe("Bearer tok");
  expect(view.files.map((f) => f.id)).toEqual(["a", "b"]);
  expect(view.more).toBe(false);

  calls = fakeFetch(() => [200, { value: [item("a")], "@odata.nextLink": `${G}/again` }]);
  expect((await listChildren("tok", "d", "i")).more).toBe(true);
  expect(calls).toHaveLength(MAX_PAGES);

  calls = fakeFetch(() => [200, { value: [], "@odata.nextLink": "https://evil.example/x" }]);
  await listChildren("tok", "d", "i");
  expect(calls).toHaveLength(1);
});

test("ids and search words can't change the address", async () => {
  const calls = fakeFetch(() => [200, { value: [], id: "drive" }]);
  for (const bad of ["..", "."]) {
    await expect(listChildren("tok", bad, "x")).rejects.toThrow();
    await expect(listChildren("tok", "d", bad)).rejects.toThrow();
    await expect(driveOf("tok", bad)).rejects.toThrow();
  }
  expect(calls).toHaveLength(0);
  await listChildren("tok", "d", "../../me?x#y");
  await searchSites("tok", "a&b=c#d");
  await driveOf("tok", "acme.sharepoint.com,1,2");
  expect(calls[0]!.url).toContain("/drives/d/items/..%2F..%2Fme%3Fx%23y/children?");
  expect(calls[1]!.url).toBe(`${G}/sites?search=a%26b%3Dc%23d`);
  expect(calls[2]!.url).toContain("/sites/acme.sharepoint.com%2C1%2C2/drive?");
});

test("refusals are explained in plain words", async () => {
  fakeFetch(() => [404, {}]);
  await expect(driveOf("tok")).rejects.toThrow("no OneDrive");
  fakeFetch(() => [403, { error: { message: "accessDenied" } }]);
  await expect(searchSites("tok", "x")).rejects.toThrow("isn't allowed");
  expect(microsoftReason(400, { error: { message: "Bad name" } })).toBe(
    "Microsoft 365 said: Bad name",
  );
});

// ---------------------------------------------------------------- bringing in

/** Graph with one file, whose content is at another address, as Graph does today. */
function oneFile(name: string, size: number, content: () => Response, redirects = true) {
  return fakeFetch((c) => {
    if (c.url.endsWith("/content"))
      return redirects
        ? new Response(null, { status: 302, headers: { location: "https://cdn.example/f?t=1" } })
        : content();
    if (c.url.startsWith("https://cdn.example/")) return content();
    return [200, { id: "i", name, size, file: {} }];
  });
}

test("a file's bytes pass straight through, without our token going to the other address", async () => {
  const calls = oneFile("a.csv", 3, () => new Response("a,b"));
  const res = await downloadItem("tok", "d", "i");
  expect(await res.text()).toBe("a,b");
  expect(res.headers.get("cache-control")).toBe("no-store");
  expect(calls.map((c) => c.headers.get("authorization"))).toEqual([
    "Bearer tok",
    "Bearer tok",
    null,
  ]);
  // From April 2027 Graph is due to answer directly.
  oneFile("a.csv", 3, () => new Response("a,b"), false);
  expect(await (await downloadItem("tok", "d", "i")).text()).toBe("a,b");
});

test("files that are too large or can't be read are refused before any bytes move", async () => {
  for (const [name, size] of [
    ["a.pdf", sizeLimit("a.pdf") + 1],
    ["a.xlsx", MAX_FILE_BYTES + 1],
    ["a.mp4", 1],
  ] as const) {
    const calls = oneFile(name, size, () => new Response("x"));
    await expect(downloadItem("tok", "d", "i")).rejects.toThrow(
      name === "a.mp4" ? "kind of file" : "MB",
    );
    expect(calls).toHaveLength(1);
  }
});

test("a file larger than it claimed is cut off", async () => {
  const mb = new Uint8Array(1024 * 1024);
  let sent = 0;
  const endless = new ReadableStream<Uint8Array>({
    pull: (c) => {
      sent++;
      c.enqueue(mb);
    },
  });
  oneFile("a.pdf", 10, () => new Response(endless));
  const res = await downloadItem("tok", "d", "i");
  await expect(res.arrayBuffer()).rejects.toThrow();
  expect(sent).toBeLessThan(30);
});

// ---------------------------------------------------------------- saving

const to = { userId: "u1", connectionId: "c1", driveId: "d", folderId: "f" };
const UP = "https://acme.sharepoint.com/upload?tempauth=secret";
const noWait = async () => {};

test("an upload never replaces a file, and its address stays sealed to one person", async () => {
  const calls = fakeFetch(() => [200, { uploadUrl: UP }]);
  const sealed = await createUploadSession("tok", to, { name: "Q3 #1: pack.zip", size: 10 });
  expect(calls[0]!.url).toBe(
    `${G}/drives/d/items/f:/${encodeURIComponent("Q3 #1 pack.zip")}:/createUploadSession`,
  );
  expect(JSON.parse(calls[0]!.body)).toEqual({
    item: { "@microsoft.graph.conflictBehavior": "rename" },
  });
  expect(sealed).not.toContain("sharepoint");
  expect(await openUpload(sealed, "u1")).toMatchObject({ url: UP, size: 10, connectionId: "c1" });
  await expect(openUpload(sealed, "u2")).rejects.toThrow("can't be continued");
  await expect(openUpload("v1.a.b", "u1")).rejects.toThrow("can't be continued");

  await createUploadSession("tok", { ...to, folderId: "root" }, { name: "a.zip", size: 1 });
  expect(calls[1]!.url).toBe(`${G}/drives/d/root:/a.zip:/createUploadSession`);
});

test("file names are made safe and keep their ending", () => {
  expect(safeFileName('a/b\\c:*?"<>|.zip')).toBe("a b c.zip");
  expect(safeFileName("...")).toBe("file");
  const long = safeFileName(`${"x".repeat(400)}.zip`);
  expect(long).toEndWith("x.zip");
  expect(long.length).toBeLessThan(200);
});

const upload = (size: number, url = UP) => ({ ...to, size, url });

test("a file goes up in pieces Microsoft accepts, and comes back with its new name", async () => {
  const size = CHUNK_BYTES * 2 + 5;
  const file = new Blob([new Uint8Array(size)]);
  const calls = fakeFetch((c) =>
    c.headers.get("content-range")?.endsWith(`-${size - 1}/${size}`)
      ? [201, { id: "n", name: "pack 1.zip", webUrl: "https://acme.sharepoint.com/pack" }]
      : [202, { nextExpectedRanges: ["1-"] }],
  );
  let start = 0;
  for (;;) {
    const step = await uploadChunk(
      "tok",
      upload(size),
      start,
      file.slice(start, start + CHUNK_BYTES),
      noWait,
    );
    if (step.done) {
      expect(step).toEqual({
        done: true,
        name: "pack 1.zip",
        webUrl: "https://acme.sharepoint.com/pack",
      });
      break;
    }
    start = step.next;
  }
  expect(CHUNK_BYTES % UPLOAD_UNIT).toBe(0);
  expect(calls.map((c) => c.headers.get("content-range"))).toEqual([
    `bytes 0-${CHUNK_BYTES - 1}/${size}`,
    `bytes ${CHUNK_BYTES}-${CHUNK_BYTES * 2 - 1}/${size}`,
    `bytes ${CHUNK_BYTES * 2}-${size - 1}/${size}`,
  ]);
  expect(calls.every((c) => c.headers.get("authorization") === null)).toBe(true);
});

test("pieces of the wrong size never leave", async () => {
  const calls = fakeFetch(() => [202, {}]);
  const send = (start: number, bytes: number) =>
    uploadChunk("tok", upload(CHUNK_BYTES * 3), start, new Blob([new Uint8Array(bytes)]), noWait);
  for (const [start, bytes] of [
    [0, 0],
    [0, 5],
    [1, UPLOAD_UNIT],
    [0, CHUNK_BYTES + UPLOAD_UNIT],
    [CHUNK_BYTES * 3, UPLOAD_UNIT],
  ] as const)
    await expect(send(start, bytes)).rejects.toThrow("doesn't fit");
  expect(calls).toHaveLength(0);
});

test("a failed piece is tried again, then the upload is dropped", async () => {
  const chunk = new Blob([new Uint8Array(UPLOAD_UNIT)]);
  const send = () => uploadChunk("tok", upload(UPLOAD_UNIT * 2), 0, chunk, noWait);

  let left = 2;
  let calls = fakeFetch(() => (left-- > 0 ? [503, {}] : [202, {}]));
  expect(await send()).toEqual({ done: false, next: UPLOAD_UNIT });
  expect(calls).toHaveLength(3);

  calls = fakeFetch((c) => (c.method === "DELETE" ? [204, null] : [503, {}]));
  await expect(send()).rejects.toThrow("nothing was saved");
  expect(calls.map((c) => c.method)).toEqual(["PUT", "PUT", "PUT", "DELETE"]);

  // A full drive is named as that.
  fakeFetch((c) => (c.method === "DELETE" ? [204, null] : [507, {}]));
  await expect(send()).rejects.toThrow("enough space");

  // Already there from a try whose answer was lost.
  fakeFetch((c) =>
    c.method === "PUT" ? [416, {}] : [200, { nextExpectedRanges: [`${UPLOAD_UNIT}-`] }],
  );
  expect(await send()).toEqual({ done: false, next: UPLOAD_UNIT });
});

test("our token goes with a piece only when the address is Graph's own", async () => {
  const calls = fakeFetch(() => [202, {}]);
  const chunk = new Blob([new Uint8Array(UPLOAD_UNIT)]);
  await uploadChunk("tok", upload(UPLOAD_UNIT * 2, `${G}/uploads/1`), 0, chunk, noWait);
  expect(calls[0]!.headers.get("authorization")).toBe("Bearer tok");
});

test("the pack can be built without downloading it", async () => {
  expect(await projectPackBlob(getSession())).toBeNull();
  setSession({
    plan: {
      status: "done",
      data: {
        name: "Plan",
        risks: [],
        thread: { source: "", steps: [] },
        tasks: [
          { id: "a", title: "T", workstream: "Data", gate: 1, owner: "", kind: "task", from: "" },
        ],
      },
    } as never,
  });
  const pack = await projectPackBlob(getSession());
  expect(pack!.fileName).toEndWith(".zip");
  expect(pack!.files).toBeGreaterThan(1);
  expect(pack!.blob.size).toBeGreaterThan(1000);
});
