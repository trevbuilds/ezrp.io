import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { SiteShell } from "@/components/SiteShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset password — EZRP" },
      { name: "description", content: "Set a new password for your EZRP account." },
      { property: "og:title", content: "Reset password — EZRP" },
      { property: "og:description", content: "Set a new password for your EZRP account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});
function ResetPassword() {
  const [valid, setValid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    if (params.get("type") === "recovery") sessionStorage.setItem("ezrp-password-recovery", "true");
    const recovery =
      params.get("type") === "recovery" ||
      sessionStorage.getItem("ezrp-password-recovery") === "true";
    void supabase.auth.getUser().then(({ data }) => {
      setValid(recovery && !!data.user);
    });
  }, []);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!valid) return;
    if (password !== confirm) {
      setError("Passwords don’t match.");
      return;
    }
    setPending(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      sessionStorage.removeItem("ezrp-password-recovery");
      setDone(true);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Couldn’t update password.");
    } finally {
      setPending(false);
    }
  };
  return (
    <SiteShell>
      <section className="mx-auto max-w-md px-5 py-16">
        <h1 className="mb-8 text-3xl">Reset your password</h1>
        {done ? (
          <p role="status">Your password has been updated.</p>
        ) : !valid ? (
          <p className="text-muted-foreground">
            Open the password reset link from your email. If it has expired, request a new one from
            Sign in.
          </p>
        ) : (
          <form onSubmit={(event) => void submit(event)} className="space-y-4">
            <label htmlFor="new-password">New password</label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <label htmlFor="confirm-password">Confirm password</label>
            <Input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Set new password"}
            </Button>
          </form>
        )}
      </section>
    </SiteShell>
  );
}
