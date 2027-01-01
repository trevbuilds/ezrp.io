/**
 * Saved projects: a signed-in user's Map → Scope → Plan → Deliver work, kept
 * in their account so it outlives the tab and follows them to other devices.
 *
 * Signed out, nothing changes: the work lives in this tab's sessionStorage and
 * is gone when the tab closes. Signed in, every change is also written to one
 * row of `saved_projects`, debounced. The raw files a person dropped in are
 * never saved, only what was made from them.
 *
 * The browser talks to the table directly; row level security limits every
 * operation to the owner's rows (see supabase/migrations).
 */

import type { QueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";

import { supabase } from "@/integrations/supabase/client";
import { getAuthState } from "@/lib/auth";
import {
  logActivity,
  withActivity,
  type ActivityArea,
  type ActivityKind,
} from "@/lib/import/activity";
import {
  emptySession,
  getSession,
  resetSession,
  setSession,
  settle,
  subscribeSession,
  type ProjectMeta,
  type Session,
} from "@/lib/import/session";

export type SavedProject = {
  id: string;
  name: string | null;
  data: Partial<Session>;
  /** The person's own details, including whether it is archived. */
  meta: ProjectMeta;
  createdAt: string;
  updatedAt: string;
};

export const projectsKey = (userId: string) => ["saved-projects", userId] as const;

// Untyped until Lovable regenerates the Database type from the schema.
const table = () => (supabase as unknown as SupabaseClient).from("saved_projects");

const COLUMNS = "id,name,data,created_at,updated_at";
// Stage signals are small jsonb paths. The list must not pull maps.
const LIST_COLUMNS = [
  "id",
  "name",
  "created_at",
  "updated_at",
  "meta:data->project",
  "scope_status:data->scope->>status",
  "plan_status:data->plan->>status",
  "benefits_status:data->benefits->>status",
  "benefit_track:data->benefitTrack",
  "tracker_tasks:data->tracker->tasks",
  "tracker_risks:data->tracker->risks",
  "response_about:data->response->about",
].join(",");

function nonEmptyRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  return Object.keys(record).length > 0 ? record : null;
}

/** List rows store phase status as text. Accept a JSON string too. */
function phaseStatus(value: unknown): "done" | "working" | null {
  const text = typeof value === "string" ? value.trim().replace(/^"|"$/g, "") : "";
  return text === "done" || text === "working" ? text : null;
}

/**
 * A list row has no session blob. Mirror the stage columns into the same
 * shape `portfolioStage` reads, so the homepage can name Map through Benefit
 * without downloading every map.
 */
function sessionFromListSignals(value: Record<string, unknown>): Partial<Session> {
  const data: Partial<Session> = {};
  const scopeStatus = phaseStatus(value["scope_status"]);
  const planStatus = phaseStatus(value["plan_status"]);
  const benefitsStatus = phaseStatus(value["benefits_status"]);
  if (scopeStatus) {
    data.scope = { status: scopeStatus, data: {} } as Session["scope"];
  }
  if (planStatus) {
    data.plan = { status: planStatus, data: {} } as Session["plan"];
  }
  if (benefitsStatus) {
    data.benefits = { status: benefitsStatus, data: {} } as Session["benefits"];
  }
  const track = nonEmptyRecord(value["benefit_track"]);
  if (track) data.benefitTrack = track as Session["benefitTrack"];
  const tasks = nonEmptyRecord(value["tracker_tasks"]);
  const risks = nonEmptyRecord(value["tracker_risks"]);
  if (tasks || risks) {
    data.tracker = {
      tasks: (tasks ?? {}) as Session["tracker"]["tasks"],
      risks: (risks ?? {}) as Session["tracker"]["risks"],
    };
  }
  const about = nonEmptyRecord(value["response_about"]);
  if (about) data.response = { about } as unknown as NonNullable<Session["response"]>;
  return data;
}

function toProject(row: unknown): SavedProject {
  const value = row as Record<string, unknown> | null;
  if (!value || typeof value["id"] !== "string") throw new Error("Unexpected saved project row");
  const data =
    value["data"] && typeof value["data"] === "object"
      ? (value["data"] as Partial<Session>)
      : sessionFromListSignals(value);
  const meta =
    value["meta"] && typeof value["meta"] === "object"
      ? (value["meta"] as ProjectMeta)
      : (data.project ?? {});
  return {
    id: value["id"],
    name: typeof value["name"] === "string" ? value["name"] : null,
    data,
    meta,
    createdAt: String(value["created_at"]),
    updatedAt: String(value["updated_at"]),
  };
}

/** The list for "My work": each project's title and dates, not the whole thing. */
export async function listProjects(): Promise<SavedProject[]> {
  const { data, error } = await table()
    .select(LIST_COLUMNS)
    .order("updated_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []).map(toProject);
}

async function fetchProject(id: string): Promise<SavedProject> {
  const { data, error } = await table().select(COLUMNS).eq("id", id).single();
  if (error) throw error;
  return toProject(data);
}

async function latestProject(): Promise<SavedProject | null> {
  const { data, error } = await table()
    .select(COLUMNS)
    .order("updated_at", { ascending: false })
    .limit(10);
  if (error) throw error;
  const live = (data ?? []).map(toProject).find((p) => !p.data.project?.deletedAt);
  return live ?? null;
}

/**
 * Delete a project. It is hidden at once and can be restored for
 * RETENTION_DAYS, after which the daily purge removes it for good.
 */
export async function deleteProject(id: string): Promise<void> {
  await setDeleted(id, new Date().toISOString());
  if (link?.id === id) startNewProject({ discard: true });
}

/** Bring a deleted project back before it is purged. */
export const restoreProject = (id: string) => setDeleted(id, undefined);

async function setDeleted(id: string, deletedAt: string | undefined): Promise<void> {
  const project = await fetchProject(id);
  const meta = { ...project.data.project };
  if (deletedAt) meta.deletedAt = deletedAt;
  else delete meta.deletedAt;
  const data = {
    ...project.data,
    project: meta,
    ...withActivity(
      project.data,
      deletedAt ? "deleted" : "undeleted",
      "Project",
      deletedAt ? "Deleted the project" : "Restored the deleted project",
    ),
  };
  const { error } = await table().update({ data }).eq("id", id);
  if (error) throw error;
}

const archiveEntry = (archived: boolean): [ActivityKind, ActivityArea, string] =>
  archived
    ? ["archived", "Project", "Archived the project"]
    : ["unarchived", "Project", "Brought the project back from the archive"];

/** Archive or bring back the project open in this tab. */
export function archiveOpenProject(archived: boolean) {
  setSession((s) => ({ project: { ...s.project, archived } }));
  logActivity(...archiveEntry(archived));
}

/**
 * Archive or bring back a project. The one open in this tab changes through
 * the session (and saves as usual); any other is updated in place.
 */
export async function setArchived(id: string, archived: boolean): Promise<void> {
  if (link?.id === id) {
    archiveOpenProject(archived);
    return;
  }
  const project = await fetchProject(id);
  const data = {
    ...project.data,
    project: { ...project.data.project, archived },
    ...withActivity(project.data, ...archiveEntry(archived)),
  };
  const { error } = await table().update({ data }).eq("id", id);
  if (error) throw error;
}

// ---------------------------------------------------------------- titles

/**
 * What to call a project. The programme's own name once the plan or scope has
 * one, because that is what the sponsor calls it; before that, the organisation
 * and how much was mapped. Worked out on every save and stored as the row's
 * name, so the list needn't fetch the maps.
 */
export function projectTitle(data: Partial<Session>): string {
  const clip = (t: string) => (t.length > 160 ? `${t.slice(0, 157)}…` : t);
  const own = data.project?.name?.trim();
  if (own) return clip(own);
  if (data.response) {
    const { title, buyer } = data.response.about;
    return clip(`Response: ${[buyer, title].filter(Boolean).join(", ") || "untitled request"}`);
  }
  const org = data.intake?.organisation?.trim();
  const named = data.plan?.data?.name?.trim() || data.scope?.data?.title?.trim();
  if (named)
    return clip(
      org && !named.toLowerCase().includes(org.toLowerCase()) ? `${org}: ${named}` : named,
    );
  const maps = (data.runs ?? []).filter((r) => r.status === "done").map((r) => r.name);
  const what =
    maps.length === 0
      ? "Untitled project"
      : maps.length <= 2
        ? maps.join(" and ")
        : `${maps.length} processes mapped`;
  return clip(org ? `${org}: ${what}` : what);
}

// ---------------------------------------------------------------- what gets saved

export const hasWork = (s: Session) =>
  s.outline !== null || s.runs.some((r) => r.status === "done") || !!s.response?.asks.length;

/** Something is still streaming in: wait for it to land rather than save half of it. */
const busy = (s: Session) =>
  s.outlineStatus === "reading" ||
  s.runs.some((r) => r.status === "queued" || r.status === "drawing") ||
  s.scope.status === "working" ||
  s.gotchas.status === "working" ||
  s.plan.status === "working" ||
  s.connects.status === "working" ||
  s.registers.status === "working" ||
  s.tests.status === "working" ||
  s.benefits.status === "working" ||
  Object.values(s.blueprints).some((b) => b.status === "working") ||
  Object.values(s.futures ?? {}).some((f) => f.status === "working") ||
  Object.values(s.papers ?? {}).some((p) => p.status === "working");

/** The session minus the person's own files, which never leave the browser. */
export function snapshot(s: Session): Partial<Session> {
  const { workbooks: _files, excluded: _excluded, responseFiles: _response, ...rest } = s;
  return rest;
}

// ---------------------------------------------------------------- which row this tab writes to

type Link = { user: string; id: string };
const LINK_KEY = "ezrp-project-link-v1";
const RESTORED_KEY = "ezrp-project-restored-v1";

function readLink(): Link | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(LINK_KEY);
    return raw ? (JSON.parse(raw) as Link) : null;
  } catch {
    return null;
  }
}

let link: Link | null = readLink();

function setLink(next: Link | null) {
  link = next;
  try {
    if (next) sessionStorage.setItem(LINK_KEY, JSON.stringify(next));
    else sessionStorage.removeItem(LINK_KEY);
  } catch {
    /* storage full or blocked: the link just won't survive a reload */
  }
  notify();
}

export const currentProjectId = () => link?.id ?? null;

// ---------------------------------------------------------------- save status

export type SaveStatus = "idle" | "saving" | "saved" | "error";
let status: SaveStatus = "idle";
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
function setStatus(next: SaveStatus) {
  if (status === next) return;
  status = next;
  notify();
}

export function useProjectSaveStatus(): SaveStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
    () => "idle",
  );
}

// ---------------------------------------------------------------- the engine

let userId: string | null = null;
let queryClient: QueryClient | null = null;
let lastSaved: string | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let unsubscribe: (() => void) | null = null;
let saving: Promise<void> | null = null;

export function attachProjectQueryClient(client: QueryClient) {
  queryClient = client;
}

function schedule(delay = 1500) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void save(), delay);
}

async function save(): Promise<void> {
  timer = null;
  if (!userId) return;
  // An account waiting to be deleted saves nothing new.
  const auth = getAuthState();
  if (auth.status === "signed-in" && auth.deletionRequestedAt) return;
  if (saving) {
    await saving;
    return save();
  }
  const s = getSession();
  if (!hasWork(s)) {
    // Started again: the next piece of work is a new project, not this one.
    if (link) setLink(null);
    lastSaved = null;
    return;
  }
  if (busy(s)) return; // the change that ends the stream schedules the save
  const data = snapshot(s);
  const body = JSON.stringify(data);
  if (link?.user === userId && body === lastSaved) return;
  if (!link || link.user !== userId) setLink({ user: userId, id: crypto.randomUUID() });
  const id = link!.id;
  const owner = userId;
  setStatus("saving");
  saving = (async () => {
    try {
      const { error } = await table().upsert(
        { id, name: projectTitle(data), data },
        { onConflict: "id" },
      );
      if (error) throw error;
      lastSaved = body;
      setStatus("saved");
      void queryClient?.invalidateQueries({ queryKey: projectsKey(owner) });
    } catch (error) {
      console.error(error);
      setStatus("error");
      schedule(15_000);
    } finally {
      saving = null;
    }
  })();
  await saving;
}

/** Push any pending change now, e.g. when the tab is being hidden. */
export function flushProject() {
  if (timer) {
    clearTimeout(timer);
    void save();
  }
}

/** Put a saved project into this tab and carry on saving to it. */
export async function openProject(id: string): Promise<void> {
  const project = await fetchProject(id);
  load(project);
}

/**
 * Saves what is on screen to the project it belongs to, without waiting, just
 * before this tab moves on. Work still being generated goes back to its last
 * finished version. Without this, the last second or two of edits were lost.
 */
function keepBeforeLeaving() {
  if (timer) clearTimeout(timer);
  timer = null;
  const auth = getAuthState();
  if (!userId || (auth.status === "signed-in" && auth.deletionRequestedAt)) return;
  const now = getSession();
  if (!hasWork(now)) return;
  const data = snapshot(settle(now));
  if (link?.user === userId && JSON.stringify(data) === lastSaved) return;
  const owner = userId;
  const id = link?.user === owner ? link.id : crypto.randomUUID();
  const before = saving ?? Promise.resolve();
  void before.then(async () => {
    const { error } = await table().upsert(
      { id, name: projectTitle(data), data },
      { onConflict: "id" },
    );
    if (error) console.error(error);
    else void queryClient?.invalidateQueries({ queryKey: projectsKey(owner) });
  });
}

function load(project: SavedProject) {
  if (!userId) return;
  if (link?.id !== project.id) keepBeforeLeaving();
  const data = { ...project.data, workbooks: [], excluded: [] } as Partial<Session>;
  setLink({ user: userId, id: project.id });
  resetSession();
  setSession(data);
  setSession((s) => settle(s));
  lastSaved = JSON.stringify(snapshot(getSession()));
  setStatus("saved");
}

/**
 * Moves some maps into a project of their own, e.g. when safety files ended
 * up in a finance project. The new project starts from those maps (and the
 * organisation details); its scope, plan and the rest are made fresh there.
 * Signed out there is nowhere to keep a second project, so this returns null
 * and the caller just takes the maps out.
 */
export async function splitProject(ids: string[], name: string): Promise<string | null> {
  if (!userId) return null;
  const s = getSession();
  const keep = new Set(ids);
  const runs = s.runs.filter((r) => keep.has(r.id));
  if (!runs.length) return null;
  const blank = emptySession();
  const data: Partial<Session> = {
    ...snapshot(blank),
    intake: s.intake,
    outline: s.outline
      ? {
          ...s.outline,
          title: name,
          processes: s.outline.processes.filter((p) => keep.has(p.id)),
          ...(s.outline.links
            ? { links: s.outline.links.filter((l) => keep.has(l.from) && keep.has(l.to)) }
            : {}),
        }
      : null,
    outlineStatus: s.outlineStatus,
    chosen: s.chosen.filter((id) => keep.has(id)),
    runs,
    startedAt: s.startedAt,
    fitOk: true,
    project: { name },
  };
  const id = crypto.randomUUID();
  const { error } = await table().insert({ id, name: projectTitle(data), data });
  if (error) throw error;
  void queryClient?.invalidateQueries({ queryKey: projectsKey(userId) });
  return id;
}

/**
 * Leave the current project: the tab empties and the next work is a new
 * project. What is on screen is saved first, unless it is being deleted.
 */
export function startNewProject({ discard = false }: { discard?: boolean } = {}) {
  if (!discard) keepBeforeLeaving();
  if (timer) clearTimeout(timer);
  timer = null;
  setLink(null);
  lastSaved = null;
  resetSession();
  setStatus("idle");
}

/**
 * Called when who is signed in changes. On sign-in, work done while signed
 * out is saved into the account; an empty tab picks up the latest project
 * instead, once per tab, so a reload after "Start again" doesn't undo it.
 */
export async function setProjectUser(next: string | null) {
  if (next === userId) return;
  userId = next;
  if (!next) {
    unsubscribe?.();
    unsubscribe = null;
    if (timer) clearTimeout(timer);
    timer = null;
    lastSaved = null;
    setStatus("idle");
    return;
  }
  if (link && link.user !== next) setLink(null);
  unsubscribe ??= subscribeSession(() => schedule());

  const s = getSession();
  let restored = false;
  try {
    restored = sessionStorage.getItem(RESTORED_KEY) === next;
    sessionStorage.setItem(RESTORED_KEY, next);
  } catch {
    /* ignore */
  }
  if (hasWork(s)) {
    schedule(300);
    return;
  }
  if (restored) return;
  const auth = getAuthState();
  if (auth.status === "signed-in" && auth.deletionRequestedAt) return;
  try {
    const project = link ? await fetchProject(link.id) : await latestProject();
    // Only if the tab is still empty and the same person is still signed in.
    if (project && userId === next && !hasWork(getSession())) load(project);
  } catch (error) {
    // Most likely the table isn't there yet. Mapping must keep working.
    console.error(error);
  }
}

/**
 * Signing out: once the work is safe in the account, this tab lets it go, so
 * the next person on this browser doesn't inherit it. If the last save failed,
 * the work stays in the tab rather than being lost.
 */
export function forgetProjectOnSignOut() {
  const s = getSession();
  const safe = !hasWork(s) || (status === "saved" && timer === null && !busy(s));
  setLink(null);
  lastSaved = null;
  try {
    sessionStorage.removeItem(RESTORED_KEY);
  } catch {
    /* ignore */
  }
  if (safe) resetSession();
}
