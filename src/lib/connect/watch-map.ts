/** What a watched folder or space holds, in one shape for both tools. Nothing here talks to a server. */
import type { Sheet } from "@/lib/import/workbook";

import type { ConfluenceErrors } from "./confluence-map";
import type { DriveItem } from "./microsoft-map";

/** One file or page as a listing describes it. Never holds its text. */
export type Listed = {
  /** Lasting id within the place. For a file, "<drive id>/<item id>". */
  id: string;
  name: string;
  /** Bytes. 0 for a page. */
  size: number;
  /** ISO time it last changed, or empty. */
  modified: string;
  /** Changes when the content does: Microsoft's content tag, or a page's version number. */
  version: string;
  /** Who changed it last, or empty when the tool doesn't say. */
  author: string;
  url: string;
  mime: string;
  /** The subfolder it is in, when it isn't at the top. */
  folder?: string;
};

export type Listing = {
  items: Listed[];
  /** True when the place holds more than one check lists. */
  more: boolean;
  /** Where the place is, for showing. */
  path?: string;
  url?: string;
};

/** The most files one check lists for a folder, its subfolders included. */
export const MAX_FILES = 1000;
/** The most subfolders one check opens, one level down. */
export const MAX_SUBFOLDERS = 25;
/** The most pages one check lists for a space, most recently changed first. */
export const MAX_PAGES_LISTED = 500;

const https = (url: string | undefined) => (url?.startsWith("https://") ? url : "");

/** A folder's own items as files and the folders to open next. Shortcuts keep their real place. */
export function driveListing(
  driveId: string,
  items: DriveItem[],
  folder?: string,
): { files: Listed[]; folders: { driveId: string; id: string; name: string }[] } {
  const files: Listed[] = [];
  const folders: { driveId: string; id: string; name: string }[] = [];
  for (const item of items) {
    const real = item.remoteItem ?? item;
    const at = item.remoteItem ? item.remoteItem.parentReference?.driveId : driveId;
    const name = item.name ?? real.name ?? "";
    if (!at || !real.id || !name) continue;
    if (real.folder) folders.push({ driveId: at, id: real.id, name });
    else if (real.file)
      files.push({
        id: `${at}/${real.id}`,
        name,
        size: real.size ?? item.size ?? 0,
        modified: real.lastModifiedDateTime ?? item.lastModifiedDateTime ?? "",
        // cTag moves only with the content. eTag also moves when a file is renamed or shared.
        version: real.cTag ?? real.eTag ?? "",
        author: (real.lastModifiedBy ?? item.lastModifiedBy)?.user?.displayName ?? "",
        url: https(real.webUrl ?? item.webUrl),
        mime: real.file.mimeType ?? "",
        ...(folder ? { folder } : {}),
      });
  }
  return { files, folders };
}

/** "/drive/root:/Projects/ERP" as "Projects/ERP". */
export function drivePath(parent: string | undefined, name: string | undefined): string {
  const after = parent?.split("root:")[1] ?? "";
  let path = after;
  try {
    path = decodeURIComponent(after);
  } catch {
    /* a stray percent sign: show it as it came */
  }
  return [path.replace(/^\/+/, ""), name === "root" ? "" : name].filter(Boolean).join("/");
}

/** As Confluence REST v2 sends a page. */
export type WikiPage = {
  id?: string | number;
  title?: string;
  status?: string;
  version?: { number?: number; createdAt?: string; authorId?: string };
  body?: { storage?: { value?: string } };
  _links?: { webui?: string };
};

export const pageListed = (p: WikiPage, url: string, author: string): Listed => ({
  id: String(p.id),
  name: p.title?.trim() || "Untitled page",
  size: 0,
  // v2 has no date on the page itself: the current version's own date is when it last changed.
  modified: p.version?.createdAt ?? "",
  version: p.version?.number ? String(p.version.number) : "",
  author,
  url,
  mime: "",
});

/** Why a space or page couldn't be read. pageReason is worded for publishing. */
export function readReason(status: number, why: ConfluenceErrors): string {
  if (status === 403)
    return "Your Confluence account isn't allowed to read that, or the connection was approved without permission to read pages. Connect again on Project settings and approve reading.";
  if (status === 404) return "That isn't in Confluence any more, or your account can't open it.";
  const words = [why.message, ...(Array.isArray(why.errors) ? why.errors : []).map((e) => e?.title)]
    .filter((m): m is string => typeof m === "string" && !!m.trim())
    .join(" ");
  return words
    ? `Confluence said: ${words.slice(0, 240)}`
    : `Confluence couldn't show that (error ${status}).`;
}

// ---------------------------------------------------------------- a page's text

const NAMED: Record<string, string> = {
  nbsp: " ",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  amp: "&",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  bull: "•",
  middot: "·",
  rarr: "→",
  larr: "←",
  times: "×",
  deg: "°",
  pound: "£",
  euro: "€",
  copy: "©",
  reg: "®",
  trade: "™",
  eacute: "é",
  frac12: "½",
};

const entities = (s: string) =>
  s.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z][a-z0-9]*);/gi, (whole, code: string) => {
    if (code[0] !== "#") return NAMED[code] ?? NAMED[code.toLowerCase()] ?? whole;
    const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
  });

const BLOCK =
  /^(p|h[1-6]|li|ul|ol|div|br|hr|blockquote|pre|table|tbody|thead|ac:task|ac:layout.*)$/;

/**
 * Confluence storage format as plain rows: headings marked as in a Word file,
 * a paragraph or list item to a row, and a table row to a row. Macros keep the
 * words inside them; what a macro would fetch from elsewhere isn't there.
 */
export function storageRows(xml: string): string[][] {
  const rows: string[][] = [];
  let words = "";
  let heading = "";
  let cells: string[] | null = null;
  let cell = 0;
  const tidy = () => {
    const t = words.replace(/\s+/g, " ").trim();
    words = "";
    return t;
  };
  const flush = () => {
    const t = tidy();
    if (t) rows.push([heading + t]);
  };
  const source = xml
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, (_, t: string) =>
      t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"),
    )
    // Settings on a macro, not words on the page. A title is what a status or panel shows.
    .replace(/<ac:parameter\b([^>]*)>([\s\S]*?)<\/ac:parameter>/g, (_, a: string, t: string) =>
      /ac:name="title"/.test(a) ? ` ${t} ` : "",
    )
    .replace(/<(ac:task-id|ac:task-uuid|ac:task-status)\b[^>]*>[\s\S]*?<\/\1>/g, "");
  for (const m of source.matchAll(/<(\/?)([a-zA-Z][\w:-]*)[^>]*>|[^<]+|</g)) {
    const tag = m[2]?.toLowerCase();
    if (!tag) {
      words += entities(m[0]);
      continue;
    }
    const closing = m[1] === "/";
    if (tag === "td" || tag === "th") {
      if (closing) {
        cell = Math.max(0, cell - 1);
        if (!cell && cells) cells.push(tidy());
      } else {
        if (!cell) tidy();
        cell++;
      }
      words += cell ? " " : "";
    } else if (cell) {
      // Inside a table cell everything stays on the one row.
      if (BLOCK.test(tag) || tag === "tr") words += " ";
    } else if (tag === "tr") {
      if (closing) {
        if (cells?.some(Boolean)) rows.push(cells);
        cells = null;
      } else {
        flush();
        cells = [];
      }
    } else if (BLOCK.test(tag)) {
      flush();
      const level = /^h([1-6])$/.exec(tag)?.[1];
      heading = level && !closing ? (level === "1" ? "## " : "### ") : "";
    }
  }
  flush();
  return rows;
}

/** One page in the shape every reader produces, so a quote can say which paragraph it came from. */
export function pageSheet(title: string, storage: string): Sheet {
  const rows = storageRows(storage);
  return { name: title, kind: "document", rows, refs: rows.map((_, i) => `¶${i + 1}`) };
}
