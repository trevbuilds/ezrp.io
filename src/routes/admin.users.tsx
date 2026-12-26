import { Outlet, createFileRoute } from "@tanstack/react-router";

/**
 * Layout for /admin/users and /admin/users/$userId. The list and the per-user
 * detail share this path prefix so the Users tab stays active.
 */
export const Route = createFileRoute("/admin/users")({
  head: () => ({
    meta: [{ title: "Users — Admin — EZRP" }, { name: "robots", content: "noindex" }],
  }),
  component: () => <Outlet />,
});
