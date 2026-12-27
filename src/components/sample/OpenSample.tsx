import { useNavigate } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SAMPLE_NAME, sampleSession } from "@/content/sample-project";
import { getAuthState } from "@/lib/auth";
import { track } from "@/lib/funnel";
import { getSession, setSession } from "@/lib/import/session";
import { hasWork, projectTitle, startNewProject } from "@/lib/saved-projects";

export type SampleStep =
  "/app/map" | "/app/scope" | "/app/select" | "/app/plan" | "/app/changes" | "/app/benefit";

/**
 * Opens the finished sample in the real workspace, on Map unless told otherwise. Every step is
 * already made, so nothing is sent to the AI. Work that is already open is
 * never replaced without asking.
 */
export function OpenSample({
  className,
  children,
  to = "/app/map",
  map,
}: {
  className?: string;
  children: ReactNode;
  to?: SampleStep;
  /** Which of the sample's maps to open on. */
  map?: string;
}) {
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);

  // Name the scenario up front. Left to add it itself, the map page would
  // rewrite its address on arrival and keep this page's scroll position.
  const show = () => {
    const scenario = getSession().activeScenarioId;
    if (to === "/app/select" || to === "/app/changes") return void navigate({ to });
    void navigate({
      to,
      search: { ...(scenario ? { scenario } : {}), ...(to === "/app/map" && map ? { map } : {}) },
    });
  };
  const open = () => {
    setAsking(false);
    startNewProject();
    setSession(sampleSession());
    show();
  };
  const start = () => {
    track("sample");
    const s = getSession();
    if (!hasWork(s)) open();
    else if (s.project?.name === SAMPLE_NAME) show();
    else setAsking(true);
  };
  const signedIn = getAuthState().status === "signed-in";

  return (
    <>
      <button type="button" onClick={start} className={className}>
        {children}
      </button>
      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Open the sample project?</DialogTitle>
            <DialogDescription>
              You have <b className="text-foreground">{projectTitle(getSession())}</b> open.{" "}
              {signedIn
                ? "It stays in Your projects, and the sample opens beside it."
                : "You aren't signed in, so opening the sample clears it from this tab."}
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button onClick={open}>
              {signedIn ? "Open the sample" : "Clear my work and open the sample"}
            </Button>
            <Button variant="outline" onClick={() => setAsking(false)}>
              Keep my project
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
