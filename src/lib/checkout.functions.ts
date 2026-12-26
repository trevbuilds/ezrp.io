import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { packById } from "@/lib/credit-packs";

/**
 * Starts a Stripe Checkout for a credit pack and returns the page to send the
 * person to. Card details only ever go to Stripe. Credits are added by the
 * webhook (/api/stripe-webhook) once Stripe says the payment went through,
 * never from the return page, which anyone could open.
 */
export const startCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ pack: z.string().max(40) }).parse(d))
  .handler(async ({ data, context }) => {
    const secret = process.env["STRIPE_SECRET_KEY"];
    if (!secret)
      throw new Error("Buying credits isn't switched on yet. Request more usage instead.");
    const pack = packById(data.pack);
    if (!pack) throw new Error("That pack doesn't exist.");

    const userId = context.userId as string;
    const email = (context.claims as Record<string, unknown>)["email"];
    const origin = new URL(getRequest().url).origin;

    const form = new URLSearchParams({
      mode: "payment",
      success_url: `${origin}/credits?paid={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/credits`,
      client_reference_id: userId,
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": "aud",
      "line_items[0][price_data][unit_amount]": String(pack.amount),
      "line_items[0][price_data][product_data][name]": `Easy Resource Planning: ${pack.name}, about ${pack.processes} processes (${pack.credits} credits)`,
      "line_items[0][price_data][product_data][description]": pack.blurb,
      "metadata[user_id]": userId,
      "metadata[pack]": pack.id,
      "metadata[credits]": String(pack.credits),
      "payment_intent_data[metadata][user_id]": userId,
      "payment_intent_data[metadata][pack]": pack.id,
      // No payment_method_types: Checkout shows every method switched on in
      // the Stripe Dashboard that suits the buyer (cards, Apple Pay, Google
      // Pay, Link, Afterpay, PayTo...), so adding one needs no code change.
      // A business buyer gets a proper tax invoice and can add their ABN.
      "invoice_creation[enabled]": "true",
      "invoice_creation[invoice_data][description]": `${pack.credits} credits for Easy Resource Planning`,
      "tax_id_collection[enabled]": "true",
      billing_address_collection: "auto",
      allow_promotion_codes: "true",
    });
    if (typeof email === "string" && email) form.set("customer_email", email);

    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form,
    });
    const body = (await res.json().catch(() => null)) as {
      url?: string;
      error?: { message?: string };
    } | null;
    if (!res.ok || !body?.url) {
      console.error("stripe checkout failed", res.status, body?.error?.message);
      throw new Error("Checkout didn't open just now. Try again in a minute.");
    }
    return { url: body.url };
  });
