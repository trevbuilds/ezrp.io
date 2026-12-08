import { BuyCredits } from "@/components/BuyCredits";
import { OwnKeyForm } from "@/components/OwnKeyForm";
import { RequestMoreUsage } from "@/components/RequestMoreUsage";
import { SignInButton } from "@/components/SignInButton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { dismissAllowancePrompt, useAllowancePrompt } from "@/lib/allowance";

const TITLES = {
  sign_in_required: "Sign in to keep going",
  guest_map_limit: "One process, end to end",
  guest_week_limit: "You've used this week's free credits",
  week_limit: "You've used this week's free credits",
  hour_limit: "Take a breather",
  no_credits: "You're out of credits",
  busy: "Busy right now",
  daily_share: "Today's free share is used",
  guest_daily_share: "Today's free share is used",
} as const;

/**
 * Mounted once, at the root. When the server turns a generation away, this
 * says why and, for a visitor, offers sign-in right there. Whatever they made
 * already stays on screen behind it.
 */
export function AllowancePrompt() {
  const found = useAllowancePrompt();
  const auth = useAuth();
  const signedIn = auth.status === "signed-in";
  // Signing in answers the prompt, so it closes itself.
  const open =
    !!found &&
    !(signedIn && (found.code === "sign_in_required" || found.code.startsWith("guest_")));

  return (
    <Dialog open={open} onOpenChange={(next) => !next && dismissAllowancePrompt()}>
      <DialogContent className="max-h-[90dvh] max-w-[26rem] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">
            {found ? TITLES[found.code] : ""}
          </DialogTitle>
          <DialogDescription>{found?.message}</DialogDescription>
        </DialogHeader>
        {!signedIn && (
          <div className="mt-1 space-y-2">
            <p className="text-sm text-muted-foreground">
              A free account takes your map on to Scope, Plan, Deliver and Benefit, and saves your
              work to your account.
            </p>
            <SignInButton className="w-full rounded-[7px] bg-primary px-4 py-2.5 text-[14px] font-semibold text-primary-foreground hover:brightness-110">
              Sign in or create a free account
            </SignInButton>
          </div>
        )}
        {signedIn && found && found.code !== "sign_in_required" && found.code !== "busy" && (
          <div className="space-y-2">
            <p className="text-sm font-semibold">Buy credits</p>
            <BuyCredits compact />
          </div>
        )}
        {signedIn && found && found.code !== "sign_in_required" && (
          <div className="border-t border-border pt-3">
            <RequestMoreUsage />
          </div>
        )}
        {found && found.code !== "sign_in_required" && (
          <div className="border-t border-border pt-3">
            <OwnKeyForm onSaved={dismissAllowancePrompt} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
