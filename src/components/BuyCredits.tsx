import { useState } from "react";

import { CREDITS_PER_PROCESS, PACKS, formatAud, type PackId } from "@/lib/credit-packs";

/**
 * Three credit packs, each opening Stripe's own checkout page. Shown to
 * signed-in people only: the credits land on their account.
 */
export function BuyCredits({ compact = false }: { compact?: boolean }) {
  const [busy, setBusy] = useState<PackId | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function buy(pack: PackId) {
    setBusy(pack);
    setError(null);
    try {
      const { startCheckout } = await import("@/lib/checkout.functions");
      const { url } = await startCheckout({ data: { pack } });
      window.location.assign(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout didn't open. Try again in a minute.");
      setBusy(null);
    }
  }

  return (
    <div className="space-y-2">
      {!compact && (
        <p className="text-sm text-muted-foreground">
          {CREDITS_PER_PROCESS} credits is about one process end to end. Credits don&rsquo;t expire
          and kick in once your free week runs out. Prices in AUD, GST included.
        </p>
      )}
      <div className={compact ? "grid gap-2" : "grid gap-3 sm:grid-cols-3"}>
        {PACKS.map((p) => (
          <button
            key={p.id}
            type="button"
            disabled={busy !== null}
            onClick={() => buy(p.id)}
            className={
              compact
                ? "flex w-full items-center justify-between gap-3 rounded-[7px] border border-border bg-background px-3 py-2.5 text-left text-sm hover:border-primary disabled:opacity-60"
                : "flex w-full flex-col items-start gap-1 rounded-lg border border-border bg-background p-4 text-left hover:border-primary disabled:opacity-60"
            }
          >
            <span className="font-semibold">
              {p.credits} credits
              {!compact && (
                <span className="block text-xs font-normal text-muted-foreground">{p.name}</span>
              )}
            </span>
            {!compact && <span className="text-sm text-muted-foreground">{p.blurb}</span>}
            <span className={compact ? "font-semibold" : "mt-1 font-display text-2xl"}>
              {busy === p.id ? "Opening…" : formatAud(p.amount)}
            </span>
          </button>
        ))}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
