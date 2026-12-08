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
  signed_out_limit: "You've used today's free mapping",
  daily_limit: "That's today's limit",
  no_credits: "You're out of credits",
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
    !!found && !(signedIn && found.code !== "daily_limit" && found.code !== "no_credits");

  return (
    <Dialog open={open} onOpenChange={(next) => !next && dismissAllowancePrompt()}>
      <DialogContent className="max-w-[26rem]">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">
            {found ? TITLES[found.code] : ""}
          </DialogTitle>
          <DialogDescription>{found?.message}</DialogDescription>
        </DialogHeader>
        {!signedIn && (
          <div className="mt-1 space-y-2">
            <p className="text-sm text-muted-foreground">
              Signed in, scope, gotchas, the plan and the delivery tracker are all unlocked, and
              your work is saved to your account.
            </p>
            <SignInButton className="w-full rounded-[7px] bg-primary px-4 py-2.5 text-[14px] font-semibold text-primary-foreground hover:brightness-110">
              Sign in or create a free account
            </SignInButton>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
