import { createFileRoute } from "@tanstack/react-router";

/**
 * Full-text search of the guides, for the search box on /guides. Reads only
 * the site's own articles: no AI, no database, nothing stored or logged.
 * GET ?q=words -> { hits: [{ slug, heading, snippet }] }
 */
export const Route = createFileRoute("/api/library-find")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 200);
        if (!q) return Response.json({ hits: [] });
        const { corpus } = await import("@/lib/library/corpus");
        const { search } = await import("@/lib/library/search");
        const { index } = await corpus();
        const hits = search(index, q, 40).map(({ slug, heading, snippet }) => ({
          slug,
          heading,
          snippet,
        }));
        return Response.json({ hits }, { headers: { "cache-control": "public, max-age=3600" } });
      },
    },
  },
});
