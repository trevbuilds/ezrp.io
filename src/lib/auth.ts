/**
 * Who is signed in, and how to sign in and out.
 *
 * Sign-in is Google through Lovable's OAuth broker, which lives on the site's
 * own domain at /~oauth/initiate. Outside the editor it is a plain redirect to
 * Google and back to the page you left, with the session in the URL hash for
 * the Supabase client to pick up; inside the editor preview it is a popup that
 * hands the tokens back, which is the only case where this code sets the
 * session itself.
 *
 * Signing in is optional everywhere. Nothing here may block a page: the state
 * starts as "loading", and every consumer has to render fine in that state, on
 * the server and during hydration.
 */

import { useSyncExternalStore } from "react";
import type { User } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import { partnerFrom, setPartner } from "@/lib/partner";

export type AuthState =
  | { status: "loading" }
  | { status: "signed-out" }
  | {
      status: "signed-in";
      userId: string;
      email: string | null;
      name: string | null;
      /** Set when the person asked to delete their account; purged after the retention period. */
      deletionRequestedAt: string | null;
    };

const LOADING: AuthState = { status: "loading" };
const SIGNED_OUT: AuthState = { status: "signed-out" };

/** A sign-in problem, and which button it belongs to. */
export type AuthNotice = {
  message: string;
  /** The button that started the attempt, or REDIRECT_SOURCE for a failure that arrived with the page. */
  source: string;
};

/** A sign-in that failed on Google's side arrives with the page, not from a click. */
export const REDIRECT_SOURCE = "redirect";

let state: AuthState = LOADING;
let notice: AuthNotice | null = null;
let started = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

const text = (value: unknown) => (typeof value === "string" && value ? value : null);

function toState(user: User | null): AuthState {
  if (!user) return SIGNED_OUT;
  const meta = user.user_metadata ?? {};
  return {
    status: "signed-in",
    userId: user.id,
    email: user.email ?? null,
    name: text(meta["display_name"]) ?? text(meta["full_name"]) ?? text(meta["name"]),
    deletionRequestedAt: text(meta["ezrp_deletion_requested_at"]),
  };
}

/** Parse one Supabase `sb-*-auth-token` value. Null when it is not a session. */
export function authStateFromStoredSession(raw: string): AuthState | null {
  try {
    let parsed: unknown = JSON.parse(raw);
    if (typeof parsed === "string") parsed = JSON.parse(parsed);
    if (!parsed || typeof parsed !== "object") return null;
    const user = (parsed as { user?: User }).user;
    if (!user || typeof user.id !== "string") return null;
    setPartner(partnerFrom(user.user_metadata?.["ezrp_prefs"]));
    return toState(user);
  } catch {
    return null;
  }
}

/**
 * Client-only. A stored session counts as signed-in before `getUser()` returns,
 * so `/` does not keep the guest tour up during that wait. The server snapshot
 * stays "loading", so hydration still matches the guest HTML.
 */
function readPersistedSession(): AuthState | null {
  if (typeof window === "undefined") return null;
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && /^sb-.+-auth-token$/.test(key)) keys.push(key);
    }
    for (const key of keys) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const next = authStateFromStoredSession(raw);
      if (next?.status === "signed-in") return next;
    }
  } catch {
    return null;
  }
  return null;
}

const persistedSession = readPersistedSession();
if (persistedSession) state = persistedSession;

function sameState(a: AuthState, b: AuthState) {
  if (a.status !== b.status) return false;
  if (a.status !== "signed-in" || b.status !== "signed-in") return true;
  return (
    a.userId === b.userId &&
    a.email === b.email &&
    a.name === b.name &&
    a.deletionRequestedAt === b.deletionRequestedAt
  );
}

function publish(next: AuthState) {
  if (sameState(state, next)) return;
  state = next;
  notify();
}

function setNotice(message: string | null, source = REDIRECT_SOURCE) {
  if (message === null) {
    if (notice === null) return;
    notice = null;
  } else {
    if (notice?.message === message && notice.source === source) return;
    notice = { message, source };
  }
  notify();
}

/** Turn what the broker says into something a visitor can act on. */
function explain(description: string | null | undefined) {
  if (!description) return "Sign in failed. Try again.";
  let readable = description;
  try {
    readable = decodeURIComponent(description);
  } catch {
    /* already readable */
  }
  if (/not supported|not enabled/i.test(readable)) {
    return "Google sign-in isn't switched on for this site yet.";
  }
  if (/cancel|denied/i.test(readable)) return "Sign in was cancelled.";
  return `Sign in failed: ${readable}`;
}

/**
 * The broker reports a failed redirect sign-in in the hash of the page it sends
 * you back to. Read it before the Supabase client is created, then take it out
 * of the address bar so a refresh doesn't show it twice.
 */
function readRedirectError() {
  const hash = window.location.hash.replace(/^#/, "");
  if (!hash) return;
  const params = new URLSearchParams(hash);
  const description = params.get("error_description");
  if (!params.get("error") && !description) return;
  setNotice(explain(description), REDIRECT_SOURCE);
  const clean = `${window.location.pathname}${window.location.search}`;
  window.history.replaceState(window.history.state, "", clean);
}

let onIdentityChange: ((signedOut: boolean) => void) | null = null;
let revision = 0;

export async function refreshAuth() {
  const current = ++revision;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  let next = toState(user);
  if (user) {
    const { data } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle();
    if (next.status === "signed-in" && data)
      next = { ...next, name: data.display_name || next.name };
  }
  if (current !== revision) return;
  setPartner(partnerFrom(user?.user_metadata?.["ezrp_prefs"]));
  publish(next);
}

export function initialiseAuth(callback: (signedOut: boolean) => void) {
  onIdentityChange = callback;
  start();
  return () => {
    onIdentityChange = null;
  };
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  readRedirectError();
  supabase.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") {
      revision++;
      setPartner(null);
      publish(SIGNED_OUT);
      onIdentityChange?.(true);
      return;
    }
    if (event !== "SIGNED_IN" && event !== "USER_UPDATED" && event !== "INITIAL_SESSION") return;
    queueMicrotask(() => {
      void refreshAuth()
        .then(() => {
          if (event !== "INITIAL_SESSION") onIdentityChange?.(false);
        })
        .catch(() => publish(SIGNED_OUT));
    });
  });
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getAuthState = () => state;

/** Loading on the server and during hydration, so both render the same thing. */
export function useAuth(): AuthState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => LOADING,
  );
}

/** The last sign-in problem, if there is one. */
export function useAuthNotice(): AuthNotice | null {
  return useSyncExternalStore(
    subscribe,
    () => notice,
    () => null,
  );
}

export const dismissAuthNotice = () => setNotice(null);

export async function signInWithProvider(provider: "google", source: string): Promise<void> {
  setNotice(null);
  try {
    const { origin, pathname, search } = window.location;
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${origin}${pathname}${search}` },
    });
    if (error) setNotice(explain(error.message), source);
  } catch {
    setNotice("Couldn't open sign-in. Try again.", source);
  }
}

export const signInWithGoogle = (source: string) => signInWithProvider("google", source);

/**
 * Email sign-in: send a one-time link to the address. Opening it signs the
 * visitor in and brings them back to this page. There is no password to set or
 * forget, and the same call creates the account the first time.
 *
 * Returns an error message for the form to show, or null once the link is sent.
 */
export async function signInWithEmail(email: string): Promise<string | null> {
  setNotice(null);
  const address = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return "Enter a valid email address.";
  const { origin, pathname, search } = window.location;
  try {
    const { error } = await supabase.auth.signInWithOtp({
      email: address,
      options: { emailRedirectTo: `${origin}${pathname}${search}`, shouldCreateUser: true },
    });
    if (!error) return null;
    if (/rate limit|too many/i.test(error.message)) {
      return "Too many sign-in emails just now. Wait a minute and try again.";
    }
    if (/not enabled|disabled|not allowed/i.test(error.message)) {
      return "Email sign-in isn't switched on for this site yet.";
    }
    return `Couldn't send the link: ${error.message}`;
  } catch (error) {
    console.error(error);
    return "Couldn't send the link. Try again.";
  }
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) console.error(error);
  if (error) throw error;
  publish(SIGNED_OUT);
}
