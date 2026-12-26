/** How one of our documents becomes a Confluence page. Nothing here talks to a server. */
import { z } from "zod";

/** The most we accept for one page, in bytes. */
export const MAX_DOC_BYTES = 1_500_000;

const text = z.string().max(MAX_DOC_BYTES);

/** The same shape as Doc in docx-write.ts, checked because it comes from the browser. */
export const pageDocSchema = z.object({
  title: z.string().trim().min(1).max(2000),
  sub: z.array(text).max(20),
  blocks: z
    .array(
      z.discriminatedUnion("kind", [
        z.object({
          kind: z.enum(["h1", "h2", "p", "bullet"]),
          text,
          lead: text.optional(),
        }),
        z.object({
          kind: z.literal("table"),
          head: z.array(text).min(1).max(20),
          rows: z.array(z.array(text).max(20)).max(5000),
          bold: z.boolean().optional(),
        }),
      ]),
    )
    .min(1)
    .max(5000),
});
export type PageDoc = z.infer<typeof pageDocSchema>;
type PageBlock = PageDoc["blocks"][number];

export const controlSchema = z.array(z.tuple([z.string().max(200), text])).max(30);
export type PageControl = z.infer<typeof controlSchema>;

export const tooBig = (value: unknown) =>
  new TextEncoder().encode(JSON.stringify(value) ?? "").length > MAX_DOC_BYTES;

export const PUBLISHED_NOTE =
  "This page is published from Easy Resource Planning. Edits made in Confluence will be overwritten by the next publish.";

const esc = (s: string) =>
  s
    // Characters XML 1.0 can't carry, including half of a surrogate pair.
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|\p{Surrogate}/gu, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Escaped, with line breaks kept. */
const lines = (s: string) => esc(s.trim()).replace(/\r\n?|\n/g, "<br/>");

const led = (b: { text: string; lead?: string | undefined }) =>
  [b.lead && `<strong>${lines(b.lead)}</strong>`, lines(b.text)].filter(Boolean).join(" ");

const row = (cells: string[]) => `<tr>${cells.join("")}</tr>`;
const table = (rows: string[]) => `<table><tbody>${rows.join("")}</tbody></table>`;
const th = (s: string) => `<th><p>${lines(s)}</p></th>`;
const td = (s: string, strong = false) =>
  `<td><p>${strong && s.trim() ? `<strong>${lines(s)}</strong>` : lines(s)}</p></td>`;

function blockXml(b: Exclude<PageBlock, { kind: "bullet" }>): string {
  if (b.kind === "table")
    return table([
      row(b.head.map(th)),
      ...b.rows.map((r) => row(r.map((c, i) => td(c, !!b.bold && i === 0)))),
    ]);
  return b.kind === "p" || b.kind === "bullet"
    ? `<p>${led(b)}</p>`
    : `<${b.kind}>${led(b)}</${b.kind}>`;
}

const info = (s: string) =>
  `<ac:structured-macro ac:name="info"><ac:rich-text-body><p>${lines(s)}</p></ac:rich-text-body></ac:structured-macro>`;

/** Confluence storage format. The title is left out, because the page shows its own. */
export function storageOf(doc: PageDoc, control: PageControl): string {
  const out: string[] = [];
  if (control.length) out.push(table(control.map(([k, v]) => row([th(k), td(v)]))));
  out.push(info(PUBLISHED_NOTE));
  for (const s of doc.sub) if (s.trim()) out.push(`<p>${lines(s)}</p>`);
  let items: string[] = [];
  const endList = () => {
    if (items.length) out.push(`<ul>${items.join("")}</ul>`);
    items = [];
  };
  for (const b of doc.blocks) {
    if (b.kind === "bullet") {
      items.push(`<li><p>${led(b)}</p></li>`);
      continue;
    }
    endList();
    out.push(blockXml(b));
  }
  endList();
  return out.join("");
}

/** Confluence titles are one line of at most 255 characters. `end` is always kept. */
export function pageTitle(title: string, end = ""): string {
  const line = title.replace(/\s+/g, " ").trim();
  const room = 255 - end.length;
  return `${line.length <= room ? line : `${line.slice(0, room - 1).trimEnd()}…`}${end}`;
}

/**
 * The page id in what someone typed: the number itself, or the address of the
 * page. Empty gives null, and anything else gives undefined.
 */
export function parentPageId(typed: string): string | null | undefined {
  const s = typed.trim();
  if (!s) return null;
  return (
    s.match(/^\d{1,20}$/)?.[0] ??
    s.match(/^https:\/\/\S+\/pages\/(?:edit(?:-v2)?\/)?(\d{1,20})(?:[/?#]|$)/)?.[1] ??
    s.match(/^https:\/\/\S+[?&]pageId=(\d{1,20})(?:[&#]|$)/)?.[1]
  );
}

/** What Confluence says when it turns a page down. */
export type ConfluenceErrors = {
  message?: string;
  errors?: { title?: string | null; detail?: string | null }[];
};

const said = (why: ConfluenceErrors) =>
  [
    ...(Array.isArray(why.errors) ? why.errors : []).flatMap((e) => [e?.title, e?.detail]),
    why.message,
  ]
    .filter((m): m is string => typeof m === "string" && !!m.trim())
    .join(" ");

export const titleTaken = (status: number, why: ConfluenceErrors) =>
  (status === 400 || status === 409) && /title\b.*\bexists|exists\b.*\btitle/is.test(said(why));

export function pageReason(status: number, why: ConfluenceErrors): string {
  if (status === 403) return "Your Confluence account isn't allowed to do that in this space.";
  const words = said(why);
  if (words) return `Confluence said: ${words.slice(0, 240)}`;
  if (status === 404)
    return "Confluence couldn't find that space, or your account can't add pages to it.";
  return `Confluence didn't accept it (error ${status}).`;
}

/** How a publish went. */
export type PublishResult = {
  outcome: "created" | "updated";
  /** What the page is called there, which can differ when the name was taken. */
  title: string;
  url: string;
  /** Something the person should know, when there is something. */
  note?: string;
};
