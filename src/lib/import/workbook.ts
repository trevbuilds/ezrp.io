/**
 * Reads a client's spreadsheet in the browser, so the file itself never leaves
 * their machine. Only the cell text they choose to send goes to the server.
 *
 * .xlsx is a zip of XML parts. Rather than pull in a spreadsheet library for
 * one read path, this unzips with the platform's DecompressionStream and reads
 * the three parts that matter: the workbook (sheet names), shared strings and
 * each sheet's cells. Formulas come through as their last calculated value,
 * which is what a person reading the sheet sees. .csv is also accepted.
 */

export type Sheet = { name: string; rows: string[][] };
export type Workbook = { fileName: string; kind: "xlsx" | "csv" | "docx"; sheets: Sheet[] };

export const ACCEPTED = ".xlsx,.csv,.tsv,.txt,.docx";

export async function readWorkbook(file: File): Promise<Workbook> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".csv") || lower.endsWith(".tsv") || lower.endsWith(".txt")) {
    const text = await file.text();
    const delimiter = lower.endsWith(".tsv") ? "\t" : ",";
    return {
      fileName: file.name,
      kind: "csv",
      sheets: [{ name: baseName(file.name), rows: parseDelimited(text, delimiter) }],
    };
  }
  if (lower.endsWith(".xls")) {
    throw new Error(
      `${file.name} is an old .xls file. Open it in Excel, save it as .xlsx, then try again.`,
    );
  }
  if (lower.endsWith(".doc")) {
    throw new Error(`${file.name} is an old .doc file. Save it as .docx, then try again.`);
  }
  if (lower.endsWith(".pdf")) {
    throw new Error(
      `PDFs aren't supported yet. Save ${file.name} as .docx or copy its tables into Excel.`,
    );
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (lower.endsWith(".docx")) {
    return {
      fileName: file.name,
      kind: "docx",
      sheets: [{ name: baseName(file.name), rows: await readDocx(bytes) }],
    };
  }
  if (!lower.endsWith(".xlsx") && !lower.endsWith(".xlsm")) {
    throw new Error(`${file.name} isn't a file we can read. Use .xlsx, .csv or .docx.`);
  }
  return { fileName: file.name, kind: "xlsx", sheets: await readXlsx(bytes) };
}

const baseName = (name: string) => name.replace(/\.[^.]+$/, "").slice(0, 40) || "Notes";

// ---------------------------------------------------------------- zip

type ZipEntry = { name: string; method: number; compressedSize: number; offset: number };

function listZip(bytes: Uint8Array): ZipEntry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // End of central directory: scan back from the end (comment can be up to 64 KB).
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("This file isn't a readable .xlsx workbook.");
  const count = view.getUint16(eocd + 10, true);
  let p = view.getUint32(eocd + 16, true);
  const entries: ZipEntry[] = [];
  const decoder = new TextDecoder();
  for (let n = 0; n < count; n++) {
    if (view.getUint32(p, true) !== 0x02014b50) break;
    const method = view.getUint16(p + 10, true);
    const compressedSize = view.getUint32(p + 20, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const offset = view.getUint32(p + 42, true);
    const name = decoder.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    entries.push({ name, method, compressedSize, offset });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

async function readEntry(bytes: Uint8Array, entry: ZipEntry): Promise<string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const nameLen = view.getUint16(entry.offset + 26, true);
  const extraLen = view.getUint16(entry.offset + 28, true);
  const start = entry.offset + 30 + nameLen + extraLen;
  const data = bytes.subarray(start, start + entry.compressedSize);
  if (entry.method === 0) return new TextDecoder().decode(data);
  if (entry.method !== 8)
    throw new Error("This workbook uses a compression the importer can't read.");
  const stream = new Blob([new Uint8Array(data)])
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"));
  return new Response(stream).text();
}

// ---------------------------------------------------------------- xlsx

const decodeXml = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&amp;/g, "&");

/** Concatenates every <t> run inside a fragment (rich text splits one cell into runs). */
const textRuns = (xml: string) =>
  Array.from(xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g), (m) => decodeXml(m[1] ?? "")).join(
    "",
  );

const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

function columnIndex(ref: string): number {
  const letters = ref.match(/^[A-Z]+/)?.[0] ?? "A";
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

export async function readXlsx(bytes: Uint8Array): Promise<Sheet[]> {
  const entries = listZip(bytes);
  const byName = new Map(entries.map((e) => [e.name.replace(/^\//, ""), e]));
  const get = async (path: string) => {
    const e = byName.get(path);
    return e ? readEntry(bytes, e) : null;
  };

  const workbookXml = await get("xl/workbook.xml");
  if (!workbookXml) throw new Error("This file isn't a readable .xlsx workbook.");
  const relsXml = (await get("xl/_rels/workbook.xml.rels")) ?? "";
  const targets = new Map<string, string>();
  for (const m of relsXml.matchAll(/<Relationship\b[^>]*>/g)) {
    const id = attr(m[0], "Id");
    const target = attr(m[0], "Target");
    if (id && target) targets.set(id, target.replace(/^\/?(xl\/)?/, "xl/"));
  }

  const sharedXml = (await get("xl/sharedStrings.xml")) ?? "";
  const shared = Array.from(sharedXml.matchAll(/<si>([\s\S]*?)<\/si>/g), (m) =>
    textRuns(m[1] ?? ""),
  );

  const sheets: Sheet[] = [];
  const sheetTags = Array.from(workbookXml.matchAll(/<sheet\b[^>]*>/g), (m) => m[0]);
  for (const [i, tag] of sheetTags.entries()) {
    const name = decodeXml(attr(tag, "name") ?? `Sheet${i + 1}`);
    const rid = attr(tag, "r:id");
    const path = (rid && targets.get(rid)) || `xl/worksheets/sheet${i + 1}.xml`;
    const xml = await get(path);
    if (!xml) continue;
    sheets.push({ name, rows: parseSheet(xml, shared) });
  }
  return sheets;
}

function parseSheet(xml: string, shared: string[]): string[][] {
  const rows: string[][] = [];
  for (const rowMatch of xml.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)) {
    const r = Number(attr(rowMatch[0], "r") ?? rows.length + 1) - 1;
    const row: string[] = [];
    for (const cell of (rowMatch[2] ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const open = cell[1] ?? "";
      const body = cell[2] ?? "";
      const ref = attr(` ${open}`, "r");
      const type = attr(` ${open}`, "t");
      const col = ref ? columnIndex(ref) : row.length;
      let value = "";
      if (type === "s") value = shared[Number(body.match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? -1)] ?? "";
      else if (type === "inlineStr") value = textRuns(body);
      else value = decodeXml(body.match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? "");
      row[col] = value.trim();
    }
    rows[r] = Array.from(row, (v) => v ?? "");
  }
  return Array.from(rows, (r) => r ?? []);
}

// ---------------------------------------------------------------- docx

/**
 * A Word document becomes rows the same way a sheet does: each table row is a
 * row of cells, and each paragraph outside a table is a one-cell row. That
 * keeps cell references ("Workshop notes!A12") meaningful for both.
 */
export async function readDocx(bytes: Uint8Array): Promise<string[][]> {
  const entries = listZip(bytes);
  const doc = entries.find((e) => e.name.replace(/^\//, "") === "word/document.xml");
  if (!doc) throw new Error("This file isn't a readable .docx document.");
  const xml = await readEntry(bytes, doc);
  const body = xml.match(/<w:body>([\s\S]*)<\/w:body>/)?.[1] ?? xml;
  const paraText = (p: string) =>
    Array.from(p.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br\/>/g), (m) =>
      m[1] !== undefined ? decodeXml(m[1]) : " ",
    )
      .join("")
      .replace(/\s+/g, " ")
      .trim();
  const rows: string[][] = [];
  for (const part of body.split(/(<w:tbl>[\s\S]*?<\/w:tbl>)/)) {
    if (part.startsWith("<w:tbl>")) {
      for (const tr of part.matchAll(/<w:tr\b[\s\S]*?<\/w:tr>/g)) {
        const cells = Array.from(tr[0].matchAll(/<w:tc\b[\s\S]*?<\/w:tc>/g), (tc) =>
          Array.from(tc[0].matchAll(/<w:p\b[\s\S]*?<\/w:p>/g), (p) => paraText(p[0]))
            .filter(Boolean)
            .join(" / "),
        );
        if (cells.some(Boolean)) rows.push(cells);
      }
    } else {
      for (const p of part.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)) {
        const t = paraText(p[0]);
        if (t) rows.push([t]);
      }
    }
  }
  return rows;
}

// ---------------------------------------------------------------- csv

export function parseDelimited(text: string, delimiter = ","): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows;
}

// ---------------------------------------------------------------- for the model

export const columnLetter = (i: number) => {
  let s = "";
  let n = i + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
};

export type PickedSheet = { file: string; sheet: Sheet };

/** The reference prefix for a sheet: its own name, unless two files share one. */
export function sheetLabels(picked: PickedSheet[]): string[] {
  const counts = new Map<string, number>();
  for (const p of picked) counts.set(p.sheet.name, (counts.get(p.sheet.name) ?? 0) + 1);
  return picked.map((p) =>
    (counts.get(p.sheet.name) ?? 0) > 1 ? `${baseName(p.file)} ${p.sheet.name}` : p.sheet.name,
  );
}

/**
 * Turns the chosen sheets into compact text with a cell reference on every
 * value, so each step in the map can point back to the row it came from.
 * Empty rows and cells are dropped.
 */
export function sheetsToText(
  picked: PickedSheet[],
  maxChars = 120_000,
): { text: string; truncated: boolean; rows: number } {
  const labels = sheetLabels(picked);
  const lines: string[] = [];
  let size = 0;
  let rows = 0;
  for (const [i, { file, sheet }] of picked.entries()) {
    const head = `### Sheet: ${labels[i]} (from ${file})`;
    lines.push(head);
    size += head.length + 1;
    for (const [r, row] of sheet.rows.entries()) {
      const cells = row
        .map((v, c) => (v ? `${columnLetter(c)}${r + 1}: ${v.replace(/\s+/g, " ")}` : ""))
        .filter(Boolean);
      if (!cells.length) continue;
      const line = cells.join(" | ");
      if (size + line.length + 1 > maxChars)
        return { text: lines.join("\n"), truncated: true, rows };
      lines.push(line);
      size += line.length + 1;
      rows++;
    }
  }
  return { text: lines.join("\n"), truncated: false, rows };
}

/** Looks up "Sheet!C14" in the files the user dropped, so a step can quote its source. */
export function makeCellLookup(picked: PickedSheet[]): (ref: string) => string | null {
  const labels = sheetLabels(picked);
  const byLabel = new Map(labels.map((l, i) => [l.toLowerCase(), picked[i]!.sheet]));
  return (ref) => {
    const m = ref.match(/^(.*)!([A-Z]+)(\d+)$/);
    if (!m) return null;
    const sheet = byLabel.get(m[1]!.trim().toLowerCase());
    if (!sheet) return null;
    let col = 0;
    for (const ch of m[2]!) col = col * 26 + (ch.charCodeAt(0) - 64);
    return sheet.rows[Number(m[3]) - 1]?.[col - 1] || null;
  };
}
