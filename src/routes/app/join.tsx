import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { SignInButton } from "@/components/SignInButton";
import { SiteShell } from "@/components/SiteShell";
import { signOut, useAuth } from "@/lib/auth";
import { openProject, projectsKey } from "@/lib/saved-projects";
import { joinProject, notSwitchedOn, type JoinResult } from "@/lib/sharing";

export const Route = createFileRoute("/app/join")({
  head: () => ({
    meta: [{ title: "Open a shared project · ezrp" }, { name: "robots", content: "noindex" }],
  }),
  component: JoinPage,
});

/** Kept for this tab only, because signing in comes back without what followed the #. */
const KEY = "ezrp-join-v1";

function takeToken(): string | null {
  const found = window.location.hash.replace(/^#/, "");
  try {
    if (/^[0-9a-f]{48}$/.test(found)) {
      sessionStorage.setItem(KEY, found);
      window.history.replaceState(window.history.state, "", window.location.pathname);
      return found;
    }
    return sessionStorage.getItem(KEY);
  } catch {
    return /^[0-9a-f]{48}$/.test(found) ? found : null;
  }
}

const SAYS: Record<Exclude<JoinResult["status"], "ok" | "signed-out">, string> = {
  "not-found":
    "This link doesn't open anything. It may have been used already, replaced by a newer one, or taken back. Ask the person who sent it for a new link.",
  "wrong-account":
    "This link was made for a different email address from the one you're signed in with. Sign out and use the address it was sent to, or ask for a link for this one.",
  expired: "This link has run out. Ask the person who sent it for a new one.",
};

function JoinPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [problem, setProblem] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const asked = useRef("");

  useEffect(() => setToken(takeToken()), []);

  const userId = auth.status === "signed-in" ? auth.userId : null;
  useEffect(() => {
    if (!token || !userId || asked.current === userId) return;
    asked.current = userId;
    void (async () => {
      setProblem(null);
      setWrong(false);
      try {
        const r = await joinProject(token);
        if (r.status === "signed-out") {
          asked.current = "";
          return;
        }
        if (r.status !== "ok") {
          setWrong(r.status === "wrong-account");
          setProblem(SAYS[r.status]);
          return;
        }
        await queryClient.invalidateQueries({ queryKey: projectsKey(userId) });
        await openProject(r.project_id);
        sessionStorage.removeItem(KEY);
        void navigate({ to: r.role === "approve" ? "/app/sharing" : "/app/map" });
      } catch (error) {
        console.error(error);
        asked.current = "";
        setProblem(
          notSwitchedOn(error)
            ? "Sharing isn't switched on for this site yet."
            : "Couldn't open the project just now. Reload the page to try again.",
        );
      }
    })();
  }, [token, userId, navigate, queryClient]);

  return (
    <SiteShell>
      <div className="mx-auto max-w-[640px] px-5 py-16">
        <h1 className="font-display text-3xl font-semibold tracking-[-0.028em]">
          Open a shared project
        </h1>
        <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
          {token === null ? (
            <p>
              This page opens with the link somebody sent you. Use the whole link, including the
              part after the #.
            </p>
          ) : problem ? (
            <>
              <p role="alert" className="text-foreground">
                {problem}
              </p>
              {auth.status === "signed-in" && auth.email && (
                <p>You're signed in as {auth.email}.</p>
              )}
              {wrong && (
                <button
                  type="button"
                  onClick={() => {
                    asked.current = "";
                    setProblem(null);
                    void signOut();
                  }}
                  className="rounded border border-border bg-white px-3 py-1.5 text-sm font-medium text-foreground hover:border-primary/60"
                >
                  Sign out
                </button>
              )}
              <p>
                <Link to="/app/work" className="text-primary underline">
                  Go to your projects
                </Link>
              </p>
            </>
          ) : auth.status === "signed-out" ? (
            <>
              <p>
                Somebody has shared a project with you. Sign in with the email address they sent the
                link to, and it opens.
              </p>
              <SignInButton
                showsRedirectNotice
                className="bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground hover:brightness-110"
              >
                Sign in to open it
              </SignInButton>
            </>
          ) : (
            <p role="status">Opening the project&hellip;</p>
          )}
        </div>
      </div>
    </SiteShell>
  );
}
