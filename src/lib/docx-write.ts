/**
 * A small, dependency-free .docx writer, beside the .xlsx and .pptx ones
 * (bun.lock is Lovable's, so exports build their own files). Headings are real
 * heading styles, so Word's navigation pane, table of contents and a client's
 * own template all work on what it writes.
 */

import { BRAND, LOCKUP_PNG_SIZE } from "@/lib/brand-assets";
import { exportMark } from "@/lib/partner";
import { downloadBlob, zipBlob } from "@/lib/zip-write";

export type Block =
  /** keep: stay on the same page as what follows. */
  | { kind: "h1" | "h2" | "p" | "bullet"; text: string; lead?: string; keep?: boolean }
  | { kind: "table"; head: string[]; rows: string[][]; widths: number[]; bold?: boolean };

export type Doc = {
  title: string;
  /** Lines under the title: who it is for and when it was made. */
  sub: string[];
  footer: string;
  blocks: Block[];
};

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    // Characters XML 1.0 can't carry.
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
const hex = (c: string) => c.replace("#", "").toUpperCase();

const DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
/** A4 with 2.2 cm margins, in twentieths of a point. */
const PAGE = { w: 11906, h: 16838, m: 1247 } as const;
const TEXT_W = PAGE.w - PAGE.m * 2;

const run = (t: string, o: { b?: boolean; c?: string } = {}) =>
  `<w:r>${o.b || o.c ? `<w:rPr>${o.b ? "<w:b/>" : ""}${o.c ? `<w:color w:val="${hex(o.c)}"/>` : ""}</w:rPr>` : ""}${t
    .split("\n")
    .map((l, i) => `${i ? "<w:br/>" : ""}<w:t xml:space="preserve">${esc(l)}</w:t>`)
    .join("")}</w:r>`;
const para = (style: string, inner: string, extra = "") =>
  `<w:p><w:pPr><w:pStyle w:val="${style}"/>${extra}</w:pPr>${inner}</w:p>`;

function tableXml(t: Extract<Block, { kind: "table" }>): string {
  const total = t.widths.reduce((a, b) => a + b, 0);
  const cols = t.widths.map((w) => Math.round((w / total) * TEXT_W));
  const cell = (text: string, i: number, head: boolean) =>
    `<w:tc><w:tcPr><w:tcW w:w="${cols[i]}" w:type="dxa"/>${head ? `<w:shd w:val="clear" w:color="auto" w:fill="${hex(BRAND.ink)}"/>` : ""}</w:tcPr>${para("TableText", run(text || " ", head ? { b: true, c: "#ffffff" } : { b: !!t.bold && i === 0 }))}</w:tc>`;
  const row = (r: string[], head: boolean) =>
    `<w:tr><w:trPr><w:cantSplit/>${head ? "<w:tblHeader/>" : ""}</w:trPr>${r.map((c, i) => cell(c, i, head)).join("")}</w:tr>`;
  const line = `w:val="single" w:sz="4" w:space="0" w:color="${hex(BRAND.line)}"`;
  return `<w:tbl><w:tblPr><w:tblW w:w="${TEXT_W}" w:type="dxa"/><w:tblBorders><w:top ${line}/><w:bottom ${line}/><w:insideH ${line}/></w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map((c) => `<w:gridCol w:w="${c}"/>`).join("")}</w:tblGrid>${row(t.head, true)}${t.rows.map((r) => row(r, false)).join("")}</w:tbl>${para("Normal", "")}`;
}

function blockXml(b: Block): string {
  if (b.kind === "table") return tableXml(b);
  const style = { h1: "Heading1", h2: "Heading2", p: "Normal", bullet: "ListBullet" }[b.kind];
  return para(
    style,
    `${b.lead ? run(`${b.lead} `, { b: true }) : ""}${run(b.text)}`,
    b.keep ? "<w:keepNext/>" : "",
  );
}

function styles(): string {
  const style = (
    id: string,
    name: string,
    o: {
      sz: number;
      b?: boolean;
      c?: string;
      before?: number;
      after: number;
      keep?: boolean;
      level?: number;
      list?: boolean;
    },
  ) =>
    `<w:style w:type="paragraph"${id === "Normal" ? ' w:default="1"' : ""} w:styleId="${id}"><w:name w:val="${name}"/>${id === "Normal" ? "" : '<w:basedOn w:val="Normal"/>'}${o.keep ? '<w:next w:val="Normal"/>' : ""}<w:qFormat/><w:pPr>${o.keep ? "<w:keepNext/><w:keepLines/>" : ""}${o.list ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : ""}<w:spacing w:before="${o.before ?? 0}" w:after="${o.after}" w:line="264" w:lineRule="auto"/>${o.list ? '<w:ind w:left="357" w:hanging="357"/>' : ""}${o.level != null ? `<w:outlineLvl w:val="${o.level}"/>` : ""}</w:pPr><w:rPr>${o.b ? "<w:b/>" : ""}<w:color w:val="${hex(o.c ?? "#1a1a1a")}"/><w:sz w:val="${o.sz * 2}"/></w:rPr></w:style>`;
  return `${DECL}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri" w:eastAsia="Calibri"/><w:lang w:val="en-AU"/></w:rPr></w:rPrDefault></w:docDefaults>${style("Normal", "Normal", { sz: 11, after: 120 })}${style("Title", "Title", { sz: 26, b: true, c: BRAND.ink, before: 240, after: 80 })}${style("Subtitle", "Subtitle", { sz: 11, c: BRAND.muted, after: 20 })}${style("Heading1", "heading 1", { sz: 16, b: true, c: BRAND.ink, before: 360, after: 100, keep: true, level: 0 })}${style("Heading2", "heading 2", { sz: 12, b: true, c: BRAND.ink, before: 200, after: 60, keep: true, level: 1 })}${style("ListBullet", "List Bullet", { sz: 11, after: 60, list: true })}${style("TableText", "Table Text", { sz: 10, after: 0 })}${style("Footer", "footer", { sz: 9, c: BRAND.muted, after: 0 })}</w:styles>`;
}

const rels = (list: [string, string, string][]) =>
  `${DECL}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.map(([id, type, target]) => `<Relationship Id="${id}" Type="${type.startsWith("http") ? type : `${REL}/${type}`}" Target="${target}"/>`).join("")}</Relationships>`;

function logo(): string {
  const cy = 300000;
  const cx = Math.round((cy * LOCKUP_PNG_SIZE.w) / LOCKUP_PNG_SIZE.h);
  return `<w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="1" name="Logo" descr="${BRAND.name}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="1" name="Logo"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip xmlns:r="${REL}" r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
}

/** The parts of the file, by path. */
export function docxFiles(doc: Doc): [string, string | Uint8Array][] {
  const CT = "application/vnd.openxmlformats-officedocument.wordprocessingml";
  const now = new Date().toISOString().replace(/\.\d+Z$/, "Z");
  const field = (code: string) =>
    `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${code} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`;
  const mark = exportMark();
  const body = [
    mark.branded ? para("Normal", logo()) : mark.madeBy ? para("Subtitle", run(mark.madeBy)) : "",
    para("Title", run(doc.title)),
    ...doc.sub.map((t) => para("Subtitle", run(t))),
    ...doc.blocks.map(blockXml),
  ].join("");
  return [
    [
      "[Content_Types].xml",
      `${DECL}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="${CT}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${CT}.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="${CT}.numbering+xml"/><Override PartName="/word/footer1.xml" ContentType="${CT}.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
    ],
    [
      "_rels/.rels",
      rels([
        ["rId1", "officeDocument", "word/document.xml"],
        [
          "rId2",
          "http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties",
          "docProps/core.xml",
        ],
      ]),
    ],
    [
      "docProps/core.xml",
      `${DECL}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(doc.title)}</dc:title><dc:creator>${esc(mark.short)}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created></cp:coreProperties>`,
    ],
    [
      "word/document.xml",
      `${DECL}<w:document ${W} xmlns:r="${REL}"><w:body>${body}<w:sectPr><w:footerReference w:type="default" r:id="rIdFooter"/><w:pgSz w:w="${PAGE.w}" w:h="${PAGE.h}"/><w:pgMar w:top="${PAGE.m}" w:right="${PAGE.m}" w:bottom="${PAGE.m}" w:left="${PAGE.m}" w:header="600" w:footer="600" w:gutter="0"/></w:sectPr></w:body></w:document>`,
    ],
    [
      "word/_rels/document.xml.rels",
      rels([
        ["rIdStyles", "styles", "styles.xml"],
        ["rIdNum", "numbering", "numbering.xml"],
        ["rIdFooter", "footer", "footer1.xml"],
        ["rIdLogo", "image", "media/logo.png"],
      ]),
    ],
    ["word/styles.xml", styles()],
    [
      "word/numbering.xml",
      `${DECL}<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="&#8226;"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="357" w:hanging="357"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`,
    ],
    [
      "word/footer1.xml",
      `${DECL}<w:ftr ${W}>${para("Footer", `${run(doc.footer)}<w:r><w:tab/></w:r>${run("Page ")}${field("PAGE")}${run(" of ")}${field("NUMPAGES")}`, `<w:tabs><w:tab w:val="right" w:pos="${TEXT_W}"/></w:tabs>`)}</w:ftr>`,
    ],
    ["word/media/logo.png", Uint8Array.from(atob(mark.logoPng), (c) => c.charCodeAt(0))],
  ];
}

const TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const docxBlob = (doc: Doc): Blob => zipBlob(docxFiles(doc), TYPE);
export const downloadDocx = (fileName: string, doc: Doc) => downloadBlob(fileName, docxBlob(doc));
