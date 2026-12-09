import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { SignInButton } from "@/components/SignInButton";
import { SiteShell } from "@/components/SiteShell";
import { useIsAdmin } from "@/lib/admin";
import { useAuth } from "@/lib/auth";

const NAV: {
  to:
    | "/admin"
    | "/admin/users"
    | "/admin/activity"
    | "/admin/usage"
    | "/admin/harvest"
    | "/admin/models";
  label: string;
  exact?: boolean;
}[] = [
  { to: "/admin", label: "Overview", exact: true },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/activity", label: "Activity" },
  { to: "/admin/usage", label: "Requests" },
  { to: "/admin/harvest", label: "Web harvest" },
  { to: "/admin/models", label: "Models" },
];

/**
 * Shared chrome for /admin: SiteShell, owner gate, compact side nav on desktop
 * and horizontal tabs on small screens. Data stays server-gated.
 */
export function AdminShell({ children }: { children?: ReactNode }) {
  const auth = useAuth();
  const admin = useIsAdmin();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <SiteShell wide>
      <div className="mx-auto w-full max-w-none px-4 py-5 md:px-6 md:py-6 lg:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="label-xs">Admin</p>
            <h1 className="mt-1 font-display text-2xl font-medium md:text-3xl">Site admin</h1>
          </div>
        </div>

        {auth.status === "loading" ? null : auth.status !== "signed-in" ? (
          <div className="mt-6 rounded-xl border border-border bg-white p-5">
            <p className="text-sm">Sign in as a site admin to open this page.</p>
            <div className="mt-3">
              <SignInButton />
            </div>
          </div>
        ) : !admin ? (
          <div className="mt-6 rounded-xl border border-border bg-white p-5 text-sm">
            <p>Only a site admin can open this page.</p>
            {auth.email ? (
              <p className="mt-2 text-muted-foreground">
                Signed in as {auth.email}. That address is not on the admin allowlist.
              </p>
            ) : null}
          </div>
        ) : (
          <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-start">
            <nav
              aria-label="Admin sections"
              className="flex shrink-0 gap-1 overflow-x-auto pb-1 lg:w-40 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0"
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
                    className={`shrink-0 rounded-md px-3 py-1.5 text-sm font-medium lg:w-full ${
                      active
                        ? "bg-[oklch(0.19_0.055_265)] text-white"
                        : "text-foreground hover:bg-[oklch(0.96_0.005_250)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="min-w-0 flex-1">{children ?? <Outlet />}</div>
          </div>
        )}
      </div>
    </SiteShell>
  );
}
