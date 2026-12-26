/**
 * In-app notification kinds and shared shapes.
 * Persist in `public.notifications`; emit from server helpers / server fns.
 */

export type NotificationAudience = "user" | "admin";

/** Stable kind strings stored on each row. */
export type NotificationKind =
  | "import_ready"
  | "map_ready"
  | "draft_ready"
  | "usage_request_pending"
  | "usage_request_approved"
  | "usage_request_declined"
  | "credits_granted"
  | "harvest_pending"
  | "attention";

/** JSON-safe bag for server-fn round-trips. */
export type NotificationMeta = {
  [key: string]: string | number | boolean | null | NotificationMeta | NotificationMeta[];
};

export type NotificationRow = {
  id: string;
  user_id: string | null;
  audience: NotificationAudience;
  kind: NotificationKind | string;
  title: string;
  body: string;
  href: string | null;
  meta: NotificationMeta;
  read_at: string | null;
  created_at: string;
};

/** Client-reported "work is ready" kinds (signed-in person only, own inbox). */
export const SELF_READY_KINDS = ["import_ready", "map_ready", "draft_ready"] as const;
export type SelfReadyKind = (typeof SELF_READY_KINDS)[number];

export function isSelfReadyKind(kind: string): kind is SelfReadyKind {
  return (SELF_READY_KINDS as readonly string[]).includes(kind);
}

export const notificationsKey = (userId: string) => ["notifications", userId] as const;
export const notificationsUnreadKey = (userId: string) =>
  ["notifications-unread", userId] as const;
