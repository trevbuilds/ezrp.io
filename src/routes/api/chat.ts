import { createFileRoute } from "@tanstack/react-router";
import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";
import { z } from "zod";

import { loadArticle } from "@/content/article-loader";
import { guides } from "@/content/guides";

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
    lines.push("This is an admin screen: answer in the context of site administration where relevant.");
  }
  return lines.join("\n");
}

function score(guideText: string, terms: string[]) {
  const haystack = guideText.toLowerCase();
  return terms.reduce((sum, t) => (haystack.includes(t) ? sum + t.length : sum), 0);
}

async function retrieve(question: string) {
  const terms = question
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2);

  const ranked = guides
    .map((g) => {
      const text = [
        g.topic,
        g.definition ?? "",
        g.workflow.join(" "),
        g.categories.join(" "),
        g.parent ?? "",
      ].join(" ");
      return { guide: g, s: score(text, terms) };
    })
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, 8);

  // Prefer article intros when present so answers cite the same language users
  // see on /guides/$slug, without inventing beyond the corpus.
  const withIntros = await Promise.all(
    ranked.map(async ({ guide }) => {
      const article = await loadArticle(guide.slug);
      return { guide, intro: article?.intro?.trim() || null };
    }),
  );

  return withIntros.map(({ guide, intro }) =>
    [
      `TOPIC: ${guide.topic}`,
      `PAGE: /guides/${guide.slug}`,
      guide.parent ? `PARENT: ${guide.parent}` : "PARENT: none (top-level pillar)",
      `CATEGORIES: ${guide.categories.join(", ") || "none recorded"}`,
      `DEFINITION: ${guide.definition ?? "none recorded"}`,
      intro ? `ARTICLE INTRO: ${intro}` : "ARTICLE INTRO: none recorded",
      `WORKFLOW: ${guide.workflow.length ? guide.workflow.join(" -> ") : "none recorded"}`,
    ].join("\n"),
  );
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env["LOVABLE_API_KEY"];
        if (!key) {
          return new Response("AI is not configured yet.", { status: 500 });
        }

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

        const lovable = createOpenAI({
          baseURL: "https://ai.gateway.lovable.dev/v1",
          apiKey: key,
          headers: {
            "Lovable-API-Key": key,
            "X-Lovable-AIG-SDK": "vercel-ai-sdk",
          },
        });

        const gatewayModel = "openai/gpt-6-astra";
        const result = streamText({
          model: lovable.responses(gatewayModel),
          system: [
            "You are the EZRP library assistant for ezrp.io, answering questions about ERP scoping and delivery from the guide library.",
            "Help the user understand the change they are considering and point them to the guides that cover it.",
            "Use Australian English (organise, minimise, localisation, programme when referring to a change programme).",
            "Answer ONLY from the guide records and article intros supplied below.",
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
          prompt: parsed.data.question,
          providerOptions: {
            openai: {
              forceReasoning: true,
              reasoningEffort: "low",
              reasoningSummary: "auto",
              store: false,
              include: ["reasoning.encrypted_content"],
            },
          },
          async onFinish({ usage }) {
            const input = usage?.inputTokens ?? 0;
            const output = usage?.outputTokens ?? 0;
            // Gateway is not Claude — record milli-$ from a thrifty estimate so admin totals move.
            const usd = Math.max(0.001, (input * 0.15 + output * 0.6) / 1_000_000);
            await recordSpend(allowed.meter, "chat", usd, {
              meta: {
                model: gatewayModel,
                ...(input ? { input_tokens: input } : {}),
                ...(output ? { output_tokens: output } : {}),
              },
            }).catch(() => {});
          },
        });

        return result.toTextStreamResponse();
      },
    },
  },
});
