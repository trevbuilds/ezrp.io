import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  signInWithProvider,
  useAuth,
  useAuthNotice,
} from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

/**
 * New accounts by email need a confirmation message, and password resets need
 * one too. The site can't send either until an email sender is set up in
 * Supabase (Auth, SMTP), so both say so instead of promising a message that
 * never comes. Turn this on once a test message arrives.
 */
const EMAIL_WORKS: boolean = false;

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
  const auth = useAuth();
  useEffect(() => {
    if (auth.status === "signed-in") setOpen(false);
  }, [auth.status]);
  const notice =
    !open &&
    found &&
    (found.source === source || (showsRedirectNotice && found.source === REDIRECT_SOURCE))
      ? found.message
      : null;
  return (
    <>
      <Button
        variant="ghost"
        className={className}
        onClick={() => {
          dismissAuthNotice();
          setOpen(true);
        }}
      >
        {children}
      </Button>
      {notice && (
        <p role="alert" className={noticeClassName}>
          {notice}
        </p>
      )}
      <SignInDialog open={open} onOpenChange={setOpen} source={source} />
    </>
  );
}

function SignInDialog({
  open,
  onOpenChange,
  source,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  source: string;
}) {
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const notice = useAuthNotice();
  const changeMode = (next: typeof mode) => {
    setMode(next);
    setError(null);
    setMessage(null);
    setPassword("");
    dismissAuthNotice();
  };
  const social = async (provider: "google") => {
    setPending(true);
    try {
      await signInWithProvider(provider, source);
    } finally {
      setPending(false);
    }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setMessage("If an account uses this email, you’ll receive a password reset link.");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin, data: { display_name: name.trim() } },
        });
        if (error) throw error;
        if (data.session) onOpenChange(false);
        else setMessage("Check your inbox to confirm your email before signing in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        onOpenChange(false);
      }
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Couldn’t sign in. Please try again.");
    } finally {
      setPending(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) {
          onOpenChange(next);
          if (!next) changeMode("signin");
        }
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-[26rem] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {mode === "signup"
              ? "Create your EZRP account"
              : mode === "forgot"
                ? "Reset your password"
                : "Sign in to EZRP"}
          </DialogTitle>
          <DialogDescription>
            {mode === "forgot" ? "Enter your account’s email address." : "Your account"}
          </DialogDescription>
        </DialogHeader>
        {mode !== "forgot" && (
          <>
            <div className="grid grid-cols-2 gap-2" aria-label="Account access">
              <Button
                variant={mode === "signin" ? "secondary" : "ghost"}
                aria-pressed={mode === "signin"}
                disabled={pending}
                onClick={() => changeMode("signin")}
              >
                Sign in
              </Button>
              <Button
                variant={mode === "signup" ? "secondary" : "ghost"}
                aria-pressed={mode === "signup"}
                disabled={pending}
                onClick={() => changeMode("signup")}
              >
                Sign up
              </Button>
            </div>
            <Button variant="outline" disabled={pending} onClick={() => void social("google")}>
              <span aria-hidden className="font-semibold">
                G
              </span>
              Continue with Google
            </Button>
            <Button
              variant="outline"
              disabled
              aria-describedby={`${source}-ms-soon`}
              className="cursor-not-allowed"
            >
              <span aria-hidden className="font-semibold">
                M
              </span>
              Continue with Microsoft
              <span
                id={`${source}-ms-soon`}
                className="ml-1 rounded-full border border-border px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide"
              >
                Coming soon
              </span>
            </Button>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or with email
              <span className="h-px flex-1 bg-border" />
            </div>
          </>
        )}
        {!EMAIL_WORKS && mode !== "signin" ? (
          <p role="status" className="rounded-lg border border-border bg-muted p-3 text-sm">
            {mode === "signup"
              ? "New accounts use Google for now. Signing up with another email address isn’t ready yet."
              : "Password reset emails aren’t ready yet. If your account uses a Google address, go back and choose Continue with Google."}
          </p>
        ) : (
          <form onSubmit={(event) => void submit(event)} className="space-y-4">
            {mode === "signup" && (
              <div className="space-y-1.5">
                <label htmlFor={`${source}-name`} className="text-sm">
                  Display name
                </label>
                <Input
                  id={`${source}-name`}
                  autoComplete="name"
                  required
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={pending}
                />
              </div>
            )}
            <div className="space-y-1.5">
              <label htmlFor={`${source}-email`} className="text-sm">
                Email address
              </label>
              <Input
                id={`${source}-email`}
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={pending}
              />
            </div>
            {mode !== "forgot" && (
              <div className="space-y-1.5">
                <label htmlFor={`${source}-password`} className="text-sm">
                  Password
                </label>
                <Input
                  id={`${source}-password`}
                  type="password"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  required
                  minLength={mode === "signup" ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={pending}
                />
              </div>
            )}
            {(error || notice?.source === source) && (
              <p role="alert" className="text-sm text-destructive">
                {error ?? notice?.message}
              </p>
            )}
            {message && (
              <p role="status" className="text-sm text-foreground">
                {message}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={pending}>
              <Mail />
              {pending
                ? "Please wait…"
                : mode === "signup"
                  ? "Create account"
                  : mode === "forgot"
                    ? "Send reset link"
                    : "Sign in with email"}
            </Button>
          </form>
        )}
        <Button
          variant="link"
          size="sm"
          disabled={pending}
          onClick={() => changeMode(mode === "forgot" ? "signin" : "forgot")}
        >
          {mode === "forgot" ? "Back to sign in" : "Forgot password?"}
        </Button>
        <p className="border-t border-border pt-3 text-xs text-muted-foreground">
          More on the way: Microsoft sign-in, and sending your maps and plans straight into the
          tools your team already uses, such as Miro and Jira.
        </p>
      </DialogContent>
    </Dialog>
  );
}
