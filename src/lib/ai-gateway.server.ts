import { GatewayError, streamMessage, type EventFor, type MessagesFieldsByModel, type ResponseFor } from "@lovable.dev/ai-gateway";
import { mergeUsage, type Usage } from "@/lib/ai-model";

// Keep product model IDs and spend accounting unchanged; qualify only at transport.
type Fields = MessagesFieldsByModel["anthropic/claude-sonnet-5-5"];
type Block = Exclude<Fields["messages"][number]["content"], string>[number];
export type MessageContent = string | Extract<Block, { type: "text" | "image" | "document" | "thinking" | "redacted_thinking" | "server_tool_use" | "web_search_tool_result" }>[];
export type MessageInput = {
  model: string;
  max_tokens: number;
  messages: { role: "user" | "assistant"; content: MessageContent }[];
  system?: string;
  stream?: boolean;
  thinking?: Extract<NonNullable<Fields["thinking"]>, { type: "adaptive" }>;
  output_config?: NonNullable<Fields["output_config"]>;
  tools?: Extract<NonNullable<Fields["tools"]>[number], { type: "web_search_20260318" }>[];
};
export type MessageBlocks = ResponseFor<"messages", "anthropic/claude-sonnet-5-5">["content"];
export function continuationBlocks(blocks: MessageBlocks): Exclude<MessageContent, string> {
  return blocks.filter((block): block is Extract<typeof block, { type: "text" | "thinking" | "redacted_thinking" | "server_tool_use" | "web_search_tool_result" }> =>
    ["text", "thinking", "redacted_thinking", "server_tool_use", "web_search_tool_result"].includes(block.type));
}
type MessageEvent = EventFor<"messages", "anthropic/claude-sonnet-5-5">;

function qualifiedModel(model: string) {
  switch (model.replace(/^anthropic\//, "")) {
    case "claude-sonnet-5-5": return "anthropic/claude-sonnet-5-5";
    case "claude-haiku-5-5": return "anthropic/claude-haiku-5-5";
    case "claude-opus-5-5": return "anthropic/claude-opus-5-5";
    case "claude-fable-5-2": return "anthropic/claude-fable-5-2";
    default: throw new Error("The selected AI model is not available through AI Gateway.");
  }
}

function normaliseUsage(usage: { input_tokens?: number | null; output_tokens?: number | null; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null; server_tool_use?: { web_search_requests: number; web_fetch_requests?: number } | null }): Usage {
  return {
    input_tokens: usage.input_tokens ?? 0,
    output_tokens: usage.output_tokens ?? 0,
    cache_creation_input_tokens: usage.cache_creation_input_tokens ?? 0,
    cache_read_input_tokens: usage.cache_read_input_tokens ?? 0,
    ...(usage.server_tool_use ? { server_tool_use: usage.server_tool_use } : {}),
  };
}

/** Assemble native events for consumers that need a final JSON response. */
export async function collectMessage(events: AsyncIterable<MessageEvent>) {
  const content = new Map<number, Extract<MessageEvent, { type: "content_block_start" }>["content_block"]>();
  let usage: Usage | null = null;
  let stopReason: string | null = null;
  let completed = false;
  for await (const event of events) {
    if (event.type === "message_start") {
      usage = mergeUsage(usage, normaliseUsage(event.message.usage));
      event.message.content.forEach((block, index) => content.set(index, block));
    } else if (event.type === "content_block_start") {
      content.set(event.index, event.content_block);
    } else if (event.type === "content_block_delta") {
      const block = content.get(event.index);
      if (block?.type === "text" && event.delta.type === "text_delta") block.text += event.delta.text;
      if (block?.type === "thinking" && event.delta.type === "thinking_delta") block.thinking += event.delta.thinking;
      if (block?.type === "thinking" && event.delta.type === "signature_delta") block.signature += event.delta.signature;
    } else if (event.type === "message_delta") {
      usage = mergeUsage(usage, normaliseUsage(event.usage));
      stopReason = event.delta.stop_reason ?? stopReason;
    } else if (event.type === "message_stop") completed = true;
  }
  if (!completed) throw new Error("The AI response ended before completion.");
  if (stopReason === "refusal") throw new Error("The AI service declined this request.");
  return { content: [...content.entries()].sort(([a], [b]) => a - b).map(([, block]) => block), usage, stop_reason: stopReason };
}

/** Internal transport for existing app features, not a published model proxy. */
export async function requestMessage(payload: MessageInput, ownKey = ""): Promise<Response> {
  // A visitor's explicitly supplied key still bills their own Anthropic account.
  // The site's saved Anthropic key is never read or used as a fallback.
  if (ownKey) return fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": ownKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify(payload),
  });
  try {
    const model = qualifiedModel(payload.model);
    const { stream: _stream, model: _model, ...fields } = payload;
    const stream = await (() => {
      switch (model) {
        case "anthropic/claude-sonnet-5-5": return streamMessage({ ...fields, model: "anthropic/claude-sonnet-5-5" });
        case "anthropic/claude-haiku-5-5": return streamMessage({ ...fields, model: "anthropic/claude-haiku-5-5" });
        case "anthropic/claude-opus-5-5": return streamMessage({ ...fields, model: "anthropic/claude-opus-5-5" });
        case "anthropic/claude-fable-5-2": return streamMessage({ ...fields, model: "anthropic/claude-fable-5-2" });
      }
    })();
    if (payload.stream) return stream.toResponse();
    return Response.json(await collectMessage(stream));
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("AI Gateway failed", { code: error.code, ids: error.ids, outcome: error.outcome });
      return Response.json({ message: "The AI service couldn't complete this request." }, { status: error.httpStatus ?? 502 });
    }
    console.error("AI request failed", error instanceof Error ? error.message : "Unknown failure");
    return Response.json({ message: "The AI service couldn't complete this request." }, { status: 502 });
  }
}
