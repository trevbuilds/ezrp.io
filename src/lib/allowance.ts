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

export type AllowanceCode = "sign_in_required" | "signed_out_limit" | "daily_limit" | "no_credits";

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
  "signed_out_limit",
  "daily_limit",
  "no_credits",
]);

async function token(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

/** fetch for /api/import-map, /api/read-file and /api/chat. */
export async function aiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const bearer = await token();
  if (bearer) headers.set("authorization", `Bearer ${bearer}`);
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401 || res.status === 402 || res.status === 429) {
    const body = (await res
      .clone()
      .json()
      .catch(() => null)) as { code?: string; message?: string } | null;
    if (body?.code && CODES.has(body.code)) {
      prompt = { code: body.code as AllowanceCode, message: body.message ?? "" };
      notify();
    }
  }
  return res;
}
