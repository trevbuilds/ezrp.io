/**
 * The browser side of the generation allowance (see allowance.server.ts).
 *
 * aiFetch is fetch for the AI endpoints: it sends the signed-in user's token
 * so the server can tell an account from a visitor, and when the server says
 * "sign in" or "limit reached" it raises a prompt the root shows, as well as
 * failing the call with the server's message like any other error.
 */

import { useSyncExternalStore } from "react";

import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/funnel";

export type AllowanceCode =
  | "sign_in_required"
  | "guest_map_limit"
  | "guest_week_limit"
  | "week_limit"
  | "hour_limit"
  | "no_credits"
  | "busy"
  | "daily_share"
  | "guest_daily_share";

export type AllowancePrompt = { code: AllowanceCode; message: string };

let prompt: AllowancePrompt | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function useAllowancePrompt(): AllowancePrompt | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => prompt,
    () => null,
  );
}

export function dismissAllowancePrompt() {
  if (!prompt) return;
  prompt = null;
  notify();
}

const CODES = new Set<string>([
  "sign_in_required",
  "guest_map_limit",
  "guest_week_limit",
  "week_limit",
  "hour_limit",
  "no_credits",
  "busy",
  "daily_share",
  "guest_daily_share",
]);

/** "{when}" in a server message, in the visitor's own time: "3:40 pm" today, else "Tue 15 Dec". */
function fillWhen(message: string, resetsAt: string | null | undefined): string {
  if (!message.includes("{when}")) return message;
  const at = resetsAt ? new Date(resetsAt) : null;
  if (!at || Number.isNaN(at.getTime())) return message.replace("{when}", "later");
  const sameDay = at.toDateString() === new Date().toDateString();
  const text = sameDay
    ? new Intl.DateTimeFormat("en-AU", { hour: "numeric", minute: "2-digit" }).format(at)
    : new Intl.DateTimeFormat("en-AU", { weekday: "short", day: "numeric", month: "short" }).format(
        at,
      );
  return message.replace("{when}", text);
}

async function token(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

const OWN_KEY = "ezrp-ai-key";
const keyListeners = new Set<() => void>();

/** The visitor's own AI key, kept only in this browser. */
export function getOwnKey(): string | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(OWN_KEY);
  } catch {
    return null;
  }
}

/** Save (or, with null, forget) the visitor's own AI key in this browser. */
export function setOwnKey(key: string | null) {
  try {
    if (key) localStorage.setItem(OWN_KEY, key.trim());
    else localStorage.removeItem(OWN_KEY);
  } catch {
    // Private mode or storage off: nothing to keep.
  }
  keyListeners.forEach((l) => l());
}

export function useOwnKey(): string | null {
  return useSyncExternalStore(
    (l) => {
      keyListeners.add(l);
      return () => keyListeners.delete(l);
    },
    getOwnKey,
    () => null,
  );
}

/** Looks like a key the AI provider issues. The server checks it again. */
export const looksLikeKey = (key: string) => /^sk-ant-[A-Za-z0-9_-]{20,200}$/.test(key.trim());

/** fetch for /api/import-map, /api/read-file and /api/chat. */
export async function aiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const bearer = await token();
  if (bearer) headers.set("authorization", `Bearer ${bearer}`);
  const own = getOwnKey();
  if (own) headers.set("x-ai-key", own);
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401 || res.status === 402 || res.status === 429 || res.status === 503) {
    const body = (await res
      .clone()
      .json()
      .catch(() => null)) as { code?: string; message?: string; resetsAt?: string | null } | null;
    if (body?.code && CODES.has(body.code)) {
      const message = fillWhen(body.message ?? "", body.resetsAt);
      prompt = { code: body.code as AllowanceCode, message };
      track("wall", body.code);
      notify();
      // Callers read the message from the body: hand them the filled-in one.
      return Response.json({ ...body, message }, { status: res.status });
    }
  }
  return res;
}
