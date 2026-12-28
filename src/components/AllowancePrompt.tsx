import { Link } from "@tanstack/react-router";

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

const FORCED = new Set(["sign_in_required", "guest_map_limit", "guest_week_limit"]);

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

  // The point where a visitor has to sign in to go on: their one free map is drawn, or the
  // free guest credits are used. It can't be closed; they sign in or go back to their map.
  const forced = !signedIn && !!found && FORCED.has(found.code);
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !forced && dismissAllowancePrompt()}>
      <DialogContent
        className={`max-w-[26rem] ${forced ? "[&>button]:hidden" : ""}`}
        onInteractOutside={(e) => forced && e.preventDefault()}
        onEscapeKeyDown={(e) => forced && e.preventDefault()}
      >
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
            {forced && (
              <Link
                to="/app/map"
                onClick={dismissAllowancePrompt}
                className="block text-center text-sm text-muted-foreground underline underline-offset-2"
              >
                Back to my map
              </Link>
            )}
          </div>
        )}
        {signedIn && found && found.code !== "sign_in_required" && <RequestMoreUsage />}
        {found && found.code !== "sign_in_required" && (
          <div className="border-t border-border pt-3">
            <OwnKeyForm onSaved={dismissAllowancePrompt} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
