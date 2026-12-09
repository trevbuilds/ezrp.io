import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import {
  isSelfReadyKind,
  type NotificationRow,
  type SelfReadyKind,
} from "./notifications";

const table = "notifications" as never;

async function isAdmin(claims: Record<string, unknown>): Promise<boolean> {
  const { isAdminEmail } = await import("./admin.server");
  return isAdminEmail(claims["email"]);
}

function asRows(data: unknown): NotificationRow[] {
  return ((data ?? []) as NotificationRow[]).map((r) => ({
    ...r,
    meta: (r.meta && typeof r.meta === "object" ? r.meta : {}) as NotificationRow["meta"],
    body: r.body ?? "",
    href: r.href ?? null,
    read_at: r.read_at ?? null,
    user_id: r.user_id ?? null,
  }));
}

/**
 * Inbox for the signed-in person. Admins also receive admin-scoped items
 * (harvest review, usage requests waiting, and other attention items).
 */
export const listNotifications = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        limit: z.number().int().min(1).max(100).optional(),
        unreadOnly: z.boolean().optional(),
      })
      .optional()
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId as string;
    const admin = await isAdmin(context.claims as Record<string, unknown>);
    const limit = data?.limit ?? 40;
    const unreadOnly = data?.unreadOnly ?? false;

    let userQ = supabaseAdmin
      .from(table)
      .select("*")
      .eq("audience", "user")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (unreadOnly) userQ = userQ.is("read_at", null);

    const adminQ = admin
      ? (() => {
          let q = supabaseAdmin
            .from(table)
            .select("*")
            .eq("audience", "admin")
            .order("created_at", { ascending: false })
            .limit(limit);
          if (unreadOnly) q = q.is("read_at", null);
          return q;
        })()
      : null;

    const [userRes, adminRes] = await Promise.all([userQ, adminQ]);
    if (userRes.error) throw new Error("Couldn't load notifications.");
    if (adminRes?.error) throw new Error("Couldn't load admin notifications.");

    const merged = [...asRows(userRes.data), ...asRows(adminRes?.data)].sort((a, b) =>
      a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0,
    );
    return { rows: merged.slice(0, limit), admin };
  });

export const unreadNotificationCount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId as string;
    const admin = await isAdmin(context.claims as Record<string, unknown>);

    const [{ count: userCount, error: userErr }, adminCount] = await Promise.all([
      supabaseAdmin
        .from(table)
        .select("id", { count: "exact", head: true })
        .eq("audience", "user")
        .eq("user_id", userId)
        .is("read_at", null),
      admin
        ? supabaseAdmin
            .from(table)
            .select("id", { count: "exact", head: true })
            .eq("audience", "admin")
            .is("read_at", null)
        : Promise.resolve({ count: 0, error: null }),
    ]);
    if (userErr || adminCount.error) throw new Error("Couldn't count notifications.");
    return { count: (userCount ?? 0) + (adminCount.count ?? 0) };
  });

export const markNotificationsRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        ids: z.array(z.string().uuid()).min(1).max(100).optional(),
        all: z.boolean().optional(),
      })
      .refine((v) => v.all || (v.ids && v.ids.length > 0), {
        message: "Pick notifications to mark read.",
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId as string;
    const admin = await isAdmin(context.claims as Record<string, unknown>);
    const now = new Date().toISOString();

    if (data.all) {
      const userUpd = supabaseAdmin
        .from(table)
        .update({ read_at: now } as never)
        .eq("audience", "user")
        .eq("user_id", userId)
        .is("read_at", null);
      const adminUpd = admin
        ? supabaseAdmin
            .from(table)
            .update({ read_at: now } as never)
            .eq("audience", "admin")
            .is("read_at", null)
        : null;
      const [u, a] = await Promise.all([userUpd, adminUpd]);
      if (u.error || a?.error) throw new Error("Couldn't mark those as read.");
      return { ok: true };
    }

    const ids = data.ids ?? [];
    // Only touch rows this person may see: own user rows, or admin rows if admin.
    const { data: owned, error: ownErr } = await supabaseAdmin
      .from(table)
      .select("id, audience, user_id")
      .in("id", ids);
    if (ownErr) throw new Error("Couldn't mark those as read.");
    const allowed = ((owned ?? []) as { id: string; audience: string; user_id: string | null }[])
      .filter((r) =>
        r.audience === "user"
          ? r.user_id === userId
          : r.audience === "admin" && admin,
      )
      .map((r) => r.id);
    if (!allowed.length) return { ok: true };

    const { error } = await supabaseAdmin
      .from(table)
      .update({ read_at: now } as never)
      .in("id", allowed)
      .is("read_at", null);
    if (error) throw new Error("Couldn't mark those as read.");
    return { ok: true };
  });

/**
 * Browser-side work that finished (import outline, maps, draft regen).
 * Only writes to the caller's own user inbox for the allowed ready kinds.
 */
export const reportWorkReady = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        kind: z.string().refine(isSelfReadyKind, "Unknown ready kind."),
        title: z.string().trim().min(1).max(200),
        body: z.string().trim().max(2000).optional(),
        href: z.string().trim().min(1).max(500).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { notifyUser } = await import("./notifications.server");
    const href =
      data.href ??
      (data.kind === "import_ready" || data.kind === "map_ready"
        ? "/map"
        : data.kind === "draft_ready"
          ? "/scope"
          : undefined);
    await notifyUser(context.userId as string, data.kind as SelfReadyKind, data.title, {
      ...(data.body != null ? { body: data.body } : {}),
      ...(href ? { href } : {}),
    });
    return { ok: true };
  });
