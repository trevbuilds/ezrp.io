import { createFileRoute } from "@tanstack/react-router";

/**
 * The daily purge. Deleting in the app is soft: projects and accounts are
 * hidden and can be restored for RETENTION_DAYS (src/lib/account.ts). This
 * removes them for good once that period has passed, so what the profile page
 * promises is true. Run by the scheduler with the cron secret; nothing else
 * can call it.
 */

const RETENTION_DAYS = 30;
/** How long the record of steps taken by a browser is kept. The privacy page says 13 months. */
const FUNNEL_DAYS = 396;

export const Route = createFileRoute("/api/purge")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { authenticateCronRequest } = await import("@/integrations/supabase/cron-auth");
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
        const db = supabaseAdmin as unknown as {
          from: (t: string) => any; // eslint-disable-line @typescript-eslint/no-explicit-any
          auth: typeof supabaseAdmin.auth;
        };

        // Visitor steps (src/lib/funnel.ts) older than FUNNEL_DAYS.
        const { error: funnelErr } = await db
          .from("usage_events")
          .delete()
          .like("subject", "f:%")
          .lt("at", new Date(Date.now() - FUNNEL_DAYS * 24 * 60 * 60 * 1000).toISOString());
        if (funnelErr) console.error("purge visitor steps", funnelErr);

        // Projects deleted more than RETENTION_DAYS ago.
        const { data: gone, error: projErr } = await db
          .from("saved_projects")
          .delete()
          .lt("data->project->>deletedAt", cutoff)
          .select("id");
        if (projErr) console.error("purge projects", projErr);

        // Accounts whose deletion was asked for more than RETENTION_DAYS ago.
        const purged: string[] = [];
        for (let page = 1; page < 50; page++) {
          const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
          if (error) {
            console.error("purge list users", error);
            break;
          }
          for (const user of data.users) {
            const asked = user.user_metadata?.["ezrp_deletion_requested_at"];
            if (typeof asked !== "string" || asked > cutoff) continue;
            for (const t of ["saved_projects", "saved_scopes", "credit_ledger", "credit_balances"])
              await db.from(t).delete().eq("user_id", user.id);
            await db.from("usage_events").delete().eq("subject", `u:${user.id}`);
            await db.from("usage_events").delete().eq("subject", `$:u:${user.id}`);
            // The steps of every browser this account signed in on.
            const { data: seen } = await db
              .from("usage_events")
              .select("subject")
              .eq("kind", "ev:signin")
              .eq("meta->>user_id", user.id);
            const browsers = [
              ...new Set(((seen ?? []) as { subject: string }[]).map((r) => r.subject)),
            ];
            if (browsers.length) await db.from("usage_events").delete().in("subject", browsers);
            await db.from("profiles").delete().eq("id", user.id);
            const { error: delErr } = await db.auth.admin.deleteUser(user.id);
            if (delErr) console.error("purge user", user.id, delErr);
            else purged.push(user.id);
          }
          if (data.users.length < 200) break;
        }
        return Response.json({
          projects: (gone as unknown[] | null)?.length ?? 0,
          accounts: purged.length,
        });
      },
    },
  },
});
