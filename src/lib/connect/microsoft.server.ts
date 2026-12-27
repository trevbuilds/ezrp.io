/**
 * Talking to Microsoft 365 through Graph v1.0. Mapping lives in
 * microsoft-map.ts, tokens in oauth.server.ts. File contents pass through
 * here: never store them, and never log them or an address that opens them.
 */
import { call, type Ask, type Reply } from "./atlassian.server";
import { decryptToken, encryptToken } from "./crypto.server";
import { ConnectError } from "./errors";
import {
  CHUNK_BYTES,
  folderView,
  MAX_SAVE_BYTES,
  microsoftReason,
  readable,
  safeFileName,
  sizeLimit,
  UPLOAD_UNIT,
  type DriveItem,
  type FolderView,
  type GraphErrors,
  type MicrosoftSite,
  type UploadStep,
} from "./microsoft-map";
import type { Account } from "./oauth.server";
import {
  driveListing,
  drivePath,
  MAX_FILES,
  MAX_SUBFOLDERS,
  type Listed,
  type Listing,
} from "./watch-map";

const GRAPH = "https://graph.microsoft.com/v1.0";
const NAME = "Microsoft 365";
const SILENT = `${NAME} didn't answer. Try again in a minute.`;

const graph = <T>(token: string, path: string, init?: Ask) =>
  call<T & GraphErrors>(NAME, token, `${GRAPH}${path}`, init);

/** One part of an address. Encoding leaves dots alone, and ".." would climb out of the path. */
function part(id: string): string {
  if (!id || /^\.+$/.test(id))
    throw new ConnectError("refused", "That isn't a Microsoft 365 item.");
  return encodeURIComponent(id);
}
const itemPath = (driveId: string, itemId: string) =>
  `/drives/${part(driveId)}/${itemId === "root" ? "root" : `items/${part(itemId)}`}`;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- who connected

/** The one account that signed in, named by its organisation. */
export async function microsoftAccount(accessToken: string): Promise<Account> {
  const [me, org] = await Promise.all([
    graph<{ id?: string; userPrincipalName?: string; displayName?: string }>(
      accessToken,
      "/me?$select=id,displayName,userPrincipalName",
    ),
    graph<{ value?: { id?: string; displayName?: string }[] }>(
      accessToken,
      "/organization?$select=id,displayName",
    ),
  ]);
  if (!me.ok || !org.ok)
    throw new ConnectError("exchange", `${NAME} didn't say whose account this is. Try again.`);
  const tenant = org.data.value?.[0];
  if (!me.data.id || !tenant?.id) return { sites: [], label: null };
  return {
    sites: [
      {
        id: `${tenant.id}:${me.data.id}`,
        name: tenant.displayName || NAME,
        url: "https://www.office.com",
      },
    ],
    label: me.data.userPrincipalName ?? me.data.displayName ?? null,
  };
}

// ---------------------------------------------------------------- browsing

/** SharePoint sites whose name or details match, the first page of them. */
export async function searchSites(
  token: string,
  search: string,
): Promise<{ sites: MicrosoftSite[]; more: boolean }> {
  const { ok, status, data } = await graph<{
    value?: { id?: string; displayName?: string; name?: string; webUrl?: string }[];
    "@odata.nextLink"?: string;
  }>(token, `/sites?search=${encodeURIComponent(search)}`);
  if (!ok) throw new ConnectError("refused", microsoftReason(status, data));
  return {
    sites: (data.value ?? []).flatMap((s) =>
      s.id
        ? [{ id: s.id, name: s.displayName || s.name || s.webUrl || s.id, url: s.webUrl ?? "" }]
        : [],
    ),
    more: !!data["@odata.nextLink"],
  };
}

/** The person's own OneDrive, or a site's default document library. */
export async function driveOf(token: string, siteId?: string): Promise<string> {
  const { ok, status, data } = await graph<{ id?: string }>(
    token,
    `${siteId ? `/sites/${part(siteId)}` : "/me"}/drive?$select=id`,
  );
  if (status === 404)
    throw new ConnectError(
      "refused",
      siteId ? "That site has no document library." : "Your account has no OneDrive set up yet.",
    );
  if (!ok || !data.id) throw new ConnectError("refused", microsoftReason(status, data));
  return data.id;
}

const PAGE = 200;
export const MAX_PAGES = 5;
const FIELDS = "id,name,size,lastModifiedDateTime,file,folder,remoteItem";

type ChildrenPage = { value?: DriveItem[]; "@odata.nextLink"?: string } & GraphErrors;

/** A folder's items as Graph sends them, a page at a time. */
async function children(
  token: string,
  driveId: string,
  itemId: string,
  fields: string,
  pages: number,
): Promise<{ items: DriveItem[]; more: boolean }> {
  const items: DriveItem[] = [];
  let next: string | null =
    `${GRAPH}${itemPath(driveId, itemId)}/children?$top=${PAGE}&$select=${fields}`;
  for (let page = 0; next && page < pages; page++) {
    const reply: Reply<ChildrenPage> = await call<ChildrenPage>(NAME, token, next);
    if (!reply.ok) throw new ConnectError("refused", microsoftReason(reply.status, reply.data));
    items.push(...(reply.data.value ?? []));
    // Graph wants its own link used whole, so check the token only ever goes to Graph.
    const link: string | undefined = reply.data["@odata.nextLink"];
    next = link?.startsWith(`${GRAPH}/`) ? link : null;
  }
  return { items, more: !!next };
}

/** What is in a folder, up to a thousand items. `itemId` is "root" at the top. */
export async function listChildren(
  token: string,
  driveId: string,
  itemId: string,
): Promise<FolderView> {
  const { items, more } = await children(token, driveId, itemId, FIELDS, MAX_PAGES);
  return folderView(driveId, itemId, items, more);
}

const WATCH_FIELDS = `${FIELDS},eTag,cTag,lastModifiedBy,webUrl`;
/** How many subfolders are opened at once. */
const TOGETHER = 4;

/**
 * Every file in a watched folder and in the folders directly inside it. Names,
 * dates and tags only: no file is opened.
 */
export async function listPlace(token: string, driveId: string, itemId: string): Promise<Listing> {
  const [folder, top] = await Promise.all([
    // Only for showing where it is, so a failure here doesn't matter.
    graph<DriveItem & { parentReference?: { path?: string } }>(
      token,
      `${itemPath(driveId, itemId)}?$select=name,webUrl,parentReference`,
    ).catch(() => null),
    children(token, driveId, itemId, WATCH_FIELDS, MAX_PAGES),
  ]);
  const { files, folders } = driveListing(driveId, top.items);
  let more = top.more || folders.length > MAX_SUBFOLDERS;
  const open = folders.slice(0, MAX_SUBFOLDERS);
  const below: Listed[][] = [];
  for (let i = 0; i < open.length; i += TOGETHER)
    below.push(
      ...(await Promise.all(
        open.slice(i, i + TOGETHER).map(async (f) => {
          const inside = await children(token, f.driveId, f.id, WATCH_FIELDS, 1).catch((e) => {
            // One subfolder this person can't open doesn't hide the rest.
            if (e instanceof ConnectError && e.code === "refused") return { items: [], more: true };
            throw e;
          });
          more ||= inside.more;
          return driveListing(f.driveId, inside.items, f.name).files;
        }),
      )),
    );
  const items = [...new Map([...files, ...below.flat()].map((f) => [f.id, f])).values()];
  const path = folder?.ok
    ? drivePath(folder.data.parentReference?.path, folder.data.name)
    : undefined;
  return {
    items: items.slice(0, MAX_FILES),
    more: more || items.length > MAX_FILES,
    ...(path ? { path } : {}),
    ...(folder?.ok && folder.data.webUrl?.startsWith("https://")
      ? { url: folder.data.webUrl }
      : {}),
  };
}

// ---------------------------------------------------------------- bringing a file in

const tooBig = (limit: number) =>
  new ConnectError("refused", `That file is over ${Math.round(limit / 1024 / 1024)} MB.`);

/** Lets bytes through as they come and stops past the limit, whatever size was claimed. */
function capped(limit: number) {
  let seen = 0;
  return new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, out) {
      seen += chunk.byteLength;
      if (seen > limit) out.error(tooBig(limit));
      else out.enqueue(chunk);
    },
  });
}

/** The file's bytes as they arrive from Microsoft. Nothing is kept here. */
export async function downloadItem(
  token: string,
  driveId: string,
  itemId: string,
): Promise<Response> {
  const path = itemPath(driveId, itemId);
  const item = await graph<DriveItem>(token, `${path}?$select=id,name,size,file`);
  if (!item.ok) throw new ConnectError("refused", microsoftReason(item.status, item.data));
  const name = item.data.name ?? "";
  if (!item.data.file || !readable(name))
    throw new ConnectError("refused", "That isn't a kind of file we can read.");
  const limit = sizeLimit(name);
  if ((item.data.size ?? 0) > limit) throw tooBig(limit);

  const signal = AbortSignal.timeout(5 * 60_000);
  let res: Response;
  try {
    res = await fetch(`${GRAPH}${path}/content`, {
      headers: { authorization: `Bearer ${token}` },
      redirect: "manual",
      signal,
    });
    // Today Graph points to an address that opens on its own. From April 2027
    // Microsoft says it will stop, and a direct answer is used as it is.
    if (res.status >= 300 && res.status < 400) {
      const to = res.headers.get("location") ?? "";
      if (!to.startsWith("https://")) throw new Error("no address");
      // Our token isn't needed there, so it isn't sent.
      res = await fetch(to, { signal });
    }
  } catch {
    // The error can hold the address, so it goes no further.
    throw new ConnectError("busy", SILENT);
  }
  if (!res.ok || !res.body) {
    await res.body?.cancel().catch(() => {});
    throw new ConnectError("refused", microsoftReason(res.status, {}));
  }
  return new Response(res.body.pipeThrough(capped(limit)), {
    headers: {
      "content-type": "application/octet-stream",
      "x-content-type-options": "nosniff",
      "cache-control": "no-store",
    },
  });
}

// ---------------------------------------------------------------- saving a file

/** What an upload needs between requests. Sealed, because the address alone lets anyone write. */
type Upload = {
  userId: string;
  connectionId: string;
  driveId: string;
  size: number;
  url: string;
};

/** Opens an upload for a new file. An existing file is never replaced: the new one is renamed. */
export async function createUploadSession(
  token: string,
  to: { userId: string; connectionId: string; driveId: string; folderId: string },
  file: { name: string; size: number },
): Promise<string> {
  if (!(file.size > 0 && file.size <= MAX_SAVE_BYTES)) throw tooBig(MAX_SAVE_BYTES);
  const name = part(safeFileName(file.name));
  const { ok, status, data } = await graph<{ uploadUrl?: string }>(
    token,
    `${itemPath(to.driveId, to.folderId)}:/${name}:/createUploadSession`,
    { method: "POST", body: { item: { "@microsoft.graph.conflictBehavior": "rename" } } },
  );
  if (!ok) throw new ConnectError("refused", microsoftReason(status, data));
  if (!data.uploadUrl?.startsWith("https://"))
    throw new ConnectError("refused", `${NAME} didn't open the upload. Try again in a minute.`);
  const upload: Upload = {
    userId: to.userId,
    connectionId: to.connectionId,
    driveId: to.driveId,
    size: file.size,
    url: data.uploadUrl,
  };
  return encryptToken(JSON.stringify(upload));
}

/** Reads back what createUploadSession sealed, for the person it was made for. */
export async function openUpload(sealed: string, userId: string): Promise<Upload> {
  const upload = await decryptToken(sealed)
    .then((s) => JSON.parse(s) as Upload)
    .catch(() => null);
  if (!upload?.url || upload.userId !== userId)
    throw new ConnectError("refused", "That upload can't be continued. Save again.");
  return upload;
}

const TRIES = 3;

/**
 * Sends one piece of the file. `start` is where it begins. When Microsoft
 * can't take it after a few tries the whole upload is dropped, so no half
 * finished file is left waiting there.
 */
export async function uploadChunk(
  token: string,
  upload: Upload,
  start: number,
  chunk: Blob,
  wait = sleep,
): Promise<UploadStep> {
  const end = start + chunk.size;
  if (
    !chunk.size ||
    chunk.size > CHUNK_BYTES ||
    start % UPLOAD_UNIT ||
    end > upload.size ||
    (end < upload.size && chunk.size % UPLOAD_UNIT)
  )
    throw new ConnectError("refused", "That piece of the file doesn't fit. Save again.");

  // The address opens on its own and Microsoft refuses a token beside it. The
  // exception is an organisation that has switched to upload addresses on Graph.
  const headers: Record<string, string> =
    new URL(upload.url).hostname === new URL(GRAPH).hostname
      ? { authorization: `Bearer ${token}` }
      : {};
  const ask = (method: string, more: RequestInit = {}) =>
    fetch(upload.url, {
      method,
      ...more,
      headers: { ...headers, ...(more.headers as Record<string, string>) },
      signal: AbortSignal.timeout(60_000),
    });

  let status = 0;
  let why: GraphErrors = {};
  for (let attempt = 0; attempt < TRIES; attempt++) {
    if (attempt) await wait(1000 * 2 ** (attempt - 1));
    let res: Response;
    try {
      res = await ask("PUT", {
        body: chunk,
        headers: { "content-range": `bytes ${start}-${end - 1}/${upload.size}` },
      });
    } catch {
      status = 0;
      continue;
    }
    status = res.status;
    const data = (await res.json().catch(() => ({}))) as DriveItem & GraphErrors;
    if (status === 202) return { done: false, next: end };
    if (res.ok) return saved(token, upload.driveId, data);
    why = data;
    if (status === 416) {
      // It has this piece already, from a try whose answer was lost.
      const at = await ask("GET")
        .then((r) => r.json() as Promise<{ nextExpectedRanges?: string[] }>)
        .then((s) => Number.parseInt(s.nextExpectedRanges?.[0] ?? "", 10))
        .catch(() => Number.NaN);
      if (at === end) return { done: false, next: end };
      break;
    }
    if (status !== 429 && status < 500) break;
  }

  // Lost while finishing the last piece: the file may well be there.
  if ((status === 404 || status === 0) && end === upload.size)
    throw new ConnectError(
      "refused",
      "Microsoft 365 closed the upload as it finished. Check the folder before saving again.",
    );
  await ask("DELETE").catch(() => {});
  if (status === 0 || status === 429 || (status >= 500 && status !== 507))
    throw new ConnectError("busy", `${NAME} stopped answering part way, so nothing was saved.`);
  if (status === 401 || status === 404)
    throw new ConnectError("refused", `${NAME} closed the upload early, so nothing was saved.`);
  throw new ConnectError("refused", microsoftReason(status, why));
}

/** The new file's name, which can differ from the one asked for, and a link to it. */
async function saved(token: string, driveId: string, item: DriveItem): Promise<UploadStep> {
  let { name, webUrl } = item;
  if (item.id && (!name || !webUrl)) {
    // The file is saved, so a failure here only costs the link.
    const again = await graph<DriveItem>(
      token,
      `${itemPath(driveId, item.id)}?$select=name,webUrl`,
    ).catch(() => null);
    if (again?.ok) ({ name = name, webUrl = webUrl } = again.data);
  }
  return { done: true, name: name ?? "", webUrl: webUrl?.startsWith("https://") ? webUrl : "" };
}
