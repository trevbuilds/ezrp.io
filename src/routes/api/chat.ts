import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { costUsd, mergeUsage, resolveModel, type Usage } from "@/lib/ai-model";

const Body = z.object({
  question: z.string().min(1).max(2000),
  /** The page the chat is open on, e.g. /admin/harvest. */
  screen: z.string().max(200).optional(),
});

function screenNote(screen: string | undefined, admin: boolean) {
  const path = (screen ?? "").split("?")[0] ?? "";
  if (!path.startsWith("/")) return "";
  const lines = [`SCREEN: the person has this chat open on ${path}.`];
  if (admin) lines.push("ROLE: site admin (verified server-side).");
  if (admin && path.startsWith("/admin/harvest")) {
    lines.push(
      "This is the Web harvest screen (packs, seed list, Add seed, review queue). Treat requests like 'can we get X in' or 'harvest X' as requests to add X to the library via harvest: say which pack it belongs under and propose the seed searches, to be added only after the admin confirms. Do not answer as a generic guide lookup and do not say the library cannot add it.",
    );
  } else if (admin && path.startsWith("/admin")) {
    lines.push(
      "This is an admin screen: answer in the context of site administration where relevant.",
    );
  }
  return lines.join("\n");
}

/**
 * The guides that answer the question, found by the same search as /guides,
 * with the passages that matched. The first two bring more of themselves.
 */
async function retrieve(question: string) {
  const { corpus, sectionsOf } = await import("@/lib/library/corpus");
  const { search, tokens } = await import("@/lib/library/search");
  const { entries, index } = await corpus();
  const wanted = new Set(tokens(question));

  return search(index, question, 8).flatMap((hit, rank) => {
    const entry = entries.get(hit.slug);
    if (!entry) return [];
    const { guide, article } = entry;
    const passages = (article ? sectionsOf(article).slice(1) : [])
      .map((s) => ({ ...s, n: new Set(tokens(s.text).filter((t) => wanted.has(t))).size }))
      .filter((s) => s.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, rank < 2 ? 3 : 1)
      .map((s) => `PASSAGE (${s.heading}): ${s.text.slice(0, rank < 2 ? 1200 : 400)}`);
    return [
      [
        `TOPIC: ${guide.topic}`,
        `PAGE: /guides/${guide.slug}`,
        guide.parent ? `PARENT: ${guide.parent}` : "PARENT: none (top-level pillar)",
        `CATEGORIES: ${guide.categories.join(", ") || "none recorded"}`,
        `DEFINITION: ${guide.definition ?? "none recorded"}`,
        `ARTICLE INTRO: ${article?.intro?.trim() || "none recorded"}`,
        `WORKFLOW: ${guide.workflow.length ? guide.workflow.join(" -> ") : "none recorded"}`,
        ...passages,
      ].join("\n"),
    ];
  });
}

/** Passes the answer text through as it arrives, and reports usage when the stream ends. */
function answerStream(
  upstream: ReadableStream<Uint8Array>,
  onDone: (usage: Usage | null) => Promise<void>,
) {
  const reader = upstream.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let usage: Usage | null = null;
  let buffer = "";
  let complete = false;
  let finished = false;
  const finish = async () => {
    if (finished) return;
    finished = true;
    await onDone(usage).catch(() => {});
  };

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) {
            if (!complete) throw new Error("The answer ended before it was complete.");
            await finish();
            controller.close();
            return;
          }
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          let text = "";
          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            const event = JSON.parse(line.slice(5)) as {
              type: string;
              message?: { usage?: Usage };
              usage?: Usage;
              delta?: { type?: string; text?: string };
            };
            if (event.type === "error") throw new Error("The AI service stopped part way.");
            if (event.type === "message_stop") complete = true;
            usage = mergeUsage(usage, event.message?.usage ?? event.usage);
            if (event.delta?.type === "text_delta") text += event.delta.text ?? "";
          }
          if (text) {
            controller.enqueue(encoder.encode(text));
            return;
          }
        }
      } catch (error) {
        console.error("chat stream error", error instanceof Error ? error.message : error);
        await finish();
        controller.error(error);
      }
    },
    async cancel() {
      await reader.cancel().catch(() => {});
      await finish();
    },
  });
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = Body.safeParse(await request.json());
        if (!parsed.success) {
          return new Response("Please describe the change you are scoping.", { status: 400 });
        }

        const { spendAllowance, recordSpend } = await import("@/lib/allowance.server");
        const allowed = await spendAllowance(request, "chat");
        if (!allowed.ok) return allowed.response;
        if (!allowed.key) {
          return new Response("AI is not configured yet.", { status: 503 });
        }

        const context = await retrieve(parsed.data.question);
        let admin = false;
        if (allowed.userId) {
          try {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            const { isAdminEmail } = await import("@/lib/admin.server");
            const { data } = await supabaseAdmin.auth.admin.getUserById(allowed.userId);
            admin = isAdminEmail(data.user?.email);
          } catch {
            /* not admin if we can't tell */
          }
        }
        const screen = screenNote(parsed.data.screen, admin);

        const system = [
          "You are the EZRP library assistant for ezrp.io, answering questions about ERP scoping and delivery from the guide library.",
          "Help the user understand the change they are considering and point them to the guides that cover it.",
          "Use Australian English (organise, minimise, localisation, programme when referring to a change programme).",
          "Answer ONLY from the guide records, article intros and passages supplied below.",
          "Never invent definitions, workflow steps, rates, thresholds, or guides that are not listed.",
          "If a DEFINITION or ARTICLE INTRO is 'none recorded', say the library has no definition yet for that topic — do not fill the gap.",
          "Clarify the change: what is in scope, what stays as-is, which modules and value streams are dragged in, and which Local-AU topics matter when Australia is involved.",
          "Map the user's description to concrete /guides/<slug> pages from the records.",
          "When useful, nudge them toward the product path: /map to drop their own notes and get current-state maps, then Scope and Plan from those maps, and /locales for Australian federal vs state obligations.",
          "Keep answers short: a clarifying paragraph, a short list of relevant guides with paths, and one next-step suggestion.",
          "Always finish with a 'Sources:' line listing the guide titles and their /guides/<slug> paths you used.",
          "If the records do not cover the change, say plainly that the library does not cover it yet, suggest the closest recorded topics, and say that new topics are added to the library by researching them from published sources and confirming with the person first. Never send them to GitHub or Feedback.",
          "",
          screen,
          "",
          "GUIDE RECORDS:",
          context.length ? context.join("\n\n") : "(no matching records)",
        ].join("\n");

        const model = await resolveModel("chat", {
          userId: allowed.userId,
          message: parsed.data.question,
        });
        const upstream = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": allowed.key,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model,
            // Thinking shares this ceiling, so leave room for the answer after it.
            max_tokens: 4000,
            stream: true,
            system,
            messages: [{ role: "user", content: parsed.data.question }],
            output_config: { effort: "low" },
          }),
        });
        if (!upstream.ok || !upstream.body) {
          const detail = await upstream.text().catch(() => "");
          console.error("chat error", upstream.status, detail.slice(0, 300));
          return new Response("Couldn't answer just now. Try again.", { status: 502 });
        }

        return new Response(
          answerStream(upstream.body, async (usage) => {
            await recordSpend(allowed.meter, "chat", costUsd(model, usage), { model, usage });
          }),
          { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } },
        );
      },
    },
  },
});
