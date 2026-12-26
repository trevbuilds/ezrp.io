import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { FUNNEL_STEPS, isLiveHost } from "@/lib/funnel";

/**
 * Takes one step of the visitor funnel (src/lib/funnel.ts) and keeps it in
 * usage_events under subject "f:<random browser id>", cost 0, which no
 * allowance or spend query matches.
 *
 * Anyone can post here, so it takes only known step names and a short tidy
 * word, from this site, at a limited rate. The address a request came from is
 * used in memory for that limit and never written down.
 */

const MAX_BYTES = 600;
const PER_BROWSER_HOUR = 60;
const PER_ADDRESS_MINUTE = 60;

const Body = z.object({
  id: z.string().uuid(),
  step: z.enum(FUNNEL_STEPS),
  detail: z
    .string()
    .max(81)
    .regex(/^[a-z0-9._/-]*$/)
    .optional(),
});

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|curl|wget|python|node-fetch/i;

const recent = new Map<string, { since: number; n: number }>();
function tooMany(address: string): boolean {
  const now = Date.now();
  if (recent.size > 5000) recent.clear();
  const seen = recent.get(address);
  if (!seen || now - seen.since > 60_000) {
    recent.set(address, { since: now, n: 1 });
    return false;
  }
  return ++seen.n > PER_ADDRESS_MINUTE;
}

const reply = (status: number) => new Response(null, { status });

function fromThisSite(request: Request): boolean {
  try {
    return isLiveHost(new URL(request.headers.get("origin") ?? "").hostname);
  } catch {
    return false;
  }
}

export async function takeEvent(request: Request): Promise<Response> {
  if (!fromThisSite(request)) return reply(403);
  if (BOT.test(request.headers.get("user-agent") ?? "")) return reply(204);
  const address =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  if (tooMany(address)) return reply(429);
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return reply(413);
  let parsed: z.infer<typeof Body>;
  try {
    parsed = Body.parse(JSON.parse(raw));
  } catch {
    return reply(400);
  }
  const { id, step, detail } = parsed;
  const subject = `f:${id}`;
  const meta: Record<string, string> = detail ? { detail } : {};
  try {
    if (step === "signin") {
      const { userFrom } = await import("@/lib/allowance.server");
      const userId = await userFrom(request);
      if (!userId) return reply(401);
      meta["user_id"] = userId;
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { count, error: countError } = await supabaseAdmin
      .from("usage_events" as never)
      .select("id", { count: "exact", head: true })
      .eq("subject", subject)
      .gte("at", new Date(Date.now() - 3600_000).toISOString());
    if (countError) throw countError;
    if ((count ?? 0) >= PER_BROWSER_HOUR) return reply(429);
    const { error } = await supabaseAdmin
      .from("usage_events" as never)
      .insert({ subject, kind: `ev:${step}`, cost: 0, meta } as never);
    if (error) throw error;
    return reply(204);
  } catch (error) {
    console.error("visitor step not kept", error);
    return reply(503);
  }
}

export const Route = createFileRoute("/api/event")({
  server: { handlers: { POST: ({ request }) => takeEvent(request) } },
});
