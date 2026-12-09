/**
 * Fire-and-forget "work is ready" notices from the browser.
 * No-ops when signed out; never blocks the mapping UI.
 */

import { getAuthState } from "@/lib/auth";
import type { Session } from "@/lib/import/session";
import { projectTitle } from "@/lib/saved-projects";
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

/**
 * Project label for inbox copy. Organisation is only returned when a custom
 * project name does not already carry it — otherwise `projectTitle` already
 * folds org into the label.
 */
export function noticeProjectParts(s: Session): { project: string; org?: string } {
  const project = projectTitle(s);
  const org = s.intake.organisation.trim();
  const own = s.project?.name?.trim();
  if (own && org && !own.toLowerCase().includes(org.toLowerCase())) {
    return { project, org };
  }
  return { project };
}

/** Title with project context; body carries org when useful, else optional note. */
export function withProjectContext(
  s: Session,
  headline: string,
  note?: string,
): { title: string; body?: string } {
  const { project, org } = noticeProjectParts(s);
  const title = `${headline} · ${project}`.slice(0, 200);
  const parts = [org, note?.trim()].filter(Boolean);
  return parts.length ? { title, body: parts.join(". ") } : { title };
}
