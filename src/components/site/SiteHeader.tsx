import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ChevronDown, Menu, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { LogoMark } from "@/components/Logo";
import { SignInButton } from "@/components/SignInButton";
import { jobs, tint } from "@/content/jobs";
import { useAuth } from "@/lib/auth";
import { useSession } from "@/lib/import/session";
import { openPath } from "@/lib/portfolio-stage";
import { hasWork } from "@/lib/saved-projects";

import { rememberSignIn, takeSignIn } from "./after-sign-in";

const PAGES = [
  { to: "/demo", label: "How it works" },
  { to: "/examples", label: "Examples" },
  { to: "/consultants", label: "For consultants" },
  { to: "/disclaimer", label: "Security" },
] as const;

export const LIBRARY = [
  { to: "/framework", label: "The method", note: "Five gates and the documents behind them" },
  { to: "/guides", label: "All guides", note: "How each process runs, step by step" },
  { to: "/locales", label: "Australia, state by state", note: "Payroll tax, leave, super, awards" },
  { to: "/explore", label: "Map the change", note: "Finance, people and projects on one page" },
  { to: "/start", label: "Start from your industry", note: "A first scope from a few answers" },
] as const;

const LINK = "rounded-[5px] px-3 py-2 text-[15px] transition-colors hover:text-foreground";

/** A menu in the bar: its label, and the panel it opens. */
function MenuButton({
  label,
  on,
  open,
  onToggle,
  children,
}: {
  label: string;
  on: boolean;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`${LINK} ${on || open ? "text-foreground" : "text-muted-foreground"} flex items-center gap-1.5`}
      >
        {label}
        <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-2 rounded-[6px] border border-border bg-popover shadow-[0_24px_48px_-24px_rgba(15,45,34,.35)]">
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * The website's header, for visitors and members alike. A member sees the same
 * pages with a way back to their projects, so the site never disappears behind
 * the app once someone signs in.
 */
export function SiteHeader() {
  const auth = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [menu, setMenu] = useState(false);
  const [open, setOpen] = useState<"jobs" | "library" | null>(null);
  const root = useRef<HTMLElement>(null);
  const member = auth.status === "signed-in";
  const session = useSession();
  const working = hasWork(session);
  const inLibrary = LIBRARY.some((l) => pathname.startsWith(l.to));

  useEffect(() => {
    setMenu(false);
    setOpen(null);
  }, [pathname]);

  useEffect(() => {
    if (member && takeSignIn()) void navigate({ to: "/home" });
  }, [member, navigate]);

  useEffect(() => {
    if (!menu && !open) return;
    const close = () => {
      setMenu(false);
      setOpen(null);
    };
    const onPointer = (e: PointerEvent) => {
      const at = e.target as Element;
      // The sign-in dialog opens from the menu but lives outside it.
      if (!root.current?.contains(at) && !at.closest("[role=dialog]")) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu, open]);

  const tone = (on: boolean) => (on ? "text-foreground" : "text-muted-foreground");
  const app = working ? (
    <Link
      to={openPath(session)}
      className="inline-flex min-h-10 items-center whitespace-nowrap rounded-[8px] bg-foreground px-3.5 text-[14px] font-semibold text-background transition-opacity hover:opacity-85"
    >
      Back to your project
    </Link>
  ) : member ? (
    <Link
      to="/home"
      className="inline-flex min-h-10 items-center whitespace-nowrap rounded-[8px] bg-foreground px-3.5 text-[14px] font-semibold text-background transition-opacity hover:opacity-85"
    >
      Open the app
    </Link>
  ) : (
    <Link
      to="/"
      hash="start"
      className="inline-flex min-h-10 items-center whitespace-nowrap rounded-[8px] bg-foreground px-3.5 text-[14px] font-semibold text-background transition-opacity hover:opacity-85"
    >
      Start a map
    </Link>
  );

  return (
    <header ref={root} className="sticky top-0 z-40 px-2 pt-2 print:hidden md:px-3">
      <div className="flex h-[60px] items-center gap-6 rounded-[14px] bg-[var(--panel)] px-4 shadow-[0_1px_12px_rgba(0,0,0,.06)] md:px-6">
        <Link
          to="/"
          aria-label="Easy Resource Planning, home"
          className="flex shrink-0 items-center gap-2.5 text-[17px] font-semibold tracking-[-0.015em]"
        >
          <LogoMark className="size-6 shrink-0" />
          <span className="whitespace-nowrap max-[400px]:hidden">Easy Resource Planning</span>
          <span className="min-[401px]:hidden">ezrp</span>
        </Link>

        <nav aria-label="Website" className="ml-4 hidden items-center lg:flex">
          <MenuButton
            label="Use cases"
            on={pathname.startsWith("/use-cases")}
            open={open === "jobs"}
            onToggle={() => setOpen((v) => (v === "jobs" ? null : "jobs"))}
          >
            <div className="grid w-[640px] grid-cols-2 gap-1 p-2">
              {jobs.map((j) => (
                <Link
                  key={j.id}
                  to="/use-cases/$job"
                  params={{ job: j.slug }}
                  className="grid grid-cols-[14px_minmax(0,1fr)] gap-3 rounded-[4px] p-3 transition-colors hover:bg-muted"
                >
                  <span className="mt-1.5 size-2.5 rounded-full" style={tint(j.id)} />
                  <span>
                    <span className="block text-[15px] font-medium">{j.name}</span>
                    <span className="block text-[13.5px] leading-[1.4] text-muted-foreground">
                      {j.note}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </MenuButton>
          {PAGES.slice(0, 2).map((p) => (
            <Link key={p.to} to={p.to} className={`${LINK} ${tone(pathname.startsWith(p.to))}`}>
              {p.label}
            </Link>
          ))}
          <MenuButton
            label="Library"
            on={inLibrary}
            open={open === "library"}
            onToggle={() => setOpen((v) => (v === "library" ? null : "library"))}
          >
            <div className="w-[330px] p-1.5">
              {LIBRARY.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  className="block rounded-[4px] px-3 py-2.5 transition-colors hover:bg-muted"
                >
                  <span className="block text-[15px] font-medium">{l.label}</span>
                  <span className="block text-[13.5px] text-muted-foreground">{l.note}</span>
                </Link>
              ))}
            </div>
          </MenuButton>
          {PAGES.slice(2).map((p) => (
            <Link key={p.to} to={p.to} className={`${LINK} ${tone(pathname.startsWith(p.to))}`}>
              {p.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 sm:gap-4">
          {auth.status === "signed-out" && (
            <span className="relative hidden sm:inline" onClickCapture={rememberSignIn}>
              <SignInButton
                className="px-2 py-2 text-[15px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-60"
                noticeClassName="absolute right-0 top-full z-50 mt-1 w-64 rounded-[6px] border border-border bg-popover p-2.5 text-xs text-destructive shadow-lg"
                showsRedirectNotice
              >
                Sign in
              </SignInButton>
            </span>
          )}
          <span className="hidden min-[401px]:inline">{app}</span>
          <button
            type="button"
            onClick={() => setMenu((v) => !v)}
            aria-expanded={menu}
            aria-label={menu ? "Close the menu" : "Open the menu"}
            className="grid size-10 place-items-center rounded-[5px] border border-border lg:hidden"
          >
            {menu ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {menu && (
        <nav
          aria-label="Website"
          className="absolute inset-x-0 top-full mx-2 mt-1 max-h-[calc(100dvh-76px)] overflow-y-auto rounded-[14px] border border-border bg-[var(--panel)] px-5 md:mx-3 pb-6 pt-2 shadow-[0_24px_48px_-24px_rgba(15,45,34,.35)] lg:hidden"
        >
          <p className="pb-1 pt-4 text-[14px] text-muted-foreground">Use cases</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {jobs.map((j) => (
              <Link
                key={j.id}
                to="/use-cases/$job"
                params={{ job: j.slug }}
                className="flex items-center gap-3 rounded-[8px] bg-muted px-4 py-3 text-[16px] font-medium"
              >
                <span aria-hidden className="size-2.5 rounded-full" style={tint(j.id)} />
                {j.name}
              </Link>
            ))}
          </div>
          <p className="pb-1 pt-6 text-[14px] text-muted-foreground">Everything else</p>
          {[...PAGES, ...LIBRARY].map((p) => (
            <Link
              key={p.to}
              to={p.to}
              className="block border-b border-border py-3.5 text-[17px] font-medium"
            >
              {p.label}
            </Link>
          ))}
          <div className="mt-5 flex items-center gap-5">
            {app}
            {auth.status === "signed-out" && (
              <span onClickCapture={rememberSignIn}>
                <SignInButton className="py-2 text-[16px] font-medium">Sign in</SignInButton>
              </span>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
