import { createFileRoute } from "@tanstack/react-router";

/**
 * Stripe tells us here when a credit pack is paid for. The signature is
 * checked against STRIPE_WEBHOOK_SECRET before anything else, so nobody can
 * add credits by posting to this address. Each Checkout session is recorded
 * once in stripe_payments, so a repeated delivery can't add credits twice.
 *
 * Events: checkout.session.completed and checkout.session.async_payment_succeeded.
 */

const TOLERANCE_SECONDS = 300;

async function hmacHex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function verified(raw: string, header: string | null, secret: string): Promise<boolean> {
  if (!header) return false;
  let t = "";
  const v1: string[] = [];
  for (const part of header.split(",")) {
    const [k, v] = part.split("=", 2);
    if (k === "t") t = v ?? "";
    if (k === "v1" && v) v1.push(v);
  }
  const ts = Number(t);
  if (!Number.isFinite(ts) || !v1.length) return false;
  if (Math.abs(Date.now() / 1000 - ts) > TOLERANCE_SECONDS) return false;
  const expected = await hmacHex(secret, `${t}.${raw}`);
  return v1.some((s) => sameText(s, expected));
}

type CheckoutSession = {
  id: string;
  payment_status?: string;
  amount_total?: number | null;
  currency?: string | null;
  client_reference_id?: string | null;
  metadata?: Record<string, string> | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/api/stripe-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["STRIPE_WEBHOOK_SECRET"];
        if (!secret) return new Response("not configured", { status: 503 });
        const raw = await request.text();
        if (!(await verified(raw, request.headers.get("stripe-signature"), secret))) {
          return new Response("bad signature", { status: 400 });
        }

        const event = JSON.parse(raw) as { type?: string; data?: { object?: CheckoutSession } };
        const handled =
          event.type === "checkout.session.completed" ||
          event.type === "checkout.session.async_payment_succeeded";
        const session = event.data?.object;
        if (!handled || !session || session.payment_status !== "paid") {
          return Response.json({ received: true });
        }

        const { packById } = await import("@/lib/credit-packs");
        const userId = session.metadata?.["user_id"] ?? session.client_reference_id ?? "";
        const pack = packById(session.metadata?.["pack"] ?? "");
        if (!UUID.test(userId) || !pack) {
          console.error("stripe webhook: session without a user or pack", session.id);
          return Response.json({ received: true });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: inserted, error } = await supabaseAdmin
          .from("stripe_payments" as never)
          .upsert(
            {
              session_id: session.id,
              user_id: userId,
              pack: pack.id,
              credits: pack.credits,
              amount: session.amount_total ?? pack.amount,
              currency: session.currency ?? "aud",
            } as never,
            { onConflict: "session_id", ignoreDuplicates: true },
          )
          .select("session_id");
        if (error) {
          console.error("stripe webhook: couldn't record payment", error.message);
          return new Response("retry", { status: 500 });
        }
        // Already recorded: this is a repeat delivery, and the credits are in.
        if (!(inserted as unknown[] | null)?.length) return Response.json({ received: true });

        const { error: grantError } = await supabaseAdmin.rpc(
          "grant_credits" as never,
          { p_user: userId, p_credits: pack.credits } as never,
        );
        if (grantError) {
          // Undo the marker so Stripe's retry can try the grant again.
          await supabaseAdmin
            .from("stripe_payments" as never)
            .delete()
            .eq("session_id", session.id);
          console.error("stripe webhook: grant failed", grantError.message);
          return new Response("retry", { status: 500 });
        }
        return Response.json({ received: true });
      },
    },
  },
});
