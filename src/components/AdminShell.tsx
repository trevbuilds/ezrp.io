import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { SignInButton } from "@/components/SignInButton";
import { SiteShell } from "@/components/SiteShell";
import { useIsAdmin } from "@/lib/admin";
import { useAuth } from "@/lib/auth";

const NAV: {
  to: "/admin" | "/admin/users" | "/admin/activity" | "/admin/usage" | "/admin/harvest";
  label: string;
  exact?: boolean;
}[] = [
  { to: "/admin", label: "Overview", exact: true },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/activity", label: "Activity" },
  { to: "/admin/usage", label: "Usage requests" },
  { to: "/admin/harvest", label: "Harvest" },
];

/**
 * Shared chrome for /admin: SiteShell, owner gate, and mobile-friendly tabs.
 * Data stays server-gated; this only hides the UI from everyone else.
 */
export function AdminShell({ children }: { children?: ReactNode }) {
  const auth = useAuth();
  const admin = useIsAdmin();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const wideProject = /\/admin\/users\/[^/]+\/projects\//.test(pathname);

  return (
    <SiteShell>
      <div
        className={`mx-auto w-full px-5 py-6 md:px-10 md:py-8 ${
          wideProject ? "max-w-[1600px]" : "max-w-7xl"
        }`}
      >
        <p className="label-xs">Admin</p>
        <h1 className="mt-1.5 font-display text-3xl font-medium md:text-4xl">Site admin</h1>
        <p className="mt-1.5 max-w-3xl text-sm text-muted-foreground">
          Who has signed in, what they have done, and what they have saved on EZRP. Open a person for
          their projects, scopes, usage, credits and requests. Owner-only — rights come from an email
          allowlist, not from a profile field.
        </p>

        {auth.status === "loading" ? null : auth.status !== "signed-in" ? (
          <div className="mt-8 rounded-xl border border-border bg-white p-6">
            <p className="text-sm">Sign in as a site admin to open this page.</p>
            <div className="mt-3">
              <SignInButton />
            </div>
          </div>
        ) : !admin ? (
          <div className="mt-8 rounded-xl border border-border bg-white p-6 text-sm">
            <p>Only a site admin can open this page.</p>
            {auth.email ? (
              <p className="mt-2 text-muted-foreground">
                Signed in as {auth.email}. That address is not on the admin allowlist.
              </p>
            ) : null}
          </div>
        ) : (
          <>
            <nav
              aria-label="Admin sections"
              className="mt-5 -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1"
            >
              {NAV.map((item) => {
                const atAdminRoot = pathname === "/admin" || pathname === "/admin/";
                const active = item.exact
                  ? atAdminRoot
                  : pathname === item.to || pathname.startsWith(`${item.to}/`);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium ${
                      active
                        ? "border-[oklch(0.19_0.055_265)] bg-[oklch(0.19_0.055_265)] text-white"
                        : "border-border bg-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="mt-5">{children ?? <Outlet />}</div>
          </>
        )}
      </div>
    </SiteShell>
  );
}
