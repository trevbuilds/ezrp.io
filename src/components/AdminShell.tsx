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
      <div className="mx-auto w-full max-w-none px-4 py-3 md:px-6 md:py-4 lg:px-8">
        <h1 className="sr-only">Site admin</h1>

        {auth.status === "loading" ? null : auth.status !== "signed-in" ? (
          <div className="mt-3 rounded-xl border border-border bg-white p-5">
            <p className="text-sm">Sign in as a site admin to open this page.</p>
            <div className="mt-3">
              <SignInButton />
            </div>
          </div>
        ) : !admin ? (
          <div className="mt-3 rounded-xl border border-border bg-white p-5 text-sm">
            <p>Only a site admin can open this page.</p>
            {auth.email ? (
              <p className="mt-2 text-muted-foreground">
                Signed in as {auth.email}. That address is not on the admin allowlist.
              </p>
            ) : null}
          </div>
        ) : (
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-5">
            <nav
              aria-label="Admin sections"
              className="flex shrink-0 gap-1 overflow-x-auto pb-1 lg:w-40 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0"
            >
              <span className="label-xs hidden px-3 pb-1 lg:block">Site admin</span>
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
