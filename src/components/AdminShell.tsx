import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";

import { SignInButton } from "@/components/SignInButton";
import { SiteShell } from "@/components/SiteShell";
import { useIsAdmin } from "@/lib/admin";
import { useAuth } from "@/lib/auth";

type Item = {
  to:
    | "/admin"
    | "/admin/funnel"
    | "/admin/live"
    | "/admin/users"
    | "/admin/activity"
    | "/admin/usage"
    | "/admin/harvest"
    | "/admin/feedback"
    | "/admin/models";
  label: string;
  exact?: boolean;
  /** Sections shown one at a time, picked with ?s=. The first is the default. */
  sections?: { id: string; label: string }[];
};

const NAV: Item[] = [
  {
    to: "/admin",
    label: "Overview",
    exact: true,
    sections: [
      { id: "live", label: "Live" },
      { id: "rates", label: "Rate table" },
      { id: "users", label: "Recent users" },
    ],
  },
  { to: "/admin/funnel", label: "Funnel" },
  { to: "/admin/live", label: "Live log" },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/activity", label: "Activity" },
  { to: "/admin/usage", label: "Requests" },
  {
    to: "/admin/harvest",
    label: "Web harvest",
    sections: [
      { id: "queue", label: "Review queue" },
      { id: "search", label: "Search the web" },
      { id: "seeds", label: "Seed list" },
    ],
  },
  { to: "/admin/feedback", label: "Guide feedback" },
  { to: "/admin/models", label: "Models" },
];

/**
 * Shared chrome for /admin: slim sticky left nav whose items expand to their
 * sections (one section on screen at a time, so pages stay short), plus the
 * owner gate. Data stays server-gated.
 */
export function AdminShell({ children }: { children?: ReactNode }) {
  const auth = useAuth();
  const admin = useIsAdmin();

  return (
    <SiteShell wide hideProjectBar>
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
          <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:gap-3">
            <AdminNav />
            <div className="min-w-0 flex-1">{children ?? <Outlet />}</div>
          </div>
        )}
      </div>
    </SiteShell>
  );
}

function AdminNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const search = useRouterState({ select: (s) => s.location.search }) as { s?: unknown };
  const current = typeof search.s === "string" ? search.s : undefined;
  const [closed, setClosed] = useState<Record<string, boolean>>({});

  return (
    <nav
      aria-label="Admin sections"
      className="flex shrink-0 flex-wrap gap-1 lg:sticky lg:top-3 lg:max-h-[calc(100vh-1.5rem)] lg:w-44 lg:flex-col lg:flex-nowrap lg:gap-0.5 lg:overflow-y-auto"
    >
      {NAV.map((item) => {
        const atRoot = pathname === "/admin" || pathname === "/admin/";
        const active = item.exact
          ? atRoot
          : pathname === item.to || pathname.startsWith(`${item.to}/`);
        const sections = item.sections ?? [];
        const open = active && !closed[item.to];
        const activeSection = current ?? sections[0]?.id;
        return (
          <div key={item.to} className={active && sections.length ? "w-full lg:w-auto" : ""}>
            <div className="flex items-center">
              <Link
                to={item.to}
                {...(sections[0] ? { search: { s: sections[0].id } } : {})}
                className={`min-w-0 flex-1 rounded-md px-3 py-1.5 text-sm font-medium ${
                  active
                    ? "bg-[oklch(0.19_0.03_165)] text-white"
                    : "text-foreground hover:bg-[oklch(0.96_0.003_165)]"
                }`}
              >
                {item.label}
              </Link>
              {sections.length > 0 && active ? (
                <button
                  type="button"
                  aria-label={`${open ? "Collapse" : "Expand"} ${item.label}`}
                  aria-expanded={open}
                  onClick={() => setClosed((c) => ({ ...c, [item.to]: open }))}
                  className="ml-0.5 rounded-md p-1.5 text-muted-foreground hover:bg-muted"
                >
                  <ChevronDown
                    className={`size-4 transition-transform ${open ? "" : "-rotate-90"}`}
                  />
                </button>
              ) : null}
            </div>
            {open && sections.length > 0 ? (
              <ul className="mt-0.5 flex flex-wrap gap-1 pl-2 lg:block lg:space-y-0.5 lg:border-l lg:border-border lg:pl-2 lg:ml-3">
                {sections.map((sec) => (
                  <li key={sec.id}>
                    <Link
                      to={item.to}
                      search={{ s: sec.id }}
                      className={`block rounded-md px-2.5 py-1 text-[13px] ${
                        activeSection === sec.id
                          ? "bg-muted font-medium text-foreground"
                          : "text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      {sec.label}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        );
      })}
    </nav>
  );
}
