/**
 * Fire-and-forget "work is ready" notices from the browser.
 * No-ops when signed out; never blocks the mapping UI.
 */

import { getAuthState } from "@/lib/auth";
import type { SelfReadyKind } from "./notifications";

export function reportReady(
  kind: SelfReadyKind,
  title: string,
  opts?: { body?: string; href?: string },
): void {
  if (getAuthState().status !== "signed-in") return;
  void import("./notifications.functions")
    .then(({ reportWorkReady }) =>
      reportWorkReady({
        data: {
          kind,
          title,
          ...(opts?.body ? { body: opts.body } : {}),
          ...(opts?.href ? { href: opts.href } : {}),
        },
      }),
    )
    .catch(() => {
      /* inbox is best-effort */
    });
}
