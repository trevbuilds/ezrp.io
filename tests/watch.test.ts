/** Watched places and impact assessments: checking, assessing, acting on and exporting. No network. */
import { afterEach, expect, test } from "bun:test";

import { confluenceSpaceIds, listPages, pageText } from "@/lib/connect/confluence.server";
import { listPlace } from "@/lib/connect/microsoft.server";
import {
  drivePath,
  MAX_SUBFOLDERS,
  storageRows,
  type Listed,
  type Listing,
} from "@/lib/connect/watch-map";
import { impactBook, packContents } from "@/lib/import/books";
import { control } from "@/lib/import/change";
import {
  assessFiles,
  assessItems,
  dismissImpact,
  isOutdated,
  noteImpact,
  offerFiles,
  raiseImpact,
  restoreImpact,
  savedState,
  type Assessment,
  type Readers,
} from "@/lib/import/impact";
import { impactRun } from "@/lib/import/impact-run";
import { SAVED_CHARS, type FoundImpact } from "@/lib/import/impact-spec";
import { assessImpact, keepHonest, locate } from "@/lib/import/impact.server";
import type { PartialMap } from "@/lib/import/process-map";
import { getSession, resetSession, setSession } from "@/lib/import/session";
import { noteKey } from "@/lib/import/step-chat";
import { stopAll } from "@/lib/import/versions";
import {
  addPlace,
  checkPlaces,
  compare,
  duePlaces,
  findItem,
  isWaiting,
  itemKey,
  NEEDS_TRANSCRIPT,
  putPlaceBack,
  removePlace,
  setAutoAssess,
  skipItem,
  unskipItem,
  watchOf,
  whyUnreadable,
  type NewPlace,
} from "@/lib/import/watch";
import { sheetsToText } from "@/lib/import/workbook";
import { packEntries } from "@/lib/project-pack";
import { copy, fakeAi, files, tallowbrook, type Sent } from "./ai";

const realFetch = globalThis.fetch;
afterEach(() => {
  stopAll();
  globalThis.fetch = realFetch;
});

const fake = (answer: (url: URL) => [number, unknown]) => {
  const urls: URL[] = [];
  globalThis.fetch = (async (input: string) => {
    const url = new URL(String(input));
    urls.push(url);
    const [status, body] = answer(url);
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return urls;
};

const file = (id: string, over: Partial<Listed> = {}): Listed => ({
  id: `d/${id}`,
  name: `${id}.vtt`,
  size: 100,
  modified: "2026-12-01T00:00:00Z",
  version: "v1",
  author: "Sam Lee",
  url: `https://acme.sharepoint.com/${id}`,
  mime: "text/vtt",
  ...over,
});
const listing = (...items: Listed[]): Listing => ({ items, more: false });

const FOLDER: NewPlace = {
  provider: "microsoft",
  kind: "folder",
  connectionId: "c1",
  ref: { driveId: "d", itemId: "f" },
  label: "ERP meetings",
};
const SPACE: NewPlace = {
  provider: "confluence",
  kind: "space",
  connectionId: "c2",
  ref: { spaceId: "7" },
  label: "ERP",
};

const MAPS = tallowbrook.maps as unknown as Record<string, PartialMap>;
function project() {
  setSession({
    startedAt: "2026-12-24T00:00:00Z",
    runs: Object.entries(MAPS).map(([id, map]) => ({
      id,
      name: map.name!,
      covers: "",
      status: "done" as const,
      map: copy(map),
    })),
    scope: { status: "done", data: copy(tallowbrook.scope) as never },
    gotchas: { status: "done", data: copy(tallowbrook.gotchas) as never },
    connects: { status: "done", data: copy(tallowbrook.connects) as never },
    plan: { status: "done", data: copy(tallowbrook.plan) as never },
    benefits: { status: "done", data: copy(tallowbrook.benefits) as never },
    // Nothing left to look for, so an assessment is the only AI call here.
    harvested: [],
  });
  const [mapId, map] = Object.entries(MAPS)[0]!;
  return { mapId, stepId: map.steps![0]!.id };
}

const VTT = `WEBVTT

00:00:12.000 --> 00:00:16.000
<v Dana>Invoices now arrive through the supplier portal, not the shared mailbox.</v>
`;
/** Hands over the same short transcript for any file, and counts what was asked for. */
function readers(text = VTT) {
  const asked: string[] = [];
  const r: Readers = {
    file: async (_c, item) => {
      asked.push(`${item.driveId}|${item.id}`);
      return new File([text], item.name);
    },
    page: async (_c, id) => {
      asked.push(id);
      return {
        listed: file(id, { id, name: "Decisions", version: "5", modified: "2026-12-05" }),
        sheet: { name: "Decisions", kind: "document", rows: [["Payroll is out."]], refs: ["¶1"] },
      };
    },
  };
  return { asked, r };
}

const impact = (over: Partial<FoundImpact> = {}): FoundImpact => ({
  area: "map",
  target: { label: "Receive invoice" },
  effect: "contradicts",
  what: "The step says invoices arrive by email.",
  evidence: { quote: "Invoices now arrive through the supplier portal", where: "a, 0:12" },
  size: "medium",
  suggestion: "Redraw the first step.",
  ...over,
});
const reply = (...impacts: FoundImpact[]) => ({
  relevance: "yes",
  why: "It is about invoices.",
  summary: "Invoices come through a portal.",
  impacts,
  dropped: 1,
});
const watching = async (...items: Listed[]) => {
  const place = await addPlace(FOLDER, async () => listing());
  await checkPlaces([place.id], async () => listing(...items));
  return { place, key: (id: string) => itemKey({ placeId: place.id, id: `d/${id}` }) };
};
const kinds = () => (getSession().activity ?? []).map((e) => e.kind);
const latest = (): Assessment => watchOf(getSession()).assessments[0]!;

// ---------------------------------------------------------------- comparing

test("a listing is compared by version and date", () => {
  const seen = [file("same"), file("edited"), file("touched"), file("left")];
  const c = compare(seen, [
    file("same"),
    file("edited", { version: "v2" }),
    file("touched", { modified: "2026-12-02T00:00:00Z" }),
    file("brand-new"),
  ]);
  expect(c.fresh.map((x) => x.id)).toEqual(["d/brand-new"]);
  expect(c.changed.map((x) => x.id)).toEqual(["d/edited", "d/touched"]);
  expect(c.unchanged.map((x) => x.id)).toEqual(["d/same"]);
  expect(c.gone).toEqual(["d/left"]);
  // A listing that was cut short can't say that something has gone.
  expect(compare(seen, [file("same")], false).gone).toEqual([]);
});

test("what is there when watching starts isn't new, and what lands later is", async () => {
  const place = await addPlace(FOLDER, async () => listing(file("a"), file("b")));
  expect(place).toMatchObject({ autoAssess: false, addedBy: "Not signed in" });
  expect(watchOf(getSession()).items.map((i) => i.state)).toEqual(["there", "there"]);

  const found = await checkPlaces([place.id], async () =>
    listing(file("a", { version: "v2" }), file("c")),
  );
  expect(found).toHaveLength(2);
  const state = (id: string) => findItem(getSession(), itemKey({ placeId: place.id, id }));
  expect(state("d/a")!.state).toBe("changed");
  expect(state("d/c")!.state).toBe("new");
  expect(state("d/b")).toMatchObject({ state: "there", gone: true });
  // Checking again finds nothing more, and something that comes back is there again.
  const again = async () => listing(file("a", { version: "v2" }), file("b"), file("c"));
  expect(await checkPlaces([place.id], again)).toEqual([]);
  expect(state("d/b")!.gone).toBeUndefined();
  expect(kinds()).toEqual(["place-watched", "place-checked"]);
});

test("something old that a cut listing brings into view isn't called new", async () => {
  const place = await addPlace(SPACE, async () => ({ items: [], more: true }));
  await checkPlaces([place.id], async () => ({
    items: [file("old"), file("fresh", { modified: "2999-01-01T00:00:00Z" })],
    more: true,
  }));
  expect(watchOf(getSession()).items.map((i) => i.state)).toEqual(["there", "new"]);
});

test("recordings, unknown kinds and large files say why they can't be read", async () => {
  const MB = 1024 * 1024;
  for (const ext of ["mp4", "m4a", "mp3", "wav", "webm"])
    expect(whyUnreadable("microsoft", { name: `Call.${ext}`, size: 1 })).toBe(NEEDS_TRANSCRIPT);
  expect(whyUnreadable("microsoft", { name: "a.exe", size: 1 })).toContain("can't read");
  expect(whyUnreadable("microsoft", { name: "a.pdf", size: 21 * MB })).toContain("20 MB for a PDF");
  expect(whyUnreadable("microsoft", { name: "a.docx", size: 51 * MB })).toContain("50 MB");
  expect(whyUnreadable("microsoft", { name: "a.docx", size: MB })).toBeNull();
  expect(whyUnreadable("confluence", { name: "Any page", size: 0 })).toBeNull();

  project();
  const { key } = await watching(file("Call", { name: "Call.mp4" }));
  expect(findItem(getSession(), key("Call"))).toMatchObject({
    state: "unreadable",
    reason: NEEDS_TRANSCRIPT,
  });
  const sent = fakeAi();
  const { asked, r } = readers();
  await assessItems([key("Call")], r);
  expect([asked, sent]).toEqual([[], []]);
});

test("a place that can't be listed keeps its record and says why", async () => {
  const no = async () => {
    throw new Error("Microsoft 365 is busy.");
  };
  await expect(addPlace(FOLDER, no)).rejects.toThrow("busy");
  expect(watchOf(getSession()).places).toEqual([]);

  const place = await addPlace(FOLDER, async () => listing(file("a")));
  expect(await checkPlaces([place.id], no)).toEqual([]);
  const now = watchOf(getSession());
  expect(now.places[0]).toMatchObject({
    lastError: "Microsoft 365 is busy.",
    lastCheckedAt: place.lastCheckedAt,
  });
  expect(now.items).toHaveLength(1);
  await checkPlaces([place.id], async () => listing(file("a")));
  expect(watchOf(getSession()).places[0]!.lastError).toBeUndefined();
});

test("a listing for the last project never lands in this one", async () => {
  const place = await addPlace(FOLDER, async () => listing());
  await checkPlaces([place.id], async () => {
    resetSession();
    return listing(file("a"));
  });
  expect(getSession().watch).toBeUndefined();
});

test("a place is due after fifteen minutes, and removing one keeps it", async () => {
  const place = await addPlace(FOLDER, async () => listing(file("a")));
  const then = Date.parse(place.lastCheckedAt);
  expect(duePlaces(getSession(), then + 14 * 60_000)).toEqual([]);
  expect(duePlaces(getSession(), then + 16 * 60_000)).toEqual([place.id]);
  await expect(addPlace(FOLDER, async () => listing())).rejects.toThrow("already watched");

  removePlace(place.id);
  expect(duePlaces(getSession(), then + 16 * 60_000)).toEqual([]);
  expect(await checkPlaces([place.id], async () => listing(file("b")))).toEqual([]);
  expect(watchOf(getSession()).items).toHaveLength(1);
  putPlaceBack(place.id);
  removePlace(place.id);
  // Adding the same folder again picks up the record it had.
  const again = await addPlace(FOLDER, async () => listing(file("a"), file("b")));
  expect(again.id).toBe(place.id);
  expect(watchOf(getSession()).items.map((i) => i.state)).toEqual(["there", "new"]);
});

test("a skipped item can be brought back, and comes back itself when it changes", async () => {
  const { place, key } = await watching(file("a"));
  skipItem(key("a"));
  expect(findItem(getSession(), key("a"))!.state).toBe("skipped");
  unskipItem(key("a"));
  expect(findItem(getSession(), key("a"))!.state).toBe("new");
  skipItem(key("a"));
  await checkPlaces([place.id], async () => listing(file("a")));
  expect(findItem(getSession(), key("a"))!.state).toBe("skipped");
  await checkPlaces([place.id], async () => listing(file("a", { version: "v2" })));
  expect(isWaiting(findItem(getSession(), key("a"))!)).toBe(true);
});

// ---------------------------------------------------------------- the two tools

test("a Microsoft folder is listed with the folders directly inside it", async () => {
  const urls = fake((url) => {
    if (url.pathname.endsWith("/items/f"))
      return [
        200,
        {
          name: "Meetings",
          webUrl: "https://acme.sharepoint.com/m",
          parentReference: { path: "/drive/root:/ERP%20project" },
        },
      ];
    if (url.pathname.endsWith("/items/f/children"))
      return [
        200,
        {
          value: [
            {
              id: "1",
              name: "Kick-off.vtt",
              size: 9,
              lastModifiedDateTime: "2026-12-01T00:00:00Z",
              eTag: "e1",
              cTag: "c1",
              lastModifiedBy: { user: { displayName: "Dana" } },
              webUrl: "https://acme.sharepoint.com/1",
              file: { mimeType: "text/vtt" },
            },
            { id: "2", name: "No tag.txt", eTag: "e2", webUrl: "javascript:x", file: {} },
            { id: "sub", name: "October", folder: {} },
            { id: "shut", name: "Private", folder: {} },
            { id: "nb", name: "Notebook", package: { type: "oneNote" } },
          ],
        },
      ];
    if (url.pathname.endsWith("/items/sub/children"))
      return [
        200,
        {
          value: [
            { id: "3", name: "Deep.docx", file: {} },
            { id: "deeper", name: "Older", folder: {} },
          ],
        },
      ];
    return [403, {}];
  });
  const got = await listPlace("t", "d", "f");
  expect(got).toMatchObject({
    path: "ERP project/Meetings",
    url: "https://acme.sharepoint.com/m",
    // One subfolder couldn't be opened, so the listing isn't whole.
    more: true,
  });
  expect(got.items).toEqual([
    {
      id: "d/1",
      name: "Kick-off.vtt",
      size: 9,
      modified: "2026-12-01T00:00:00Z",
      version: "c1",
      author: "Dana",
      url: "https://acme.sharepoint.com/1",
      mime: "text/vtt",
    },
    {
      id: "d/2",
      name: "No tag.txt",
      size: 0,
      modified: "",
      version: "e2",
      author: "",
      url: "",
      mime: "",
    },
    {
      id: "d/3",
      name: "Deep.docx",
      size: 0,
      modified: "",
      version: "",
      author: "",
      url: "",
      mime: "",
      folder: "October",
    },
  ]);
  expect(urls.some((u) => u.pathname.includes("deeper"))).toBe(false);
  expect(urls.find((u) => u.pathname.endsWith("/f/children"))!.searchParams.get("$select")).toBe(
    "id,name,size,lastModifiedDateTime,file,folder,remoteItem,eTag,cTag,lastModifiedBy,webUrl",
  );
  expect(drivePath("/drives/x/root:", "root")).toBe("");
});

test("a Microsoft folder that is gone or full of folders says so", async () => {
  fake(() => [404, {}]);
  await expect(listPlace("t", "d", "f")).rejects.toThrow("isn't in Microsoft 365 any more");
  const urls = fake((url) => [
    200,
    url.pathname.endsWith("/f/children")
      ? {
          value: Array.from({ length: MAX_SUBFOLDERS + 5 }, (_, i) => ({
            id: `s${i}`,
            name: `S${i}`,
            folder: {},
          })),
        }
      : { value: [] },
  ]);
  expect((await listPlace("t", "d", "f")).more).toBe(true);
  expect(urls.filter((u) => /\/s\d+\/children$/.test(u.pathname))).toHaveLength(MAX_SUBFOLDERS);
});

const site = { siteId: "s", siteUrl: "https://acme.atlassian.net", accessToken: "t" };
const wikiPage = (id: string, number: number) => ({
  id,
  title: `Page ${id}`,
  version: { number, createdAt: "2026-12-02T03:00:00Z", authorId: "acc-1" },
  _links: { webui: `/spaces/ERP/pages/${id}` },
});

test("a Confluence space is listed by most recently changed, with names where they can be had", async () => {
  const urls = fake((url) => {
    if (url.pathname.endsWith("/rest/api/user")) return [200, { displayName: "Dana Smith" }];
    return url.searchParams.get("cursor")
      ? [200, { results: [wikiPage("2", 1)] }]
      : [
          200,
          { results: [wikiPage("1", 4)], _links: { next: "/wiki/api/v2/spaces/7/pages?cursor=n" } },
        ];
  });
  const got = await listPages(site, "7");
  expect(got.more).toBe(false);
  expect(got.items.map((i) => i.id)).toEqual(["1", "2"]);
  expect(got.items[0]).toMatchObject({
    name: "Page 1",
    version: "4",
    modified: "2026-12-02T03:00:00Z",
    author: "Dana Smith",
    url: "https://acme.atlassian.net/wiki/spaces/ERP/pages/1",
  });
  expect(urls[0]!.pathname).toBe("/ex/confluence/s/wiki/api/v2/spaces/7/pages");
  expect(urls[0]!.searchParams.get("sort")).toBe("-modified-date");

  // No name to be had: the author is blank, never an account id.
  fake((url) =>
    url.pathname.endsWith("/user") ? [403, {}] : [200, { results: [wikiPage("1", 1)] }],
  );
  expect((await listPages(site, "7")).items[0]!.author).toBe("");
  fake(() => [403, {}]);
  await expect(listPages(site, "7")).rejects.toThrow("permission to read pages");
  fake(() => [200, { results: [{ id: "7", key: "ERP", name: "ERP" }] }]);
  expect((await confluenceSpaceIds(site)).spaces).toEqual([{ id: "7", key: "ERP", name: "ERP" }]);
});

test("a Confluence page becomes rows that can be cited", async () => {
  const storage =
    `<h1>Decisions</h1><p>Payroll is <strong>out</strong>&nbsp;of scope &amp; stays.</p>` +
    `<h2>Next</h2><ul><li><p>Ask the vendor</p></li><li>Book a demo<ul><li>In May</li></ul></li></ul>` +
    `<table><tbody><tr><th><p>Role</p></th><th>Name</th></tr><tr><td><p>One</p><p>two</p></td><td></td></tr></tbody></table>` +
    `<ac:structured-macro ac:name="code"><ac:parameter ac:name="language">sql</ac:parameter><ac:plain-text-body><![CDATA[a < b && c]]></ac:plain-text-body></ac:structured-macro>` +
    `<ac:task-list><ac:task><ac:task-id>9</ac:task-id><ac:task-status>incomplete</ac:task-status><ac:task-body>Call them</ac:task-body></ac:task></ac:task-list>`;
  const rows = [
    ["## Decisions"],
    ["Payroll is out of scope & stays."],
    ["### Next"],
    ["Ask the vendor"],
    ["Book a demo"],
    ["In May"],
    ["Role", "Name"],
    ["One two", ""],
    ["a < b && c"],
    ["Call them"],
  ];
  expect(storageRows(storage)).toEqual(rows);
  expect(storageRows("")).toEqual([]);

  const urls = fake((url) =>
    url.pathname.endsWith("/user")
      ? [200, { displayName: "Dana" }]
      : [200, { ...wikiPage("1", 4), body: { storage: { value: storage } } }],
  );
  const { listed, sheet } = await pageText(site, "1");
  expect(urls[0]!.searchParams.get("body-format")).toBe("storage");
  expect(listed).toMatchObject({ version: "4", author: "Dana" });
  expect(sheet).toMatchObject({ name: "Page 1", kind: "document", rows });
  expect(sheetsToText([{ file: "Page 1", sheet }]).text).toContain("[¶2] Payroll is out of scope");
  fake(() => [404, {}]);
  await expect(pageText(site, "1")).rejects.toThrow("isn't in Confluence any more");
});

// ---------------------------------------------------------------- what is sent

test("the saved project is sent with real ids, and only the ids it sent", () => {
  const { mapId, stepId } = project();
  const saved = savedState(getSession());
  expect(saved.cut).toBe(false);
  expect(saved.maps.map((m) => m.id)).toEqual(Object.keys(MAPS));
  expect(saved.maps[0]!.steps).toContain(stepId);
  for (const part of [
    "# Current-state maps",
    "# Scope",
    "# Design",
    "# Gotchas",
    "# Plan",
    "# Benefits",
  ])
    expect(saved.text).toContain(part);
  expect(saved.text).toContain(`Map [${mapId}]`);
  for (const m of saved.maps) for (const st of m.steps) expect(saved.text).toContain(`[${st}]`);

  // Far too big: it still fits, says it was cut, and names no step that isn't in the text.
  const run = getSession().runs[0]!;
  const steps = Array.from({ length: 3000 }, (_, i) => ({
    ...run.map.steps![0]!,
    id: `big-${i}`,
    title: `Step ${i} ${"x".repeat(100)}`,
  }));
  setSession({ runs: [{ ...run, map: { ...run.map, steps } }] });
  const big = savedState(getSession());
  expect(big.cut).toBe(true);
  expect(big.text.length).toBeLessThanOrEqual(SAVED_CHARS);
  expect(big.maps[0]!.steps.length).toBeLessThan(3000);
  for (const st of big.maps[0]!.steps) expect(big.text).toContain(`[${st}]`);
});

// ---------------------------------------------------------------- the honesty rule

const MATERIAL = `### Meeting transcript: AP workshop (from AP workshop.vtt)
[0:12] Dana: It’s all “paperless” now.  Invoices come through the portal,
[0:20] Sam: and two people approve over $5,000.
### Sheet: Volumes (from v.xlsx)
A1: Month | B1: Invoices a month | C1: About 4,200`;

test("a quote is found whatever its spaces, capitals and quote marks, and located", () => {
  expect(locate(`it's all "paperless" NOW. invoices come`, MATERIAL)).toEqual({
    ref: "AP workshop, 0:12",
  });
  expect(locate("“two people approve over $5,000”", MATERIAL)).toEqual({
    ref: "AP workshop, 0:20",
  });
  expect(locate("Invoices a month", MATERIAL)).toEqual({ ref: "Volumes, B1" });
  expect(locate("through the portal, Sam: and two people", MATERIAL)).not.toBeNull();
  for (const no of ["three people approve", "portal", "", "a", "Invoices come via the portal"])
    expect(locate(no, MATERIAL)).toBeNull();
});

test("only impacts with a real quote and a real step are kept, and the rest counted", () => {
  const saved = { text: "x", maps: [{ id: "ap", steps: ["s1"] }] };
  const ok = { quote: "two people approve over $5,000", where: "made up, 9:99" };
  const at = (mapId: string, stepId: string, evidence = ok) =>
    impact({ target: { mapId, stepId, label: "Approve" }, evidence });
  const got = keepHonest(
    {
      relevance: "yes",
      why: "w",
      summary: "1\n2\n3\n4",
      impacts: [
        at("ap", "s1"),
        at("", ""),
        at("ap", "s9"),
        at("nope", ""),
        at("", "s1"),
        at("ap", "s1", { quote: "one person approves everything", where: "0:20" }),
        { ...at("ap", ""), area: "budget" },
        null,
      ],
    },
    MATERIAL,
    saved,
  );
  expect(got.impacts.map((i) => i.target)).toEqual([
    { mapId: "ap", stepId: "s1", label: "Approve" },
    { label: "Approve" },
  ]);
  expect(got.dropped).toBe(6);
  // Where it is comes from the material, not from the answer.
  expect(got.impacts[0]!.evidence.where).toBe("AP workshop, 0:20");
  expect(got.summary).toBe("1\n2\n3");
  const long = Array.from({ length: 40 }, (_, i) => `word${i}`).join(" ");
  const cut = keepHonest({ impacts: [at("", "", { quote: long, where: "" })] }, long, saved);
  expect(cut.impacts[0]!.evidence.quote.split(" ")).toHaveLength(25);
  expect(keepHonest(null, MATERIAL, saved)).toMatchObject({ impacts: [], dropped: 0 });
});

test("the server call records its cost, filters the answer and says when it can't", async () => {
  const costs: unknown[] = [];
  const ask = (body: unknown, status = 200) => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
    return assessImpact({
      key: "k",
      model: "m",
      name: "AP workshop",
      date: "",
      author: "",
      text: MATERIAL,
      saved: { text: "x", maps: [] },
      onUsage: async (u) => void costs.push(u),
    });
  };
  const answer = (x: unknown, stop_reason = "end_turn") => ({
    usage: { input_tokens: 1 },
    stop_reason,
    content: [{ type: "thinking" }, { type: "text", text: JSON.stringify(x) }],
  });
  const kept = impact({ evidence: { quote: "two people approve over $5,000", where: "" } });
  expect(await ask(answer({ ...reply(kept, impact()), relevance: "partly" }))).toMatchObject({
    relevance: "partly",
    impacts: [{ what: kept.what }],
    dropped: 1,
  });
  await expect(ask({ ...answer(""), stop_reason: "refusal" })).rejects.toThrow("declined");
  await expect(
    ask({ stop_reason: "max_tokens", content: [{ type: "text", text: "{" }] }),
  ).rejects.toThrow("too much here");
  expect(costs).toHaveLength(3);
  await expect(ask({}, 529)).rejects.toThrow("529");
  expect(costs).toHaveLength(3);
});

// ---------------------------------------------------------------- assessing

test("an assessment is saved once, marks its item and is logged", async () => {
  const { mapId, stepId } = project();
  const before = JSON.stringify([getSession().runs, getSession().scope, getSession().plan]);
  const { place, key } = await watching(file("a"));
  const sent = fakeAi({
    impact: reply(impact({ target: { mapId, stepId, label: "Receive invoice" } })),
    unknowns: { answers: [] },
  });
  const { asked, r } = readers();
  await assessItems([key("a")], r);

  expect(asked).toEqual(["d|a"]);
  const ask = sent.find((x) => x.mode === "impact")!;
  expect(ask.text).toContain("supplier portal");
  expect(ask.impact).toMatchObject({ name: "a.vtt", author: "Sam Lee" });
  expect(ask.impact!.saved.maps[0]!.id).toBe(mapId);
  // The notes typed on the project aren't sent along.
  expect(ask.context.more).toEqual({});
  const a = latest();
  expect(a).toMatchObject({
    relevance: "yes",
    dropped: 1,
    source: { placeId: place.id, itemId: "d/a", version: "v1", name: "a.vtt" },
  });
  expect(a.impacts[0]).toMatchObject({ state: "open", target: { mapId, stepId } });
  expect(findItem(getSession(), key("a"))).toMatchObject({ state: "assessed", assessmentId: a.id });
  expect(kinds().at(-1)).toBe("impact-assessed");
  expect(impactRun()).toMatchObject({ working: false, keys: [], problems: {} });
  expect(JSON.stringify([getSession().runs, getSession().scope, getSession().plan])).toBe(before);

  // It changes afterwards: said so, and the first assessment is kept beside the second.
  await checkPlaces([place.id], async () => listing(file("a", { version: "v2" })));
  expect(findItem(getSession(), key("a"))).toMatchObject({ state: "changed", assessmentId: a.id });
  expect(isOutdated(getSession(), a)).toBe(true);
  await assessItems([key("a")], r);
  const all = watchOf(getSession()).assessments;
  expect(all).toHaveLength(2);
  expect(all[1]!.id).toBe(a.id);
  expect(isOutdated(getSession(), all[0]!)).toBe(false);
});

test("a page is assessed at the version that was read", async () => {
  project();
  const place = await addPlace(SPACE, async () => listing(file("p", { id: "9", version: "4" })));
  const key = itemKey({ placeId: place.id, id: "9" });
  fakeAi({ impact: reply() });
  await assessItems([key], readers().r);
  expect(latest().source).toMatchObject({ provider: "confluence", version: "5" });
  expect(findItem(getSession(), key)).toMatchObject({ state: "assessed", version: "5" });
  expect(isOutdated(getSession(), latest())).toBe(false);
});

test("stopping saves nothing and leaves the rest waiting", async () => {
  project();
  const { key } = await watching(file("a"), file("b"));
  fakeAi({ impact: reply(impact()) }, { hold: new Promise(() => {}) });
  const { asked, r } = readers();
  const going = assessItems([key("a"), key("b")], r);
  while (!impactRun().text.startsWith("Comparing")) await new Promise((x) => setTimeout(x, 1));
  stopAll();
  await going;
  expect(asked).toEqual(["d|a"]);
  expect(watchOf(getSession()).assessments).toEqual([]);
  expect(watchOf(getSession()).items.every(isWaiting)).toBe(true);
  expect(impactRun().working).toBe(false);
  expect(kinds().at(-1)).toBe("stopped");
});

test("a failure is said on the item, changes nothing and ends the batch", async () => {
  project();
  const { key } = await watching(file("a"), file("b"));
  globalThis.fetch = (async () =>
    Response.json({ message: "Sign in to do this." }, { status: 401 })) as unknown as typeof fetch;
  const { asked, r } = readers();
  await assessItems([key("a"), key("b")], r);
  expect(asked).toEqual(["d|a"]);
  expect(impactRun()).toMatchObject({
    working: false,
    keys: [],
    problems: { [key("a")]: "Sign in to do this." },
  });
  expect(watchOf(getSession()).items.every(isWaiting)).toBe(true);

  // One with no words in it is marked, and the next still gets its turn.
  fakeAi({ impact: reply(), unknowns: { answers: [] } });
  const good = readers().r;
  await assessItems([key("a"), key("b")], {
    ...good,
    file: async (c, item) => (item.id === "a" ? new File([""], item.name) : good.file(c, item)),
  });
  expect(findItem(getSession(), key("a"))!.state).toBe("unreadable");
  expect(findItem(getSession(), key("b"))!.state).toBe("assessed");
});

test("nothing is assessed by a check unless the place is set to, and then three at most", async () => {
  project();
  const { place } = await watching(file("a"));
  const five = ["b", "c", "d", "e", "f"].map((x) => file(x, { name: `${x}.mp4` }));
  const sent = fakeAi();
  await checkPlaces([place.id], async () => listing(file("a"), ...five));
  expect(impactRun()).toMatchObject({ working: false, problems: {} });
  expect(sent).toEqual([]);

  setAutoAssess(place.id, true);
  const more = ["g", "h", "i", "j", "k"].map((x) => file(x));
  await checkPlaces([place.id], async () => listing(file("a"), ...five, ...more));
  // Only what this check found: not the item already waiting, and not a recording.
  expect(impactRun().keys).toEqual(
    more.slice(0, 3).map((x) => itemKey({ placeId: place.id, id: x.id })),
  );
});

test("a file added by hand is assessed only when asked", async () => {
  project();
  const sent = fakeAi({ impact: reply(impact()), unknowns: { answers: [] } });
  const [book] = files();
  offerFiles([book as never]);
  expect(sent).toEqual([]);
  await assessFiles([book as never]);
  expect(sent.filter((x: Sent) => x.mode === "impact")).toHaveLength(1);
  expect(latest().source).toMatchObject({ provider: "file", name: "AP workshop.vtt", url: "" });
  expect(isOutdated(getSession(), latest())).toBe(false);
});

// ---------------------------------------------------------------- acting on it

test("an impact can be raised, noted, dismissed and brought back, and nothing else moves", async () => {
  project();
  const { key } = await watching(file("a"));
  fakeAi({
    impact: reply(
      impact({ size: "large" }),
      impact({ area: "plan", what: "The demo date moves." }),
      impact({ area: "scope" }),
    ),
  });
  await assessItems([key("a")], readers().r);
  const a = latest();
  const [one, two, three] = a.impacts;
  const work = () =>
    JSON.stringify([getSession().runs, getSession().scope.data, getSession().plan]);
  const before = work();

  const id = raiseImpact(a.id, one!.id)!;
  expect(raiseImpact(a.id, one!.id)).toBeNull();
  const requests = control(getSession()).requests;
  expect(requests).toHaveLength(1);
  expect(requests[0]).toMatchObject({
    id,
    status: "Draft",
    areas: ["scope"],
    priority: "High",
    items: [],
    impact: { cost: "", effort: "", risk: "" },
  });
  expect(requests[0]!.description).toContain("Invoices now arrive through the supplier portal");

  noteImpact(a.id, two!.id);
  noteImpact(a.id, two!.id);
  const note = getSession().intake.more[noteKey("plan")]!;
  expect(note.split("\n")).toHaveLength(1);
  expect(note).toContain("from a.vtt: The demo date moves.");

  dismissImpact(a.id, three!.id);
  expect(latest().impacts.map((i) => i.state)).toEqual(["raised", "noted", "dismissed"]);
  expect(latest().impacts[0]!.cr).toBe(id);
  restoreImpact(a.id, three!.id);
  expect(latest().impacts[2]!.state).toBe("open");
  expect(work()).toBe(before);
  expect(kinds().slice(-4)).toEqual([
    "change-raised",
    "impact-noted",
    "impact-dismissed",
    "impact-restored",
  ]);
});

test("the impact register has a row an impact, and is in the pack once there is one", async () => {
  const { mapId, stepId } = project();
  expect(impactBook(getSession())).toBeNull();
  expect(packContents(getSession()).some((c) => c.what === "Impact register")).toBe(false);
  const { key } = await watching(file("a"), file("b"));
  fakeAi({
    impact: (req: Sent) =>
      req.impact!.name === "a.vtt"
        ? reply(impact({ target: { mapId, stepId, label: "Receive invoice" } }))
        : reply(),
    unknowns: { answers: [] },
  });
  await assessItems([key("a"), key("b")], readers().r);
  const first = watchOf(getSession()).assessments[1]!;
  raiseImpact(first.id, first.impacts[0]!.id);

  const book = impactBook(getSession())!;
  const [impacts, material] = book.sheets;
  expect(impacts!.rows[0]).toEqual([
    "Date",
    "Source",
    "Link",
    "Area",
    "Target",
    "Effect",
    "What is affected",
    "Quote",
    "Where",
    "Size",
    "Suggestion",
    "State",
  ]);
  expect(impacts!.rows).toHaveLength(2);
  expect(impacts!.rows[1]!.slice(1, 6)).toEqual([
    "a.vtt",
    "https://acme.sharepoint.com/a",
    "Maps",
    `${MAPS[mapId]!.name}: Receive invoice`,
    "Contradicts",
  ]);
  expect(impacts!.rows[1]!.at(-1)).toBe("Change raised (CR-001)");
  // The one that affects nothing is still on record.
  expect(material!.rows).toHaveLength(3);
  for (const sheet of book.sheets) {
    const width = sheet.rows[0]!.length;
    expect(sheet.widths).toHaveLength(width);
    for (const row of sheet.rows) expect(row).toHaveLength(width);
    for (const [name] of sheet.columns ?? []) expect(sheet.rows[0]).toContain(name);
  }
  expect(book.readme.control?.length).toBeGreaterThan(0);
  expect(packContents(getSession()).find((c) => c.what === "Impact register")!.count).toBe(2);
  // Drawing the maps for the pack needs a browser, so only the rest is made here.
  setSession({ runs: [] });
  const paths = (await packEntries(getSession())).map((e) => e.path);
  expect(paths.some((p) => /impact-register.*\.xlsx$/.test(p))).toBe(true);
});
