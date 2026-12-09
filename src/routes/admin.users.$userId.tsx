import { Outlet, createFileRoute } from "@tanstack/react-router";

/**
 * Layout for one user's admin pages: the detail index and a read-only
 * project viewer nested under /projects/$projectId.
 */
export const Route = createFileRoute("/admin/users/$userId")({
  head: () => ({
    meta: [{ title: "User — Admin — EZRP" }, { name: "robots", content: "noindex" }],
  }),
  component: () => <Outlet />,
});
