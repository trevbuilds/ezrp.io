import { useState } from "react";

import { PACKS, formatAud, type PackId } from "@/lib/credit-packs";
import { track } from "@/lib/funnel";

const GUIDED_MAIL =
  "mailto:trevin@nimaladasa.org?subject=Guided%20scope%20review%20(Easy%20Resource%20Planning)";

/**
 * The packs, sold as processes end to end, each opening Stripe's own
 * checkout page. Shown to signed-in people only: the credits land on their
 * account. `guided` adds the "scope review with Trev" option beside them;
 * leave it off where Trev shouldn't appear (the prompt, partner accounts).
 */
export function BuyCredits({
  compact = false,
  guided = false,
}: {
  compact?: boolean;
  guided?: boolean;
}) {
  const [busy, setBusy] = useState<PackId | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function buy(pack: PackId) {
    setBusy(pack);
    setError(null);
    track("pack", pack);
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
          One process end to end is Map, Scope, Plan, Deliver and Benefit. Packs never expire and
          are used once your free week runs out. Prices in AUD, GST included, with a tax invoice.
        </p>
      )}
      <div
        className={
          compact
            ? "grid gap-2"
            : `grid gap-3 sm:grid-cols-2 ${guided ? "lg:grid-cols-4" : "lg:grid-cols-3"}`
        }
      >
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
              About {p.processes} processes
              <span className="block text-xs font-normal text-muted-foreground">
                {compact ? `${p.credits} credits` : `${p.name} · ${p.credits} credits`}
              </span>
            </span>
            {!compact && <span className="text-sm text-muted-foreground">{p.blurb}</span>}
            <span className={compact ? "font-semibold" : "mt-1 font-display text-2xl"}>
              {busy === p.id ? "Opening…" : formatAud(p.amount)}
            </span>
          </button>
        ))}
        {guided && !compact && (
          <a
            href={GUIDED_MAIL}
            className="flex w-full flex-col items-start gap-1 rounded-lg border border-dashed border-border bg-muted/40 p-4 text-left hover:border-primary"
          >
            <span className="font-semibold">
              Guided
              <span className="block text-xs font-normal text-muted-foreground">
                Scope review with Trev
              </span>
            </span>
            <span className="text-sm text-muted-foreground">
              Your maps and scope reviewed one on one by an ERP practitioner, before you commit.
            </span>
            <span className="mt-1 font-display text-2xl">Get in touch</span>
          </a>
        )}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
