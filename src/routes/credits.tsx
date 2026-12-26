import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { BuyCredits } from "@/components/BuyCredits";
import { CREDITS_PER_PROCESS } from "@/lib/credit-packs";
import { usePartner } from "@/lib/partner";
import { RequestMoreUsage } from "@/components/RequestMoreUsage";
import { SignInButton } from "@/components/SignInButton";
import { SiteShell } from "@/components/SiteShell";
import { useAuth } from "@/lib/auth";

/**
 * Your credit balance, the packs to buy, and "Request more usage". After
 * Stripe sends someone back (?paid=...), the balance is checked for a little
 * while until the webhook has added the credits.
 */
export const Route = createFileRoute("/credits")({
  validateSearch: (s: Record<string, unknown>): { paid?: string } =>
    typeof s["paid"] === "string" ? { paid: s["paid"] } : {},
  head: () => ({
    meta: [{ title: "Credits · Easy Resource Planning" }, { name: "robots", content: "noindex" }],
  }),
  component: CreditsPage,
});

function CreditsPage() {
  const auth = useAuth();
  const { paid } = Route.useSearch();
  return (
    <SiteShell>
      <div className="mx-auto max-w-[960px] px-5 py-8 md:px-12">
        <p className="label-xs">Your account</p>
        <h1 className="mt-2 font-display text-3xl font-medium md:text-4xl">Credits</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Every account gets free credits each week, plus two more processes end to end in your
          first week. When you need more, buy a pack or ask us for more usage.
        </p>
        {auth.status === "loading" ? null : auth.status !== "signed-in" ? (
          <div className="mt-8 rounded-xl border border-border bg-card p-6">
            <p className="text-sm">Sign in to see your credits or buy more.</p>
            <div className="mt-3">
              <SignInButton />
            </div>
          </div>
        ) : (
          <Signed paid={paid} />
        )}
      </div>
    </SiteShell>
  );
}

function Signed({ paid }: { paid?: string | undefined }) {
  const partner = usePartner();
  const [balance, setBalance] = useState<number | null>(null);
  const [waiting, setWaiting] = useState(!!paid);

  useEffect(() => {
    let live = true;
    let tries = 0;
    let start: number | null = null;
    const check = async () => {
      try {
        const { myUsage } = await import("@/lib/usage-requests.functions");
        const r = await myUsage();
        if (!live) return;
        if (start === null) start = r.balance;
        setBalance(r.balance);
        // After a purchase, keep checking until the credits arrive (up to a minute).
        if (paid && r.balance <= start && tries++ < 20) {
          setTimeout(check, 3000);
        } else {
          setWaiting(false);
        }
      } catch {
        if (live) setWaiting(false);
      }
    };
    void check();
    return () => {
      live = false;
    };
  }, [paid]);

  return (
    <div className="mt-6 space-y-6">
      {paid && (
        <p className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
          {waiting
            ? "Thanks! Your payment went through. Adding your credits…"
            : "Thanks! Your credits are on your account. A receipt is on its way from Stripe."}
        </p>
      )}
      <div className="rounded-xl border border-border bg-card p-6">
        <p className="label-xs">Bought and granted credits</p>
        <p className="mt-1 font-display text-4xl">{balance ?? "…"}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {balance !== null && balance > 0
            ? `About ${Math.max(1, Math.floor(balance / CREDITS_PER_PROCESS))} ${balance >= CREDITS_PER_PROCESS * 2 ? "processes" : "process"} end to end. `
            : ""}
          Used after your free weekly credits run out. They never expire.
        </p>
      </div>
      <section>
        <h2 className="font-display text-xl font-medium">Buy credits</h2>
        <div className="mt-3">
          <BuyCredits guided={!partner} />
        </div>
      </section>
      <section className="max-w-[30rem]">
        <h2 className="font-display text-xl font-medium">Or ask for more</h2>
        <div className="mt-3">
          <RequestMoreUsage />
        </div>
      </section>
    </div>
  );
}
