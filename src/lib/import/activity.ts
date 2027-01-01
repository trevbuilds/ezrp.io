/**
 * The project's activity log: who did what, and when, in plain sentences a
 * programme office can read and export. It belongs to the project, not to a
 * scenario, so switching futures never splits or hides it.
 *
 * It is written in the browser and saved with the project. It is a working
 * record, not tamper-proof evidence. Never put file contents, prompts, tokens
 * or keys in an entry.
 */
import { getAuthState } from "@/lib/auth";
import { SAMPLE_NAME } from "@/content/sample-project/name";
import { track, type FunnelStep } from "@/lib/funnel";
import { onDownload } from "@/lib/zip-write";
import { sameProject } from "./project-epoch";
import { getSession, setSession, type Session } from "./session";

export const ACTIVITY_AREAS = [
  "Project",
  "Map",
  "Scope",
  "Plan",
  "Deliver",
  "Benefit",
  "Change control",
  "Export",
  "Connection",
] as const;
export type ActivityArea = (typeof ACTIVITY_AREAS)[number];

export type ActivityKind =
  | "files-added"
  | "source-removed"
  | "details-changed"
  | "archived"
  | "unarchived"
  | "deleted"
  | "undeleted"
  | "scenario-created"
  | "scenario-switched"
  | "scenario-renamed"
  | "scenario-removed"
  | "maps-drawn"
  | "maps-redrawn"
  | "map-removed"
  | "map-restored"
  | "generated"
  | "regenerated"
  | "version-restored"
  | "stopped"
  | "sources-checked"
  | "chat-edit"
  | "row-edited"
  | "baselined"
  | "baseline-restored"
  | "change-raised"
  | "change-moved"
  | "change-rejected"
  | "change-implemented"
  | "downloaded"
  | "sent-to-jira"
  | "published-to-confluence"
  | "brought-from-microsoft"
  | "saved-to-microsoft"
  | "connected"
  | "disconnected"
  | "place-watched"
  | "place-changed"
  | "place-removed"
  | "place-restored"
  | "place-checked"
  | "item-skipped"
  | "item-restored"
  | "impact-assessed"
  | "impact-noted"
  | "impact-dismissed"
  | "impact-restored"
  | "shared"
  | "share-changed"
  | "share-removed"
  | "merged";

export type ActivityEntry = {
  id: string;
  /** When it happened (ISO). */
  at: string;
  /** The signed-in account's email, else "Not signed in". */
  who: string;
  kind: ActivityKind;
  area: ActivityArea;
  /** One plain past-tense sentence. */
  text: string;
  detail?: string;
};

type Log = Pick<Session, "activity" | "activityDropped">;

/** The most entries kept. Past this the oldest go, and are counted. */
export const MAX_ACTIVITY = 2000;

export const NOT_SIGNED_IN = "Not signed in";

/** The signed-in account, as an entry names it. */
export function whoNow(): string {
  const auth = getAuthState();
  if (auth.status !== "signed-in") return NOT_SIGNED_IN;
  return auth.email ?? auth.name ?? "Signed in, no email on the account";
}

/** The log with one more entry, for a saved project that isn't the one open. Changes nothing itself. */
export function withActivity(
  log: Log,
  kind: ActivityKind,
  area: ActivityArea,
  text: string,
  detail?: string,
): Required<Log> {
  const entry: ActivityEntry = {
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    who: whoNow(),
    kind,
    area,
    text,
    ...(detail?.trim() ? { detail: detail.trim() } : {}),
  };
  const all = [...(log.activity ?? []), entry];
  const over = Math.max(0, all.length - MAX_ACTIVITY);
  return {
    activity: over ? all.slice(over) : all,
    activityDropped: (log.activityDropped ?? 0) + over,
  };
}

/** Records something that has just happened to the open project. Never throws. */
export function logActivity(
  kind: ActivityKind,
  area: ActivityArea,
  text: string,
  detail?: string,
): void {
  if (import.meta.env.SSR || typeof sessionStorage === "undefined") return;
  try {
    setSession((s) => withActivity(s, kind, area, text, detail));
  } catch (error) {
    // The work it describes has already been done: a log must not undo that.
    console.error(error);
  }
}

/** True once files have been read or a map drawn: there is a project to log against. */
export const projectOpen = (s: Session = getSession()) =>
  s.outline !== null || s.runs.some((r) => r.status === "done");

/** "A, B and C", or "A, B, C, D, E and 4 more" when there are many. */
export function listed(names: string[], most = 5): string {
  if (names.length > most)
    return `${names.slice(0, most).join(", ")} and ${names.length - most} more`;
  if (names.length < 2) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** Every name, one per line, for the detail of an entry whose sentence shortened the list. */
export const allNames = (names: string[]) => (names.length > 5 ? names.join("\n") : undefined);

/** Counts a step towards the visitor funnel, unless the open project is the ready-made sample. */
export function trackOwn(step: FunnelStep) {
  if (getSession().project?.name !== SAMPLE_NAME) track(step);
}

// Every file a project hands over goes through downloadBlob, one call a file.
// A zip is one call, so what is inside it isn't logged file by file.
onDownload((fileName) => {
  if (projectOpen()) logActivity("downloaded", "Export", `Downloaded ${fileName}`);
  if (projectOpen()) trackOwn("export");
});

// ---------------------------------------------------------------- typed edits

/**
 * Turns typing into one entry. Call `note` on each change and `commit` when the
 * person leaves the field: only fields that ended up different are recorded.
 */
export function editLog() {
  let fields = new Map<string, { was: string; now: string }>();
  let here = sameProject();
  return {
    note(label: string, was: string | undefined, now: string | undefined) {
      if (!fields.size) here = sameProject();
      fields.set(label, { was: fields.get(label)?.was ?? was ?? "", now: now ?? "" });
    },
    commit() {
      const changed = [...fields].filter(([, f]) => f.was.trim() !== f.now.trim());
      fields = new Map();
      // The tab has moved to another project: the edit doesn't belong in its log.
      if (!changed.length || !here()) return;
      logActivity(
        "details-changed",
        "Project",
        `Changed the project details: ${listed(
          changed.map(([label]) => label),
          10,
        )}`,
      );
    },
  };
}

/** What the project's own answers are called in the log. */
export const DETAIL_LABELS = {
  name: "project name",
  description: "what it's for",
  sponsor: "sponsor",
  phase: "phase",
  organisation: "organisation",
  role: "your role",
  industry: "industry",
  size: "size",
  vendor: "heading to",
  golive: "target go-live",
} as const;
