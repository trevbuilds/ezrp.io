import { createFileRoute } from "@tanstack/react-router";

/**
 * Where a provider's sign-in page sends the person back. Works out what
 * happened, stores the connection, and redirects to the page they came from
 * with ?connected=<provider> or ?connect_error=<short code>.
 */
export const Route = createFileRoute("/api/connect/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { finishConnect } = await import("@/lib/connect/oauth.server");
        const { connectionStore } = await import("@/lib/connect/store.server");
        return finishConnect(request, connectionStore);
      },
    },
  },
});
