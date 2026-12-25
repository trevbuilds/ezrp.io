import { createFileRoute } from "@tanstack/react-router";
import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";
import { z } from "zod";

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

        const gatewayModel = "openai/gpt-6-astra";
        const result = await streamResponse({
          model: gatewayModel,
          instructions: [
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
          ].join("\n"),
          input: parsed.data.question,
          reasoning: { effort: "low", summary: "auto" },
          include: ["reasoning.encrypted_content"],
        });

        const encoder = new TextEncoder();
        return new Response(new ReadableStream<Uint8Array>({
          async start(controller) {
            let completed = false;
            try {
              for await (const event of result) {
                if (event.type === "response.output_text.delta") controller.enqueue(encoder.encode(event.delta));
                if (event.type === "response.completed") {
                  completed = true;
                  const input = event.response.usage?.input_tokens ?? 0;
                  const output = event.response.usage?.output_tokens ?? 0;
                  const usd = Math.max(0.001, (input * 0.15 + output * 0.6) / 1_000_000);
                  await recordSpend(allowed.meter, "chat", usd, {
                    meta: { model: gatewayModel, ...(input ? { input_tokens: input } : {}), ...(output ? { output_tokens: output } : {}) },
                  }).catch(() => {});
                }
              }
              if (!completed) throw new Error("The AI response ended before completion.");
              controller.close();
            } catch (error) {
              if (error instanceof GatewayError) console.error("Library chat Gateway failed", { code: error.code, ids: error.ids });
              controller.error(new Error("The AI service couldn't complete this answer."));
            }
          },
        }), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
      },
    },
  },
});
