import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { useAuth } from "@/lib/auth";
import {
  attachProjectQueryClient,
  flushProject,
  refreshProject,
  setProjectUser,
} from "@/lib/saved-projects";

/** How often an open tab looks for a newer version of its project. */
const LOOK_EVERY = 30_000;

/**
 * Mounted once, at the root. Renders nothing: it tells the project autosave
 * who is signed in, pushes a pending save when the tab is being hidden, and
 * looks for changes made elsewhere while it is open.
 */
export function ProjectAutosave() {
  const queryClient = useQueryClient();
  const auth = useAuth();
  const userId = auth.status === "signed-in" ? auth.userId : null;
  const known = auth.status !== "loading";

  useEffect(() => {
    attachProjectQueryClient(queryClient);
  }, [queryClient]);

  useEffect(() => {
    if (known) void setProjectUser(userId);
  }, [known, userId]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flushProject();
      else void refreshProject();
    };
    document.addEventListener("visibilitychange", onVisibility);
    const look = setInterval(() => {
      if (document.visibilityState === "visible") void refreshProject();
    }, LOOK_EVERY);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      clearInterval(look);
    };
  }, []);

  return null;
}
