import { afterEach, expect, mock, spyOn, test } from "bun:test";
import type { EventFor } from "@lovable.dev/ai-gateway";

type Event = EventFor<"messages", "anthropic/claude-sonnet-5-5">;
const calls: Record<string, unknown>[] = [];
let nextEvents: Event[] = [];
let rejected = false;
const sdk = await import("@lovable.dev/ai-gateway");
mock.module("@lovable.dev/ai-gateway", () => ({
  ...sdk,
  streamMessage: async (payload: Record<string, unknown>) => {
    calls.push(payload);
    if (rejected) throw new Error("simulated transport failure");
    return {
      async *[Symbol.asyncIterator]() { yield* nextEvents; },
      toResponse() { return new Response('event: message_stop\ndata: {"type":"message_stop"}\n\n', { headers: { "content-type": "text/event-stream" } }); },
    };
  },
}));
const { requestMessage, collectMessage } = await import("@/lib/ai-gateway.server");
const payload = { model: "claude-haiku-5-5", max_tokens: 800, messages: [{ role: "user" as const, content: "Test" }] };
const complete: Event[] = [
  { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
  { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: '{"ok":true}' } },
  { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { input_tokens: 15, output_tokens: 4, cache_read_input_tokens: 2 } },
  { type: "message_stop" },
];
afterEach(() => { calls.length = 0; nextEvents = []; rejected = false; mock.restore(); });

test("site-funded calls use Gateway and preserve models, limits and JSON schemas", async () => {
  nextEvents = structuredClone(complete);
  const format = { effort: "low" as const, format: { type: "json_schema" as const, schema: { type: "object" } } };
  const response = await requestMessage({ ...payload, output_config: format });
  expect(response.status).toBe(200);
  expect(calls).toHaveLength(1);
  expect(calls[0]?.["model"]).toBe("anthropic/claude-haiku-5-5");
  expect(calls[0]?.["max_tokens"]).toBe(800);
  expect(calls[0]?.["output_config"]).toEqual(format);
  const data = await response.json();
  expect(data.content[0].text).toBe('{"ok":true}');
  expect(data.usage.input_tokens).toBe(15);
  expect(data.usage.cache_read_input_tokens).toBe(2);
});

test("streaming consumers still receive native Messages SSE", async () => {
  const response = await requestMessage({ ...payload, stream: true });
  expect(response.headers.get("content-type")).toBe("text/event-stream");
  expect(await response.text()).toContain('"message_stop"');
  expect(calls[0]?.["stream"]).toBeUndefined();
});

test("explicit visitor-owned keys stay on the visitor's provider account", async () => {
  const sent = spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ content: [] }));
  await requestMessage(payload, "visitor-test-key");
  expect(calls).toHaveLength(0);
  expect(sent).toHaveBeenCalledTimes(1);
  expect(sent.mock.calls[0]?.[0]).toBe("https://api.anthropic.com/v1/messages");
  expect(new Headers(sent.mock.calls[0]?.[1]?.headers).get("x-api-key")).toBe("visitor-test-key");
});

test("Gateway failures never fall back to the saved Anthropic credential", async () => {
  rejected = true;
  const sent = spyOn(globalThis, "fetch");
  const response = await requestMessage(payload);
  expect(response.status).toBe(502);
  expect(calls).toHaveLength(1);
  expect(sent).not.toHaveBeenCalled();
});

test("buffered results require native completion before parsing or saving", async () => {
  async function* events() { yield* structuredClone(complete.slice(0, -1)); }
  await expect(collectMessage(events())).rejects.toThrow("before completion");
});

test("search result blocks are retained for source checks and continuation", async () => {
  nextEvents = [
    { type: "content_block_start", index: 0, content_block: { type: "web_search_tool_result", tool_use_id: "search-1", content: [{ type: "web_search_result", url: "https://example.org/guide", title: "Guide", encrypted_content: "test" }] } },
    { type: "message_delta", delta: { stop_reason: "pause_turn" }, usage: { output_tokens: 1 } },
    { type: "message_stop" },
  ];
  const response = await requestMessage(payload);
  const data = await response.json();
  expect(data.stop_reason).toBe("pause_turn");
  expect(data.content[0].content[0].url).toBe("https://example.org/guide");
});
