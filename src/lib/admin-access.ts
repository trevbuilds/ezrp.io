import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";

export type AdminAccess = "loading" | "admin" | "no";

/**
 * Whether the signed-in person may open the admin portal. This only decides
 * what to draw. The server functions refuse the data either way.
 */
export function useAdminAccess(): AdminAccess {
  const auth = useAuth();
  const signedIn = auth.status === "signed-in";
  const [access, setAccess] = useState<AdminAccess>(signedIn ? "loading" : "no");
  useEffect(() => {
    if (!signedIn) {
      setAccess("no");
      return;
    }
    let live = true;
    setAccess("loading");
    import("./admin.functions")
      .then(({ amAdmin }) => amAdmin())
      .then((result) => live && setAccess(result.admin ? "admin" : "no"))
      .catch(() => live && setAccess("no"));
    return () => {
      live = false;
    };
  }, [signedIn]);
  return access;
}
