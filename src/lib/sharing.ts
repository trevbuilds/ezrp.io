/**
 * Who else can open a project, and what they have approved.
 *
 * The rules are the database's (supabase/migrations/20270101000000): this only
 * asks. An invitation is a link the owner passes on. It carries a secret that
 * is kept nowhere else, and works once, for the address it was made for.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";

export const SHARE_ROLES = ["view", "approve", "edit"] as const;
export type ShareRole = (typeof SHARE_ROLES)[number];
export const roleLabel: Record<ShareRole, string> = {
  view: "Can view",
  approve: "Can approve",
  edit: "Can edit",
};
export const roleMeans: Record<ShareRole, string> = {
  view: "Reads and downloads everything. Changes nothing.",
  approve: "Reads everything, and approves or declines work under their own name.",
  edit: "Changes anything in the project. Can't approve, share, archive or delete it.",
};

export type Member = {
  id: string;
  email: string;
  role: ShareRole;
  userId: string | null;
  name: string | null;
  expiresAt: string;
  acceptedAt: string | null;
};

export type Approval = {
  id: string;
  item: string;
  title: string;
  fingerprint: string;
  decision: "approved" | "declined";
  note: string | null;
  name: string | null;
  email: string | null;
  at: string;
};

const db = () => supabase as unknown as SupabaseClient;

export const membersKey = (projectId: string) => ["project-members", projectId] as const;
export const approvalsKey = (projectId: string) => ["project-approvals", projectId] as const;

/** The tables or functions aren't in the database yet. */
export const notSwitchedOn = (error: unknown) =>
  ["42P01", "42883", "PGRST202", "PGRST205"].includes(
    String((error as { code?: string } | null)?.code),
  );

export async function listMembers(projectId: string): Promise<Member[]> {
  const { data, error } = await db()
    .from("project_members")
    .select("id,email,role,user_id,name,expires_at,accepted_at")
    .eq("project_id", projectId)
    .is("removed_at", null)
    .order("created_at");
  if (error) throw error;
  return ((data ?? []) as Record<string, unknown>[]).map((m) => ({
    id: String(m["id"]),
    email: String(m["email"]),
    role: m["role"] as ShareRole,
    userId: (m["user_id"] as string | null) ?? null,
    name: (m["name"] as string | null) ?? null,
    expiresAt: String(m["expires_at"]),
    acceptedAt: (m["accepted_at"] as string | null) ?? null,
  }));
}

const hex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");

async function newToken() {
  const token = hex(crypto.getRandomValues(new Uint8Array(24)));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return { token, token_hash: hex(new Uint8Array(digest)) };
}

/** After the #, so the secret never reaches a server log. */
const linkFor = (token: string) => `${window.location.origin}/app/join#${token}`;

export const cleanEmail = (text: string) => text.trim().toLowerCase();
export const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());

/** Invites an address and returns the link to pass on. It can't be shown again. */
export async function invite(projectId: string, email: string, role: ShareRole): Promise<string> {
  const { token, token_hash } = await newToken();
  const { error } = await db()
    .from("project_members")
    .insert({ project_id: projectId, email: cleanEmail(email), role, token_hash });
  if (error) throw error;
  return linkFor(token);
}

/** A fresh link for somebody who hasn't joined. The old one stops working. */
export async function renewLink(memberId: string): Promise<string> {
  const { token, token_hash } = await newToken();
  const expires_at = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
  await change(memberId, { token_hash, expires_at });
  return linkFor(token);
}

export const setRole = (memberId: string, role: ShareRole) => change(memberId, { role });
export const removeMember = (memberId: string) =>
  change(memberId, { removed_at: new Date().toISOString() });

async function change(memberId: string, patch: Record<string, unknown>) {
  const { data, error } = await db()
    .from("project_members")
    .update(patch)
    .eq("id", memberId)
    .select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("Nothing was changed");
}

export type JoinResult =
  | { status: "ok"; project_id: string; role: ShareRole }
  | { status: "signed-out" | "not-found" | "wrong-account" | "expired" };

export async function joinProject(token: string): Promise<JoinResult> {
  const { data, error } = await db().rpc("accept_project_share", { token });
  if (error) throw error;
  return data as JoinResult;
}

export async function leaveProject(projectId: string): Promise<void> {
  const { error } = await db().rpc("leave_project", { project: projectId });
  if (error) throw error;
}

/** Every decision recorded on a project, newest first. */
export async function listApprovals(projectId: string): Promise<Approval[]> {
  const { data, error } = await db()
    .from("project_approvals")
    .select("id,item,title,fingerprint,decision,note,name,email,created_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw error;
  return ((data ?? []) as Record<string, unknown>[]).map((a) => ({
    id: String(a["id"]),
    item: String(a["item"]),
    title: String(a["title"]),
    fingerprint: String(a["fingerprint"]),
    decision: a["decision"] as Approval["decision"],
    note: (a["note"] as string | null) ?? null,
    name: (a["name"] as string | null) ?? null,
    email: (a["email"] as string | null) ?? null,
    at: String(a["created_at"]),
  }));
}

export async function decide(
  projectId: string,
  d: Pick<Approval, "item" | "title" | "fingerprint" | "decision"> & { note?: string },
): Promise<void> {
  const note = d.note?.trim();
  const { error } = await db()
    .from("project_approvals")
    .insert({
      project_id: projectId,
      item: d.item,
      title: d.title.slice(0, 300),
      fingerprint: d.fingerprint,
      decision: d.decision,
      ...(note ? { note: note.slice(0, 2000) } : {}),
    });
  if (error) throw error;
}

export const signedBy = (a: Pick<Approval, "name" | "email">) =>
  a.name && a.email ? `${a.name} (${a.email})` : (a.name ?? a.email ?? "Account since deleted");
