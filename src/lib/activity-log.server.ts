import { supabaseAdmin } from "@/integrations/supabase/client.server";

/**
 * Lightweight system activity log for the admin Live log. Rows go in
 * usage_events with subject "log:sys" and kind "log:<type>", cost 0, so no
 * existing spend, credit or per-user query ever picks them up (they filter on
 * "$:", "u:" and "v:" subjects). Never throws; logging must not break work.
 */
export const LOG_SUBJECT = "log:sys";

export async function logEvent(
  type: string,
  message: string,
  meta: Record<string, unknown> = {},
): Promise<void> {
  try {
    const { error } = await supabaseAdmin
      .from("usage_events" as never)
      .insert({
        subject: LOG_SUBJECT,
        kind: `log:${type}`,
        cost: 0,
        meta: { message: message.slice(0, 300), ...meta },
      } as never);
    if (error) console.error("activity log insert failed", error.message);
  } catch (err) {
    console.error("activity log insert failed", err);
  }
}
