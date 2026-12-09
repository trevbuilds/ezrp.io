/**
 * Who may open the admin portal. Server only: the allow-list is read from the
 * environment here, never sent to the browser, and the check uses the email
 * already verified by the session middleware.
 *
 * Set EZRP_ADMINS to a comma-separated list of addresses (a host secret, not
 * the committed .env). Unset, the only admin is trevin@nimaladasa.org.
 */

import { parseAdminEmails, requireListedEmail } from "@/lib/admin";

export function assertAdmin(email: unknown): void {
  requireListedEmail(email, parseAdminEmails(process.env["EZRP_ADMINS"]));
}
