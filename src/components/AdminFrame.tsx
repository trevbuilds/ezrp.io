import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { SignInButton } from "@/components/SignInButton";
import { useAuth } from "@/lib/auth";
import { useAdminAccess } from "@/lib/admin-access";

const LINKS = [
  { to: "/admin", label: "Users" },
  { to: "/admin/activity", label: "Activity" },
  { to: "/admin/usage", label: "Usage requests" },
] as const;

/** Users, activity, and the existing usage queue, on one row that wraps on a phone. */
export function AdminNav() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  return (
    <nav aria-label="Admin" className="flex flex-wrap gap-1.5">
      {LINKS.map((link) => {
        const on =
          link.to === "/admin"
            ? path === "/admin" || path === "/admin/" || path.startsWith("/admin/users")
            : path === link.to || path.startsWith(`${link.to}/`);
        return (
          <Link
            key={link.to}
            to={link.to}
            aria-current={on ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-full border px-3 py-2 text-sm font-medium ${
              on
                ? "border-[oklch(0.19_0.055_265)] bg-[oklch(0.19_0.055_265)] text-white"
                : "border-border bg-white"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Renders children only after the server has confirmed this session is an
 * admin. Signed-out and non-admin visitors get the explanation and no data.
 */
export function AdminGate({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const access = useAdminAccess();
  if (auth.status === "loading" || (auth.status === "signed-in" && access === "loading")) {
    return <p className="mt-8 text-sm text-muted-foreground">Loading…</p>;
  }
  if (auth.status !== "signed-in") {
    return (
      <div className="mt-8 rounded-xl border border-border bg-white p-6">
        <p className="text-sm">Sign in as an admin to open this page.</p>
        <div className="mt-3">
          <SignInButton />
        </div>
      </div>
    );
  }
  if (access !== "admin") {
    return (
      <p className="mt-8 rounded-xl border border-border bg-white p-6 text-sm">
        Only an admin can open this page.
      </p>
    );
  }
  return <>{children}</>;
}

export function AdminNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-4 rounded-xl border border-border bg-white px-4 py-3 text-sm text-muted-foreground">
      {children}
    </p>
  );
}
