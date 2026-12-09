/** Pure checks for the admin allow-list, presence window and activity feed. No database. */
import assert from "node:assert/strict";

import {
  ADMIN_DENIED,
  DEFAULT_ADMIN_EMAIL,
  RECENT_MS,
  deletionStamp,
  displayName,
  generationSummary,
  isAdminEmail,
  isMissingRelation,
  isRecentlyActive,
  matchesUserQuery,
  mergeActivity,
  parseAdminEmails,
  projectSummary,
  providersFromClaims,
  providersLabel,
  requireListedEmail,
  scopeSummary,
  signInSummary,
  tally,
  toAdminUser,
  userIdFromUsageSubject,
  type AdminCounts,
} from "../src/lib/admin.ts";

const allow = parseAdminEmails(undefined);
assert.deepEqual(allow, [DEFAULT_ADMIN_EMAIL]);
assert.deepEqual(parseAdminEmails("  "), [DEFAULT_ADMIN_EMAIL]);
assert.deepEqual(parseAdminEmails(null), [DEFAULT_ADMIN_EMAIL]);
assert.deepEqual(
  parseAdminEmails(" Trevin@Nimaladasa.org , other@example.com, trevin@nimaladasa.org, "),
  ["trevin@nimaladasa.org", "other@example.com"],
);
console.log("PASS: admin allow-list defaults, trims and de-duplicates");

assert.equal(isAdminEmail("Trevin@nimaladasa.org", allow), true);
assert.equal(isAdminEmail("someone@example.com", allow), false);
assert.equal(isAdminEmail(null, allow), false);
assert.equal(isAdminEmail("  ", allow), false);
assert.throws(() => requireListedEmail("nope@example.com", allow), { message: ADMIN_DENIED });
requireListedEmail(`  ${DEFAULT_ADMIN_EMAIL.toUpperCase()}  `, allow);
console.log("PASS: only a listed email is an admin");

const now = Date.parse("2026-12-09T04:00:00.000Z");
assert.equal(isRecentlyActive(null, null, now), false);
assert.equal(isRecentlyActive(new Date(now - RECENT_MS).toISOString(), null, now), true);
assert.equal(isRecentlyActive(new Date(now - RECENT_MS - 1).toISOString(), null, now), false);
assert.equal(isRecentlyActive(null, new Date(now - 60_000).toISOString(), now), true);
assert.equal(isRecentlyActive(new Date(now + 10 * 60_000).toISOString(), null, now), false);
assert.equal(isRecentlyActive("not-a-date", null, now), false);
console.log("PASS: active means seen or signed in within 15 minutes");

assert.deepEqual(providersFromClaims({ app_metadata: { providers: ["google", "email"] } }), [
  "google",
  "email",
]);
assert.deepEqual(providersFromClaims({ app_metadata: { provider: "email" } }), ["email"]);
assert.deepEqual(providersFromClaims({}), ["email"]);
assert.equal(providersLabel(["google", "email"]), "Google, Email");
assert.equal(providersLabel([]), "Email");
assert.equal(signInSummary(["lovable"]), "Signed in with Lovable");
console.log("PASS: sign-in methods read from the session and label cleanly");

assert.equal(displayName("  Ada  ", { full_name: "Other" }), "Ada");
assert.equal(displayName("  ", { full_name: "Ada Lovelace" }), "Ada Lovelace");
assert.equal(displayName(null, { name: "Ada" }), "Ada");
assert.equal(displayName(null, null), null);
assert.equal(
  deletionStamp({ ezrp_deletion_requested_at: "2026-01-01T00:00:00.000Z" }),
  "2026-01-01T00:00:00.000Z",
);
assert.equal(deletionStamp({}), null);
console.log("PASS: display name prefers the profile, then the sign-in metadata");

assert.equal(matchesUserQuery({ email: "Ada@Example.com", name: "Ada" }, " ada@ "), true);
assert.equal(matchesUserQuery({ email: "a@b.c", name: "Ada" }, "nope"), false);
assert.equal(matchesUserQuery({ email: null, name: null }, ""), true);
assert.deepEqual(
  tally(["a", "b", "a"]),
  new Map([
    ["a", 2],
    ["b", 1],
  ]),
);
const userId = "11111111-1111-1111-1111-111111111111";
assert.equal(userIdFromUsageSubject(`u:${userId}`), userId);
assert.equal(userIdFromUsageSubject(`$:u:${userId}`), null);
assert.equal(userIdFromUsageSubject("v:abc"), null);
console.log("PASS: search, counts and AI subjects only match signed-in users");

assert.equal(projectSummary("created", "  Finance  "), "Created project Finance");
assert.equal(projectSummary("edited", " "), "Edited a project");
assert.equal(scopeSummary("created", "Payroll", 1), "Saved scope Payroll (1 topic)");
assert.equal(scopeSummary("edited", null, 3), "Updated a scope (3 topics)");
assert.equal(generationSummary("map", 2), "Generated a map (2 credits)");
assert.equal(generationSummary("chat", 0), "Asked the guide");
console.log("PASS: project, scope and AI lines read the same way the log writes them");

assert.equal(isMissingRelation(null, "activity_events"), false);
assert.equal(isMissingRelation({ code: "PGRST205", message: "missing" }, "activity_events"), true);
assert.equal(
  isMissingRelation({ message: "relation activity_events does not exist" }, "activity_events"),
  true,
);
assert.equal(isMissingRelation({ message: "permission denied" }, "activity_events"), false);
console.log("PASS: a missing log table is recognised and a real error is not");

const counts: AdminCounts = { projects: 1, scopes: 0, aiRuns: 2, usageRequests: 0, credits: 4 };
const activeUser = toAdminUser({
  id: userId,
  email: "a@b.c",
  name: "Ada",
  signedUpAt: "2026-01-01T00:00:00.000Z",
  lastSignInAt: "2026-01-01T00:00:00.000Z",
  providers: ["google"],
  lastSeenAt: new Date(now - 60_000).toISOString(),
  deletionRequestedAt: null,
  counts,
  now,
});
assert.equal(activeUser.activeRecently, true);
assert.equal("now" in activeUser, false);
console.log("PASS: a user row is active from last seen, without leaking the clock");

const other = "22222222-2222-2222-2222-222222222222";
const feed = mergeActivity(
  {
    logged: [
      {
        id: 1,
        user_id: userId,
        kind: "sign_in",
        summary: "Signed in with Google",
        created_at: "2026-12-09T03:00:00.000Z",
      },
      {
        id: 2,
        user_id: userId,
        kind: "project_created",
        summary: "Created project Finance",
        created_at: "not-a-date",
      },
    ],
    generations: [
      { id: 9, subject: `u:${userId}`, kind: "map", cost: 2, at: "2026-12-09T03:30:00.000Z" },
      { id: 10, subject: `$:u:${userId}`, kind: "map", cost: 40, at: "2026-12-09T03:31:00.000Z" },
      { id: 11, subject: `u:${other}`, kind: "plan", cost: 3, at: "2026-12-09T03:40:00.000Z" },
    ],
    ledger: [
      { id: 3, user_id: userId, kind: "map", charged: 0, created_at: "2026-12-09T03:30:00.000Z" },
      {
        id: 4,
        user_id: userId,
        kind: "grant",
        charged: -26,
        created_at: "2026-12-09T02:00:00.000Z",
      },
      { id: 5, user_id: other, kind: "map", charged: 2, created_at: "2026-12-09T02:30:00.000Z" },
    ],
    requests: [
      {
        id: "req-1",
        user_id: userId,
        status: "declined",
        credits: null,
        created_at: "2026-12-09T01:00:00.000Z",
        decided_at: "2026-12-09T01:30:00.000Z",
      },
    ],
    signIns: [
      { userId, at: "2026-12-09T03:01:00.000Z", providers: ["google"] },
      { userId: other, at: "2026-12-09T00:00:00.000Z", providers: ["email"] },
    ],
    projects: [
      {
        id: "p1",
        user_id: userId,
        name: "Finance",
        created_at: "2026-12-08T00:00:00.000Z",
        updated_at: "2026-12-08T00:00:01.000Z",
      },
      {
        id: "p2",
        user_id: userId,
        name: null,
        created_at: "2026-12-07T00:00:00.000Z",
        updated_at: "2026-12-08T12:00:00.000Z",
      },
    ],
  },
  { limit: 20 },
);

assert.deepEqual(
  feed.map((item) => item.id),
  [
    "ai:11",
    "ai:9",
    "event:1",
    "ledger:5",
    "ledger:4",
    "request-declined:req-1",
    "request:req-1",
    "last-sign-in:22222222-2222-2222-2222-222222222222",
    "project-updated:p2",
    "project-created:p1",
    "project-created:p2",
  ],
);
assert.equal(feed.find((item) => item.id === "ai:9")?.summary, "Generated a map (2 credits)");
assert.equal(feed.find((item) => item.id === "ledger:4")?.summary, "Granted 26 credits");
assert.equal(feed.find((item) => item.id === "ledger:5")?.summary, "Used 2 bonus credits on a map");
assert.equal(
  feed.some((item) => item.id === "ai:10"),
  false,
);
assert.equal(
  feed.some((item) => item.id === "event:2"),
  false,
);
assert.equal(
  feed.some((item) => item.id === "project-updated:p1"),
  false,
);
const mine = mergeActivity(
  {
    generations: [
      { id: 9, subject: `u:${userId}`, kind: "map", cost: 2, at: "2026-12-09T03:30:00.000Z" },
      { id: 11, subject: `u:${other}`, kind: "plan", cost: 3, at: "2026-12-09T03:40:00.000Z" },
    ],
  },
  { userId, limit: 1 },
);
assert.deepEqual(
  mine.map((item) => item.id),
  ["ai:9"],
);
console.log("PASS: the feed is newest first, skips noise, and can be limited to one person");

console.log("All admin portal checks passed.");
