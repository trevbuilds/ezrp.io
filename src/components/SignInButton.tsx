import { useId, useState, type FormEvent, type ReactNode } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  dismissAuthNotice,
  REDIRECT_SOURCE,
  signInWithEmail,
  signInWithGoogle,
  useAuthNotice,
} from "@/lib/auth";

/**
 * One button for every place that offers sign-in. It opens a small dialog with
 * the ways in: Google, a one-time email link, and Microsoft marked as coming.
 *
 * It also shows why a sign-in failed, because the usual reason (a provider not
 * switched on for the site, or the editor preview, which can't host the
 * redirect) is something the visitor can act on and a silent button is not.
 *
 * A page can carry several of these, so each shows only its own failure. The
 * one in the header also shows a failure that came back with the page, since
 * no button was clicked for that one.
 */
export function SignInButton({
  children = "Sign in",
  className,
  noticeClassName = "mt-2 text-xs text-destructive",
  showsRedirectNotice = false,
}: {
  children?: ReactNode;
  className?: string;
  noticeClassName?: string;
  showsRedirectNotice?: boolean;
}) {
  const source = useId();
  const [open, setOpen] = useState(false);
  const found = useAuthNotice();
  const notice =
    !open &&
    found &&
    (found.source === source || (showsRedirectNotice && found.source === REDIRECT_SOURCE))
      ? found.message
      : null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          dismissAuthNotice();
          setOpen(true);
        }}
        className={className}
      >
        {children}
      </button>
      {notice && (
        <p role="alert" className={noticeClassName}>
          {notice}{" "}
          <button type="button" onClick={dismissAuthNotice} className="underline">
            Dismiss
          </button>
        </p>
      )}
      <SignInDialog open={open} onOpenChange={setOpen} source={source} />
    </>
  );
}

const OPTION =
  "flex w-full items-center justify-center gap-2.5 rounded-[7px] border px-4 py-2.5 text-[14px] font-semibold transition disabled:opacity-60";

function SignInDialog({
  open,
  onOpenChange,
  source,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  source: string;
}) {
  const found = useAuthNotice();
  const googleNotice = found?.source === source ? found.message : null;
  const [googlePending, setGooglePending] = useState(false);
  const [email, setEmail] = useState("");
  const [emailState, setEmailState] = useState<
    | { status: "idle" }
    | { status: "sending" }
    | { status: "sent"; to: string }
    | { status: "error"; message: string }
  >({ status: "idle" });

  const onGoogle = async () => {
    setGooglePending(true);
    try {
      await signInWithGoogle(source);
    } finally {
      setGooglePending(false);
    }
  };

  const onEmail = async (event: FormEvent) => {
    event.preventDefault();
    setEmailState({ status: "sending" });
    const problem = await signInWithEmail(email);
    setEmailState(
      problem ? { status: "error", message: problem } : { status: "sent", to: email.trim() },
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next && emailState.status !== "sending") setEmailState({ status: "idle" });
      }}
    >
      <DialogContent className="max-w-[26rem]">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Sign in to save your work</DialogTitle>
          <DialogDescription>
            Your maps, scope, plan and delivery tracker are kept in your account, so you can pick
            them up on any device. Mapping stays free without signing in.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-1 space-y-2.5">
          <button
            type="button"
            onClick={() => void onGoogle()}
            disabled={googlePending}
            className={`${OPTION} border-foreground/80 bg-background text-foreground hover:bg-muted`}
          >
            <GoogleIcon />
            {googlePending ? "Opening Google…" : "Continue with Google"}
          </button>
          {googleNotice && (
            <p role="alert" className="text-xs text-destructive">
              {googleNotice}
            </p>
          )}

          <button
            type="button"
            disabled
            aria-describedby="microsoft-soon"
            className={`${OPTION} cursor-not-allowed border-border text-muted-foreground`}
          >
            <MicrosoftIcon />
            Continue with Microsoft
            <span
              id="microsoft-soon"
              className="rounded-full border border-border px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide"
            >
              Coming soon
            </span>
          </button>
        </div>

        <div className="my-1 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          or use your email
          <span className="h-px flex-1 bg-border" />
        </div>

        {emailState.status === "sent" ? (
          <div className="rounded-lg border border-border bg-muted/50 p-3.5 text-sm">
            <p className="font-semibold text-foreground">Check your inbox</p>
            <p className="mt-1 text-muted-foreground">
              We sent a sign-in link to <b className="text-foreground">{emailState.to}</b>. Open it
              on this device and you&rsquo;ll land back here, signed in.
            </p>
            <button
              type="button"
              onClick={() => setEmailState({ status: "idle" })}
              className="mt-2 text-xs underline text-muted-foreground hover:text-foreground"
            >
              Use a different email
            </button>
          </div>
        ) : (
          <form onSubmit={(event) => void onEmail(event)} className="space-y-2">
            <label htmlFor="sign-in-email" className="sr-only">
              Email address
            </label>
            <input
              id="sign-in-email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@company.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-[7px] border border-border bg-background px-3 py-2.5 text-[14px] outline-none focus:border-foreground"
            />
            <button
              type="submit"
              disabled={emailState.status === "sending"}
              className={`${OPTION} border-transparent bg-primary text-primary-foreground hover:brightness-110`}
            >
              {emailState.status === "sending" ? "Sending…" : "Email me a sign-in link"}
            </button>
            {emailState.status === "error" && (
              <p role="alert" className="text-xs text-destructive">
                {emailState.message}
              </p>
            )}
          </form>
        )}

        <p className="mt-1 border-t border-border pt-3 text-xs text-muted-foreground">
          More on the way: Microsoft sign-in, and sending your maps and plans straight into the
          tools your team already uses, such as Miro and Jira.
        </p>
      </DialogContent>
    </Dialog>
  );
}

function GoogleIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-[18px]">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"
      />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1z" />
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"
      />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-[16px] opacity-60">
      <path fill="#F25022" d="M1 1h10.5v10.5H1z" />
      <path fill="#7FBA00" d="M12.5 1H23v10.5H12.5z" />
      <path fill="#00A4EF" d="M1 12.5h10.5V23H1z" />
      <path fill="#FFB900" d="M12.5 12.5H23V23H12.5z" />
    </svg>
  );
}
