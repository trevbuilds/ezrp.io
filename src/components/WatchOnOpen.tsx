import { useEffect, useRef } from "react";

import { useAuth } from "@/lib/auth";
import { projectEpoch } from "@/lib/import/project-epoch";
import { getSession, useSession } from "@/lib/import/session";

/**
 * Checks the open project's places once, when the project is opened while
 * signed in. Mounted at the root and renders nothing. There is no timer, and
 * the code behind it loads only for a project that watches somewhere.
 */
export function WatchOnOpen() {
  const signedIn = useAuth().status === "signed-in";
  const watching = !!useSession().watch?.places.some((p) => !p.removedAt);
  const epoch = projectEpoch();
  const looked = useRef<number | null>(null);
  useEffect(() => {
    if (!signedIn || !watching || looked.current === epoch) return;
    looked.current = epoch;
    void import("@/lib/import/watch").then(({ checkPlaces, duePlaces }) => {
      // The tab may have moved to another project while that loaded.
      if (projectEpoch() === epoch) void checkPlaces(duePlaces(getSession()));
    });
  }, [signedIn, watching, epoch]);
  return null;
}
