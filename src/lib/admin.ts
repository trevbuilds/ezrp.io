/**
 * Pure helpers for the admin portal. No database and no secrets: the server
 * module decides who is allowed, then these functions shape what it loads.
 *
 * Admins are an email allow-list in EZRP_ADMINS (comma-separated), checked
 * against the email in the verified session. Nothing on `profiles` may carry
 * a permission, so this is not a column. When the variable is unset, the list
 * is the site owner's public address, the same default the Library reviewer
 * gate already uses.
 */

export const DEFAULT_ADMIN_EMAIL = "trevin@nimaladasa.org";

/** Seen within this window counts as active. */
export const RECENT_MS = 15 * 60 * 1000;

/** How many lines the activity feed returns. */
export const ACTIVITY_LIMIT = 150;

export const ADMIN_DENIED = "Only an admin can do this.";

const PROVIDER_LABELS: Record<string, string> = {
  email: "Email",
  google: "Google",
  lovable: "Lovable",
  azure: "Microsoft",
};

const GENERATION_LABELS: Record<string, string> = {
  outline: "Generated a process outline",
  map: "Generated a map",
  org: "Read an organisation chart",
  "read-file": "Read an uploaded file",
  chat: "Asked the guide",
  scope: "Generated a scope",
  gotchas: "Generated gotchas",
  plan: "Generated a plan",
  connects: "Generated integrations",
  blueprint: "Generated a blueprint",
  benefits: "Generated benefits",
  lessons: "Generated lessons",
};

const GENERATION_NAMES: Record<string, string> = {
  outline: "an outline",
  map: "a map",
  org: "an organisation chart",
  "read-file": "an uploaded file",
  chat: "the guide",
  scope: "a scope",
  gotchas: "gotchas",
  plan: "a plan",
  connects: "integrations",
  blueprint: "a blueprint",
  benefits: "benefits",
  lessons: "lessons",
};

export type AdminCounts = {
  projects: number;
  scopes: number;
  aiRuns: number;
  usageRequests: number;
  credits: number;
};

export type AdminUser = {
  id: string;
  email: string | null;
  name: string | null;
  signedUpAt: string | null;
  lastSignInAt: string | null;
  providers: string[];
  lastSeenAt: string | null;
  activeRecently: boolean;
  deletionRequestedAt: string | null;
  counts: AdminCounts;
};

export type ActivityItem = {
  id: string;
  at: string;
  userId: string;
  kind: string;
  summary: string;
};

export type LoggedEvent = {
  id: number | string;
  user_id: string;
  kind: string;
  summary: string;
  created_at: string;
};

export type GenerationEvent = {
  id: number | string;
  subject: string;
  kind: string;
  cost: number;
  at: string;
};

export type LedgerEvent = {
  id: number | string;
  user_id: string;
  kind: string;
  charged: number;
  created_at: string;
};

export type RequestEvent = {
  id: string;
  user_id: string;
  status: string;
  credits: number | null;
  created_at: string;
  decided_at: string | null;
};

export type SignInStamp = {
  userId: string;
  at: string | null;
  providers: string[];
};

export type ProjectStamp = {
  id: string;
  user_id: string;
  name: string | null;
  created_at: string;
  updated_at: string;
};

export type ScopeStamp = {
  id: string;
  user_id: string;
  name: string | null;
  picks: number;
  created_at: string;
  updated_at: string;
};

/** Split a comma-separated allow-list. Blank means the built-in owner address. */
export function parseAdminEmails(raw: string | undefined | null): string[] {
  const source = typeof raw === "string" && raw.trim() ? raw : DEFAULT_ADMIN_EMAIL;
  const seen = new Set<string>();
  for (const part of source.split(",")) {
    const email = part.trim().toLowerCase();
    if (email) seen.add(email);
  }
  return [...seen];
}

export function isAdminEmail(email: unknown, allow: readonly string[]): boolean {
  if (typeof email !== "string") return false;
  const normalised = email.trim().toLowerCase();
  if (!normalised) return false;
  return allow.includes(normalised);
}

export function requireListedEmail(email: unknown, allow: readonly string[]): void {
  if (!isAdminEmail(email, allow)) throw new Error(ADMIN_DENIED);
}

export function isRecentlyActive(
  lastSeenAt: string | null,
  lastSignInAt: string | null,
  now = Date.now(),
): boolean {
  const iso = lastSeenAt ?? lastSignInAt;
  if (!iso) return false;
  const at = Date.parse(iso);
  if (!Number.isFinite(at)) return false;
  // A minute of clock skew still counts. A timestamp set far ahead does not.
  return at <= now + 60_000 && now - at <= RECENT_MS;
}

export function providerLabel(provider: string): string {
  const key = provider.trim().toLowerCase();
  if (!key) return "Email";
  return PROVIDER_LABELS[key] ?? key.charAt(0).toUpperCase() + key.slice(1);
}

export function providersLabel(providers: readonly string[]): string {
  const labels = (providers.length ? providers : ["email"]).map(providerLabel);
  return [...new Set(labels)].join(", ");
}

export function signInSummary(providers: readonly string[]): string {
  return `Signed in with ${providersLabel(providers)}`;
}

export function providersFromClaims(claims: Record<string, unknown> | null | undefined): string[] {
  const app = claims?.["app_metadata"];
  if (!app || typeof app !== "object") return ["email"];
  const record = app as Record<string, unknown>;
  const providers = record["providers"];
  if (Array.isArray(providers)) {
    const names = providers.filter(
      (item): item is string => typeof item === "string" && item.trim().length > 0,
    );
    if (names.length) return names;
  }
  const provider = record["provider"];
  if (typeof provider === "string" && provider.trim()) return [provider];
  return ["email"];
}

export function providersOf(user: {
  app_metadata?: { provider?: string; providers?: string[] } | null;
}): string[] {
  return providersFromClaims({ app_metadata: user.app_metadata ?? null });
}

export function displayName(
  profileName: string | null | undefined,
  metadata: Record<string, unknown> | null | undefined,
): string | null {
  const fromProfile = profileName?.trim();
  if (fromProfile) return fromProfile;
  if (!metadata) return null;
  for (const key of ["display_name", "full_name", "name"]) {
    const value = metadata[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

export function deletionStamp(metadata: Record<string, unknown> | null | undefined): string | null {
  const value = metadata?.["ezrp_deletion_requested_at"];
  return typeof value === "string" && value ? value : null;
}

export function toAdminUser(
  input: Omit<AdminUser, "activeRecently"> & { now?: number },
): AdminUser {
  const { now, ...rest } = input;
  return {
    ...rest,
    activeRecently: isRecentlyActive(rest.lastSeenAt, rest.lastSignInAt, now ?? Date.now()),
  };
}

export function matchesUserQuery(user: Pick<AdminUser, "email" | "name">, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    (user.email ?? "").toLowerCase().includes(q) || (user.name ?? "").toLowerCase().includes(q)
  );
}

export function tally(ids: readonly string[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const id of ids) map.set(id, (map.get(id) ?? 0) + 1);
  return map;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** usage_events.subject for a signed-in person is "u:<user id>". Guests and dollar meters are not. */
export function userIdFromUsageSubject(subject: string): string | null {
  if (!subject.startsWith("u:")) return null;
  const id = subject.slice(2);
  return UUID.test(id) ? id : null;
}

export function projectSummary(
  action: "created" | "edited",
  name: string | null | undefined,
): string {
  const title = (name ?? "").trim().slice(0, 120);
  if (!title) return action === "created" ? "Created a project" : "Edited a project";
  return action === "created" ? `Created project ${title}` : `Edited project ${title}`;
}

export function scopeSummary(
  action: "created" | "edited",
  name: string | null | undefined,
  picks: number,
): string {
  const title = (name ?? "").trim().slice(0, 120);
  const base = !title
    ? action === "created"
      ? "Saved a scope"
      : "Updated a scope"
    : action === "created"
      ? `Saved scope ${title}`
      : `Updated scope ${title}`;
  if (picks > 0) return `${base} (${picks} topic${picks === 1 ? "" : "s"})`;
  return base;
}

export function generationSummary(kind: string, cost: number): string {
  const label = GENERATION_LABELS[kind] ?? `Ran ${kind}`;
  if (cost > 0) return `${label} (${cost} credit${cost === 1 ? "" : "s"})`;
  return label;
}

export function isMissingRelation(
  error: { code?: string; message?: string } | null | undefined,
  relation: string,
): boolean {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "PGRST205" || error.code === "PGRST204") return true;
  const message = error.message ?? "";
  return message.includes(relation) && /does not exist|schema cache|could not find/i.test(message);
}

export function formatWhen(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const SIGN_IN_DEDUPE_MS = 2 * 60 * 1000;
const SAME_WRITE_MS = 2000;

function atMs(iso: string): number | null {
  const value = Date.parse(iso);
  return Number.isFinite(value) ? value : null;
}

/**
 * One reverse-chronological feed from the tables the app already writes
 * (AI runs, credit grants, usage requests) plus the activity log (sign-ins,
 * projects, scopes). `projects` and `scopes` are only passed when the log
 * table is not there yet, so those lines are not counted twice.
 */
export function mergeActivity(
  input: {
    logged?: readonly LoggedEvent[];
    generations?: readonly GenerationEvent[];
    ledger?: readonly LedgerEvent[];
    requests?: readonly RequestEvent[];
    signIns?: readonly SignInStamp[];
    projects?: readonly ProjectStamp[];
    scopes?: readonly ScopeStamp[];
  },
  options?: { userId?: string | undefined; limit?: number | undefined },
): ActivityItem[] {
  const items: ActivityItem[] = [];

  for (const row of input.logged ?? []) {
    if (!row.user_id || !row.summary || atMs(row.created_at) === null) continue;
    items.push({
      id: `event:${row.id}`,
      at: row.created_at,
      userId: row.user_id,
      kind: row.kind,
      summary: row.summary,
    });
  }

  for (const row of input.generations ?? []) {
    const userId = userIdFromUsageSubject(row.subject);
    if (!userId || atMs(row.at) === null) continue;
    items.push({
      id: `ai:${row.id}`,
      at: row.at,
      userId,
      kind: `ai:${row.kind}`,
      summary: generationSummary(row.kind, row.cost),
    });
  }

  for (const row of input.ledger ?? []) {
    if (!row.user_id || atMs(row.created_at) === null) continue;
    if (row.kind === "grant" || row.charged < 0) {
      const credits = Math.abs(row.charged);
      items.push({
        id: `ledger:${row.id}`,
        at: row.created_at,
        userId: row.user_id,
        kind: "credit_grant",
        summary: `Granted ${credits} credit${credits === 1 ? "" : "s"}`,
      });
      continue;
    }
    if (row.charged > 0) {
      const name = GENERATION_NAMES[row.kind] ?? row.kind;
      items.push({
        id: `ledger:${row.id}`,
        at: row.created_at,
        userId: row.user_id,
        kind: "credit_spend",
        summary: `Used ${row.charged} bonus credit${row.charged === 1 ? "" : "s"} on ${name}`,
      });
    }
  }

  for (const row of input.requests ?? []) {
    if (!row.user_id || atMs(row.created_at) === null) continue;
    items.push({
      id: `request:${row.id}`,
      at: row.created_at,
      userId: row.user_id,
      kind: "usage_request",
      summary: "Asked for more usage",
    });
    if (!row.decided_at || atMs(row.decided_at) === null) continue;
    if (row.status === "declined") {
      items.push({
        id: `request-declined:${row.id}`,
        at: row.decided_at,
        userId: row.user_id,
        kind: "usage_declined",
        summary: "Usage request declined",
      });
    } else if (row.status === "approved") {
      const credits = row.credits ?? 0;
      items.push({
        id: `request-approved:${row.id}`,
        at: row.decided_at,
        userId: row.user_id,
        kind: "usage_approved",
        summary:
          credits > 0
            ? `Usage request approved (${credits} credit${credits === 1 ? "" : "s"})`
            : "Usage request approved",
      });
    }
  }

  for (const row of input.projects ?? []) {
    if (!row.user_id || atMs(row.created_at) === null) continue;
    items.push({
      id: `project-created:${row.id}`,
      at: row.created_at,
      userId: row.user_id,
      kind: "project_created",
      summary: projectSummary("created", row.name),
    });
    const created = atMs(row.created_at);
    const updated = atMs(row.updated_at);
    if (created !== null && updated !== null && updated - created > SAME_WRITE_MS) {
      items.push({
        id: `project-updated:${row.id}`,
        at: row.updated_at,
        userId: row.user_id,
        kind: "project_updated",
        summary: projectSummary("edited", row.name),
      });
    }
  }

  for (const row of input.scopes ?? []) {
    if (!row.user_id || atMs(row.created_at) === null) continue;
    items.push({
      id: `scope-created:${row.id}`,
      at: row.created_at,
      userId: row.user_id,
      kind: "scope_created",
      summary: scopeSummary("created", row.name, row.picks),
    });
    const created = atMs(row.created_at);
    const updated = atMs(row.updated_at);
    if (created !== null && updated !== null && updated - created > SAME_WRITE_MS) {
      items.push({
        id: `scope-updated:${row.id}`,
        at: row.updated_at,
        userId: row.user_id,
        kind: "scope_updated",
        summary: scopeSummary("edited", row.name, row.picks),
      });
    }
  }

  for (const stamp of input.signIns ?? []) {
    const iso = stamp.at;
    const at = iso ? atMs(iso) : null;
    if (!iso || at === null) continue;
    const already = items.some(
      (item) =>
        item.kind === "sign_in" &&
        item.userId === stamp.userId &&
        Math.abs((atMs(item.at) ?? 0) - at) <= SIGN_IN_DEDUPE_MS,
    );
    if (already) continue;
    items.push({
      id: `last-sign-in:${stamp.userId}`,
      at: iso,
      userId: stamp.userId,
      kind: "sign_in",
      summary: signInSummary(stamp.providers),
    });
  }

  const userId = options?.userId;
  const filtered = userId ? items.filter((item) => item.userId === userId) : items;
  filtered.sort((a, b) => (atMs(b.at) ?? 0) - (atMs(a.at) ?? 0) || b.id.localeCompare(a.id));
  return filtered.slice(0, options?.limit ?? ACTIVITY_LIMIT);
}
