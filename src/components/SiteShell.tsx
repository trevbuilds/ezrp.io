import { Link, useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ChevronDown, Moon, Sun } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { forgetScope, useStoredPick, useStoredPicks } from "@/hooks/use-scope";
import { clearPrefs, formatDay, purgeDate } from "@/lib/account";
import { signOut, useAuth } from "@/lib/auth";
import { useIsReviewer } from "@/lib/library/accepted";
import {
  forgetProjectOnSignOut,
  projectTitle,
  startNewProject,
  useProjectSaveStatus,
} from "@/lib/saved-projects";
import { useSession } from "@/lib/import/session";
import { ChatPanel } from "./ChatPanel";
import { SignInButton } from "./SignInButton";
import { LogoMark } from "./Logo";

const library = [
  { to: "/guides", label: "Guides", note: "How each ERP process works, step by step" },
  { to: "/explore", label: "The ERP map", note: "Every module and value stream on one page" },
  {
    to: "/locales",
    label: "Australia and other locales",
    note: "ABA files, super, Single Touch Payroll, awards",
  },
  { to: "/framework", label: "The five-gate framework", note: "Mobilise to benefits owned" },
  { to: "/start", label: "Start from your industry", note: "Scope from a few answers" },
] as const;

export const TALK_TO_TREV = "mailto:trevin@nimaladasa.org?subject=EZRP%3A%20talk%20it%20through";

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

export function SiteShell({
  children,
  hero,
  wide = false,
}: {
  children: ReactNode;
  hero?: ReactNode;
  /** Full-width pages (the live maps) stretch the header to match. */
  wide?: boolean;
}) {
  return (
    <div className="min-h-screen">
      {hero ? (
        <div className="ezrp-hero text-[#f6f1ea]">
          <Header dark />
          {hero}
        </div>
      ) : (
        <Header wide={wide} />
      )}
      <main>{children}</main>
      <footer className="mt-16 border-t border-border">
        <div className="mx-auto flex max-w-[1344px] flex-wrap items-center gap-x-7 gap-y-3 px-5 pb-8 pt-6 text-[13px] text-muted-foreground md:px-12">
          <span>Easy Resource Planning · ERP scoping and implementation, self-serve</span>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 md:ml-auto">
            <Link to="/disclaimer" className="hover:text-foreground">
              Privacy
            </Link>
            <a
              href={FEEDBACK_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground"
            >
              Feedback
            </a>
            <ThemeToggle />
          </div>
        </div>
      </footer>
      <ChatPanel />
    </div>
  );
}

/**
 * The journey is the menu: Map, then Scope, then Plan, with reference
 * material tucked under Library. On the homepage it sits on the navy hero.
 */
function Header({ dark = false, wide = false }: { dark?: boolean; wide?: boolean }) {
  return (
    <header
      className={`z-40 border-b ${
        dark
          ? "relative border-white/12 bg-transparent"
          : "sticky top-0 border-border bg-background/90 backdrop-blur"
      }`}
    >
      <div
        className={`mx-auto flex flex-wrap items-center gap-x-9 gap-y-2 px-5 py-2 ${
          wide ? "min-h-[60px] max-w-[2200px] md:px-8" : "min-h-[68px] max-w-[1344px] md:px-12"
        }`}
      >
        <Link
          to="/"
          aria-label="Easy Resource Planning, home"
          className="flex items-center gap-[10px] font-sans text-[18px] font-semibold tracking-[-0.01em]"
        >
          <LogoMark className="h-[26px] w-[26px] shrink-0" />
          <span className="hidden sm:inline">Easy Resource Planning</span>
          <span className="sm:hidden">ezrp</span>
          <small
            className={`font-mono text-[10px] font-medium tracking-[0.14em] ${dark ? "text-[#f6f1ea]/60" : "text-muted-foreground"}`}
          >
            BETA
          </small>
        </Link>
        {/* On a phone the journey takes its own full-width row under the logo. */}
        <div className="order-last w-full lg:order-none lg:w-auto">
          <Journey dark={dark} />
        </div>
        <div className="ml-auto flex items-center gap-4 text-[14.5px]">
          <LibraryMenu dark={dark} />
          <AccountMenu dark={dark} />
        </div>
      </div>
      <DeletionBar />
      {!dark && <ProjectBar wide={wide} />}
    </header>
  );
}

function Journey({ dark }: { dark: boolean }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const picks = useStoredPicks();
  const pick = useStoredPick();
  const s = useSession();
  const steps = [
    {
      n: 1,
      label: "Map",
      to: "/map",
      on: pathname.startsWith("/map"),
      done: s.runs.some((r) => r.status === "done"),
    },
    {
      n: 2,
      label: "Scope",
      to: "/scope",
      on:
        pathname.startsWith("/scope") ||
        pathname.startsWith("/gotchas") ||
        pathname.startsWith("/design"),
      done: s.scope.status === "done",
    },
    {
      n: 3,
      label: "Plan",
      to: "/plan",
      on: pathname.startsWith("/plan") || pathname.startsWith("/build"),
      done: s.plan.status === "done",
    },
    { n: 4, label: "Deliver", to: "/deliver", on: pathname.startsWith("/deliver"), done: false },
    { n: 5, label: "Benefit", to: "/benefit", on: pathname.startsWith("/benefit"), done: false },
  ] as const;
  const fromMaps = s.runs.length > 0;
  return (
    <nav aria-label="Main" className="flex items-center gap-1">
      {steps.map((step, i) => (
        <span
          key={step.to}
          className={`flex items-center gap-1 ${i > 0 ? "flex-1 lg:flex-none" : ""} ${step.on ? "shrink-0" : ""}`}
        >
          {i > 0 && (
            <span
              className={`h-px min-w-[6px] flex-1 lg:w-[18px] lg:flex-none ${dark ? "bg-white/20" : "bg-border"}`}
            />
          )}
          <Link
            to={step.to}
            {...(step.to === "/scope" && !fromMaps && pick ? { search: { pick } } : {})}
            aria-label={step.label}
            className={`flex items-center gap-[9px] rounded-full py-2 pl-[9px] text-[14.5px] font-medium transition ${
              step.on ? "pr-[14px]" : "pr-[9px] lg:pr-[14px]"
            } ${
              step.on
                ? dark
                  ? "bg-[#f6f1ea] text-[oklch(0.19_0.055_265)]"
                  : "bg-foreground text-background"
                : dark
                  ? "text-[#f6f1ea]/70 hover:text-[#f6f1ea]"
                  : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <i
              className={`grid size-[22px] place-items-center rounded-full font-mono text-[11px] not-italic ${
                step.on ? "bg-primary text-white" : "border border-current opacity-75"
              }`}
            >
              {step.done && !step.on ? "✓" : step.n}
            </i>
            {/* Phones show every step's number and only the current step's name. */}
            <span className={step.on ? "" : "hidden lg:inline"}>{step.label}</span>
            {step.to === "/scope" && !fromMaps && picks.length > 0 && (
              <span
                aria-label={`${picks.length} ${picks.length === 1 ? "area" : "areas"} in scope`}
                className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-primary px-1.5 font-mono text-[0.625rem] font-semibold leading-[1.25rem] text-primary-foreground"
              >
                {picks.length}
              </span>
            )}
          </Link>
        </span>
      ))}
    </nav>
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
function AccountMenu({ dark = false }: { dark?: boolean }) {
  const auth = useAuth();
  const { open, setOpen, ref } = useDismissableMenu();
  const [signOutError, setSignOutError] = useState(false);
  const queryClient = useQueryClient();
  const router = useRouter();

  if (auth.status === "loading") {
    return <span aria-hidden className="ml-1 inline-block h-8 w-16" />;
  }

  if (auth.status === "signed-out") {
    return (
      <div className="relative ml-1">
        <SignInButton
          className={`rounded-[7px] border px-3 py-[7px] text-[13px] font-semibold transition disabled:opacity-60 ${
            dark
              ? "border-white/40 text-[#f6f1ea] hover:border-white"
              : "border-foreground text-foreground hover:bg-muted"
          }`}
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
    await queryClient.cancelQueries();
    queryClient.clear();
    // This device's copy goes with the session: the scope is safe in the
    // account, and the next person to use this browser should not inherit it.
    forgetScope();
    forgetProjectOnSignOut();
    clearPrefs();
    try {
      await signOut();
      await router.navigate({ to: "/", replace: true });
    } catch {
      setSignOutError(true);
    }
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
            <SaveNote />
          </div>
          <Link
            to="/work"
            role="menuitem"
            className="block rounded px-2.5 py-1.5 text-sm text-foreground transition hover:bg-muted"
          >
            My work
          </Link>
          <Link
            to="/profile"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block rounded px-2.5 py-1.5 text-sm text-foreground transition hover:bg-muted"
          >
            Your profile and account
          </Link>
          <Button
            variant="ghost"
            type="button"
            role="menuitem"
            onClick={() => void onSignOut()}
            className="block w-full rounded px-2.5 py-1.5 text-left text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            Sign out
          </Button>
        </div>
      )}
      {signOutError && (
        <p role="alert" className="text-xs text-destructive">
          Couldn’t sign out. Please try again.
        </p>
      )}
    </div>
  );
}

/** While an account waits to be deleted, say so on every page, with the way back. */
function DeletionBar() {
  const auth = useAuth();
  if (auth.status !== "signed-in" || !auth.deletionRequestedAt) return null;
  return (
    <div className="border-t border-destructive/30 bg-[#fdecea] px-5 py-1.5 text-center text-[13px] text-[#1a1a1a]">
      Your account is set to be deleted on {formatDay(purgeDate(auth.deletionRequestedAt))}.{" "}
      <Link to="/profile" className="font-semibold underline underline-offset-2">
        Restore it
      </Link>
    </div>
  );
}

/** Which project is loaded, on every page once there is work, with a way to its settings. */
function ProjectBar({ wide }: { wide: boolean }) {
  const s = useSession();
  const user = useAuth().status === "signed-in";
  const status = useProjectSaveStatus();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navigate = useNavigate();
  const hasWork = s.outline !== null || s.runs.some((r) => r.status === "done");
  if (!hasWork) return null;
  const title = projectTitle(s);
  const saved = !user
    ? "Not saved: sign in to keep it"
    : { idle: "", saving: "Saving…", saved: "Saved", error: "Couldn't save, retrying" }[status];
  return (
    <div className="border-t border-primary/25 bg-[#fdf1ea]">
      <div
        className={`mx-auto flex items-center gap-2.5 px-5 py-1.5 text-[13px] ${
          wide ? "max-w-[2200px] md:px-8" : "max-w-[1344px] md:px-12"
        }`}
      >
        <span className="size-2 shrink-0 rounded-full bg-primary" aria-hidden />
        <span className="shrink-0 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-primary">
          Active project
        </span>
        <Link
          to="/project"
          className="min-w-0 truncate font-semibold hover:underline"
          title={`${title}: settings and sources`}
        >
          {title}
        </Link>
        {s.project?.phase && (
          <span className="hidden shrink-0 rounded bg-white px-1.5 text-[11px] text-muted-foreground sm:inline">
            {s.project.phase}
          </span>
        )}
        {s.project?.archived && (
          <span className="shrink-0 rounded bg-white px-1.5 text-[11px] text-muted-foreground">
            Archived
          </span>
        )}
        <span className="ml-auto hidden shrink-0 text-muted-foreground sm:inline">{saved}</span>
        {!pathname.startsWith("/project") && (
          <Link to="/project" className="hidden shrink-0 underline underline-offset-2 md:inline">
            Settings and sources
          </Link>
        )}
        {user && (
          <button
            type="button"
            onClick={() => {
              startNewProject();
              void navigate({ to: "/" });
            }}
            className="shrink-0 rounded border border-border bg-white px-2 py-0.5 text-[12px] font-medium hover:border-primary/60"
          >
            New project
          </button>
        )}
      </div>
    </div>
  );
}

/** Whether the Map → Deliver work in this tab is safe in the account. */
function SaveNote() {
  const status = useProjectSaveStatus();
  const text = {
    idle: "Your maps, scope and plan save to your account as you go.",
    saving: "Saving your work…",
    saved: "All work saved to your account.",
    error: "Couldn't save just now. Retrying.",
  }[status];
  return (
    <p
      className={`mt-1 text-[11.5px] ${status === "error" ? "text-destructive" : "text-muted-foreground"}`}
    >
      {text}
    </p>
  );
}

/** Reference material, out of the way of the Map → Scope → Plan path. */
function LibraryMenu({ dark = false }: { dark?: boolean }) {
  const { open, setOpen, ref, pathname } = useDismissableMenu();
  const here = library.some((item) => pathname.startsWith(item.to));
  const reviewer = useIsReviewer();
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`flex items-center gap-1.5 py-1.5 text-[14.5px] font-medium transition ${
          dark
            ? "text-[#f6f1ea]"
            : here
              ? "text-foreground"
              : "text-foreground/85 hover:text-foreground"
        }`}
      >
        Library
        <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-[min(20rem,calc(100vw-2.5rem))] rounded-xl border border-border bg-white p-2 text-[oklch(0.19_0.055_265)] shadow-[0_18px_40px_-18px_rgba(8,18,44,.35)]"
        >
          {library.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              role="menuitem"
              className="block rounded-lg px-3 py-2.5 transition hover:bg-muted"
            >
              <b className="block text-[14.5px] font-semibold">{item.label}</b>
              <span className="block text-[12.5px] text-muted-foreground">{item.note}</span>
            </Link>
          ))}
          {reviewer && (
            <Link
              to="/library/review"
              role="menuitem"
              className="block rounded-lg px-3 py-2.5 transition hover:bg-muted"
            >
              <b className="block text-[14.5px] font-semibold">Review queue</b>
              <span className="block text-[12.5px] text-muted-foreground">
                What the Library has learned, waiting for your yes
              </span>
            </Link>
          )}
          <hr className="mx-1 my-1.5 border-border" />
          <a
            href={FEEDBACK_URL}
            target="_blank"
            rel="noreferrer"
            role="menuitem"
            className="block rounded-lg px-3 py-2.5 text-[12.5px] text-muted-foreground transition hover:bg-muted"
          >
            Send feedback
          </a>
        </div>
      )}
    </div>
  );
}
