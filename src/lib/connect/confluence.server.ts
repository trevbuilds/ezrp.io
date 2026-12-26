/**
 * Talking to Confluence Cloud. Mapping lives in confluence-map.ts, tokens in
 * oauth.server.ts. Uses REST v2: Atlassian has removed the v1 page and space
 * calls, and v2 takes the granular scopes listed in providers.ts.
 */
import { call, sitesWith, type Ask, type AtlassianSite } from "./atlassian.server";
import {
  pageReason,
  pageTitle,
  titleTaken,
  type ConfluenceErrors,
  type PublishResult,
} from "./confluence-map";
import { ConnectError } from "./errors";
import type { Account } from "./oauth.server";
import type { PushStore } from "./store.server";

const wiki = <T>(site: AtlassianSite, path: string, init?: Ask) =>
  call<T & ConfluenceErrors>(
    "Confluence",
    site.accessToken,
    `https://api.atlassian.com/ex/confluence/${encodeURIComponent(site.siteId)}/wiki${path}`,
    init,
  );

// ---------------------------------------------------------------- who connected

/** The Confluence sites this sign-in can reach, and the name on the account. */
export async function confluenceAccount(accessToken: string): Promise<Account> {
  const sites = await sitesWith("Confluence", accessToken, "write:page:confluence");
  let label: string | null = null;
  if (sites[0]) {
    // Only for showing who connected, so a failure here doesn't matter.
    const me = await wiki<{ displayName?: string }>(
      { siteId: sites[0].id, siteUrl: sites[0].url, accessToken },
      "/rest/api/user/current",
    ).catch(() => null);
    label = me?.ok ? (me.data.displayName ?? null) : null;
  }
  return { sites, label };
}

// ---------------------------------------------------------------- reading

export type ConfluenceSpace = { key: string; name: string };
export const MAX_SPACES = 200;

/** Current global spaces this person can see, by name. `more` when the list was cut. */
export async function confluenceSpaces(
  site: AtlassianSite,
): Promise<{ spaces: ConfluenceSpace[]; more: boolean }> {
  const spaces: ConfluenceSpace[] = [];
  let cursor: string | null = null;
  do {
    const query: URLSearchParams = new URLSearchParams({
      type: "global",
      status: "current",
      sort: "name",
      limit: "100",
      ...(cursor ? { cursor } : {}),
    });
    const { ok, status, data } = await wiki<{
      results?: ConfluenceSpace[];
      _links?: { next?: string };
    }>(site, `/api/v2/spaces?${query}`);
    if (!ok) throw new ConnectError("refused", pageReason(status, data));
    const found = data.results ?? [];
    spaces.push(...found.map(({ key, name }) => ({ key, name })));
    // Only the cursor is taken from the link, so the token never follows an address.
    const next = data._links?.next;
    const after: string | null = next
      ? new URL(next, "https://site.invalid").searchParams.get("cursor")
      : null;
    cursor = found.length && after !== cursor ? after : null;
  } while (cursor && spaces.length < MAX_SPACES);
  return {
    spaces: spaces.slice(0, MAX_SPACES),
    more: !!cursor || spaces.length > MAX_SPACES,
  };
}

// ---------------------------------------------------------------- publishing

type Page = {
  id: string;
  title?: string;
  status?: string;
  spaceId?: string;
  version?: { number?: number };
  _links?: { webui?: string };
};

const pagePath = (id: string) => `/api/v2/pages/${encodeURIComponent(id)}`;

/** Always on the connected site, whatever the reply says. */
const webLink = (site: AtlassianSite, page: Page) =>
  page._links?.webui?.startsWith("/")
    ? `${site.siteUrl}/wiki${page._links.webui}`
    : `${site.siteUrl}/wiki/pages/viewpage.action?pageId=${encodeURIComponent(page.id)}`;

export type PageToPublish = {
  spaceKey: string;
  parentId?: string | undefined;
  title: string;
  /** Confluence storage format. */
  storage: string;
  /** Our lasting id for the document, such as "scope-statement". */
  externalId: string;
};

/**
 * Publishes one document as one page. The page made last time, found through
 * the push store, gets a new version; otherwise a page is created and recorded.
 */
export async function publishPage(
  site: AtlassianSite,
  page: PageToPublish,
  store: PushStore,
  now = new Date(),
): Promise<PublishResult> {
  // Read first: if the record can't be reached, nothing has been published yet.
  const before = (await store.load([page.externalId])).get(page.externalId);
  const title = pageTitle(page.title);
  const body = { representation: "storage", value: page.storage };
  const parent = page.parentId ? { parentId: page.parentId } : {};

  const space = await wiki<{ results?: { id: string; key: string }[] }>(
    site,
    `/api/v2/spaces?${new URLSearchParams({ keys: page.spaceKey })}`,
  );
  if (!space.ok) throw new ConnectError("refused", pageReason(space.status, space.data));
  const spaceId = space.data.results?.find((s) => s.key === page.spaceKey)?.id;
  if (!spaceId)
    throw new ConnectError("refused", "That space isn't there any more. Pick another one.");

  if (page.parentId) {
    const there = await wiki<Page>(site, pagePath(page.parentId));
    if (there.status === 404)
      throw new ConnectError("refused", "We couldn't find that parent page in Confluence.");
    if (!there.ok) throw new ConnectError("refused", pageReason(there.status, there.data));
    if (there.data.spaceId && String(there.data.spaceId) !== String(spaceId))
      throw new ConnectError("refused", "That parent page is in a different space.");
    if (page.parentId === before?.remoteId)
      throw new ConnectError(
        "refused",
        "That parent page is the scope statement itself. Pick another page or leave it empty.",
      );
  }

  if (before) {
    const done = await update(before.remoteId);
    if (done) return done;
    // Deleted in Confluence since the last publish: make it again.
  }
  return create();

  /** Null when the page is gone. */
  async function update(id: string): Promise<PublishResult | null> {
    const last = await wiki<Page>(site, pagePath(id));
    if (last.status === 404 || ["trashed", "deleted"].includes(last.data.status ?? "")) return null;
    if (!last.ok) throw new ConnectError("refused", pageReason(last.status, last.data));
    if (last.data.status === "archived")
      throw new ConnectError(
        "refused",
        "The page published last time is archived in Confluence. Restore it there, then publish again.",
      );
    const version = last.data.version?.number;
    if (!version)
      throw new ConnectError("refused", "Confluence didn't say which version the page is on.");
    const put = (name: string) =>
      wiki<Page>(site, pagePath(id), {
        method: "PUT",
        body: {
          id,
          status: "current",
          title: name,
          ...parent,
          body,
          version: { number: version + 1, message: "Updated from Easy Resource Planning" },
        },
      });
    let name = title;
    let done = await put(name);
    // Another page has the name, so this one keeps the name it has now.
    if (titleTaken(done.status, done.data) && last.data.title && last.data.title !== name) {
      name = last.data.title;
      done = await put(name);
    }
    if (done.status === 404) return null;
    if (done.status === 409 && !titleTaken(done.status, done.data))
      throw new ConnectError(
        "refused",
        "Someone changed the page while it was being published. Publish again.",
      );
    if (!done.ok) throw new ConnectError("refused", pageReason(done.status, done.data));
    return {
      outcome: "updated",
      title: name,
      url: webLink(site, { ...last.data, ...done.data, id }),
    };
  }

  async function create(): Promise<PublishResult> {
    const post = (name: string) =>
      wiki<Page>(site, "/api/v2/pages", {
        method: "POST",
        body: { spaceId, status: "current", title: name, ...parent, body },
      });
    let name = title;
    let made = await post(name);
    if (titleTaken(made.status, made.data)) {
      const day = now.toLocaleDateString("en-AU", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Australia/Melbourne",
      });
      name = pageTitle(page.title, ` (${day})`);
      made = await post(name);
    }
    if (!made.ok || !made.data.id)
      throw new ConnectError("refused", pageReason(made.status, made.data));
    const result: PublishResult = {
      outcome: "created",
      title: name,
      url: webLink(site, made.data),
    };
    const push = { remoteId: String(made.data.id), remoteKey: page.spaceKey };
    try {
      await store.save(page.externalId, push).catch(() => store.save(page.externalId, push));
    } catch {
      result.note =
        "The page is there, but we couldn't record it. Delete it in Confluence before publishing again, or there will be two.";
    }
    return result;
  }
}
