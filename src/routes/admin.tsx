import { Outlet, createFileRoute } from "@tanstack/react-router";

import { AdminShell } from "@/components/AdminShell";

/**
 * Layout for every /admin page. The shell gates the UI; server functions still
 * refuse non-admins, so the gate is not the security boundary.
 */
export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Admin — EZRP" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  return (
    <AdminShell>
      <Outlet />
    </AdminShell>
  );
}
