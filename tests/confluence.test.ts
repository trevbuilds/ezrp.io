/** The Confluence connection: page markup, publishing and shared sign-in. No network. */
import { afterEach, beforeEach, expect, test } from "bun:test";

import {
  controlSchema,
  pageDocSchema,
  pageTitle,
  parentPageId,
  PUBLISHED_NOTE,
  storageOf,
  tooBig,
  type PageDoc,
} from "@/lib/connect/confluence-map";
import {
  confluenceAccount,
  confluenceSpaces,
  publishPage,
  type PageToPublish,
} from "@/lib/connect/confluence.server";
import { signState } from "@/lib/connect/crypto.server";
import { jiraAccount } from "@/lib/connect/jira.server";
import { authorizeUrl, finishConnect, NONCE_COOKIE } from "@/lib/connect/oauth.server";
import { liveProvider, sharingApp } from "@/lib/connect/providers";
import type { ConnectionStore, NewConnection, Push, PushStore } from "@/lib/connect/store.server";
import { docControl } from "@/lib/import/doc-control";
import { scopeDoc } from "@/lib/import/scope-doc";
import { getSession, setSession } from "@/lib/import/session";
import { copy, tallowbrook } from "./ai";

const realFetch = globalThis.fetch;
const env = { CONNECTOR_SECRET: "s1", ATLASSIAN_CLIENT_ID: "id", ATLASSIAN_CLIENT_SECRET: "sec" };
beforeEach(() => void Object.assign(process.env, env));
afterEach(() => {
  globalThis.fetch = realFetch;
  for (const k of Object.keys(env)) delete process.env[k];
});

type Call = { method: string; url: string; body: any };
function fakeFetch(answer: (c: Call) => [number, unknown]) {
  const calls: Call[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
    const call = {
      method: init.method ?? "GET",
      url: String(url),
      body: init.body ? JSON.parse(String(init.body)) : undefined,
    };
    calls.push(call);
    const [status, body] = answer(call);
    return new Response(JSON.stringify(body), { status });
  }) as typeof fetch;
  return calls;
}

// ---------------------------------------------------------------- markup

const page = (...blocks: PageDoc["blocks"]): PageDoc => ({ title: "T", sub: [], blocks });
/** The markup after the note every page opens with. */
const after = (doc: PageDoc) => storageOf(doc, []).split("</ac:structured-macro>")[1];

test("each kind of block becomes storage format", () => {
  expect(after(page({ kind: "h1", text: "In scope" }))).toBe("<h1>In scope</h1>");
  expect(after(page({ kind: "h2", text: "Finance" }))).toBe("<h2>Finance</h2>");
  expect(after(page({ kind: "p", text: "one\ntwo", lead: "Why:" }))).toBe(
    "<p><strong>Why:</strong> one<br/>two</p>",
  );
  expect(
    after(
      page(
        { kind: "bullet", text: "a" },
        { kind: "bullet", lead: "B.", text: "b" },
        { kind: "p", text: "between" },
        { kind: "bullet", text: "c" },
      ),
    ),
  ).toBe(
    "<ul><li><p>a</p></li><li><p><strong>B.</strong> b</p></li></ul><p>between</p><ul><li><p>c</p></li></ul>",
  );
  expect(
    after(page({ kind: "table", head: ["Role", "Name"], rows: [["Sponsor\n", ""]], bold: true })),
  ).toBe(
    "<table><tbody><tr><th><p>Role</p></th><th><p>Name</p></th></tr><tr><td><p><strong>Sponsor</strong></p></td><td><p></p></td></tr></tbody></table>",
  );
});

test("a page opens with document control and the overwrite note", () => {
  const xml = storageOf({ ...page({ kind: "p", text: "x" }), sub: ["Acme & Co"] }, [
    ["Status", "Draft <1>"],
  ]);
  expect(xml).toStartWith(
    "<table><tbody><tr><th><p>Status</p></th><td><p>Draft &lt;1&gt;</p></td></tr></tbody></table>" +
      `<ac:structured-macro ac:name="info"><ac:rich-text-body><p>${PUBLISHED_NOTE}</p>`,
  );
  expect(xml).toContain("<p>Acme &amp; Co</p>");
});

test("hostile text stays text, wherever it is", () => {
  const bad = `<script>alert("1")</script> ]]> <ac:x/> & \u0000\u000b\ud800 😀`;
  const safe = "&lt;script&gt;alert(&quot;1&quot;)&lt;/script&gt; ]]&gt; &lt;ac:x/&gt; &amp;  😀";
  const xml = storageOf(
    {
      title: bad,
      sub: [bad],
      blocks: [
        { kind: "h1", text: bad },
        { kind: "h2", text: bad },
        { kind: "p", text: bad, lead: bad },
        { kind: "bullet", text: bad, lead: bad },
        { kind: "table", head: [bad], rows: [[bad]] },
      ],
    },
    [[bad, bad]],
  );
  expect(xml.split(safe)).toHaveLength(12); // eleven places
  for (const s of ["<script", "]]>", "<ac:x", "\u0000", "\u000b", "\ud800 "])
    expect(xml).not.toContain(s);
});

test("a real scope statement passes the checks and comes out as balanced markup", () => {
  setSession({ scope: { status: "done", data: copy(tallowbrook.scope) } });
  const doc = scopeDoc(getSession(), new Date(), { control: false })!;
  const xml = storageOf(
    pageDocSchema.parse(doc),
    controlSchema.parse(docControl(getSession(), "scope")),
  );
  expect(tooBig(doc)).toBe(false);
  expect(xml).toContain("has not been baselined");
  expect(xml).toContain("<h1>Sign-off</h1>");
  const open: string[] = [];
  for (const [, close, name, self] of xml.matchAll(/<(\/?)([\w:-]+)[^>]*?(\/?)>/g))
    if (close) expect(open.pop()).toBe(name!);
    else if (!self) open.push(name!);
  expect(open).toEqual([]);
});

test("only known blocks of a sensible size are accepted", () => {
  const ok = page({ kind: "p", text: "x" });
  expect(pageDocSchema.safeParse(ok).success).toBe(true);
  expect(pageDocSchema.safeParse({ ...ok, blocks: [{ kind: "html", text: "<b>" }] }).success).toBe(
    false,
  );
  expect(tooBig(ok)).toBe(false);
  expect(tooBig({ text: "é".repeat(800_000) })).toBe(true);
});

test("titles fit, and a parent page is read from what people paste", () => {
  expect(pageTitle(" a\n b ")).toBe("a b");
  const long = pageTitle("x".repeat(400), " (1 May 2027)");
  expect(long).toHaveLength(255);
  expect(long).toEndWith("… (1 May 2027)");

  const at = "https://acme.atlassian.net/wiki";
  expect(parentPageId("  ")).toBeNull();
  for (const s of [
    " 123 ",
    `${at}/spaces/ERP/pages/123/Home`,
    `${at}/spaces/ERP/pages/123`,
    `${at}/spaces/ERP/pages/edit-v2/123?x=1`,
    `${at}/pages/viewpage.action?pageId=123`,
  ])
    expect(parentPageId(s)).toBe("123");
  for (const s of ["Home", `${at}/spaces/ERP/overview`, "12a"])
    expect(parentPageId(s)).toBeUndefined();
});

// ---------------------------------------------------------------- publishing

const site = { siteId: "cloud-1", siteUrl: "https://acme.atlassian.net", accessToken: "tok" };
const scope: PageToPublish = {
  spaceKey: "ERP",
  title: "Scope statement: Acme",
  storage: "<p>x</p>",
  externalId: "scope-statement",
};
function memory() {
  const kept = new Map<string, Push>();
  const store: PushStore = {
    load: async (ids) => new Map(ids.flatMap((id) => (kept.has(id) ? [[id, kept.get(id)!]] : []))),
    save: async (id, push) => void kept.set(id, push),
  };
  return { kept, store };
}
const TAKEN = {
  errors: [
    {
      status: 400,
      code: "INVALID_REQUEST_PARAMETER",
      title:
        "A page with this title already exists: A page already exists with the same TITLE in this space",
      detail: null,
    },
  ],
};
/** A small Confluence with one space. It insists on the next version number and unique titles. */
function fakeWiki() {
  const pages = new Map<string, any>();
  let next = 500;
  const calls = fakeFetch((c) => {
    const url = new URL(c.url);
    if (url.pathname.endsWith("/api/v2/spaces"))
      return [
        200,
        { results: url.searchParams.get("keys") === "ERP" ? [{ id: "77", key: "ERP" }] : [] },
      ];
    const id = url.pathname.match(/\/pages\/(\d+)$/)?.[1];
    if (id && !pages.has(id)) return [404, { errors: [{ status: 404, title: "Not Found" }] }];
    if (c.method === "GET") return [200, pages.get(id!)];
    if ([...pages.values()].some((p) => p.title === c.body.title && p.id !== id))
      return [400, TAKEN];
    if (id && c.body.version.number !== pages.get(id).version.number + 1)
      return [409, { errors: [{ status: 409, title: "Version must be incremented" }] }];
    const pageId = id ?? String(next++);
    const { version, ...rest } = c.body;
    pages.set(pageId, {
      ...pages.get(pageId),
      ...rest,
      id: pageId,
      version: version ?? { number: 1 },
      _links: { webui: `/spaces/ERP/pages/${pageId}/Scope` },
    });
    return [200, pages.get(pageId)];
  });
  return { pages, calls };
}

test("publishing again gives the same page a new version", async () => {
  const { pages, calls } = fakeWiki();
  const { kept, store } = memory();
  const first = await publishPage(site, scope, store);
  expect(first).toEqual({
    outcome: "created",
    title: "Scope statement: Acme",
    url: "https://acme.atlassian.net/wiki/spaces/ERP/pages/500/Scope",
  });
  expect(calls[0]!.url).toStartWith("https://api.atlassian.com/ex/confluence/cloud-1/wiki/api/v2/");
  expect(calls.at(-1)!.body).toEqual({
    spaceId: "77",
    status: "current",
    title: "Scope statement: Acme",
    body: { representation: "storage", value: "<p>x</p>" },
  });
  expect(kept.get("scope-statement")).toEqual({ remoteId: "500", remoteKey: "ERP" });

  for (const number of [2, 3]) {
    const again = await publishPage(site, { ...scope, storage: `<p>${number}</p>` }, store);
    expect(again).toMatchObject({ outcome: "updated", url: first.url });
    expect(pages.get("500").version).toEqual({
      number,
      message: "Updated from Easy Resource Planning",
    });
    expect(pages.get("500").body.value).toBe(`<p>${number}</p>`);
  }
  expect(pages.size).toBe(1);
});

test("a page deleted or binned in Confluence is made again", async () => {
  const { pages, calls } = fakeWiki();
  const { kept, store } = memory();
  await publishPage(site, scope, store);
  pages.delete("500");
  expect((await publishPage(site, scope, store)).outcome).toBe("created");
  expect(kept.get("scope-statement")!.remoteId).toBe("501");

  Object.assign(pages.get("501"), { status: "trashed", title: "in the bin" });
  expect((await publishPage(site, scope, store)).outcome).toBe("created");
  expect(kept.get("scope-statement")!.remoteId).toBe("502");

  // Gone between looking and updating.
  const real = globalThis.fetch;
  globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
    if (init.method === "PUT") pages.delete("502");
    return real(url, init);
  }) as typeof fetch;
  expect((await publishPage(site, scope, store)).outcome).toBe("created");
  expect(calls.filter((c) => c.method === "PUT")).toHaveLength(1);
  expect(pages.has("503")).toBe(true);
});

test("a title that is taken gets the date, once, and keeps it", async () => {
  const { pages, calls } = fakeWiki();
  const { store } = memory();
  pages.set("9", { id: "9", title: scope.title });
  const now = new Date("2026-12-26T02:00:00Z");
  const dated = "Scope statement: Acme (26 December 2026)";
  expect(await publishPage(site, scope, store, now)).toMatchObject({
    outcome: "created",
    title: dated,
  });
  // The plain title is still taken on the next publish, days later.
  expect(await publishPage(site, scope, store, new Date("2027-01-05"))).toMatchObject({
    outcome: "updated",
    title: dated,
  });
  expect(pages.size).toBe(2);

  calls.length = 0;
  await expect(publishPage(site, scope, memory().store, now)).rejects.toThrow("Confluence said:");
  expect(calls.filter((c) => c.method === "POST")).toHaveLength(2);
});

test("the parent page is checked before anything is written", async () => {
  const { pages, calls } = fakeWiki();
  pages.set("40", { id: "40", title: "Home", spaceId: "77" });
  pages.set("41", { id: "41", title: "Other", spaceId: "78" });
  const { store } = memory();
  const under = (parentId: string) => publishPage(site, { ...scope, parentId }, store);
  await expect(under("99")).rejects.toThrow("couldn't find that parent page");
  await expect(under("41")).rejects.toThrow("different space");
  await expect(publishPage(site, { ...scope, spaceKey: "GONE" }, store)).rejects.toThrow(
    "Pick another one",
  );
  expect(calls.every((c) => c.method === "GET")).toBe(true);
  await under("40");
  expect(pages.get("500").parentId).toBe("40");
  await expect(under("500")).rejects.toThrow("scope statement itself");
});

test("nothing is published without the record, and a failed save is said out loud", async () => {
  const { pages } = fakeWiki();
  const { store } = memory();
  const down = () => Promise.reject(new Error("down"));
  await expect(publishPage(site, scope, { ...store, load: down })).rejects.toThrow();
  expect(pages.size).toBe(0);
  const r = await publishPage(site, scope, { ...store, save: down });
  expect(r.outcome).toBe("created");
  expect(r.note).toContain("couldn't record it");
});

test("spaces are read by cursor and cut at 200", async () => {
  const calls = fakeFetch((c) => {
    const from = Number(new URL(c.url).searchParams.get("cursor") ?? 0);
    return [
      200,
      {
        results: Array.from({ length: 100 }, (_, i) => ({ key: `S${from + i}`, name: "n", id: 1 })),
        _links: { next: `/wiki/api/v2/spaces?limit=100&cursor=${from + 100}` },
      },
    ];
  });
  const { spaces, more } = await confluenceSpaces(site);
  expect(spaces).toHaveLength(200);
  expect(spaces[199]).toEqual({ key: "S199", name: "n" });
  expect(more).toBe(true);
  expect(calls).toHaveLength(2);
  expect(calls[0]!.url).toContain("type=global&status=current");
});

// ---------------------------------------------------------------- one Atlassian app, two products

const JIRA = ["read:jira-work", "write:jira-work"];
const CONFLUENCE = ["read:page:confluence", "write:page:confluence"];
const RESOURCES = [
  { id: "both", name: "Both", url: "https://both.atlassian.net", scopes: JIRA },
  { id: "both", name: "Both", url: "https://both.atlassian.net", scopes: CONFLUENCE },
  { id: "j", name: "J", url: "https://j.atlassian.net", scopes: JIRA },
  { id: "c", name: "C", url: "https://c.atlassian.net", scopes: CONFLUENCE },
];
const atlassian = () =>
  fakeFetch((c) => {
    if (c.url.endsWith("/oauth/token"))
      return [200, { access_token: "acc", refresh_token: "ref", expires_in: 3600, scope: "s" }];
    if (c.url.endsWith("/accessible-resources")) return [200, RESOURCES];
    return [200, { displayName: "Sam Lee" }];
  });

test("each product keeps only the sites that granted it", async () => {
  atlassian();
  const jira = await jiraAccount("t");
  const confluence = await confluenceAccount("t");
  expect(jira.sites.map((s) => s.id)).toEqual(["both", "j"]);
  expect(confluence.sites.map((s) => s.id)).toEqual(["both", "c"]);
  expect(confluence.label).toBe("Sam Lee");
});

test("connecting Confluence keeps Jira's access, and only for sites still connected", async () => {
  const confluence = liveProvider("confluence")!;
  const jira = liveProvider("jira")!;
  expect(sharingApp(confluence)).toEqual([jira]);
  const from = { userId: "u1", origin: "https://ezrp.io", returnTo: "/app/project" };
  const scopes = async (also: (typeof jira)[]) =>
    new URL((await authorizeUrl(confluence, from, also)).url).searchParams.get("scope")!.split(" ");
  expect(await scopes([])).toEqual(confluence.oauth.scopes);
  const joined = await scopes([jira]);
  expect(new Set(joined).size).toBe(joined.length);
  for (const s of [...jira.oauth.scopes, ...confluence.oauth.scopes]) expect(joined).toContain(s);

  atlassian();
  const added: NewConnection[] = [];
  const store = {
    put: async (r: NewConnection) => void added.push(r),
    siteIds: async (_u: string, p: string) => (p === "jira" ? ["both"] : []),
  } as unknown as ConnectionStore;
  const state = await signState({ ...from, provider: "confluence", nonce: "n1", also: ["jira"] });
  const res = await finishConnect(
    new Request(
      `https://ezrp.io/api/connect/callback?${new URLSearchParams({ state, code: "abc" })}`,
      { headers: { cookie: `${NONCE_COOKIE}=n1` } },
    ),
    store,
  );
  expect(res.headers.get("location")).toBe("/app/project?connected=confluence");
  expect(added.map((a) => [a.provider, a.site_id])).toEqual([
    ["confluence", "both"],
    ["confluence", "c"],
    ["jira", "both"],
  ]);
  expect(new Set(added.map((a) => a.grant_id)).size).toBe(1);
});
