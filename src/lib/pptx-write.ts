/**
 * A small, dependency-free .pptx writer, beside the .xlsx one (bun.lock is
 * Lovable's, so exports build their own files). Everything on a slide is a
 * native PowerPoint object: titles are real title placeholders, tables are
 * tables and shapes are shapes, so people can edit the deck, drop slides into
 * their own template and see the slide list in outline view.
 *
 * Sizes are in inches on a 13.333 x 7.5 slide, type in points.
 */

import { BRAND, LOCKUP_PNG_SIZE } from "@/lib/brand-assets";
import { exportMark } from "@/lib/partner";
import { downloadBlob, zipBlob } from "@/lib/zip-write";

export const SLIDE = { w: 13.333, h: 7.5, margin: 0.6 } as const;
/** Where slide content may go: under the title, above the footer. */
export const BODY = { x: 0.6, y: 1.55, w: 12.133, h: 5.2 } as const;

export type Run = { t: string; b?: boolean; c?: string; sz?: number };
/** A paragraph: plain text, or runs with their own weight and colour. */
export type Para = string | { runs: Run[]; bullet?: boolean; after?: number };

export type Box = {
  kind: "box";
  x: number;
  y: number;
  w: number;
  h: number;
  text?: Para[];
  sz?: number;
  c?: string;
  b?: boolean;
  fill?: string;
  line?: string;
  round?: boolean;
  align?: "l" | "ctr" | "r";
  anchor?: "t" | "ctr" | "b";
  /** Inner margin on every side. Plain text sits flush with 0. */
  pad?: number;
};
export type TableCell = string | { t: string; b?: boolean; c?: string; fill?: string };
export type Table = {
  kind: "table";
  x: number;
  y: number;
  /** Column widths. */
  cols: number[];
  head: string[];
  rows: TableCell[][];
  sz?: number;
};
export type Item = Box | Table;
export type SlideOut = {
  title: string;
  items: Item[];
  /** Speaker-side detail that shouldn't crowd the slide. */
  cover?: { sub: string; facts: string };
};
export type Deck = {
  title: string;
  /** Shown at the foot of every slide after the cover. */
  footer: string;
  slides: SlideOut[];
};

const EMU = 914400;
const emu = (inches: number) => Math.round(inches * EMU);
const hex = (c: string) => c.replace("#", "").toUpperCase();
const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    // Characters XML 1.0 can't carry.
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");

const INK = "#1a1a1a";
const NS =
  'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

// ---------------------------------------------------------------- measuring

/** Lines a text takes at a size and width. Errs on the long side, so nothing spills. */
export function linesOf(text: string, width: number, sz: number, bold = false): number {
  const perLine = Math.max(4, Math.floor((width * 72) / (sz * (bold ? 0.505 : 0.48))));
  let lines = 0;
  for (const para of (text || " ").split("\n")) {
    let at = 0;
    lines++;
    for (const word of para.split(/\s+/)) {
      const n = Math.min(word.length, perLine);
      if (at && at + 1 + n > perLine) {
        lines++;
        at = n;
      } else at += (at ? 1 : 0) + n;
    }
  }
  return lines;
}

const CELL = { x: 0.09, y: 0.06 } as const;
const lineH = (sz: number) => (sz * 1.22) / 72;
const textOf = (c: TableCell) => (typeof c === "string" ? c : c.t);

const rowHeight = (row: TableCell[], cols: number[], sz: number, bold = false) =>
  Math.max(
    ...row.map(
      (c, i) =>
        linesOf(textOf(c), cols[i]! - CELL.x * 2, sz, bold || (typeof c !== "string" && !!c.b)) *
        lineH(sz),
    ),
  ) +
  CELL.y * 2;

export const tableHeight = (t: Pick<Table, "cols" | "head" | "rows" | "sz">) =>
  rowHeight(t.head, t.cols, t.sz ?? 12, true) +
  t.rows.reduce((a, r) => a + rowHeight(r, t.cols, t.sz ?? 12), 0);

/**
 * Splits rows over as many slides as they need, so a table never runs off the
 * bottom, and shares them out evenly, so the last slide isn't one lonely row.
 */
export function pageRows(
  t: Pick<Table, "cols" | "head" | "rows" | "sz">,
  height: number = BODY.h,
): TableCell[][][] {
  const sz = t.sz ?? 12;
  const head = rowHeight(t.head, t.cols, sz, true);
  const sizes = t.rows.map((row) => rowHeight(row, t.cols, sz));
  const split = (room: number) => {
    const pages: TableCell[][][] = [];
    let page: TableCell[][] = [];
    let used = head;
    t.rows.forEach((row, i) => {
      if (page.length && used + sizes[i]! > room) {
        pages.push(page);
        page = [];
        used = head;
      }
      page.push(row);
      used += sizes[i]!;
    });
    if (page.length) pages.push(page);
    return pages;
  };
  const full = split(height);
  if (full.length < 2) return full;
  // The least room that still takes the same number of slides.
  let room = height;
  while (room > 1 && split(room - 0.1).length === full.length) room -= 0.1;
  return split(room);
}

// ---------------------------------------------------------------- shapes

const rPr = (o: { sz: number; b?: boolean | undefined; c: string }) =>
  `<a:rPr lang="en-AU" sz="${Math.round(o.sz * 100)}"${o.b ? ' b="1"' : ""} dirty="0"><a:solidFill><a:srgbClr val="${hex(o.c)}"/></a:solidFill><a:latin typeface="+mn-lt"/></a:rPr>`;

function paras(
  text: Para[],
  o: { sz: number; b?: boolean | undefined; c: string; align?: string | undefined },
) {
  return text
    .map((p) => {
      const para = typeof p === "string" ? { runs: [{ t: p }] as Run[] } : p;
      const bullet = "bullet" in para && para.bullet;
      const after = "after" in para && para.after != null ? para.after : 0;
      const pPr = `<a:pPr algn="${o.align ?? "l"}"${bullet ? ' marL="200025" indent="-200025"' : ' marL="0" indent="0"'}><a:spcBef><a:spcPts val="0"/></a:spcBef><a:spcAft><a:spcPts val="${after * 100}"/></a:spcAft>${bullet ? '<a:buFont typeface="Arial"/><a:buChar char="&#8226;"/>' : "<a:buNone/>"}</a:pPr>`;
      const runs = para.runs
        .map(
          (r) =>
            `<a:r>${rPr({ sz: r.sz ?? o.sz, b: r.b ?? o.b, c: r.c ?? o.c })}<a:t>${esc(r.t)}</a:t></a:r>`,
        )
        .join("");
      return `<a:p>${pPr}${runs}</a:p>`;
    })
    .join("");
}

const xfrm = (b: { x: number; y: number; w: number; h: number }, tag = "a") =>
  `<${tag}:xfrm><a:off x="${emu(b.x)}" y="${emu(b.y)}"/><a:ext cx="${emu(b.w)}" cy="${emu(b.h)}"/></${tag}:xfrm>`;

function boxXml(b: Box, id: number): string {
  const pad = emu(b.pad ?? 0);
  const fill = b.fill
    ? `<a:solidFill><a:srgbClr val="${hex(b.fill)}"/></a:solidFill>`
    : "<a:noFill/>";
  const line = b.line
    ? `<a:ln w="9525"><a:solidFill><a:srgbClr val="${hex(b.line)}"/></a:solidFill></a:ln>`
    : "<a:ln><a:noFill/></a:ln>";
  const geom = b.round
    ? '<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val 8000"/></a:avLst></a:prstGeom>'
    : '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>';
  const name = b.text ? "Text" : "Shape";
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name} ${id}"/><p:cNvSpPr${b.text && !b.fill && !b.line ? ' txBox="1"' : ""}/><p:nvPr/></p:nvSpPr><p:spPr>${xfrm(b)}${geom}${fill}${line}</p:spPr><p:txBody><a:bodyPr wrap="square" lIns="${pad}" tIns="${pad}" rIns="${pad}" bIns="${pad}" anchor="${b.anchor ?? "t"}"><a:noAutofit/></a:bodyPr><a:lstStyle/>${b.text?.length ? paras(b.text, { sz: b.sz ?? 14, b: b.b, c: b.c ?? INK, align: b.align }) : '<a:p><a:endParaRPr lang="en-AU"/></a:p>'}</p:txBody></p:sp>`;
}

function tableXml(t: Table, id: number): string {
  const sz = t.sz ?? 12;
  const w = t.cols.reduce((a, c) => a + c, 0);
  const edge = (tag: string, c?: string) =>
    c
      ? `<a:${tag} w="6350"><a:solidFill><a:srgbClr val="${hex(c)}"/></a:solidFill></a:${tag}>`
      : `<a:${tag} w="0"><a:noFill/></a:${tag}>`;
  const cell = (c: TableCell, head: boolean) => {
    const o = typeof c === "string" ? { t: c } : c;
    const fill = head ? BRAND.ink : "fill" in o ? o.fill : undefined;
    return `<a:tc><a:txBody><a:bodyPr/><a:lstStyle/>${paras(o.t.split("\n"), {
      sz,
      b: head || ("b" in o && !!o.b),
      c: head ? "#ffffff" : ("c" in o && o.c) || INK,
    })}</a:txBody><a:tcPr marL="${emu(CELL.x)}" marR="${emu(CELL.x)}" marT="${emu(CELL.y)}" marB="${emu(CELL.y)}" anchor="${head ? "ctr" : "t"}">${edge("lnL")}${edge("lnR")}${edge("lnT")}${edge("lnB", head ? BRAND.ink : BRAND.line)}${fill ? `<a:solidFill><a:srgbClr val="${hex(fill)}"/></a:solidFill>` : "<a:noFill/>"}</a:tcPr></a:tc>`;
  };
  const row = (r: TableCell[], head: boolean) =>
    `<a:tr h="${emu(rowHeight(r, t.cols, sz, head))}">${r.map((c) => cell(c, head)).join("")}</a:tr>`;
  return `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${id}" name="Table ${id}"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>${xfrm({ x: t.x, y: t.y, w, h: tableHeight(t) }, "p")}<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="1"/><a:tblGrid>${t.cols.map((c) => `<a:gridCol w="${emu(c)}"/>`).join("")}</a:tblGrid>${row(t.head, true)}${t.rows.map((r) => row(r, false)).join("")}</a:tbl></a:graphicData></a:graphic></p:graphicFrame>`;
}

const placeholder = (id: number, type: string, name: string, idx: string, body: string) =>
  `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name}"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="${type}"${idx}/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/>${body}</p:txBody></p:sp>`;

const TREE =
  '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';

function slideXml(s: SlideOut, deck: Deck): string {
  const run = (t: string) =>
    `<a:p><a:r><a:rPr lang="en-AU" dirty="0"/><a:t>${esc(t)}</a:t></a:r></a:p>`;
  const parts = [placeholder(2, s.cover ? "ctrTitle" : "title", "Title", "", run(s.title))];
  if (s.cover) {
    parts.push(placeholder(3, "subTitle", "Subtitle", ' idx="1"', run(s.cover.sub)));
    parts.push(placeholder(4, "body", "Facts", ' sz="quarter" idx="10"', run(s.cover.facts)));
  } else {
    parts.push(placeholder(3, "ftr", "Footer", ' sz="quarter" idx="11"', run(deck.footer)));
    parts.push(
      placeholder(
        4,
        "sldNum",
        "Slide number",
        ' sz="quarter" idx="12"',
        '<a:p><a:fld id="{B6F15528-21DE-4FAA-801E-634DDDAF4B2B}" type="slidenum"><a:rPr lang="en-AU"/><a:t>‹#›</a:t></a:fld><a:endParaRPr lang="en-AU"/></a:p>',
      ),
    );
  }
  s.items.forEach((it, i) =>
    parts.push(it.kind === "table" ? tableXml(it, i + 10) : boxXml(it, i + 10)),
  );
  return `${DECL}<p:sld ${NS}><p:cSld><p:spTree>${TREE}${parts.join("")}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
}

// ---------------------------------------------------------------- master, layouts, theme

function holder(o: {
  id: number;
  type: string;
  name: string;
  attrs?: string;
  at: { x: number; y: number; w: number; h: number };
  sz: number;
  b?: boolean;
  c: string;
  align?: string;
  anchor?: string;
  field?: boolean;
}): string {
  const lvl = `<a:lvl1pPr marL="0" indent="0" algn="${o.align ?? "l"}"><a:lnSpc><a:spcPct val="${o.sz >= 24 ? 95000 : 100000}"/></a:lnSpc><a:spcBef><a:spcPts val="0"/></a:spcBef><a:buNone/><a:defRPr sz="${o.sz * 100}" b="${o.b ? 1 : 0}"><a:solidFill><a:srgbClr val="${hex(o.c)}"/></a:solidFill><a:latin typeface="+mn-lt"/></a:defRPr></a:lvl1pPr>`;
  const text = o.field
    ? '<a:p><a:fld id="{B6F15528-21DE-4FAA-801E-634DDDAF4B2B}" type="slidenum"><a:rPr lang="en-AU"/><a:t>‹#›</a:t></a:fld><a:endParaRPr lang="en-AU"/></a:p>'
    : `<a:p><a:r><a:rPr lang="en-AU"/><a:t>${o.name}</a:t></a:r></a:p>`;
  return `<p:sp><p:nvSpPr><p:cNvPr id="${o.id}" name="${o.name}"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="${o.type}"${o.attrs ?? ""}/></p:nvPr></p:nvSpPr><p:spPr>${xfrm(o.at)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr vert="horz" wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="${o.anchor ?? "t"}"><a:normAutofit/></a:bodyPr><a:lstStyle>${lvl}</a:lstStyle>${text}</p:txBody></p:sp>`;
}

const LOGO_H = 0.24;
const logo = (x: number, y: number, h: number) =>
  !exportMark().branded
    ? ""
    : `<p:pic><p:nvPicPr><p:cNvPr id="20" name="Logo" descr="${BRAND.name}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr userDrawn="1"/></p:nvPicPr><p:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${xfrm({ x, y, w: (h * LOCKUP_PNG_SIZE.w) / LOCKUP_PNG_SIZE.h, h })}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
const M = SLIDE.margin;
const FULL = SLIDE.w - M * 2;
const FOOT_Y = 6.98;

const titleBox = (id: number) =>
  holder({
    id,
    type: "title",
    name: "Title",
    at: { x: M, y: 0.4, w: FULL, h: 0.92 },
    sz: 26,
    b: true,
    c: BRAND.ink,
    anchor: "b",
  });
const footBox = (id: number) =>
  holder({
    id,
    type: "ftr",
    name: "Footer",
    attrs: ' sz="quarter" idx="11"',
    at: { x: M, y: FOOT_Y, w: 8.6, h: 0.24 },
    sz: 10,
    c: BRAND.muted,
    anchor: "ctr",
  });
const numBox = (id: number) =>
  holder({
    id,
    type: "sldNum",
    name: "Slide number",
    attrs: ' sz="quarter" idx="12"',
    at: { x: SLIDE.w - M - 0.6, y: FOOT_Y, w: 0.6, h: 0.24 },
    sz: 10,
    c: BRAND.muted,
    align: "r",
    anchor: "ctr",
    field: true,
  });

const layout = (name: string, type: string, shapes: string, bg = "") =>
  `${DECL}<p:sldLayout ${NS} type="${type}" preserve="1"><p:cSld name="${name}">${bg}<p:spTree>${TREE}${shapes}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;

const levels = (tag: string, sz: number) =>
  `<p:${tag}>${Array.from({ length: 9 }, (_, i) => `<a:lvl${i + 1}pPr marL="${i * 228600}" indent="0" algn="l"><a:buNone/><a:defRPr sz="${sz * 100}"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/></a:defRPr></a:lvl${i + 1}pPr>`).join("")}</p:${tag}>`;

function theme(): string {
  const clr = (n: string, c: string) => `<a:${n}><a:srgbClr val="${hex(c)}"/></a:${n}>`;
  const font = (n: string) =>
    `<a:${n}><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:${n}>`;
  const fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
  const ln = `<a:ln w="9525">${fill}</a:ln>`;
  const fx = "<a:effectStyle><a:effectLst/></a:effectStyle>";
  return `${DECL}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Project"><a:themeElements><a:clrScheme name="Project">${clr("dk1", INK)}${clr("lt1", "#ffffff")}${clr("dk2", BRAND.ink)}${clr("lt2", "#f4f5f8")}${clr("accent1", BRAND.accent)}${clr("accent2", BRAND.ink)}${clr("accent3", "#3f5d8c")}${clr("accent4", "#1f7a45")}${clr("accent5", "#c98a00")}${clr("accent6", "#b42323")}${clr("hlink", "#2f6fd6")}${clr("folHlink", "#3f5d8c")}</a:clrScheme><a:fontScheme name="Project">${font("majorFont")}${font("minorFont")}</a:fontScheme><a:fmtScheme name="Project"><a:fillStyleLst>${fill.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${ln.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${fx.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${fill.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
}

const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const rels = (list: [string, string, string][]) =>
  `${DECL}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.map(([id, type, target]) => `<Relationship Id="${id}" Type="${type.startsWith("http") ? type : `${REL}/${type}`}" Target="${target}"/>`).join("")}</Relationships>`;

const pngBytes = () => Uint8Array.from(atob(exportMark().logoPng), (c) => c.charCodeAt(0));

/** The parts of the file, by path. */
export function pptxFiles(deck: Deck): [string, string | Uint8Array][] {
  const now = new Date().toISOString().replace(/\.\d+Z$/, "Z");
  const n = deck.slides.length;
  const CT = "application/vnd.openxmlformats-officedocument.presentationml";
  const cover = layout(
    "Cover",
    "title",
    holder({
      id: 2,
      type: "ctrTitle",
      name: "Title",
      at: { x: M, y: 2.2, w: 10.6, h: 1.9 },
      sz: 40,
      b: true,
      c: BRAND.ink,
      anchor: "b",
    }) +
      holder({
        id: 3,
        type: "subTitle",
        name: "Subtitle",
        attrs: ' idx="1"',
        at: { x: M, y: 4.3, w: 10.6, h: 0.5 },
        sz: 20,
        c: BRAND.ink,
      }) +
      holder({
        id: 4,
        type: "body",
        name: "Facts",
        attrs: ' sz="quarter" idx="10"',
        at: { x: M, y: 4.85, w: 10.6, h: 0.7 },
        sz: 14,
        c: BRAND.muted,
      }) +
      logo(M, 0.6, 0.42),
  );
  const plain = layout("Title and content area", "titleOnly", titleBox(2) + footBox(3) + numBox(4));
  const master = `${DECL}<p:sldMaster ${NS}><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>${TREE}${titleBox(2)}${holder(
    {
      id: 5,
      type: "body",
      name: "Text",
      attrs: ' idx="1"',
      at: BODY,
      sz: 16,
      c: INK,
    },
  )}${footBox(3)}${numBox(4)}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/><p:sldLayoutId id="2147483650" r:id="rId2"/></p:sldLayoutIdLst><p:txStyles>${levels("titleStyle", 26)}${levels("bodyStyle", 16)}${levels("otherStyle", 14)}</p:txStyles></p:sldMaster>`;
  // The logo sits on the plain layout's foot, to the left of the number.
  const small = logo(
    SLIDE.w - M - 0.75 - (LOGO_H * LOCKUP_PNG_SIZE.w) / LOCKUP_PNG_SIZE.h,
    FOOT_Y,
    LOGO_H,
  );
  const withLogo = plain.replace("</p:spTree>", `${small}</p:spTree>`);

  return [
    [
      "[Content_Types].xml",
      `${DECL}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/ppt/presentation.xml" ContentType="${CT}.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="${CT}.slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="${CT}.slideLayout+xml"/><Override PartName="/ppt/slideLayouts/slideLayout2.xml" ContentType="${CT}.slideLayout+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>${deck.slides.map((_, i) => `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="${CT}.slide+xml"/>`).join("")}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`,
    ],
    [
      "_rels/.rels",
      rels([
        ["rId1", "officeDocument", "ppt/presentation.xml"],
        [
          "rId2",
          "http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties",
          "docProps/core.xml",
        ],
        ["rId3", "extended-properties", "docProps/app.xml"],
      ]),
    ],
    [
      "docProps/core.xml",
      `${DECL}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(deck.title)}</dc:title><dc:creator>${esc(exportMark().short)}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`,
    ],
    [
      "docProps/app.xml",
      `${DECL}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>${esc(exportMark().short)}</Application><Slides>${n}</Slides></Properties>`,
    ],
    [
      "ppt/presentation.xml",
      `${DECL}<p:presentation ${NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${deck.slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 3}"/>`).join("")}</p:sldIdLst><p:sldSz cx="${emu(SLIDE.w)}" cy="${emu(SLIDE.h)}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`,
    ],
    [
      "ppt/_rels/presentation.xml.rels",
      rels([
        ["rId1", "slideMaster", "slideMasters/slideMaster1.xml"],
        ["rId2", "theme", "theme/theme1.xml"],
        ...deck.slides.map(
          (_, i) =>
            [`rId${i + 3}`, "slide", `slides/slide${i + 1}.xml`] as [string, string, string],
        ),
      ]),
    ],
    ["ppt/theme/theme1.xml", theme()],
    ["ppt/slideMasters/slideMaster1.xml", master],
    [
      "ppt/slideMasters/_rels/slideMaster1.xml.rels",
      rels([
        ["rId1", "slideLayout", "../slideLayouts/slideLayout1.xml"],
        ["rId2", "slideLayout", "../slideLayouts/slideLayout2.xml"],
        ["rId3", "theme", "../theme/theme1.xml"],
      ]),
    ],
    ...([cover, withLogo] as const).flatMap(
      (x, i) =>
        [
          [`ppt/slideLayouts/slideLayout${i + 1}.xml`, x],
          [
            `ppt/slideLayouts/_rels/slideLayout${i + 1}.xml.rels`,
            rels([
              ["rId1", "slideMaster", "../slideMasters/slideMaster1.xml"],
              ["rIdLogo", "image", "../media/logo.png"],
            ]),
          ],
        ] as [string, string][],
    ),
    ["ppt/media/logo.png", pngBytes()],
    ...deck.slides.flatMap(
      (s, i) =>
        [
          [`ppt/slides/slide${i + 1}.xml`, slideXml(s, deck)],
          [
            `ppt/slides/_rels/slide${i + 1}.xml.rels`,
            rels([["rId1", "slideLayout", `../slideLayouts/slideLayout${s.cover ? 1 : 2}.xml`]]),
          ],
        ] as [string, string][],
    ),
  ];
}

const TYPE = "application/vnd.openxmlformats-officedocument.presentationml.presentation";

export const pptxBlob = (deck: Deck): Blob => zipBlob(pptxFiles(deck), TYPE);

export const downloadPptx = (fileName: string, deck: Deck) =>
  downloadBlob(fileName, pptxBlob(deck));
