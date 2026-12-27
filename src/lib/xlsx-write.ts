/**
 * A small, dependency-free .xlsx writer for every ezrp export (bun.lock is
 * Lovable's, so it builds the zip itself).
 *
 * Every workbook it writes is branded and opens ready to use:
 * - a README cover sheet first: the ezrp logo, what the file is, the key
 *   numbers, a linked list of the sheets, how to use it, a column guide and
 *   anything to watch for;
 * - each data sheet gets a title band, a navy header row that stays frozen
 *   and repeats on every printed page, filters, borders, wrapped text, set
 *   column widths, landscape fit-to-width printing and an ezrp footer.
 */

import { BRAND, LOCKUP_PNG_SIZE } from "@/lib/brand-assets";
import { exportMark, joined } from "@/lib/partner";
import { downloadBlob, zipBlob } from "@/lib/zip-write";

export type Cell = string | number;

export type SheetOut = {
  name: string;
  /** The first row is the column header. */
  rows: Cell[][];
  widths?: number[];
  /** One line under the sheet title, and its entry in the README contents. */
  about?: string;
  /** Column guide for the README: [column, what it means]. */
  columns?: [string, string][];
  /** Row indexes (within rows) that start a new block, styled like a header. */
  sections?: number[];
  /** The first column holds row labels rather than data (blueprints). */
  labelCol?: boolean;
  /** Formulas by cell, e.g. "C11". The sheet's column header is on row 4. */
  formulas?: Record<string, string>;
};

export type Readme = {
  /** What this file is, e.g. "Scope pack". */
  title: string;
  /** The organisation or project it was made for. */
  project: string;
  /** A short paragraph: what is in it and what it is for. */
  summary: string;
  /** Document control: status, version, who agreed it, sponsor. Shown first. */
  control?: [string, string][];
  /** Key numbers shown near the top. */
  stats?: [string, Cell][];
  /** Numbered steps for using the file. */
  howTo: string[];
  /** Caveats, provenance and anything to watch for. */
  notes?: string[];
};

const enc = new TextEncoder();

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    // Characters XML 1.0 can't carry.
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");

const col = (i: number): string => {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26))
    s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
};

const hex = (c: string) => `FF${c.replace("#", "").toUpperCase()}`;

/** "Acme Water", "scope" → "Acme-Water-scope-2026-12-09". */
export function exportStem(project: string, what: string) {
  const name = (project || "project").replace(/\W+/g, "-").replace(/^-|-$/g, "") || "project";
  return `${name}-${what}-${isoDay(new Date())}`;
}

const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const longDate = (d = new Date()) =>
  d.toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });

// ---------------------------------------------------------------- styles

/** Indexes into cellXfs below. */
const X = {
  head: 1,
  body: 2,
  coverTitle: 3,
  coverSub: 4,
  coverSection: 5,
  coverBody: 6,
  coverLabel: 7,
  link: 8,
  sheetTitle: 9,
  sheetAbout: 10,
  accent: 11,
  labelCol: 12,
  sectionRow: 13,
  coverValue: 14,
} as const;

const STYLES = (() => {
  const font = (o: { b?: boolean; i?: boolean; u?: boolean; sz: number; c: string }) =>
    `<font>${o.b ? "<b/>" : ""}${o.i ? "<i/>" : ""}${o.u ? "<u/>" : ""}<sz val="${o.sz}"/><color rgb="${hex(o.c)}"/><name val="Calibri"/><family val="2"/></font>`;
  const fonts = [
    font({ sz: 11, c: "#1a1a1a" }), // 0 body
    font({ b: true, sz: 11, c: "#ffffff" }), // 1 header
    font({ b: true, sz: 22, c: BRAND.ink }), // 2 cover title
    font({ sz: 10, c: BRAND.muted }), // 3 muted
    font({ b: true, sz: 13, c: BRAND.ink }), // 4 cover section
    font({ b: true, sz: 11, c: BRAND.ink }), // 5 label
    font({ u: true, sz: 11, c: "#8555c7" }), // 6 link
    font({ b: true, sz: 15, c: BRAND.ink }), // 7 sheet title / big number
    font({ i: true, sz: 10, c: BRAND.muted }), // 8 sheet about
  ];
  const solid = (c: string) =>
    `<fill><patternFill patternType="solid"><fgColor rgb="${hex(c)}"/><bgColor indexed="64"/></patternFill></fill>`;
  const fills = [
    `<fill><patternFill patternType="none"/></fill>`,
    `<fill><patternFill patternType="gray125"/></fill>`,
    solid(BRAND.ink), // 2
    solid(BRAND.accent), // 3
    solid("#eef2ef"), // 4 label column
    solid("#eef2f0"), // 5 section row
  ];
  const thin = `<left style="thin"><color rgb="${hex(BRAND.line)}"/></left><right style="thin"><color rgb="${hex(BRAND.line)}"/></right><top style="thin"><color rgb="${hex(BRAND.line)}"/></top><bottom style="thin"><color rgb="${hex(BRAND.line)}"/></bottom><diagonal/>`;
  const borders = [
    `<border><left/><right/><top/><bottom/><diagonal/></border>`,
    `<border>${thin}</border>`,
    `<border><left/><right/><top/><bottom style="medium"><color rgb="${hex(BRAND.accent)}"/></bottom><diagonal/></border>`,
  ];
  const xf = (font: number, fill: number, border: number, align = "") =>
    `<xf numFmtId="0" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyFont="1" applyFill="1" applyBorder="1"${align ? ` applyAlignment="1"><alignment ${align}/></xf>` : "/>"}`;
  const top = `vertical="top" wrapText="1"`;
  const xfs = [
    xf(0, 0, 0), // 0
    xf(1, 2, 1, `vertical="center" wrapText="1"`), // 1 head
    xf(0, 0, 1, top), // 2 body
    xf(2, 0, 0, `vertical="center"`), // 3 cover title
    xf(3, 0, 0, `vertical="center"`), // 4 cover sub
    xf(4, 0, 2, `vertical="bottom"`), // 5 cover section
    xf(0, 0, 0, top), // 6 cover body
    xf(5, 0, 0, top), // 7 cover label
    xf(6, 0, 0, top), // 8 link
    xf(7, 0, 0, `vertical="center"`), // 9 sheet title
    xf(8, 0, 0, `vertical="center"`), // 10 sheet about
    xf(0, 3, 0), // 11 accent bar
    xf(5, 4, 1, top), // 12 label column
    xf(5, 5, 1, top), // 13 section row
    xf(7, 0, 0, `vertical="top" horizontal="left"`), // 14 cover value
  ];
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="${fonts.length}">${fonts.join("")}</fonts><fills count="${fills.length}">${fills.join("")}</fills><borders count="${borders.length}">${borders.join("")}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
})();

// ---------------------------------------------------------------- cells

const cell = (ref: string, v: Cell | undefined, s: number) =>
  v === undefined || v === ""
    ? `<c r="${ref}" s="${s}"/>`
    : typeof v === "number"
      ? `<c r="${ref}" s="${s}"><v>${v}</v></c>`
      : `<c r="${ref}" t="inlineStr" s="${s}"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;

/** Rough wrapped-row height in points, for rows Excel won't auto-fit (merged). */
const fitHeight = (text: string, width: number) => {
  const per = Math.max(10, Math.floor(width * 1.15));
  const lines = text
    .split("\n")
    .reduce((n, part) => n + Math.max(1, Math.ceil(part.length / per)), 0);
  return Math.max(16, lines * 15 + 3);
};

const pageSetup = (title: string) =>
  `<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>${esc(`&L&8${joined([exportMark().short, title]).replace(/&/g, "&&")}&R&8Page &P of &N`)}</oddFooter></headerFooter>`;

// ---------------------------------------------------------------- data sheets

/** Rows above the column header: title, about line, spacer. */
const TOP = 3;

function sheetXml(sheet: SheetOut, title: string): string {
  const widths = sheet.widths ?? [];
  const ncol = Math.max(1, ...sheet.rows.map((r) => r.length), widths.length);
  const last = col(ncol - 1);
  const head = TOP + 1;
  const end = TOP + sheet.rows.length;
  const sections = new Set(sheet.sections ?? []);
  const cols = `<cols>${Array.from({ length: ncol }, (_, i) => {
    const w = widths[i] ?? 18;
    return `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`;
  }).join("")}</cols>`;

  const rows: string[] = [
    `<row r="1" ht="28" customHeight="1">${cell("A1", sheet.name, X.sheetTitle)}</row>`,
    `<row r="2" ht="18" customHeight="1">${cell("A2", sheet.about ? `${sheet.about}  ·  ${title}` : title, X.sheetAbout)}</row>`,
    `<row r="3" ht="6" customHeight="1"/>`,
  ];
  sheet.rows.forEach((row, i) => {
    const r = TOP + 1 + i;
    if (!row.length) {
      rows.push(`<row r="${r}" ht="10" customHeight="1"/>`);
      return;
    }
    const isHead = i === 0 || sections.has(i);
    const cells = Array.from({ length: ncol }, (_, c) => {
      const s =
        i === 0
          ? X.head
          : sections.has(i)
            ? X.sectionRow
            : sheet.labelCol && c === 0
              ? X.labelCol
              : X.body;
      const ref = `${col(c)}${r}`;
      const f = sheet.formulas?.[ref];
      return f ? `<c r="${ref}" s="${s}"><f>${esc(f)}</f></c>` : cell(ref, row[c], s);
    }).join("");
    rows.push(
      `<row r="${r}"${isHead && i === 0 ? ` ht="30" customHeight="1"` : ""}>${cells}</row>`,
    );
  });

  const pane = sheet.labelCol
    ? `<pane xSplit="1" ySplit="${head}" topLeftCell="B${head + 1}" activePane="bottomRight" state="frozen"/><selection pane="bottomRight" activeCell="B${head + 1}" sqref="B${head + 1}"/>`
    : `<pane ySplit="${head}" topLeftCell="A${head + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${head + 1}" sqref="A${head + 1}"/>`;
  const filter = filterable(sheet) ? `<autoFilter ref="A${head}:${last}${end}"/>` : "";

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><tabColor rgb="${hex(BRAND.ink)}"/><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${last}${Math.max(end, 3)}"/><sheetViews><sheetView workbookViewId="0" zoomScale="100">${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>${cols}<sheetData>${rows.join("")}</sheetData>${filter}${pageSetup(title)}</worksheet>`;
}

const filterable = (s: SheetOut) => !s.labelCol && !s.sections?.length && s.rows.length > 1;

// ---------------------------------------------------------------- README sheet

const COVER_B = 28;
const COVER_C = 96;

function readmeXml(readme: Readme, sheets: SheetOut[]): string {
  const rows: string[] = [];
  const merges: string[] = [];
  const links: string[] = [];
  let r = 0;
  const add = (cells: string, ht?: number) => {
    r++;
    rows.push(
      `<row r="${r}"${ht ? ` ht="${ht}" customHeight="1"` : ""}>${cells.replace(/#/g, String(r))}</row>`,
    );
    return r;
  };
  const gap = (ht = 10) => add("", ht);
  const section = (title: string) => {
    gap(14);
    add(cell("B#", title, X.coverSection) + cell("C#", "", X.coverSection), 24);
    gap(6);
  };
  const wide = (text: string, s: number = X.coverBody) => {
    const at = add(cell("B#", text, s), fitHeight(text, COVER_B + COVER_C));
    merges.push(`B${at}:C${at}`);
  };
  const pair = (label: Cell, text: Cell, ls: number = X.coverLabel, ts: number = X.coverBody) =>
    add(cell("B#", label, ls) + cell("C#", text, ts), fitHeight(String(text), COVER_C));

  // Logo sits over row 1.
  add("", 52);
  add(cell("B#", readme.title, X.coverTitle), 34);
  add(
    cell("B#", joined([readme.project, exportMark().madeBy, longDate()], "  ·  "), X.coverSub),
    18,
  );
  const bar = add(cell("B#", "", X.accent) + cell("C#", "", X.accent), 4);
  merges.push(`B${bar}:C${bar}`);

  if (readme.control?.length) {
    section("Document control");
    for (const [label, value] of readme.control) pair(label, value, X.coverLabel);
  }

  section("What this is");
  wide(readme.summary);

  if (readme.stats?.length) {
    section("At a glance");
    for (const [label, value] of readme.stats)
      add(cell("B#", label, X.coverLabel) + cell("C#", value, X.coverValue), 22);
  }

  section("What's in this workbook");
  for (const s of sheets) {
    const at = pair(s.name, s.about ?? "", X.link);
    links.push(
      `<hyperlink ref="B${at}" location="${esc(`'${s.name.replace(/'/g, "''")}'!A1`)}" display="${esc(s.name)}"/>`,
    );
  }

  section("How to use it");
  readme.howTo.forEach((step, i) => pair(`Step ${i + 1}`, step));

  const guided = sheets.filter((s) => s.columns?.length);
  if (guided.length) {
    section("What the columns mean");
    for (const s of guided) {
      add(cell("B#", s.name, X.sectionRow) + cell("C#", "", X.sectionRow), 20);
      for (const [c, meaning] of s.columns!) pair(c, meaning, X.coverLabel);
      gap(6);
    }
  }

  if (readme.notes?.length) {
    section("Good to know");
    for (const n of readme.notes) pair("•", n);
  }

  const mark = exportMark();
  section(mark.branded ? "About ezrp" : "About this file");
  wide(
    `${mark.branded ? `${BRAND.name} (${BRAND.site}) turns what your people already know into current-state maps, a scope, a service design, a plan and a benefits register, and helps you take them through to go-live. ` : ""}Everything here was generated from the files and answers you gave it, then edited by you. It is general guidance, not professional advice: check it with the people who do the work before you rely on it.`,
  );
  gap(14);
  wide(joined([mark.short, readme.title, `exported ${longDate()}`], "  ·  "), X.coverSub);

  const drawing = mark.branded ? `<drawing r:id="rId1"/>` : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><tabColor rgb="${hex(BRAND.accent)}"/><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:C${r}"/><sheetViews><sheetView showGridLines="0" tabSelected="1" workbookViewId="0"><selection activeCell="B2" sqref="B2"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="1" width="3" customWidth="1"/><col min="2" max="2" width="${COVER_B}" customWidth="1"/><col min="3" max="3" width="${COVER_C}" customWidth="1"/></cols><sheetData>${rows.join("")}</sheetData>${merges.length ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>` : ""}${links.length ? `<hyperlinks>${links.join("")}</hyperlinks>` : ""}<pageMargins left="0.5" right="0.5" top="0.5" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>${esc(`&L&8${joined([mark.short, readme.title]).replace(/&/g, "&&")}&R&8Page &P of &N`)}</oddFooter></headerFooter>${drawing}</worksheet>`;
}

const EMU = 9525;
const LOGO_W = 270;
const LOGO_H = Math.round((LOGO_W * LOCKUP_PNG_SIZE.h) / LOCKUP_PNG_SIZE.w);

const drawingXml = () =>
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><xdr:oneCellAnchor><xdr:from><xdr:col>1</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>${14 * EMU}</xdr:rowOff></xdr:from><xdr:ext cx="${LOGO_W * EMU}" cy="${LOGO_H * EMU}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="Logo" descr="${exportMark().branded ? BRAND.name : ""}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${LOGO_W * EMU}" cy="${LOGO_H * EMU}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>`;

const base64Bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

// ---------------------------------------------------------------- workbook

/** Excel sheet names: no []:*?/\, at most 31 characters, unique ignoring case. */
function safeNames(sheets: SheetOut[], reserved: string[]): SheetOut[] {
  const used = new Set(reserved.map((n) => n.toLowerCase()));
  return sheets.map((s, i) => {
    const base =
      s.name
        .replace(/[[\]:*?/\\]/g, " ")
        .replace(/^'|'$/g, "")
        .trim()
        .slice(0, 31) || `Sheet${i + 1}`;
    let name = base;
    for (let n = 2; used.has(name.toLowerCase()); n++)
      name = `${base.slice(0, 31 - String(n).length - 1)} ${n}`;
    used.add(name.toLowerCase());
    return { ...s, name };
  });
}

export function xlsxFiles(sheets: SheetOut[], readme?: Readme): [string, string | Uint8Array][] {
  const data = safeNames(sheets, readme ? ["README"] : []);
  const title = readme
    ? `${readme.title}${readme.project ? ` · ${readme.project}` : ""}`
    : exportMark().branded
      ? BRAND.name
      : exportMark().short || "Export";
  const maker = esc(exportMark().short);
  const all: { name: string; xml: string; cover?: boolean }[] = [
    ...(readme ? [{ name: "README", xml: readmeXml(readme, data), cover: true }] : []),
    ...data.map((s) => ({ name: s.name, xml: sheetXml(s, title) })),
  ];
  const quoted = (n: string) => `'${n.replace(/'/g, "''")}'`;
  const defined = all
    .map((s, i) => {
      if (s.cover) return "";
      const sheet = data.find((d) => d.name === s.name)!;
      const head = TOP + 1;
      const end = TOP + sheet.rows.length;
      const last = col(
        Math.max(1, ...sheet.rows.map((r) => r.length), sheet.widths?.length ?? 0) - 1,
      );
      return (
        `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">${esc(`${quoted(s.name)}!$${head}:$${head}`)}</definedName>` +
        (filterable(sheet)
          ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">${esc(`${quoted(s.name)}!$A$${head}:$${last}$${end}`)}</definedName>`
          : "")
      );
    })
    .join("");
  const now = new Date().toISOString().replace(/\.\d+Z$/, "Z");

  return [
    [
      "[Content_Types].xml",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>${readme ? `<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>` : ""}${all
        .map(
          (_, i) =>
            `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
        )
        .join("")}</Types>`,
    ],
    [
      "_rels/.rels",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`,
    ],
    [
      "docProps/core.xml",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(title)}</dc:title><dc:subject>${esc(readme?.summary ?? "")}</dc:subject><dc:creator>${maker}</dc:creator><cp:lastModifiedBy>${maker}</cp:lastModifiedBy><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`,
    ],
    [
      "docProps/app.xml",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>${maker}</Application><Company>${esc(readme?.project ?? "")}</Company></Properties>`,
    ],
    [
      "xl/workbook.xml",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${all
        .map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
        .join("")}</sheets>${defined ? `<definedNames>${defined}</definedNames>` : ""}</workbook>`,
    ],
    [
      "xl/_rels/workbook.xml.rels",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${all
        .map(
          (_, i) =>
            `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
        )
        .join(
          "",
        )}<Relationship Id="rId${all.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    ],
    ["xl/styles.xml", STYLES],
    ...all.map((s, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, s.xml]),
    ...(readme
      ? ([
          [
            "xl/worksheets/_rels/sheet1.xml.rels",
            `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>`,
          ],
          ["xl/drawings/drawing1.xml", drawingXml()],
          [
            "xl/drawings/_rels/drawing1.xml.rels",
            `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/></Relationships>`,
          ],
          ["xl/media/image1.png", base64Bytes(exportMark().logoPng)],
        ] as [string, string | Uint8Array][])
      : []),
  ];
}

export function xlsxBlob(sheets: SheetOut[], readme?: Readme): Blob {
  return zipBlob(
    xlsxFiles(sheets, readme),
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  );
}

export function downloadXlsx(fileName: string, sheets: SheetOut[], readme?: Readme) {
  downloadBlob(fileName, xlsxBlob(sheets, readme));
}

// ---------------------------------------------------------------- README.md

/** The same README as plain Markdown, for zipped packs. */
export function readmeMarkdown(readme: Readme, files: [string, string][]): string {
  const out: string[] = [
    `# ${readme.title}`,
    "",
    joined([readme.project && `**${readme.project}**`, exportMark().madeByMd, longDate()]),
    "",
    ...(readme.control?.length
      ? ["## Document control", "", ...readme.control.map(([k, v]) => `- **${k}:** ${v}`), ""]
      : []),
    "## What this is",
    "",
    readme.summary,
    "",
  ];
  if (readme.stats?.length) {
    out.push("## At a glance", "", ...readme.stats.map(([k, v]) => `- **${k}:** ${v}`), "");
  }
  out.push(
    "## What's in this pack",
    "",
    "| File | What it is |",
    "| --- | --- |",
    ...files.map(([f, about]) => `| \`${f}\` | ${about.replace(/\|/g, "\\|")} |`),
    "",
    "## How to use it",
    "",
    ...readme.howTo.map((s, i) => `${i + 1}. ${s}`),
    "",
  );
  if (readme.notes?.length)
    out.push("## Good to know", "", ...readme.notes.map((n) => `- ${n}`), "");
  out.push(
    "---",
    "",
    `${exportMark().branded ? `${BRAND.name} (${BRAND.site}) generated this` : "This was generated"} from the files and answers you gave. It is general guidance, not professional advice: check it with the people who do the work before you rely on it.`,
    "",
  );
  return out.join("\n");
}
