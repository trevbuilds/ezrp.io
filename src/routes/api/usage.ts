import { createFileRoute } from "@tanstack/react-router";

/** The caller's AI credit use this week and this hour, for the profile page. Spends nothing. */
export const Route = createFileRoute("/api/usage")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const { usageSummary } = await import("@/lib/allowance.server");
          return Response.json(await usageSummary(request), {
            headers: { "cache-control": "no-store" },
          });
        } catch (error) {
          console.error("usage summary failed", error);
          return Response.json({ error: "unavailable" }, { status: 503 });
        }
      },
    },
  },
});
