import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ChevronDown, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { LogoMark } from "@/components/Logo";
import { SignInButton } from "@/components/SignInButton";
import { tint } from "@/content/jobs";
import { useAuth } from "@/lib/auth";
import { useSession } from "@/lib/import/session";
import { openPath } from "@/lib/portfolio-stage";
import { hasWork } from "@/lib/saved-projects";

import { rememberSignIn, takeSignIn } from "./after-sign-in";
import { MENUS, type NavItem, type NavMenu } from "./nav";
import { Arrow, GO } from "./parts";

export const LIBRARY = [
  { to: "/framework", label: "The method", note: "Five gates and the documents behind them" },
  { to: "/guides", label: "All guides", note: "How each process runs, step by step" },
  { to: "/locales", label: "Australia, state by state", note: "Payroll tax, leave, super, awards" },
  { to: "/explore", label: "Map the change", note: "Finance, people and projects on one page" },
  { to: "/start", label: "Start from your industry", note: "A first scope from a few answers" },
] as const;

const LINK = "rounded-[8px] px-3 py-2 text-[15px] transition-colors hover:text-foreground";
const HEAD = "px-3 pb-2 text-[13.5px] text-muted-foreground";

/** One line of a menu: with an icon tile in the first column, plain in the rest. */
function Item({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      {...(item.hash ? { hash: item.hash } : {})}
      className={`flex items-center gap-3 rounded-[10px] px-3 transition-colors hover:bg-muted ${Icon ? "py-2.5" : "py-2"}`}
    >
      {Icon && item.job && (
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-[10px]"
          style={tint(item.job)}
        >
          <Icon className="size-5" strokeWidth={1.75} />
        </span>
      )}
      <span className="min-w-0">
        <span className="block text-[15px] font-medium leading-[1.3]">{item.label}</span>
        {item.note && (
          <span className="block text-[13.5px] leading-[1.35] text-muted-foreground">
            {item.note}
          </span>
        )}
      </span>
    </Link>
  );
}

/** The wide panel a menu opens: columns, a card into the product, one line along the foot. */
function Panel({ menu }: { menu: NavMenu }) {
  return (
    <div className="absolute inset-x-2 top-full mt-1.5 hidden overflow-hidden rounded-[18px] bg-[var(--panel)] shadow-[0_32px_64px_-28px_rgba(0,0,0,.35),0_1px_12px_rgba(0,0,0,.06)] md:inset-x-3 lg:block">
      <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.15fr)] gap-x-4 p-5 pb-4">
        {menu.columns.map((c) => (
          <div key={c.title} className="pt-2">
            <p className={HEAD}>{c.title}</p>
            {c.items.map((i) => (
              <Item key={i.label} item={i} />
            ))}
          </div>
        ))}
        <Link
          to={menu.card.to}
          {...(menu.card.hash ? { hash: menu.card.hash } : {})}
          className="sheen group/go flex min-h-[250px] flex-col rounded-[14px] p-5"
          style={tint(menu.card.job)}
        >
          <span className="text-[21px] font-semibold leading-[1.15] tracking-[-0.02em]">
            {menu.card.title}
          </span>
          <span className="mt-2 text-[14.5px] leading-[1.45] opacity-85">{menu.card.note}</span>
          <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-[15px] font-semibold">
            {menu.card.go}
            <Arrow />
          </span>
        </Link>
      </div>
      <Link
        to={menu.foot.to}
        className={`${GO} flex w-full justify-between border-t border-border px-8 py-4 transition-colors hover:bg-muted`}
      >
        {menu.foot.label}
        <Arrow />
      </Link>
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
  const [open, setOpen] = useState<string | null>(null);
  const root = useRef<HTMLElement>(null);
  const member = auth.status === "signed-in";
  const session = useSession();
  const working = hasWork(session);
  const shown = MENUS.find((m) => m.id === open);

  useEffect(() => {
    setMenu(false);
    setOpen(null);
  }, [pathname]);

  useEffect(() => {
    if (member && takeSignIn()) void navigate({ to: "/app" });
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
      to="/app"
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
    <header
      ref={root}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(null)}
      className="sticky top-0 z-40 px-2 pt-2 print:hidden md:px-3"
    >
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
          {MENUS.map((m) => {
            const on = m.under.some((u) => pathname.startsWith(u));
            return (
              <button
                key={m.id}
                type="button"
                aria-expanded={open === m.id}
                // A mouse has already opened it by arriving; only the keyboard closes it again.
                onClick={(e) => setOpen((v) => (v === m.id && e.detail === 0 ? null : m.id))}
                onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(m.id)}
                className={`${LINK} ${tone(on || open === m.id)} flex items-center gap-1.5`}
              >
                {m.label}
                <ChevronDown
                  className={`size-3.5 transition-transform ${open === m.id ? "rotate-180" : ""}`}
                />
              </button>
            );
          })}
          <Link to="/pricing" className={`${LINK} ${tone(pathname.startsWith("/pricing"))}`}>
            Pricing
          </Link>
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

      {shown && <Panel menu={shown} />}

      {menu && (
        <nav
          aria-label="Website"
          className="absolute inset-x-0 top-full mx-2 mt-1 max-h-[calc(100dvh-76px)] overflow-y-auto rounded-[14px] border border-border bg-[var(--panel)] px-5 md:mx-3 pb-6 pt-2 shadow-[0_24px_48px_-24px_rgba(15,45,34,.35)] lg:hidden"
        >
          {MENUS.map((m) => (
            <details key={m.id} className="group border-b border-border">
              <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-[18px] font-medium [&::-webkit-details-marker]:hidden">
                {m.label}
                <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <div className="grid gap-x-6 gap-y-5 pb-5 sm:grid-cols-3">
                {m.columns.map((c) => (
                  <div key={c.title}>
                    <p className="pb-1 text-[13.5px] text-muted-foreground">{c.title}</p>
                    {c.items.map((i) => (
                      <Link
                        key={i.label}
                        to={i.to}
                        {...(i.hash ? { hash: i.hash } : {})}
                        className="flex items-center gap-3 py-2 text-[16px]"
                      >
                        {i.icon && i.job && (
                          <span
                            aria-hidden
                            className="grid size-8 shrink-0 place-items-center rounded-[8px]"
                            style={tint(i.job)}
                          >
                            <i.icon className="size-4" strokeWidth={1.75} />
                          </span>
                        )}
                        {i.label}
                      </Link>
                    ))}
                  </div>
                ))}
              </div>
            </details>
          ))}
          <Link to="/pricing" className="block border-b border-border py-4 text-[18px] font-medium">
            Pricing
          </Link>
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
