import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";

/** Whether the signed-in person may open /admin (server allowlist). */
export function useIsAdmin(): boolean {
  const auth = useAuth();
  const signedIn = auth.status === "signed-in";
  const [yes, setYes] = useState(false);
  useEffect(() => {
    if (!signedIn) {
      setYes(false);
      return;
    }
    let live = true;
    import("./admin.functions")
      .then(({ amAdmin }) => amAdmin())
      .then((r) => live && setYes(r.admin))
      .catch(() => live && setYes(false));
    return () => {
      live = false;
    };
  }, [signedIn]);
  return yes;
}

export function formatAdminWhen(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-AU", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}
