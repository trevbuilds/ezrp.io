/**
 * Two jobs, both keyed from CONNECTOR_SECRET: encrypting provider tokens before
 * they are stored, and signing the `state` value that travels through a
 * provider's sign-in page and back.
 */

const encoder = new TextEncoder();
const bytes = (s: string) => new Uint8Array(encoder.encode(s));

function toB64(data: Uint8Array): string {
  let s = "";
  for (const b of data) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64(s: string) {
  const raw = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function secret(): string {
  const value = process.env["CONNECTOR_SECRET"]?.trim();
  if (!value) throw new Error("Missing server secret: CONNECTOR_SECRET.");
  return value;
}

/** A separate key per use, so a signature can never double as an encryption key. */
const digest = (use: "token" | "state") =>
  crypto.subtle.digest("SHA-256", bytes(`ezrp-connect:${use}:${secret()}`));

// ---------------------------------------------------------------- tokens

const aesKey = async () =>
  crypto.subtle.importKey("raw", await digest("token"), "AES-GCM", false, ["encrypt", "decrypt"]);

export async function encryptToken(plain: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(), bytes(plain));
  return `v1.${toB64(iv)}.${toB64(new Uint8Array(data))}`;
}

/** Throws when the value was changed, or was encrypted with another secret. */
export async function decryptToken(stored: string): Promise<string> {
  const [version, iv, data] = stored.split(".");
  if (version !== "v1" || !iv || !data) throw new Error("Unreadable token.");
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromB64(iv) },
    await aesKey(),
    fromB64(data),
  );
  return new TextDecoder().decode(plain);
}

// ---------------------------------------------------------------- return paths

/**
 * A path on this site, tidied, or null. Browsers read "/\x", "/<tab>/x" and
 * "/.//x" as another site, so checking the first two characters isn't enough.
 */
export function safeReturnPath(path: unknown): string | null {
  if (typeof path !== "string" || path.length > 300) return null;
  // eslint-disable-next-line no-control-regex
  if (!path.startsWith("/") || path.startsWith("//") || /[\\\x00-\x1f\x7f]/.test(path)) return null;
  try {
    const base = "https://site.invalid";
    const url = new URL(path, base);
    const out = `${url.pathname}${url.search}${url.hash}`;
    return url.origin === base && !out.startsWith("//") ? out : null;
  } catch {
    return null;
  }
}

export function withParam(path: string, key: string, value: string): string {
  const url = new URL(path, "https://site.invalid");
  url.searchParams.delete("connected");
  url.searchParams.delete("connect_error");
  url.searchParams.set(key, value);
  return `${url.pathname}${url.search}${url.hash}`;
}

// ---------------------------------------------------------------- state

export const STATE_MINUTES = 10;

export type ConnectState = {
  userId: string;
  provider: string;
  /** Also kept in a cookie, so only the browser that started can finish. */
  nonce: string;
  /** The site address the sign-in started on; the redirect URI must match it. */
  origin: string;
  returnTo: string;
  /** Other connections on the same app that this sign-in also has to keep working. */
  also?: string[];
  /** Milliseconds since 1970. */
  expires: number;
};

async function mac(payload: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    await digest("state"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, bytes(payload)));
}

/** Takes the same time whichever character differs. */
export function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}
export const sameText = (a: string, b: string) => sameBytes(bytes(a), bytes(b));

export const newNonce = () => toB64(crypto.getRandomValues(new Uint8Array(24)));

export async function signState(
  state: Omit<ConnectState, "expires">,
  now = Date.now(),
): Promise<string> {
  const returnTo = safeReturnPath(state.returnTo);
  if (!returnTo) throw new Error("The return path must be on this site.");
  const full: ConnectState = { ...state, returnTo, expires: now + STATE_MINUTES * 60_000 };
  const payload = toB64(bytes(JSON.stringify(full)));
  return `${payload}.${toB64(await mac(payload))}`;
}

/** The signed state, or null when it was changed, is too old, or isn't ours. */
export async function verifyState(value: string, now = Date.now()): Promise<ConnectState | null> {
  const [payload, signature, extra] = value.split(".");
  if (!payload || !signature || extra !== undefined) return null;
  try {
    if (!sameBytes(await mac(payload), fromB64(signature))) return null;
    const state = JSON.parse(new TextDecoder().decode(fromB64(payload))) as ConnectState;
    if (!(state.expires > now)) return null;
    const returnTo = safeReturnPath(state.returnTo);
    return returnTo ? { ...state, returnTo } : null;
  } catch {
    return null;
  }
}
