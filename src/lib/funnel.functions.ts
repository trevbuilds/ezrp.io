import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { funnelReport, type FunnelEvent } from "@/lib/funnel-report";

const PAGE = 1000;
const MOST = 50_000;

/** Owner only: how far visitors get, over the last `days`. */
export const getFunnel = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ days: z.number().int().min(1).max(396) }).parse(d))
  .handler(async ({ data, context }) => {
    const { requireAdmin } = await import("./admin.server");
    requireAdmin(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const since = new Date(Date.now() - data.days * 24 * 3600_000).toISOString();

    const events: FunnelEvent[] = [];
    let complete = false;
    while (events.length < MOST) {
      const { data: rows, error } = await supabaseAdmin
        .from("usage_events" as never)
        .select("subject, kind, at, meta")
        .like("subject", "f:%")
        .gte("at", since)
        .order("id", { ascending: true })
        .range(events.length, events.length + PAGE - 1);
      if (error) throw new Error("Couldn't load the funnel.");
      const page = (rows ?? []) as unknown as FunnelEvent[];
      events.push(...page);
      if (page.length < PAGE) {
        complete = true;
        break;
      }
    }
    const { data: owners } = await supabaseAdmin
      .from("credit_balances" as never)
      .select("user_id")
      .eq("plan", "owner");
    const leaveOut = new Set(((owners ?? []) as { user_id: string }[]).map((o) => o.user_id));
    leaveOut.add(context.userId as string);
    return { ...funnelReport(events, leaveOut), complete };
  });
