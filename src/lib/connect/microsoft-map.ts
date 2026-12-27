/** What we show, read and save in Microsoft 365. Nothing here talks to a server. */
import { MAX_PDF_BYTES } from "@/lib/import/ai-read";
import { ACCEPTED } from "@/lib/import/workbook";

const MB = 1024 * 1024;

/** The most we pass through for one file. PDFs keep the smaller limit the reader has. */
export const MAX_FILE_BYTES = 50 * MB;
/** The most we save as one file. */
export const MAX_SAVE_BYTES = 200 * MB;

/** Microsoft takes uploads in multiples of this. */
export const UPLOAD_UNIT = 320 * 1024;
/** One piece of an upload: 3.1 MB, small enough for one request to our server. */
export const CHUNK_BYTES = 10 * UPLOAD_UNIT;

const endings = new Set(ACCEPTED.split(","));

/** True when Map has a reader for this kind of file. */
export const readable = (name: string) => {
  const dot = name.lastIndexOf(".");
  return dot > 0 && endings.has(name.slice(dot).toLowerCase());
};

export const sizeLimit = (name: string) =>
  name.toLowerCase().endsWith(".pdf") ? MAX_PDF_BYTES : MAX_FILE_BYTES;

export type MicrosoftFile = {
  driveId: string;
  id: string;
  name: string;
  size: number;
  /** ISO time, or empty. */
  modified: string;
  mime: string;
  tooBig: boolean;
};
export type MicrosoftFolder = { driveId: string; id: string; name: string };

/** One open folder. `id` is "root" at the top of a drive. */
export type FolderView = {
  driveId: string;
  id: string;
  folders: MicrosoftFolder[];
  files: MicrosoftFile[];
  /** How many files were left out because Map can't read them. */
  unreadable: number;
  /** True when the folder holds more than we list. */
  more: boolean;
};

export type MicrosoftSite = { id: string; name: string; url: string };

/** As Graph sends it. A shortcut to a shared folder keeps the real place in remoteItem. */
export type DriveItem = {
  id?: string;
  name?: string;
  size?: number;
  lastModifiedDateTime?: string;
  webUrl?: string;
  eTag?: string;
  cTag?: string;
  lastModifiedBy?: { user?: { displayName?: string } };
  file?: { mimeType?: string };
  folder?: object;
  remoteItem?: DriveItem & { parentReference?: { driveId?: string } };
};

export function folderView(
  driveId: string,
  id: string,
  items: DriveItem[],
  more: boolean,
): FolderView {
  const view: FolderView = { driveId, id, folders: [], files: [], unreadable: 0, more };
  for (const item of items) {
    const real = item.remoteItem ?? item;
    const at = item.remoteItem ? item.remoteItem.parentReference?.driveId : driveId;
    const name = item.name ?? real.name ?? "";
    if (!at || !real.id || !name) continue;
    if (real.folder) view.folders.push({ driveId: at, id: real.id, name });
    else if (real.file) {
      if (!readable(name)) {
        view.unreadable++;
        continue;
      }
      const size = real.size ?? item.size ?? 0;
      view.files.push({
        driveId: at,
        id: real.id,
        name,
        size,
        modified: real.lastModifiedDateTime ?? item.lastModifiedDateTime ?? "",
        mime: real.file.mimeType ?? "",
        tooBig: size > sizeLimit(name),
      });
    }
  }
  const byName = (a: { name: string }, b: { name: string }) =>
    a.name.localeCompare(b.name, "en-AU", { numeric: true });
  view.folders.sort(byName);
  view.files.sort(byName);
  return view;
}

/** A name OneDrive and SharePoint both take, with its ending kept. */
export function safeFileName(name: string): string {
  const tidy = name
    // eslint-disable-next-line no-control-regex
    .replace(/[\\/:*?"<>|\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s.~]+|[\s.]+$/g, "");
  const dot = tidy.lastIndexOf(".");
  const end = dot > 0 && tidy.length - dot <= 10 ? tidy.slice(dot) : "";
  const stem = end ? tidy.slice(0, dot) : tidy;
  return `${stem.slice(0, 180).trimEnd() || "file"}${end}`;
}

/** What Graph says when it turns something down. */
export type GraphErrors = { error?: { code?: string; message?: string } };

export function microsoftReason(status: number, why: GraphErrors): string {
  if (status === 403) return "Your Microsoft account isn't allowed to do that there.";
  if (status === 404 || status === 410)
    return "That isn't in Microsoft 365 any more, or your account can't open it.";
  if (status === 423)
    return "That file is locked in Microsoft 365. Close it there, then try again.";
  if (status === 507) return "There isn't enough space left in that Microsoft 365 location.";
  const words = why.error?.message;
  if (typeof words === "string" && words.trim())
    return `Microsoft 365 said: ${words.trim().slice(0, 240)}`;
  return `Microsoft 365 didn't accept it (error ${status}).`;
}

/** Where a save has got to. */
export type UploadStep =
  { done: false; next: number } | { done: true; name: string; webUrl: string };
