import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

/**
 * Library chat: "can we get X into this?" Searches the public web and returns
 * findings with sources. Stores nothing. Billed to the visitor's allowance.
 * POST { query }            -> { results }
 * POST { query, add: urls } -> signed-in only: queues the picked pages for
 *                              admin review (never published directly).
 */
const Body = z.object({
  query: z.string().trim().min(3).max(300),
  add: z.array(z.string().url().max(2000)).min(1).max(4).optional(),
});

export const Route = createFileRoute("/api/library-search")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) {
          return Response.json({ message: "Tell me what to look for." }, { status: 400 });
        }
        const { spendAllowance, userFrom } = await import("@/lib/allowance.server");

        if (parsed.data.add) {
          const userId = await userFrom(request);
          if (!userId) {
            return Response.json(
              { code: "sign_in", message: "Sign in to suggest additions to the library." },
              { status: 401 },
            );
          }
          const { addWebResults } = await import("@/lib/library/harvest.server");
          const res = await addWebResults({
            pack: "auto",
            query: parsed.data.query,
            urls: parsed.data.add,
          });
          return Response.json({
            queued: res.queued,
            deduped: res.deduped,
            paywalled: res.paywalled,
            failed: res.failed,
          });
        }

        const allowed = await spendAllowance(request, "chat");
        if (!allowed.ok) return allowed.response;
        try {
          const { searchWeb } = await import("@/lib/library/harvest.server");
          const { results } = await searchWeb(parsed.data.query, {
            key: allowed.key,
            meter: allowed.meter,
          });
          return Response.json({ results });
        } catch (err) {
          return Response.json(
            { message: err instanceof Error ? err.message : "Search failed." },
            { status: 502 },
          );
        }
      },
    },
  },
});
