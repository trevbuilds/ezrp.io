/** What Jira and Confluence share: one way of asking, and one list of sites. */
import { ConnectError, RECONNECT } from "./errors";
import type { Site } from "./oauth.server";

/** A connected site with a token that works now. */
export type AtlassianSite = { siteId: string; siteUrl: string; accessToken: string };

export type Reply<T> = { status: number; ok: boolean; data: T };
export type Ask = { method?: string; body?: unknown };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** `product` is the name people see when it doesn't answer. */
export async function call<T>(
  product: string,
  token: string,
  url: string,
  init: Ask = {},
): Promise<Reply<T>> {
  for (let attempt = 0; ; attempt++) {
    let res: Response;
    try {
      res = await fetch(url, {
        method: init.method ?? "GET",
        headers: {
          authorization: `Bearer ${token}`,
          accept: "application/json",
          ...(init.body ? { "content-type": "application/json" } : {}),
        },
        ...(init.body ? { body: JSON.stringify(init.body) } : {}),
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      throw new ConnectError("busy", `${product} didn't answer. Try again in a minute.`);
    }
    // A refused request did nothing, so it is safe to ask again after the wait it names.
    const wait = Number(res.headers.get("retry-after") ?? 2);
    if (res.status === 429 && attempt < 2 && wait <= 10) {
      await sleep(wait * 1000);
      continue;
    }
    if (res.status === 401) throw new ConnectError("reconnect", RECONNECT);
    if (res.status === 429)
      throw new ConnectError("busy", `${product} is busy. Try again in a few minutes.`);
    return { status: res.status, ok: res.ok, data: (await res.json().catch(() => ({}))) as T };
  }
}

/**
 * The sites where this sign-in holds `scope`. The list covers every Atlassian
 * product, sometimes with the same site once per product, and the scopes are
 * the only sign of which product an entry is for.
 */
export async function sitesWith(
  product: string,
  accessToken: string,
  scope: string,
): Promise<Site[]> {
  const { ok, data } = await call<(Site & { scopes?: string[] })[]>(
    product,
    accessToken,
    "https://api.atlassian.com/oauth/token/accessible-resources",
  );
  if (!ok || !Array.isArray(data))
    throw new ConnectError("exchange", `${product} didn't list any sites. Try again in a minute.`);
  const sites = new Map<string, Site>();
  for (const s of data)
    if (s.id && s.url?.startsWith("https://") && (s.scopes ?? []).includes(scope))
      sites.set(s.id, { id: s.id, name: s.name || s.url, url: s.url.replace(/\/+$/, "") });
  return [...sites.values()];
}
