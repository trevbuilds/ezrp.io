import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ChevronDown, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { LogoMark } from "@/components/Logo";
import { SignInButton } from "@/components/SignInButton";
import { useAuth } from "@/lib/auth";

import { rememberSignIn, takeSignIn } from "./after-sign-in";
import { WRAP } from "./parts";

const PAGES = [
  { to: "/demo", label: "How it works" },
  { to: "/framework", label: "Method" },
  { to: "/consultants", label: "For consultants" },
  { to: "/disclaimer", label: "Security" },
] as const;

export const LIBRARY = [
  { to: "/guides", label: "All guides", note: "How each process runs, step by step" },
  { to: "/locales", label: "Australia, state by state", note: "Payroll tax, leave, super, awards" },
  { to: "/explore", label: "Map the change", note: "Finance, people and projects on one page" },
  { to: "/start", label: "Start from your industry", note: "A first scope from a few answers" },
] as const;

const LINK = "rounded-[5px] px-3 py-2 text-[15px] transition-colors hover:text-foreground";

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
  const [library, setLibrary] = useState(false);
  const root = useRef<HTMLElement>(null);
  const member = auth.status === "signed-in";
  const inLibrary = LIBRARY.some((l) => pathname.startsWith(l.to));

  useEffect(() => {
    setMenu(false);
    setLibrary(false);
  }, [pathname]);

  useEffect(() => {
    if (member && takeSignIn()) void navigate({ to: "/home" });
  }, [member, navigate]);

  useEffect(() => {
    if (!menu && !library) return;
    const close = () => {
      setMenu(false);
      setLibrary(false);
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
  }, [menu, library]);

  const tone = (on: boolean) => (on ? "text-foreground" : "text-muted-foreground");
  const app = member ? (
    <Link
      to="/home"
      className="inline-flex min-h-10 items-center whitespace-nowrap rounded-[5px] bg-foreground px-4 text-[14.5px] font-medium text-background transition-opacity hover:opacity-85"
    >
      Open the app
    </Link>
  ) : (
    <Link
      to="/"
      hash="start"
      className="inline-flex min-h-10 items-center whitespace-nowrap rounded-[5px] bg-foreground px-4 text-[14.5px] font-medium text-background transition-opacity hover:opacity-85"
    >
      Start a map
    </Link>
  );

  return (
    <header
      ref={root}
      className="sticky top-0 z-40 border-b border-border bg-background print:hidden"
    >
      <div className={`${WRAP} flex h-[68px] items-center gap-6`}>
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
          {PAGES.slice(0, 3).map((p) => (
            <Link key={p.to} to={p.to} className={`${LINK} ${tone(pathname.startsWith(p.to))}`}>
              {p.label}
            </Link>
          ))}
          <div className="relative">
            <button
              type="button"
              onClick={() => setLibrary((v) => !v)}
              aria-expanded={library}
              className={`${LINK} ${tone(inLibrary)} flex items-center gap-1.5`}
            >
              Library
              <ChevronDown
                className={`size-3.5 transition-transform ${library ? "rotate-180" : ""}`}
              />
            </button>
            {library && (
              <div className="absolute left-0 top-full mt-2 w-[320px] rounded-[6px] border border-border bg-popover p-1.5 shadow-[0_24px_48px_-24px_rgba(8,16,43,.35)]">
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
            )}
          </div>
          {PAGES.slice(3).map((p) => (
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
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-68px)] overflow-y-auto border-b border-border bg-background px-5 pb-6 pt-2 shadow-[0_24px_48px_-24px_rgba(8,16,43,.35)] lg:hidden"
        >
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
