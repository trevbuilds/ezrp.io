/** Partner files never name this site, and the funnel counts people the way the admin page says. */
import { afterEach, expect, test } from "bun:test";

import { takeEvent } from "@/routes/api/event";
import { docxFiles } from "@/lib/docx-write";
import { sourceOf } from "@/lib/funnel";
import { funnelReport, type FunnelEvent } from "@/lib/funnel-report";
import { mapBpmn, mapDrawio } from "@/lib/map-diagram";
import { partnerFrom, setPartner } from "@/lib/partner";
import { pptxFiles } from "@/lib/pptx-write";
import { LOCKUP_PNG_BASE64 } from "@/lib/brand-assets";
import { readmeMarkdown, xlsxFiles } from "@/lib/xlsx-write";
import { tallowbrook } from "./ai";

afterEach(() => setPartner(null));

const readme = {
  title: "Scope pack",
  project: "Tallowbrook",
  summary: "What is in scope.",
  howTo: ["Read it."],
};
const sheets = [{ name: "Scope", about: "Lines", rows: [["A"], ["b"]] }];
const map = Object.values(tallowbrook.maps)[0] as never;

const files = () =>
  [
    ...xlsxFiles(sheets as never, readme as never),
    ...docxFiles({ title: "Scope", sub: [], blocks: [], footer: "Scope" } as never),
    ...pptxFiles({
      title: "Status",
      footer: "Status",
      slides: [{ title: "Status", items: [], cover: { sub: "June", facts: "3 maps" } }],
    }),
    ["map.drawio", mapDrawio(map)],
    ["map.bpmn", mapBpmn(map)],
    ["README.md", readmeMarkdown(readme as never, [])],
  ] as [string, string | Uint8Array][];

const NAMES = /ezrp|easy resource planning/i;
const logoLength = atob(LOCKUP_PNG_BASE64).length;

test("a partner's files carry the firm's name and nothing of ours", () => {
  expect(files().some(([, x]) => typeof x === "string" && NAMES.test(x))).toBe(true);
  setPartner({ firm: "Harbour & Co" });
  const made = files();
  for (const [path, x] of made) {
    if (typeof x === "string") expect([path, x.match(NAMES)?.[0]]).toEqual([path, undefined]);
    else expect(x.length).toBeLessThan(logoLength);
  }
  const text = (p: string) => made.find(([path]) => path === p)![1];
  expect(text("word/document.xml")).toContain("Prepared by Harbour &amp; Co");
  expect(text("README.md")).toContain("Prepared by Harbour & Co");
});

test("partner mode is off unless it was ticked", () => {
  expect(partnerFrom({ partnerFirm: "Harbour" })).toBeNull();
  expect(partnerFrom(undefined)).toBeNull();
  expect(partnerFrom({ partner: true, partnerFirm: " Harbour " })).toEqual({ firm: "Harbour" });
});

const at = (day: number) => new Date(Date.UTC(2027, 0, day)).toISOString();
const ev = (who: string, step: string, day: number, meta: FunnelEvent["meta"] = null) => ({
  subject: `f:${who}`,
  kind: `ev:${step}`,
  at: at(day),
  meta,
});

test("the funnel counts one person once, across browsers, and leaves the owner out", () => {
  const r = funnelReport(
    [
      ev("a", "visit", 4, { detail: "linkedin/post1" }),
      ev("a", "map", 4),
      ev("a", "map", 5),
      ev("a", "signin", 5, { user_id: "u1" }),
      ev("a2", "signin", 6, { user_id: "u1" }),
      ev("a2", "scope", 6),
      ev("b", "visit", 5, { detail: "direct" }),
      ev("b", "wall", 5, { detail: "guest_map_limit" }),
      ev("late", "visit", 4),
      ev("late", "map", 4),
      ev("late", "signin", 4, { user_id: "u2" }),
      ev("late", "scope", 20),
      ev("me", "visit", 4),
      ev("me", "signin", 4, { user_id: "owner" }),
    ],
    new Set(["owner"]),
  );
  expect(r.total).toMatchObject({ visit: 3, map: 2, signin: 2, scope: 2, wall: 1, activated: 1 });
  expect(r.sources.find((s) => s.label === "linkedin/post1")).toMatchObject({ activated: 1 });
  expect(r.weeks.map((w) => w.label)).toEqual(["2027-01-04"]);
  expect(r.walls).toEqual([{ code: "guest_map_limit", people: 1 }]);
});

test("a visit's source is the campaign, else the site that linked here", () => {
  expect(sourceOf("?utm_source=LinkedIn&utm_campaign=Post 1", "")).toBe("linkedin/post-1");
  expect(sourceOf("", "https://www.google.com/search?q=secret")).toBe("google.com");
  expect(sourceOf("", "https://ezrp.io/map")).toBe("direct");
});

test("the event endpoint turns away anything it doesn't know", async () => {
  const post = (body: unknown, headers: Record<string, string> = {}) =>
    takeEvent(
      new Request("https://ezrp.io/api/event", {
        method: "POST",
        headers: { origin: "https://ezrp.io", "user-agent": "Mozilla/5.0", ...headers },
        body: typeof body === "string" ? body : JSON.stringify(body),
      }),
    ).then((r) => r.status);
  const id = crypto.randomUUID();
  expect(await post({ id, step: "visit" }, { origin: "https://elsewhere.example" })).toBe(403);
  expect(await post({ id, step: "visit" }, { "user-agent": "Googlebot/2.1" })).toBe(204);
  expect(await post({ id, step: "typed-text" })).toBe(400);
  expect(await post({ id, step: "wall", detail: "Free text here" })).toBe(400);
  expect(await post({ id: "x", step: "visit" })).toBe(400);
  expect(await post("not json")).toBe(400);
  expect(await post("x".repeat(700))).toBe(413);
});

test("guests who never signed in are listed with their browser and address", () => {
  const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36";
  const r = funnelReport(
    [
      ev("g1", "visit", 4, { detail: "linkedin", ip: "203.0.113.9", ua, country: "AU" }),
      ev("g1", "map", 4),
      ev("g2", "visit", 5, { detail: "direct" }),
      ev("s", "visit", 5),
      ev("s", "signin", 5, { user_id: "u9" }),
    ],
    new Set(),
  );
  expect(r.guests.total).toBe(2);
  expect(r.guests.tried).toBe(1);
  const g = r.guests.list.find((x) => x.id === "g1")!;
  expect([g.browser, g.ip, g.country, g.source]).toEqual([
    "Chrome on Windows",
    "203.0.113.9",
    "AU",
    "linkedin",
  ]);
});
