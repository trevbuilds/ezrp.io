/**
 * Persist notifications via the service role. Call from server functions only.
 * User-scoped rows go to one person; admin-scoped rows are visible to every
 * allowlisted admin through the list/mark-read server fns.
 */

import type {
  NotificationAudience,
  NotificationKind,
  NotificationMeta,
} from "./notifications";

export type EmitNotificationInput = {
  audience: NotificationAudience;
  /** Required when audience is "user". Ignored for admin broadcasts. */
  userId?: string | null;
  kind: NotificationKind | string;
  title: string;
  body?: string;
  href?: string | null;
  meta?: NotificationMeta;
};

const table = "notifications" as never;

export async function emitNotification(input: EmitNotificationInput): Promise<void> {
  const audience = input.audience;
  const userId = audience === "user" ? input.userId : (input.userId ?? null);
  if (audience === "user" && !userId) {
    console.error("emitNotification: user audience needs userId", input.kind);
    return;
  }
  const title = input.title.trim().slice(0, 200);
  if (!title) return;

  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from(table).insert({
      user_id: userId ?? null,
      audience,
      kind: String(input.kind).trim().slice(0, 64) || "attention",
      title,
      body: (input.body ?? "").trim().slice(0, 2000),
      href: input.href?.trim().slice(0, 500) || null,
      meta: input.meta ?? {},
    } as never);
    if (error) console.error("emitNotification failed", input.kind, error.message);
  } catch (err) {
    console.error("emitNotification threw", input.kind, err);
  }
}

export async function notifyUser(
  userId: string,
  kind: NotificationKind | string,
  title: string,
  opts?: { body?: string; href?: string | null; meta?: NotificationMeta },
): Promise<void> {
  await emitNotification({
    audience: "user",
    userId,
    kind,
    title,
    ...(opts?.body != null ? { body: opts.body } : {}),
    ...(opts?.href !== undefined ? { href: opts.href } : {}),
    ...(opts?.meta ? { meta: opts.meta } : {}),
  });
}

export async function notifyAdmins(
  kind: NotificationKind | string,
  title: string,
  opts?: { body?: string; href?: string | null; meta?: NotificationMeta },
): Promise<void> {
  await emitNotification({
    audience: "admin",
    kind,
    title,
    ...(opts?.body != null ? { body: opts.body } : {}),
    href: opts?.href ?? "/admin",
    ...(opts?.meta ? { meta: opts.meta } : {}),
  });
}
