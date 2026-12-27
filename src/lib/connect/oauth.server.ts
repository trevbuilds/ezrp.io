/**
 * The sign-in round trip and token upkeep, the same for every provider. What
 * differs (which sites an account can reach) is one entry in ACCOUNTS.
 */
import {
  decryptToken,
  encryptToken,
  newNonce,
  sameText,
  signState,
  verifyState,
  withParam,
} from "./crypto.server";
import { confluenceAccount } from "./confluence.server";
import { ConnectError, RECONNECT } from "./errors";
import { jiraAccount } from "./jira.server";
import { microsoftAccount } from "./microsoft.server";
import { configured, liveProvider, type LiveProvider } from "./providers";
import type { ConnectionRow, ConnectionStore, StoredTokens } from "./store.server";

export const CALLBACK_PATH = "/api/connect/callback";
export const NONCE_COOKIE = "ezrp_connect";

export type Site = { id: string; name: string; url: string };
export type Account = { sites: Site[]; label: string | null };

const ACCOUNTS: Record<string, (accessToken: string) => Promise<Account>> = {
  jira: jiraAccount,
  confluence: confluenceAccount,
  microsoft: microsoftAccount,
};

// ---------------------------------------------------------------- starting

/**
 * `also` is what this person already has connected through the same app.
 * Atlassian keeps one approval per app and account, and a new one replaces its
 * scopes, so asking for Confluence alone would cut off Jira.
 */
export async function authorizeUrl(
  provider: LiveProvider,
  from: { userId: string; origin: string; returnTo: string },
  also: LiveProvider[] = [],
): Promise<{ url: string; nonce: string }> {
  const nonce = newNonce();
  const url = new URL(provider.oauth.authorizeUrl);
  for (const [k, v] of Object.entries(provider.oauth.params)) url.searchParams.set(k, v);
  url.searchParams.set("client_id", process.env[provider.oauth.clientIdEnv]!.trim());
  const scopes = new Set([provider, ...also].flatMap((p) => p.oauth.scopes));
  url.searchParams.set("scope", [...scopes].join(" "));
  url.searchParams.set("redirect_uri", `${from.origin}${CALLBACK_PATH}`);
  url.searchParams.set(
    "state",
    await signState({ ...from, provider: provider.id, nonce, also: also.map((p) => p.id) }),
  );
  return { url: url.href, nonce };
}

// ---------------------------------------------------------------- tokens

/** The refresh token is no good any more, so only the person signing in again will help. */
const SIGN_IN_AGAIN = ["invalid_grant", "interaction_required", "consent_required"];

type Tokens = { access: string; refresh: string; expiresAt: string; scopes: string };

/** Never puts the provider's reply in an error: it can hold details of the account. */
async function askForTokens(
  provider: LiveProvider,
  body: Record<string, string>,
): Promise<Tokens | "invalid_grant"> {
  const form = provider.oauth.tokenForm;
  const fields = {
    ...body,
    ...(form ? { scope: provider.oauth.scopes.join(" ") } : {}),
    client_id: process.env[provider.oauth.clientIdEnv]?.trim() ?? "",
    client_secret: process.env[provider.oauth.clientSecretEnv]?.trim() ?? "",
  };
  let res: Response;
  try {
    res = await fetch(provider.oauth.tokenUrl, {
      method: "POST",
      headers: {
        "content-type": form ? "application/x-www-form-urlencoded" : "application/json",
        accept: "application/json",
      },
      body: form ? new URLSearchParams(fields).toString() : JSON.stringify(fields),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new ConnectError("exchange", `${provider.name} didn't answer. Try again in a minute.`);
  }
  const data = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
    error?: string;
  };
  if (!res.ok && SIGN_IN_AGAIN.includes(data.error ?? "")) return "invalid_grant";
  if (!res.ok || !data.access_token || !data.refresh_token) {
    console.error("connect token request", provider.id, res.status, data.error ?? "");
    throw new ConnectError("exchange", `${provider.name} sign-in didn't work. Try again later.`);
  }
  return {
    access: data.access_token,
    refresh: data.refresh_token,
    expiresAt: new Date(Date.now() + (data.expires_in ?? 3600) * 1000).toISOString(),
    scopes: data.scope ?? "",
  };
}

async function sealed(t: Tokens): Promise<StoredTokens> {
  return {
    access_token: await encryptToken(t.access),
    refresh_token: await encryptToken(t.refresh),
    expires_at: t.expiresAt,
  };
}

/** Refresh when less than this is left. */
const MARGIN_MS = 2 * 60_000;

/**
 * An access token that works now. The provider swaps the refresh token on every
 * use, so the new one is stored before anything else happens.
 */
export async function freshToken(row: ConnectionRow, store: ConnectionStore): Promise<string> {
  const lost = () => new ConnectError("reconnect", RECONNECT);
  if (!row.access_token || !row.refresh_token || row.needs_reconnect_at) throw lost();
  let access: string;
  let refresh: string;
  try {
    access = await decryptToken(row.access_token);
    refresh = await decryptToken(row.refresh_token);
  } catch {
    // CONNECTOR_SECRET was changed, so what is stored can't be read again.
    await store.markReconnect(row.grant_id);
    throw lost();
  }
  if (row.expires_at && Date.parse(row.expires_at) - Date.now() > MARGIN_MS) return access;

  const provider = liveProvider(row.provider);
  if (!provider || !configured(provider))
    throw new ConnectError("setup", "This connection isn't switched on for this site yet.");
  const next = await askForTokens(provider, {
    grant_type: "refresh_token",
    refresh_token: refresh,
  });
  if (next === "invalid_grant") {
    // Another tab may have refreshed first, in which case its token is good.
    const latest = await store.get(row.user_id, row.id);
    if (latest?.access_token && latest.refresh_token !== row.refresh_token)
      return decryptToken(latest.access_token);
    await store.markReconnect(row.grant_id);
    throw lost();
  }
  await store.saveTokens(row.grant_id, await sealed(next));
  return next.access;
}

// ---------------------------------------------------------------- coming back

const cookie = (request: Request, name: string) =>
  (request.headers.get("cookie") ?? "")
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`))
    ?.slice(name.length + 1) ?? "";

/** The provider sends the person here. Always answers with a redirect to a page. */
export async function finishConnect(request: Request, store: ConnectionStore): Promise<Response> {
  const params = new URL(request.url).searchParams;
  let returnTo = "/app/project";
  const leave = (key: "connected" | "connect_error", value: string) =>
    new Response(null, {
      status: 302,
      headers: {
        location: withParam(returnTo, key, value),
        "cache-control": "no-store",
        "referrer-policy": "no-referrer",
        "set-cookie": `${NONCE_COOKIE}=; Path=${CALLBACK_PATH}; Max-Age=0; HttpOnly; SameSite=Lax`,
      },
    });

  if (!process.env["CONNECTOR_SECRET"]?.trim()) return leave("connect_error", "setup");
  const state = await verifyState(params.get("state") ?? "");
  // The cookie ties the attempt to one browser. Without it, someone could send
  // their own link to another person and collect that person's access.
  if (!state || !sameText(cookie(request, NONCE_COOKIE), state.nonce))
    return leave("connect_error", "expired");
  returnTo = state.returnTo;

  const provider = liveProvider(state.provider);
  if (!provider || !configured(provider)) return leave("connect_error", "setup");
  const code = params.get("code");
  if (!code)
    return leave("connect_error", params.get("error") === "access_denied" ? "denied" : "exchange");

  try {
    const tokens = await askForTokens(provider, {
      grant_type: "authorization_code",
      code,
      redirect_uri: `${state.origin}${CALLBACK_PATH}`,
    });
    if (tokens === "invalid_grant") return leave("connect_error", "exchange");
    const account = await ACCOUNTS[provider.id]!(tokens.access);
    if (!account.sites.length) return leave("connect_error", "no_site");
    const stored = await sealed(tokens);
    const grant_id = crypto.randomUUID();
    const put = (providerId: string, site: Site, label: string | null) =>
      store.put({
        ...stored,
        user_id: state.userId,
        provider: providerId,
        site_id: site.id,
        site_name: site.name,
        site_url: site.url,
        account_label: label,
        scopes: tokens.scopes || provider.oauth.scopes.join(" "),
        grant_id,
      });
    for (const site of account.sites) await put(provider.id, site, account.label);
    for (const id of state.also ?? []) {
      // This approval replaced the one behind these, so they move to its tokens.
      // Only sites still connected: ones the person disconnected stay that way.
      try {
        const kept = new Set(await store.siteIds(state.userId, id));
        const other = kept.size ? await ACCOUNTS[id]?.(tokens.access) : undefined;
        for (const site of other?.sites ?? [])
          if (kept.has(site.id)) await put(id, site, other!.label);
      } catch (error) {
        console.error("connect callback, moving", id, error);
      }
    }
    return leave("connected", provider.id);
  } catch (error) {
    if (!(error instanceof ConnectError)) console.error("connect callback", error);
    const known = error instanceof ConnectError ? error.code : "save";
    return leave("connect_error", known === "setup" || known === "save" ? known : "exchange");
  }
}
