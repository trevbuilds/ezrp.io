import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDown, Moon, Sun } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { deliverables } from "@/content/deliverables";
import { programmes } from "@/content/programmes";
import { forgetScope, useStoredPick, useStoredPicks } from "@/hooks/use-scope";
import { signOut, useAuth } from "@/lib/auth";
import { ChatPanel } from "./ChatPanel";
import { SignInButton } from "./SignInButton";

const library = [
  { to: "/guides", label: "Field guides", note: "Every module and process" },
  { to: "/explore", label: "The ERP map", note: "How it all connects" },
  { to: "/locales", label: "Locales", note: "Australian obligations by state" },
  { to: "/framework", label: "Framework", note: "The model behind the map" },
  { to: "/start", label: "Start here", note: "Scope from your industry" },
] as const;

const navLinkClass =
  "rounded px-3 py-1.5 text-sm text-muted-foreground transition hover:text-foreground data-[status=active]:bg-muted data-[status=active]:text-foreground";

const REPO = "https://github.com/trevbuilds/ezrp.io";

/**
 * Feedback goes to GitHub issues, pre-filled. The content is beta and still
 * contested, so a correction naming the page it came from is worth far more
 * than a general comment.
 */
const FEEDBACK_URL = `${REPO}/issues/new?labels=feedback&title=${encodeURIComponent(
  "Feedback: ",
)}&body=${encodeURIComponent(
  [
    "<!-- Which guide or part of the map is this about? A link helps. -->",
    "",
    "**Where:**",
    "",
    "**What is wrong, missing or misleading:**",
    "",
    "**What it should say instead:**",
    "",
  ].join("\n"),
)}`;

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3">
          <div className="flex items-center gap-2">
            <Link to="/" className="font-display text-lg font-bold tracking-tight">
              ezrp<span className="text-primary">.io</span>
            </Link>
            <span className="rounded border border-primary/45 px-1.5 py-0.5 font-mono text-[0.625rem] uppercase tracking-normal text-primary">
              Beta
            </span>
          </div>
          <nav className="flex flex-wrap items-center justify-end gap-1">
            <Link to="/map" className={navLinkClass}>
              Map
            </Link>
            <ScopeLink />
            <BuildMenu />
            <LibraryMenu />
            <ThemeToggle />
            <AccountMenu />
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <footer className="mt-16 border-t border-border">
        <div className="mx-auto max-w-6xl px-5 py-8">
          <p className="label-xs">Easy Resource Planning</p>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            A working map of ERP delivery: modules, the processes inside them, and the workflow
            steps teams actually run.
          </p>
          <p className="mt-4 max-w-xl text-sm text-muted-foreground">
            Beta — the map and scoping path are usable; treat the drafts as starting points, not
            finished advice. Corrections are more useful than compliments —{" "}
            <a
              href={FEEDBACK_URL}
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline"
            >
              tell us what is wrong
            </a>
            , or{" "}
            <a
              href={`${REPO}/discussions`}
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline"
            >
              argue with the model
            </a>
            .
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            <Link to="/disclaimer" className="text-primary hover:underline">
              Disclaimer and privacy
            </Link>
            <span className="mx-2 text-border">·</span>
            Not legal or tax advice; rates omitted by design.
          </p>
        </div>
      </footer>
      <ChatPanel />
    </div>
  );
}

/**
 * Light/dark switch. The class is set before paint by the script in
 * __root.tsx; this only flips it and remembers the choice.
 */
function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);

  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("ezrp-theme", next ? "dark" : "light");
    } catch {
      /* storage blocked: the choice just won't persist */
    }
    setDark(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="ml-1 inline-flex size-8 items-center justify-center rounded border border-border text-muted-foreground transition hover:border-primary hover:text-foreground"
    >
      {dark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
    </button>
  );
}

/**
 * The Scope link carries the basket, so it never lands on "Nothing picked
 * yet" after you have picked something elsewhere. The count is the cart
 * badge: it is how you can tell, from any page, that a scope is building.
 */
function ScopeLink() {
  const picks = useStoredPicks();
  const pick = useStoredPick();
  return (
    <Link
      to="/scope"
      search={pick ? { pick } : {}}
      className={`${navLinkClass} inline-flex items-center gap-1.5`}
    >
      Scope
      {picks.length > 0 && (
        <span
          aria-label={`${picks.length} ${picks.length === 1 ? "area" : "areas"} in scope`}
          className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-primary px-1.5 font-mono text-[0.625rem] font-semibold leading-[1.25rem] text-primary-foreground"
        >
          {picks.length}
        </span>
      )}
    </Link>
  );
}

/**
 * Open/close behaviour shared by the header menus.
 *
 * Click rather than hover: hover menus are unusable on touch, and the whole
 * site has to work on a phone. Closes on outside click, on Escape and on
 * navigation, so a menu never strands itself open behind a new page.
 */
function useDismissableMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent | TouchEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return { open, setOpen, ref, pathname };
}

/**
 * Sign in, or the account menu once you have. Signing in is optional, so the
 * signed-out state is a quiet button rather than a gate, and while the session
 * is still being read nothing is shown that could turn out to be wrong.
 */
function AccountMenu() {
  const auth = useAuth();
  const { open, setOpen, ref } = useDismissableMenu();

  if (auth.status === "loading") {
    return <span aria-hidden className="ml-1 inline-block h-8 w-16" />;
  }

  if (auth.status === "signed-out") {
    return (
      <div className="relative ml-1">
        <SignInButton
          className="rounded border border-border px-3 py-1.5 text-sm text-muted-foreground transition hover:border-primary hover:text-foreground disabled:opacity-60"
          noticeClassName="absolute right-0 top-full z-50 mt-1 w-64 rounded-lg border border-border bg-background p-2.5 text-xs text-destructive shadow-lg"
          showsRedirectNotice
        >
          Sign in
        </SignInButton>
      </div>
    );
  }

  const label = auth.name ?? auth.email ?? "Account";
  const initial = label.trim().charAt(0).toUpperCase() || "?";

  const onSignOut = async () => {
    setOpen(false);
    // This device's copy goes with the session: the scope is safe in the
    // account, and the next person to use this browser should not inherit it.
    forgetScope();
    await signOut();
  };

  return (
    <div ref={ref} className="relative ml-1">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Account: ${label}`}
        className="inline-flex size-8 items-center justify-center rounded-full bg-primary font-display text-sm font-semibold text-primary-foreground transition hover:brightness-110"
      >
        {initial}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-1 w-[min(16rem,calc(100vw-2.5rem))] rounded-lg border border-border bg-background p-1.5 shadow-lg"
        >
          <div className="px-2.5 py-1.5">
            <p className="truncate text-sm font-semibold text-foreground">
              {auth.name ?? "Signed in"}
            </p>
            {auth.email && <p className="truncate text-xs text-muted-foreground">{auth.email}</p>}
          </div>
          <Link
            to="/work"
            role="menuitem"
            className="block rounded px-2.5 py-1.5 text-sm text-foreground transition hover:bg-muted"
          >
            My work
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => void onSignOut()}
            className="block w-full rounded px-2.5 py-1.5 text-left text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

/** Reference material, out of the way of the Map → Scope → Plan path. */
function LibraryMenu() {
  const { open, setOpen, ref, pathname } = useDismissableMenu();
  const here = library.some((item) => pathname.startsWith(item.to));
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`flex items-center gap-1 rounded px-3 py-1.5 text-sm transition hover:text-foreground ${
          here ? "bg-muted text-foreground" : "text-muted-foreground"
        }`}
      >
        Library
        <ChevronDown className={`size-3 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-1 w-[min(17rem,calc(100vw-2.5rem))] rounded-lg border border-border bg-background p-1.5 shadow-lg"
        >
          {library.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              role="menuitem"
              className="block rounded px-2.5 py-1.5 transition hover:bg-muted"
            >
              <span className="block text-sm text-foreground">{item.label}</span>
              <span className="block text-xs text-muted-foreground">{item.note}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * The plan is a section rather than a page, so it gets a menu.
 */
function BuildMenu() {
  const { open, setOpen, ref, pathname } = useDismissableMenu();
  const onBuild = pathname.startsWith("/build");
  // The overview and the deliverables take a scope; templates bring their own.
  const pick = useStoredPick();
  const withScope = pick ? { pick } : {};

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`flex items-center gap-1 rounded px-3 py-1.5 text-sm transition hover:text-foreground ${
          onBuild ? "bg-muted text-foreground" : "text-muted-foreground"
        }`}
      >
        Plan
        <ChevronDown className={`size-3 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-1 w-[min(19rem,calc(100vw-2.5rem))] rounded-lg border border-border bg-background p-1.5 shadow-lg"
        >
          <Link
            to="/build"
            search={withScope}
            role="menuitem"
            className="block rounded px-2.5 py-1.5 text-sm text-foreground transition hover:bg-muted"
          >
            Overview
          </Link>
          <p className="label-xs mt-2 px-2.5 py-1">Deliverables</p>
          {deliverables.map((item) => (
            <Link
              key={item.slug}
              to="/build/$slug"
              params={{ slug: item.slug }}
              search={withScope}
              role="menuitem"
              className="flex items-baseline justify-between gap-2 rounded px-2.5 py-1.5 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <span>{item.short}</span>
              <span className="shrink-0 rounded border border-primary/45 px-1 font-mono text-[0.5625rem] uppercase text-primary">
                Draft
              </span>
            </Link>
          ))}
          <p className="label-xs mt-2 px-2.5 py-1">Templates</p>
          {programmes.map((programme) => (
            <Link
              key={programme.slug}
              to="/build/template/$slug"
              params={{ slug: programme.slug }}
              role="menuitem"
              className="block rounded px-2.5 py-1.5 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              {programme.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
