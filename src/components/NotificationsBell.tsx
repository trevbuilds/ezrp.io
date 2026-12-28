import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useAuth } from "@/lib/auth";
import {
  notificationsKey,
  notificationsUnreadKey,
  type NotificationRow,
} from "@/lib/notifications";
import {
  listNotifications,
  markNotificationsRead,
  unreadNotificationCount,
} from "@/lib/notifications.functions";

/**
 * Header inbox: unread count on the bell, list with mark-read.
 * Admins see their personal items plus admin-scoped attention items.
 */
export function NotificationsBell({ dark = false }: { dark?: boolean }) {
  const auth = useAuth();
  const signedIn = auth.status === "signed-in";
  const userId = signedIn ? auth.userId : "";
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const unreadQ = useQuery({
    queryKey: notificationsUnreadKey(userId),
    queryFn: () => unreadNotificationCount(),
    enabled: signedIn,
    refetchInterval: 60_000,
    staleTime: 20_000,
  });

  const listQ = useQuery({
    queryKey: notificationsKey(userId),
    queryFn: () => listNotifications({ data: { limit: 40 } }),
    enabled: signedIn && open,
    staleTime: 15_000,
  });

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

  if (!signedIn) return null;

  const unread = unreadQ.data?.count ?? 0;
  const rows = listQ.data?.rows ?? [];

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: notificationsUnreadKey(userId) });
    void queryClient.invalidateQueries({ queryKey: notificationsKey(userId) });
  };

  const markOne = async (id: string) => {
    await markNotificationsRead({ data: { ids: [id] } });
    invalidate();
  };

  const markAll = async () => {
    await markNotificationsRead({ data: { all: true } });
    invalidate();
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        className={`relative inline-flex size-8 items-center justify-center rounded-full transition ${
          dark
            ? "text-[#f2f6f3]/85 hover:bg-white/10 hover:text-[#f2f6f3]"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        }`}
      >
        <Bell className="size-4" aria-hidden />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 inline-flex min-w-[1.1rem] items-center justify-center rounded-full bg-primary px-1 font-mono text-[10px] font-semibold leading-[1.1rem] text-primary-foreground">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2.5rem))] max-sm:fixed max-sm:inset-x-3 max-sm:w-auto overflow-hidden rounded-xl border border-border bg-white text-[oklch(0.19_0.03_165)] shadow-[0_18px_40px_-18px_rgba(8,18,44,.35)]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
            <p className="text-[13px] font-semibold">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => void markAll()}
                className="text-[12px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-[min(24rem,70vh)] overflow-y-auto">
            {listQ.isLoading && (
              <p className="px-3 py-4 text-[13px] text-muted-foreground">Loading…</p>
            )}
            {!listQ.isLoading && rows.length === 0 && (
              <p className="px-3 py-4 text-[13px] text-muted-foreground">
                Nothing waiting. When a map, draft or request is ready, it shows up here.
              </p>
            )}
            {rows.map((row) => (
              <NotificationItem
                key={row.id}
                row={row}
                onOpen={() => {
                  if (!row.read_at) void markOne(row.id);
                  setOpen(false);
                }}
                onMark={() => void markOne(row.id)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function NotificationItem({
  row,
  onOpen,
  onMark,
}: {
  row: NotificationRow;
  onOpen: () => void;
  onMark: () => void;
}) {
  const unread = !row.read_at;
  const when = formatWhen(row.created_at);
  const admin = row.audience === "admin";
  const inner = (
    <>
      <span className="flex items-start gap-2">
        {unread ? (
          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
        ) : (
          <span className="mt-1.5 size-1.5 shrink-0" aria-hidden />
        )}
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <b
              className={`text-[13.5px] font-semibold ${unread ? "" : "font-medium text-foreground/85"}`}
            >
              {row.title}
            </b>
            {admin && (
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Admin
              </span>
            )}
          </span>
          {row.body ? (
            <span className="mt-0.5 block text-[12.5px] text-muted-foreground line-clamp-2">
              {row.body}
            </span>
          ) : null}
          <span className="mt-1 block text-[11px] text-muted-foreground">{when}</span>
        </span>
      </span>
    </>
  );

  return (
    <div
      className={`border-b border-border/70 px-3 py-2.5 last:border-b-0 ${
        unread ? "bg-[#ffffff]" : ""
      }`}
    >
      {row.href ? (
        <a
          href={row.href}
          role="menuitem"
          onClick={onOpen}
          className="block rounded-lg transition hover:bg-muted/60"
        >
          {inner}
        </a>
      ) : (
        <button type="button" role="menuitem" onClick={onOpen} className="block w-full text-left">
          {inner}
        </button>
      )}
      {unread && (
        <button
          type="button"
          onClick={onMark}
          className="ml-3.5 mt-1 text-[11px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
        >
          Mark read
        </button>
      )}
    </div>
  );
}

function formatWhen(iso: string): string {
  try {
    const d = new Date(iso);
    const now = Date.now();
    const diff = now - d.getTime();
    if (diff < 60_000) return "Just now";
    if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} min ago`;
    if (diff < 86_400_000)
      return d.toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" });
    return d.toLocaleDateString("en-AU", { day: "numeric", month: "short" });
  } catch {
    return iso;
  }
}
