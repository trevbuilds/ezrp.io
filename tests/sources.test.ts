/**
 * A gotcha's source is a real citation or it isn't shown as one: links come
 * only from what the search returned, and stopping, failing or rewording
 * leaves a gotcha plainly not checked. No network: the search is a stand-in.
 */
import { afterEach, describe, expect, test } from "bun:test";

import { gotchasBook } from "@/lib/import/books";
import {
  checkGotchaSources,
  sourceCheckOf,
  sourceLine,
  sourceRun,
  uncheckedGotchas,
  type ToCheck,
} from "@/lib/import/gotcha-sources";
import { checkSources } from "@/lib/import/gotcha-sources.server";
import { buildPlan, inputsNow, restorePhase, startGotchas, type Gotcha } from "@/lib/import/phase2";
import type { PartialMap } from "@/lib/import/process-map";
import { getSession, resetSession, setSession, settle, type MapRun } from "@/lib/import/session";
import { stepContext } from "@/lib/import/step-chat";
import { stopAll } from "@/lib/import/versions";
import { publisherOf } from "@/lib/library/published.server";
import { snapshot } from "@/lib/saved-projects";
import { copy, fakeAi, tallowbrook } from "./ai";

const run = (id: string): MapRun => ({
  id,
  name: id,
  covers: "",
  status: "done",
  map: copy((tallowbrook.maps as unknown as Record<string, PartialMap>)[id]!),
});
const until = async (ok: () => boolean) => {
  for (let i = 0; i < 200 && !ok(); i++) await Bun.sleep(5);
  expect(ok()).toBe(true);
};
const gotchas = () => getSession().gotchas.data!.gotchas;
const texts = () => (getSession().activity ?? []).map((e) => e.text);
const TOTAL = tallowbrook.gotchas.gotchas.length;

// ---------------------------------------------------------------- the server half

const GOOD = "https://learn.microsoft.com/dynamics365/approvals";
const ATO = "https://www.ato.gov.au/gst";
const BLOG = "https://erp-blog.example.com/approvals";
const FAKE_HOST = "https://notomg.org/approvals";

type Turn = { stop_reason?: string; content: unknown[] };
const results = (...urls: string[]) => ({
  type: "web_search_tool_result",
  content: urls.map((url) => ({ type: "web_search_result", url, title: `Title of ${url}` })),
});
const says = (verdicts: unknown) => ({
  type: "text",
  text: `<result>${JSON.stringify({ verdicts })}</result>`,
});

const realFetch = globalThis.fetch;
const realModel = process.env["AI_MODEL"];
afterEach(() => {
  globalThis.fetch = realFetch;
  if (realModel === undefined) delete process.env["AI_MODEL"];
  else process.env["AI_MODEL"] = realModel;
});

/** The AI service, answering one turn at a time. Returns the requests it was sent. */
function fakeSearch(...turns: Turn[]) {
  const asked: { tools: { allowed_domains: string[]; max_uses: number }[]; messages: unknown[] }[] =
    [];
  globalThis.fetch = (async (url: RequestInfo | URL, init?: RequestInit) => {
    if (String(url) !== "https://api.anthropic.com/v1/messages")
      throw new Error(`Unexpected request: ${url}`);
    asked.push(JSON.parse(String(init?.body)));
    return Response.json({ usage: { input_tokens: 10, output_tokens: 5 }, ...turns.shift() });
  }) as typeof fetch;
  return asked;
}

const claims = (n: number): ToCheck[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `g${i}`,
    title: `Claim ${i}`,
    body: "",
    ask: "",
    source: "",
    search: "",
  }));
const check = (n = 1, onUsage = async () => {}) =>
  checkSources({ key: "k", model: "m", vendor: "", gotchas: claims(n), onUsage });

describe("what may be called a source", () => {
  test("a page the search returned from a recognised publisher is kept", async () => {
    const asked = fakeSearch({
      content: [
        results(GOOD, ATO),
        says([{ index: 0, supported: "yes", sources: [GOOD, ATO], note: "Says so." }]),
      ],
    });
    const [r] = await check();
    expect(r).toMatchObject({
      id: "g0",
      status: "found",
      note: "Says so.",
      sources: [
        { url: GOOD, title: `Title of ${GOOD}`, publisher: "learn.microsoft.com" },
        { url: ATO, title: `Title of ${ATO}`, publisher: "ato.gov.au" },
      ],
    });
    expect(asked[0]!.tools[0]!.allowed_domains).toContain("ato.gov.au");
    expect(asked[0]!.tools[0]!.max_uses).toBe(2);
  });

  test("a page the search did not return is dropped, and yes becomes none", async () => {
    const madeUp = "https://learn.microsoft.com/made-up-by-the-model";
    fakeSearch({
      content: [
        results(GOOD),
        says([
          { index: 0, supported: "yes", sources: [madeUp], note: "Says so." },
          { index: 1, supported: "yes", sources: [madeUp, GOOD], note: "About the made-up page." },
        ]),
      ],
    });
    const [a, b] = await check(2);
    expect(a).toMatchObject({ status: "none", sources: [], note: "" });
    // The good link stays. The note described the page that was dropped, so it goes too.
    expect(b!.sources.map((x) => x.url)).toEqual([GOOD]);
    expect(b!.note).toBe("");
  });

  test("other sites are dropped even if the search returned them", async () => {
    fakeSearch({
      content: [
        results(BLOG, FAKE_HOST),
        says([{ index: 0, supported: "yes", sources: [BLOG, FAKE_HOST], note: "x" }]),
      ],
    });
    expect((await check())[0]).toMatchObject({ status: "none", sources: [] });
    expect(publisherOf("https://www.omg.org/bpmn")).toBe("omg.org");
    expect(publisherOf("https://notomg.org/")).toBeNull();
    expect(publisherOf("javascript:alert(1)//omg.org")).toBeNull();
  });

  test("a related page is not called a source, and no means no links", async () => {
    fakeSearch({
      content: [
        results(GOOD),
        says([
          { index: 0, supported: "partly", sources: [GOOD], note: "Covers approvals." },
          { index: 1, supported: "no", sources: [GOOD], note: "Nothing." },
          { index: 7, supported: "yes", sources: [GOOD], note: "No such claim." },
        ]),
      ],
    });
    const out = await check(3);
    // The third was never answered for, so it has no result rather than "none".
    expect(out.map((r) => [r.id, r.status, r.sources.length])).toEqual([
      ["g0", "partly", 1],
      ["g1", "none", 0],
    ]);
  });

  test("a paused search carries on, and each turn's cost is recorded", async () => {
    const asked = fakeSearch(
      { stop_reason: "pause_turn", content: [results(GOOD)] },
      { content: [says([{ index: 0, supported: "yes", sources: [GOOD], note: "" }])] },
    );
    let turns = 0;
    const out = await check(1, async () => void turns++);
    expect(out[0]!.status).toBe("found");
    expect(asked[1]!.messages).toHaveLength(2);
    expect(turns).toBe(2);
  });

  test("no search, or an answer that can't be read, is a failure and not none found", async () => {
    fakeSearch({ content: [says([{ index: 0, supported: "no", sources: [], note: "" }])] });
    await expect(check()).rejects.toThrow("didn't run");
    fakeSearch({ content: [results(GOOD), { type: "text", text: "Sorry." }] });
    await expect(check()).rejects.toThrow("couldn't read");
  });

  test("searches are capped however many gotchas there are", async () => {
    const asked = fakeSearch({ content: [results(GOOD), says([])] });
    await check(12);
    expect(asked[0]!.tools[0]!.max_uses).toBe(8);
  });
});

describe("the endpoint", () => {
  const post = async (body: unknown, headers: Record<string, string> = {}) => {
    const { Route } = await import("@/routes/api/import-map");
    const { POST } = (
      Route.options as unknown as {
        server: { handlers: { POST: (x: { request: Request }) => Promise<Response> } };
      }
    ).server.handlers;
    return POST({
      request: new Request("http://localhost/api/import-map", {
        method: "POST",
        headers: { "content-type": "application/json", ...headers },
        body: JSON.stringify(body),
      }),
    });
  };
  const own = { "x-ai-key": "sk-ant-test_key_only_000000000000000" };
  const req = { mode: "gotcha-sources", files: [], text: "", gotchas: claims(1) };

  test("answers on a visitor's own key, in the lines the browser reads", async () => {
    process.env["AI_MODEL"] = "test-model";
    fakeSearch({
      content: [
        results(GOOD),
        says([{ index: 0, supported: "yes", sources: [GOOD], note: "Yes." }]),
      ],
    });
    const lines = (await (await post(req, own)).text())
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l) as { type: string; text?: string });
    expect(lines.map((l) => l.type)).toEqual(["thinking", "delta", "done"]);
    expect(JSON.parse(lines[1]!.text!).results[0].sources[0].url).toBe(GOOD);
  });

  test("signed out asks for an account, and too many at once is refused", async () => {
    globalThis.fetch = (async () => {
      throw new Error("must not call out");
    }) as unknown as typeof fetch;
    const res = await post(req);
    expect(res.status).toBe(401);
    expect(((await res.json()) as { code: string }).code).toBe("sign_in_required");
    expect((await post({ ...req, gotchas: claims(13) }, own)).status).toBe(400);
  });
});

// ---------------------------------------------------------------- the browser half

describe("checking as part of making the gotchas", () => {
  test("runs once straight after, is logged, and is saved with the project", async () => {
    const sent = fakeAi();
    setSession({ runs: [run("receiving")] });
    await startGotchas();
    expect(sent.map((r) => r.mode)).toEqual(["gotchas", "gotcha-sources"]);
    const s = getSession();
    expect(uncheckedGotchas(s)).toEqual([]);
    const count = (st: string) =>
      gotchas().filter((g) => sourceCheckOf(s, g)?.status === st).length;
    expect(texts()).toEqual([
      "Generated the vendor gotchas",
      `Checked sources for ${TOTAL} gotchas: ${count("found")} found, ${count("partly")} with a related page only and ${count("none")} with none`,
    ]);
    const saved = settle(copy({ ...s, ...snapshot(s) }));
    expect(uncheckedGotchas(saved)).toEqual([]);
    // Nothing left to check: pressing the button again asks for nothing.
    await checkGotchaSources();
    expect(sent).toHaveLength(2);
  });

  test("a reworded gotcha is not checked, and only it is looked up again", async () => {
    const sent = fakeAi();
    setSession({ runs: [run("receiving")] });
    await startGotchas();
    const reword = (body: string) =>
      setSession((s) => ({
        gotchas: {
          ...s.gotchas,
          data: {
            ...s.gotchas.data!,
            gotchas: gotchas().map((g, i): Gotcha => (i === 1 ? { ...g, body } : g)),
          },
        },
      }));
    const was = gotchas()[1]!.body;
    reword("Something else now.");
    expect(uncheckedGotchas(getSession()).map((g) => g.id)).toEqual([gotchas()[1]!.id]);
    reword(was);
    expect(uncheckedGotchas(getSession())).toEqual([]);
    reword("Something else now.");
    await checkGotchaSources();
    expect(sent.at(-1)!.gotchas).toHaveLength(1);
    expect(uncheckedGotchas(getSession())).toEqual([]);
  });

  test("going back to an earlier version finds the checks made for it", async () => {
    fakeAi();
    setSession({ runs: [run("receiving")] });
    await startGotchas();
    const first = sourceCheckOf(getSession(), gotchas()[0]!);
    const other = copy(tallowbrook.gotchas);
    for (const g of other.gotchas) g.body = `${g.body} Reworded.`;
    const none = (r: { gotchas?: { id: string }[] }) => ({
      results: r.gotchas!.map(({ id }) => ({
        id,
        status: "none",
        sources: [],
        note: "",
        checkedAt: "2026-12-28T00:00:00Z",
      })),
    });
    fakeAi({ gotchas: other, "gotcha-sources": none });
    await startGotchas();
    expect(sourceCheckOf(getSession(), gotchas()[0]!)!.status).toBe("none");
    restorePhase("gotchas", 0);
    expect(sourceCheckOf(getSession(), gotchas()[0]!)).toEqual(first!);
    expect(uncheckedGotchas(getSession())).toEqual([]);
  });

  /** Answers the gotchas, then holds or fails the source check. */
  function secondHalf(then: (signal?: AbortSignal | null) => Promise<Response>) {
    fakeAi();
    const answer = globalThis.fetch;
    globalThis.fetch = (async (url: RequestInfo | URL, init?: RequestInit) =>
      JSON.parse(String(init?.body)).mode === "gotcha-sources"
        ? then(init?.signal)
        : answer(url, init)) as typeof fetch;
  }
  const hang = (signal?: AbortSignal | null) =>
    new Promise<Response>((_, no) =>
      signal?.addEventListener("abort", () => no(new Error("aborted"))),
    );

  test("stopping keeps the gotchas, unchecked, and the plan doesn't go on", async () => {
    secondHalf(hang);
    setSession({ runs: [run("receiving")] });
    const plan = buildPlan();
    await until(() => sourceRun().working);
    expect(getSession().gotchas.status).toBe("done"); // so the project can be saved meanwhile
    stopAll();
    await plan;
    const s = getSession();
    expect(sourceRun()).toMatchObject({ working: false });
    expect(uncheckedGotchas(s)).toHaveLength(TOTAL);
    expect(s.gotchas.status).toBe("done");
    expect(s.plan.stopped).toBe(true);
    expect(texts()).toContain("Stopped checking sources for the vendor gotchas");
    const rows = gotchasBook(s)!.sheets[0]!.rows.slice(1);
    expect(rows.every((r) => r[8] === "Not checked" && r[9] === "")).toBe(true);
  });

  test("failing, or running out of allowance, keeps the gotchas and says why", async () => {
    secondHalf(async () =>
      Response.json({ code: "week_limit", message: "Out of credits." }, { status: 429 }),
    );
    setSession({ runs: [run("receiving")] });
    await startGotchas();
    expect(getSession().gotchas).toMatchObject({ status: "done" });
    expect(getSession().gotchas.error).toBeUndefined();
    expect(sourceRun()).toMatchObject({ working: false, error: "Out of credits." });
    expect(uncheckedGotchas(getSession())).toHaveLength(TOTAL);
    expect(texts()).toEqual(["Generated the vendor gotchas"]);
    resetSession();
    expect(sourceRun().error).toBeUndefined();
  });

  test("no check runs when making the gotchas fails", async () => {
    let calls = 0;
    globalThis.fetch = (async () => {
      calls++;
      throw new Error("offline");
    }) as unknown as typeof fetch;
    setSession({ runs: [run("receiving")] });
    await startGotchas();
    expect(getSession().gotchas.status).toBe("error");
    expect(calls).toBe(1);
  });

  test("a check for one project writes nothing into the next", async () => {
    secondHalf(hang);
    setSession({ runs: [run("receiving")] });
    const made = startGotchas();
    await until(() => sourceRun().working);
    resetSession();
    await made;
    expect(getSession().gotchaSources).toBeUndefined();
    expect(getSession().activity ?? []).toEqual([]);
    expect(sourceRun().working).toBe(false);
  });
});

test("later steps are told what was found, and checking doesn't date the plan", async () => {
  const sent = fakeAi();
  setSession({ runs: [run("receiving")] });
  await buildPlan();
  const asked = sent.find((r) => r.mode === "plan")!.text;
  expect(asked).toContain("[published source found: https://learn.microsoft.com/made-up/0]");
  expect(asked).toContain("[no published source found]");
  expect(asked).not.toContain(tallowbrook.gotchas.gotchas[0]!.source);
  expect(stepContext("gotchas", getSession()).text).toContain("related page only");
  setSession({ gotchaSources: {} });
  expect(getSession().plan.inputs).toBe(inputsNow("plan"));
  expect(sourceLine(sourceCheckOf(getSession(), gotchas()[0]!))).toBe("source not checked");
});
