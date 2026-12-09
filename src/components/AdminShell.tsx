import { Outlet } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { SignInButton } from "@/components/SignInButton";
import { SiteShell } from "@/components/SiteShell";
import { useIsAdmin } from "@/lib/admin";
import { useAuth } from "@/lib/auth";

/**
 * Shared chrome for /admin: SiteShell and owner gate. Sections are reached from the
 * header Admin menu, so content gets the full width. Data stays server-gated.
 */
export function AdminShell({ children }: { children?: ReactNode }) {
  const auth = useAuth();
  const admin = useIsAdmin();

  return (
    <SiteShell wide>
      <div className="mx-auto w-full max-w-none px-2 py-2 md:px-3 md:py-3">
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
          <div>
            <div className="min-w-0 flex-1">{children ?? <Outlet />}</div>
          </div>
        )}
      </div>
    </SiteShell>
  );
}
