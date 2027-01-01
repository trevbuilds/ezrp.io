/**
 * Who may open /admin. Allowlist only — never a profiles column.
 *
 * Prefer EZRP_ADMINS (comma-separated emails). When that secret is empty,
 * fall back to the Library reviewer list (LIBRARY_REVIEWERS), which defaults
 * to DEFAULT_OWNER_EMAILS (trevin@nimaladasa.org and yasin.nimaladasa@gmail.com).
 * Matching is case-insensitive.
 */

import { isReviewerEmail } from "@/lib/library/lessons.server";

export function isAdminEmail(email: unknown): boolean {
  if (typeof email !== "string" || !email) return false;
  const admins = (process.env["EZRP_ADMINS"] || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (admins.length) return admins.includes(email.trim().toLowerCase());
  return isReviewerEmail(email);
}

export function requireAdmin(claims: Record<string, unknown>) {
  if (!isAdminEmail(claims["email"])) throw new Error("Only a site admin can do this.");
}

/** Human label for a usage_events kind the admin feed shows. */
export function activityLabel(kind: string): string {
  const labels: Record<string, string> = {
    outline: "Outlined a process",
    map: "Drew a current-state map",
    org: "Named the organisation",
    "read-file": "Read an uploaded file",
    chat: "Asked the assistant",
    scope: "Built a scope",
    gotchas: "Checked gotchas",
    "gotcha-sources": "Checked gotcha sources",
    plan: "Drafted a plan",
    connects: "Mapped integrations",
    registers: "Listed data and reports",
    tests: "Wrote test scenarios",
    blueprint: "Built a blueprint",
    future: "Drew a future state map",
    paper: "Wrote a programme document",
    benefits: "Projected benefits",
    lessons: "Shared Library lessons",
    unknowns: "Checked new files for answers",
    impact: "Assessed new material",
    "rfx-read": "Read a buyer's request",
    "rfx-answer": "Drafted answers to a request",
    criteria: "Wrote acceptance criteria",
  };
  return labels[kind] ?? kind;
}
