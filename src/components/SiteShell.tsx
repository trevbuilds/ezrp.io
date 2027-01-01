import { Link, useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ChevronDown, Pencil } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { forgetScope, useStoredPick, useStoredPicks } from "@/hooks/use-scope";
import { clearPrefs, formatDay, purgeDate } from "@/lib/account";
import { signOut, useAuth } from "@/lib/auth";
import { useIsAdmin } from "@/lib/admin";
import { useIsReviewer } from "@/lib/library/accepted";
import {
  currentProjectId,
  flushProject,
  hasWork,
  forgetProjectOnSignOut,
  listProjects,
  openProject,
  projectsKey,
  projectTitle,
  startNewProject,
  useOpenProject,
  useProjectSaveStatus,
} from "@/lib/saved-projects";
import { logActivity } from "@/lib/import/activity";
import { openPath } from "@/lib/portfolio-stage";
import { getSession, setSession, useReadOnly, useSession } from "@/lib/import/session";
import { roleLabel } from "@/lib/sharing";
import { StepChat } from "./StepChat";
import { GeneratingBar } from "./AiWorking";
import { NotificationsBell } from "./NotificationsBell";
import { PrintMasthead } from "./PrintMasthead";
import { ProgrammeSearch } from "./ProgrammeSearch";
import { ScenarioPicker } from "./ScenarioBar";
import { ShareBar } from "./ShareBar";
import { SignInButton } from "./SignInButton";
import { LogoMark } from "./Logo";
import { SiteFooter } from "./site/SiteFooter";
import { SiteHeader } from "./site/SiteHeader";
import { ThemeToggle } from "./site/ThemeToggle";

const library = [
  { to: "/guides", label: "Guides", note: "How each process works, step by step" },
  {
    to: "/explore",
    label: "Map the change",
    note: "Finance, HCM and PPM modules on one page",
  },
  {
    to: "/locales",
    label: "Australia and other locales",
    note: "ABA files, super, Single Touch Payroll, awards",
  },
  {
    to: "/framework",
    label: "The five-gate method",
    note: "Mobilise to benefits owned — ERP and beyond",
  },
  {
    to: "/start",
    label: "Start from your industry",
    note: "Pick a domain pack and scope from a few answers",
  },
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

/** Pages about the product. Everyone sees them as a website, signed in or not. */
const SITE_PAGES = [
  "/use-cases",
  "/product",
  "/pricing",
  "/examples",
  "/demo",
  "/framework",
  "/consultants",
  "/disclaimer",
];
/** Reference pages: part of the website too, whether or not a project is open. */
const LIBRARY_PAGES = ["/guides", "/pillars", "/locales", "/explore", "/start"];

const under = (pathname: string, pages: string[]) =>
  pages.some((p) => pathname === p || pathname.startsWith(`${p}/`));

export function SiteShell({
  children,
  wide = false,
  portfolio = false,
  hideProjectBar = false,
}: {
  children: ReactNode;
  /** Admin pages: keep the active-project bar out of the way. */
  hideProjectBar?: boolean;
  /** Full-width pages (the live maps) stretch the header to match. */
  wide?: boolean;
  /** The signed-in home: white, and without the active-project bar. */
  portfolio?: boolean;
}) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  // The website never wears the app's header: no steps, no project bar. A
  // person with a project open gets one way back to it from SiteHeader.
  const site = pathname === "/" || under(pathname, SITE_PAGES) || under(pathname, LIBRARY_PAGES);
  return (
    <div className={`min-h-screen ${portfolio ? "ezrp-portfolio" : ""} ${site ? "site" : ""}`}>
      <PrintMasthead />
      {site ? (
        <SiteHeader />
      ) : (
        <Header wide={wide} showProjectBar={!portfolio && !hideProjectBar} product={portfolio} />
      )}
      <main>{children}</main>
      {site ? (
        <SiteFooter feedback={FEEDBACK_URL} />
      ) : (
        <footer
          className={`mt-16 border-t print:hidden ${portfolio ? "border-[#e8e8ed] bg-white" : "border-border"}`}
        >
          <div className="mx-auto flex max-w-[1760px] flex-wrap items-center gap-x-7 gap-y-3 px-5 pb-8 pt-6 text-[13px] text-muted-foreground md:px-12">
            <Link to="/" className="hover:text-foreground">
              Easy Resource Planning
            </Link>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 md:ml-auto">
              <Link to="/demo" className="hover:text-foreground">
                How it works
              </Link>
              <Link to="/disclaimer" className="hover:text-foreground">
                Security and privacy
              </Link>
              <a
                href={FEEDBACK_URL}
                target="_blank"
                rel="noreferrer"
                className="hover:text-foreground"
              >
                Feedback
              </a>
            </div>
          </div>
        </footer>
      )}
      <div className="print:hidden">
        {pathname !== "/" && <StepChat />}
        <GeneratingBar />
      </div>
    </div>
  );
}

/**
 * The journey is the menu: Map, then Scope, then Plan, with reference
 * material tucked under Library. Admin is a sibling control for owners.
 * The signed-in home is white. Public pages use SiteHeader instead.
 */
function Header({
  wide = false,
  showProjectBar = true,
  product = false,
}: {
  wide?: boolean;
  /** Signed-in home is the project list, so the peach project bar stays off it. */
  showProjectBar?: boolean;
  /** Signed-in home is white in light mode and follows the theme in dark. */
  product?: boolean;
}) {
  const member = useAuth().status === "signed-in";
  return (
    <header
      className={`sticky top-0 z-40 border-b border-[#e8e8ed] bg-white print:hidden ${
        product ? "text-[#1d1d1f]" : "text-foreground dark:border-border dark:bg-background"
      }`}
    >
      <div
        className={`mx-auto flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-2 lg:flex-nowrap lg:gap-x-8 ${
          wide ? "min-h-[60px] max-w-none md:px-6" : "min-h-[68px] max-w-[1760px] md:px-12"
        }`}
      >
        <Link
          to={member ? "/app" : "/"}
          aria-label={member ? "Your projects" : "Easy Resource Planning, home"}
          className="flex items-center gap-[10px] font-sans text-[18px] font-semibold tracking-[-0.01em]"
        >
          <LogoMark className="h-[26px] w-[26px] shrink-0" />
          <span className="hidden whitespace-nowrap sm:inline">Easy Resource Planning</span>
          <span className="sm:hidden">ezrp</span>
        </Link>
        {/* On a phone the journey takes its own full-width row under the logo. */}
        <div className="order-last w-full lg:order-none lg:w-auto">
          <Journey />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-3 text-[14.5px] sm:gap-4">
          <ProgrammeSearch />
          <LibraryMenu />
          <AdminNavLink />
          <NotificationsBell />
          <ThemeToggle className="inline-flex size-8 items-center justify-center rounded border border-border text-muted-foreground transition hover:border-primary hover:text-foreground" />
          <AccountMenu />
        </div>
      </div>
      <DeletionBar />
      {showProjectBar && <ProjectBar wide={wide} />}
      <ShareBar />
    </header>
  );
}

function Journey() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const picks = useStoredPicks();
  const pick = useStoredPick();
  const s = useSession();
  const scenario = s.activeScenarioId;
  // Visitors have a shorter header, so the names fit sooner than they do for members.
  const guest = useAuth().status !== "signed-in";
  const steps = [
    {
      n: 1,
      label: "Map",
      to: "/app/map",
      on: pathname.startsWith("/app/map"),
      done: s.runs.some((r) => r.status === "done"),
    },
    {
      n: 2,
      label: "Scope",
      to: "/app/scope",
      on:
        pathname.startsWith("/app/scope") ||
        pathname.startsWith("/app/gotchas") ||
        pathname.startsWith("/app/select") ||
        pathname.startsWith("/app/deliverables") ||
        ["/app/requirements", "/app/access", "/app/config"].includes(pathname) ||
        pathname.startsWith("/app/design"),
      done: s.scope.status === "done",
    },
    {
      n: 3,
      label: "Plan",
      to: "/app/plan",
      on:
        pathname.startsWith("/app/plan") ||
        pathname.startsWith("/app/build") ||
        pathname.startsWith("/app/tests") ||
        ["/app/people", "/app/cutover", "/app/issues", "/app/business-case"].includes(pathname),
      done: s.plan.status === "done",
    },
    {
      n: 4,
      label: "Deliver",
      to: "/app/deliver",
      on: pathname === "/app/deliver" || pathname.startsWith("/app/deliver/"),
      done: false,
    },
    {
      n: 5,
      label: "Benefit",
      to: "/app/benefit",
      on: pathname.startsWith("/app/benefit"),
      done: false,
    },
  ] as const;
  const fromMaps = s.runs.length > 0;
  return (
    <nav aria-label="Main" className="flex items-center gap-1 lg:min-w-0">
      {steps.map((step, i) => (
        <span
          key={step.to}
          className={`flex items-center gap-1 ${i > 0 ? "flex-1 lg:flex-none" : ""} ${step.on ? "shrink-0" : ""}`}
        >
          {i > 0 && <span className="h-px min-w-[6px] flex-1 bg-border lg:w-[18px] lg:flex-none" />}
          <Link
            to={step.to}
            search={
              step.to === "/app/scope" && !fromMaps && pick
                ? { ...(scenario ? { scenario } : {}), pick }
                : scenario
                  ? { scenario }
                  : {}
            }
            aria-label={step.label}
            className={`flex items-center gap-[9px] rounded-full py-2 pl-[9px] text-[14.5px] font-medium transition ${
              step.on
                ? "pr-[14px]"
                : guest
                  ? "pr-[9px] min-[1360px]:pr-[14px]"
                  : "pr-[9px] min-[1700px]:pr-[14px]"
            } ${
              step.on
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <i
              className={`grid size-[22px] place-items-center rounded-full font-mono text-[11px] not-italic ${
                step.on ? "bg-primary text-primary-foreground" : "border border-current opacity-75"
              }`}
            >
              {step.done && !step.on ? "✓" : step.n}
            </i>
            {/* Phones show every step's number and only the current step's name. */}
            <span
              className={
                step.on ? "" : guest ? "hidden min-[1360px]:inline" : "hidden min-[1700px]:inline"
              }
            >
              {step.label}
            </span>
            {step.to === "/app/scope" && !fromMaps && picks.length > 0 && (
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
          className="rounded-[7px] border border-foreground px-3 py-[7px] text-[13px] font-semibold text-foreground transition hover:bg-muted disabled:opacity-60"
          noticeClassName="absolute right-0 top-full z-50 mt-1 w-64 rounded-lg border border-[#e8e8ed] bg-white p-2.5 text-xs text-destructive shadow-lg dark:border-border dark:bg-background"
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
          className="absolute right-0 z-50 mt-1 w-[min(16rem,calc(100vw-2.5rem))] max-sm:fixed max-sm:inset-x-3 max-sm:w-auto rounded-lg border border-[#e8e8ed] bg-white p-1.5 text-[#1d1d1f] shadow-lg dark:border-border dark:bg-background dark:text-foreground"
        >
          <div className="px-2.5 py-1.5">
            <p className="truncate text-sm font-semibold text-foreground">
              {auth.name ?? "Signed in"}
            </p>
            {auth.email && <p className="truncate text-xs text-muted-foreground">{auth.email}</p>}
            <SaveNote />
          </div>
          <Link
            to="/app/work"
            role="menuitem"
            className="block rounded px-2.5 py-1.5 text-sm text-foreground transition hover:bg-muted"
          >
            My work
          </Link>
          <Link
            to="/app/profile"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block rounded px-2.5 py-1.5 text-sm text-foreground transition hover:bg-muted"
          >
            Your profile and account
          </Link>
          <Link
            to="/"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block rounded px-2.5 py-1.5 text-sm text-foreground transition hover:bg-muted"
          >
            The ezrp.io website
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
      <Link to="/app/profile" className="font-semibold underline underline-offset-2">
        Restore it
      </Link>
    </div>
  );
}

/** Which project is loaded, on every page once there is work, with a way to its settings. */
function ProjectBar({ wide }: { wide: boolean }) {
  const s = useSession();
  const auth = useAuth();
  const user = auth.status === "signed-in";
  const status = useProjectSaveStatus();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const readOnly = useReadOnly();
  const role = useOpenProject()?.role;
  if (!hasWork(s)) return null;
  const title = projectTitle(s);
  const saved = readOnly
    ? ""
    : !user
      ? "Not saved: sign in to keep it"
      : { idle: "", saving: "Saving…", saved: "Saved", error: "Couldn't save, retrying" }[status];
  const rename = () => {
    const name = draft.trim();
    const before = s.project?.name?.trim() ?? "";
    setSession((cur) => {
      const { name: _old, ...rest } = cur.project ?? {};
      return { project: name ? { ...rest, name } : rest };
    });
    if (name !== before)
      logActivity("details-changed", "Project", "Changed the project details: project name");
    setEditing(false);
  };
  return (
    <div className="border-t border-primary/25 bg-[#eaf4ee]">
      <div
        className={`mx-auto flex flex-wrap items-center gap-x-2.5 gap-y-1 px-5 py-1.5 text-[13px] ${
          wide ? "max-w-none md:px-6" : "max-w-[1760px] md:px-12"
        }`}
      >
        <span className="size-2 shrink-0 rounded-full bg-primary" aria-hidden />
        <span className="hidden shrink-0 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-primary sm:inline">
          Active project
        </span>
        {editing ? (
          <form
            className="flex min-w-0 flex-1 items-center gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              rename();
            }}
          >
            <input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
              placeholder="Name this project"
              aria-label="Project name"
              maxLength={160}
              className="min-w-0 flex-1 rounded border border-primary/50 bg-white px-2 py-0.5 text-[13px] font-semibold outline-none focus:border-primary"
            />
            <button
              type="submit"
              className="shrink-0 rounded bg-primary px-2 py-0.5 text-[12px] font-medium text-primary-foreground"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="shrink-0 px-1 text-[12px] text-muted-foreground hover:text-foreground"
            >
              Cancel
            </button>
          </form>
        ) : (
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
            {user ? (
              <ProjectSwitcher userId={auth.userId} title={title} />
            ) : (
              <Link
                to="/app/project"
                className="min-w-0 truncate font-semibold hover:underline"
                title={`${title}: settings and sources`}
              >
                {title}
              </Link>
            )}
            {!readOnly && (
              <button
                type="button"
                onClick={() => {
                  setDraft(s.project?.name ?? title);
                  setEditing(true);
                }}
                className="shrink-0 rounded p-1 text-muted-foreground hover:bg-white hover:text-foreground"
                title="Rename this project"
                aria-label="Rename this project"
              >
                <Pencil className="size-3.5" />
              </button>
            )}
            <span className="hidden h-4 w-px shrink-0 bg-border sm:block" aria-hidden />
            {/* One scenario signal: chips + tools beside the project name, above exports. */}
            <ScenarioPicker className="min-w-0" />
          </div>
        )}
        {!editing && s.project?.phase && (
          <span className="hidden shrink-0 rounded bg-white px-1.5 text-[11px] text-muted-foreground sm:inline">
            {s.project.phase}
          </span>
        )}
        {!editing && s.project?.archived && (
          <span className="shrink-0 rounded bg-white px-1.5 text-[11px] text-muted-foreground">
            Archived
          </span>
        )}
        {!editing && (
          <>
            <span className="ml-auto hidden shrink-0 text-muted-foreground lg:inline">{saved}</span>
            {user && !pathname.startsWith("/app/sharing") && (
              <Link
                to="/app/sharing"
                className="shrink-0 underline underline-offset-2"
                title="Who can open this project, and what they have approved"
              >
                {role ? roleLabel[role] : "Share"}
              </Link>
            )}
            {!pathname.startsWith("/app/project") && (
              <Link
                to="/app/project"
                className="ml-auto hidden shrink-0 underline underline-offset-2 md:inline lg:ml-0"
              >
                Settings and sources
              </Link>
            )}
            {user && (
              <button
                type="button"
                onClick={() => {
                  startNewProject();
                  void navigate({ to: "/app" });
                }}
                className="ml-auto shrink-0 rounded border border-border bg-white px-2 py-0.5 text-[12px] font-medium hover:border-primary/60 md:ml-0"
              >
                New project
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** The project name, as a menu of the person's other projects to switch to. */
function ProjectSwitcher({ userId, title }: { userId: string; title: string }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [switching, setSwitching] = useState<string | null>(null);
  const { data: projects, isLoading } = useQuery({
    queryKey: projectsKey(userId),
    queryFn: listProjects,
    enabled: open,
    staleTime: 30_000,
  });
  const current = currentProjectId();
  const others = (projects ?? []).filter((p) => !p.meta.deletedAt && !p.meta.archived);
  const pick = async (id: string) => {
    if (id === current) return;
    setSwitching(id);
    try {
      flushProject();
      await openProject(id);
      void navigate({ to: openPath(getSession()) });
    } finally {
      setSwitching(null);
    }
  };
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        className="flex min-w-0 items-center gap-1 rounded px-1 font-semibold hover:bg-white"
        title="Switch project"
      >
        <span className="truncate">{title}</span>
        <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[min(26rem,calc(100vw-2rem))]">
        <DropdownMenuLabel className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          Switch project
        </DropdownMenuLabel>
        {isLoading && <div className="px-2 py-1.5 text-[13px] text-muted-foreground">Loading…</div>}
        {others.map((p) => (
          <DropdownMenuItem
            key={p.id}
            onSelect={(e) => {
              e.preventDefault();
              void pick(p.id).then(() => setOpen(false));
            }}
            className="flex items-start gap-2"
          >
            <span
              className={`mt-1.5 size-1.5 shrink-0 rounded-full ${p.id === current ? "bg-primary" : "bg-transparent"}`}
              aria-hidden
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">
                {p.meta.name?.trim() || p.name || "Untitled project"}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                {p.id === current
                  ? "Open now"
                  : switching === p.id
                    ? "Opening…"
                    : `Updated ${new Date(p.updatedAt).toLocaleDateString("en-AU", { day: "numeric", month: "short" })}${p.role ? ` · shared with you, ${roleLabel[p.role].toLowerCase()}` : ""}`}
              </span>
            </span>
          </DropdownMenuItem>
        ))}
        {!isLoading && others.length === 0 && (
          <div className="px-2 py-1.5 text-[13px] text-muted-foreground">
            No other projects yet.
          </div>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/app/project">Settings and sources</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/app/sharing">Sharing and approvals</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/app/work">All projects, archived and deleted</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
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
function LibraryMenu() {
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
          here ? "text-foreground" : "text-foreground/85 hover:text-foreground"
        }`}
      >
        Library
        <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-[min(20rem,calc(100vw-2.5rem))] max-sm:fixed max-sm:inset-x-3 max-sm:w-auto rounded-xl border border-border bg-white p-2 text-[oklch(0.19_0.03_165)] shadow-[0_18px_40px_-18px_rgba(8,18,44,.35)]"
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

const adminPages: { to: string; label: string }[] = [
  { to: "/admin", label: "Overview" },
  { to: "/admin/live", label: "Live log" },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/activity", label: "Activity" },
  { to: "/admin/usage", label: "Requests" },
  { to: "/admin/harvest", label: "Web harvest" },
  { to: "/admin/models", label: "Models" },
];

/** Top-level Admin menu: owners/admins only; never under Library. */
function AdminNavLink() {
  const admin = useIsAdmin();
  const { open, setOpen, ref, pathname } = useDismissableMenu();
  if (!admin) return null;
  const here = pathname.startsWith("/admin");
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`flex items-center gap-1.5 py-1.5 text-[14.5px] font-medium transition ${
          here ? "text-foreground" : "text-foreground/85 hover:text-foreground"
        }`}
      >
        Admin
        <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-[min(14rem,calc(100vw-2.5rem))] max-sm:fixed max-sm:inset-x-3 max-sm:w-auto rounded-xl border border-border bg-white p-1.5 text-[oklch(0.19_0.03_165)] shadow-[0_18px_40px_-18px_rgba(8,18,44,.35)]"
        >
          {adminPages.map((item) => {
            const active =
              item.to === "/admin"
                ? pathname === "/admin" || pathname === "/admin/"
                : pathname === item.to || pathname.startsWith(`${item.to}/`);
            return (
              <Link
                key={item.to}
                to={item.to}
                role="menuitem"
                className={`block rounded-lg px-3 py-2 text-[14px] font-medium transition hover:bg-muted ${
                  active ? "bg-muted" : ""
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
