import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { useAuth } from "@/lib/auth";
import { attachProjectQueryClient, flushProject, setProjectUser } from "@/lib/saved-projects";

/**
 * Mounted once, at the root. Renders nothing: it tells the project autosave
 * who is signed in, and pushes a pending save when the tab is being hidden.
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
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  return null;
}
