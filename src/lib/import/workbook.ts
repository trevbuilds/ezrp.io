/**
 * Reads whatever a person has about how their processes work today, in the
 * browser, into one shape: sheets of rows, each row with a reference a map step
 * can cite.
 *
 * - Spreadsheets (.xlsx, .csv) keep cell references ("Interviews!C14").
 * - Documents (.docx, .txt, .md) are paragraphs ("Policy!¶12"), with headings.
 * - Meeting transcripts (.vtt, .srt, or a .docx/.txt that reads like one) are
 *   utterances, cited by when they were said ("AP workshop!12:31").
 * - Slide decks (.pptx) cite the slide ("Deck!slide 4").
 * - Existing process maps (.vsdx, .drawio, .bpmn, or drawn in PowerPoint) come
 *   through as lanes, boxes and arrows ("P2P map!S3").
 * - PDFs and pictures (scans, screenshots, whiteboard photos, and the pictures
 *   inside Word and PowerPoint files) are read once by our AI model, page by
 *   page ("Procedure!p3.2", "Whiteboard!fig1").
 *
 * Office files are unzipped here rather than with a library (see zip.ts), so
 * the dependency set stays untouched. Only text leaves the browser, except for
 * PDFs and pictures, which are sent to be read and are not kept.
 */

import {
  isSkipImagesAbort,
  MAX_PDF_BYTES,
  pagesToRows,
  prepareImage,
  ReadCancelled,
  readWithAi,
  throwIfAborted,
  toBase64,
  type Part,
} from "./ai-read";
import { readBpmn, readDrawio, readVsdx } from "./diagram";
import { readPptx } from "./slides";
import { looksLikeTranscript, parseTranscript } from "./transcript";
import { decodeXml, embeddedImages, listZip, mimeOf, readEntry, readEntryBytes, type ZipEntry } from "./zip";

export type SheetKind = "table" | "document" | "transcript" | "slides" | "diagram" | "scan";

export type Sheet = {
  name: string;
  rows: string[][];
  /** One reference per row. Absent for spreadsheets, which use cell references. */
  refs?: string[] | undefined;
  kind?: SheetKind | undefined;
};

export type Workbook = {
  fileName: string;
  kind: "xlsx" | "csv" | "docx" | "pptx" | "pdf" | "image" | "transcript" | "text" | "diagram";
  sheets: Sheet[];
  /** Things the person should know about how the file was read. */
  notes?: string[] | undefined;
};

export const ACCEPTED = [
  ".xlsx", ".xlsm", ".csv", ".tsv",
  ".docx", ".txt", ".md", ".pdf", ".pptx",
  ".vtt", ".srt",
  ".vsdx", ".drawio", ".bpmn", ".xml",
  ".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp",
].join(",");

/** The kinds of file we take, for the drop zone. */
export const ACCEPTED_LABELS = ["XLSX", "CSV", "DOCX", "PDF", "PPTX", "VTT", "VSDX", "PNG"];

/** Stages shown while a file is being read into a workbook. */
export type ReadStage = "extract" | "ocr" | "map";

export type ReadProgress = {
  message: string;
  stage: ReadStage;
  /** Progress through this file, 0–1, when we can estimate it. */
  fileFraction?: number;
  imageIndex?: number;
  imageCount?: number;
};

export type ReadOptions = {
  onProgress?: (progress: ReadProgress) => void;
  signal?: AbortSignal;
  /** When true, skip AI reading of pictures (standalone or embedded). */
  skipImages?: boolean;
};

/** Hard ceiling so embedded-image OCR cannot strand the drop zone forever. */
const OCR_HARD_MS = 45_000;

type Progress = ReadOptions["onProgress"];

function report(onProgress: Progress, progress: ReadProgress) {
  onProgress?.(progress);
}

export async function readWorkbook(file: File, onProgressOrOpts?: Progress | ReadOptions): Promise<Workbook> {
  const opts: ReadOptions =
    typeof onProgressOrOpts === "function" ? { onProgress: onProgressOrOpts } : (onProgressOrOpts ?? {});
  const { onProgress, signal, skipImages = false } = opts;
  throwIfAborted(signal);

  const name = file.name;
  const lower = name.toLowerCase();
  const ext = lower.split(".").pop() ?? "";
  const old: Record<string, string> = {
    xls: "Open it in Excel, save it as .xlsx",
    doc: "Save it as .docx",
    ppt: "Save it as .pptx",
    vsd: "Open it in Visio and save it as .vsdx, or export it as PDF",
    heic: "Save it as JPEG",
  };
  if (old[ext]) throw new Error(`${name} is an older format we can't open. ${old[ext]}, then try again.`);

  if (ext === "csv" || ext === "tsv") {
    report(onProgress, { stage: "extract", fileFraction: 0.2, message: `Extracting ${name}…` });
    const text = await file.text();
    throwIfAborted(signal);
    report(onProgress, { stage: "extract", fileFraction: 1, message: `Extracted ${name}` });
    return {
      fileName: name,
      kind: "csv",
      sheets: [{ name: baseName(name), kind: "table", rows: parseDelimited(text, ext === "tsv" ? "\t" : ",") }],
    };
  }
  if (ext === "vtt" || ext === "srt") {
    report(onProgress, { stage: "extract", fileFraction: 0.3, message: `Extracting ${name}…` });
    const text = await file.text();
    throwIfAborted(signal);
    report(onProgress, { stage: "extract", fileFraction: 1, message: `Extracted ${name}` });
    return { fileName: name, kind: "transcript", sheets: [transcriptSheet(name, text)] };
  }
  if (ext === "txt" || ext === "md" || ext === "text") {
    report(onProgress, { stage: "extract", fileFraction: 0.3, message: `Extracting ${name}…` });
    const text = await file.text();
    throwIfAborted(signal);
    report(onProgress, { stage: "extract", fileFraction: 1, message: `Extracted ${name}` });
    return readPlainText(name, text);
  }
  if (ext === "bpmn") {
    report(onProgress, { stage: "extract", fileFraction: 0.4, message: `Extracting ${name}…` });
    const text = await file.text();
    throwIfAborted(signal);
    report(onProgress, { stage: "extract", fileFraction: 1, message: `Extracted ${name}` });
    return diagramBook(name, readBpmn(text));
  }
  if (ext === "drawio" || ext === "xml") {
    report(onProgress, { stage: "extract", fileFraction: 0.4, message: `Extracting ${name}…` });
    const text = await file.text();
    throwIfAborted(signal);
    if (/<definitions\b|<bpmn\d?:definitions\b/.test(text)) {
      report(onProgress, { stage: "extract", fileFraction: 1, message: `Extracted ${name}` });
      return diagramBook(name, readBpmn(text));
    }
    if (/<mxfile\b|<mxGraphModel\b/.test(text)) {
      const book = diagramBook(name, await readDrawio(text));
      throwIfAborted(signal);
      report(onProgress, { stage: "extract", fileFraction: 1, message: `Extracted ${name}` });
      return book;
    }
    throw new Error(`${name} isn't a draw.io or BPMN diagram we can read.`);
  }
  if (["png", "jpg", "jpeg", "gif", "webp", "bmp"].includes(ext)) {
    if (skipImages || isSkipImagesAbort(signal)) {
      throw new Error(`${name} was skipped because pictures are turned off for this drop.`);
    }
    return readPicture(file, onProgress, signal);
  }
  if (ext === "pdf") return readPdf(file, onProgress, signal);

  report(onProgress, { stage: "extract", fileFraction: 0.1, message: `Opening ${name}…` });
  const bytes = new Uint8Array(await file.arrayBuffer());
  throwIfAborted(signal);
  if (ext === "docx") return readDocxFile(name, bytes, onProgress, signal, skipImages);
  if (ext === "pptx") return readPptxFile(name, bytes, onProgress, signal, skipImages);
  if (ext === "vsdx") {
    const book = diagramBook(name, await readVsdx(bytes));
    throwIfAborted(signal);
    report(onProgress, { stage: "extract", fileFraction: 1, message: `Extracted ${name}` });
    return book;
  }
  if (ext !== "xlsx" && ext !== "xlsm") {
    throw new Error(
      `${name} isn't a file we can read. Try Excel, CSV, Word, PDF, PowerPoint, a transcript (.vtt, .txt), Visio, draw.io, BPMN or a picture.`,
    );
  }
  report(onProgress, { stage: "extract", fileFraction: 0.4, message: `Extracting ${name}…` });
  const sheets = (await readXlsx(bytes)).map((s) => ({ ...s, kind: "table" as const }));
  throwIfAborted(signal);
  report(onProgress, { stage: "extract", fileFraction: 1, message: `Extracted ${name}` });
  return { fileName: name, kind: "xlsx", sheets };
}

const baseName = (name: string) => name.replace(/\.[^.]+$/, "").slice(0, 40) || "Notes";

function transcriptSheet(name: string, text: string): Sheet {
  const utterances = parseTranscript(text);
  return {
    name: baseName(name),
    kind: "transcript",
    rows: utterances.map((u) => (u.speaker ? [u.speaker, u.text] : ["", u.text])),
    refs: utterances.map((u) => u.ref),
  };
}

function documentSheet(name: string, rows: string[][]): Sheet {
  return { name: baseName(name), kind: "document", rows, refs: rows.map((_, i) => `¶${i + 1}`) };
}

function readPlainText(name: string, text: string): Workbook {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/);
  const nonEmpty = lines.filter((l) => l.trim());
  // A tab-separated export saved as .txt.
  const tabbed = nonEmpty.filter((l) => l.includes("\t")).length;
  if (nonEmpty.length >= 3 && tabbed / nonEmpty.length > 0.6) {
    return { fileName: name, kind: "csv", sheets: [{ name: baseName(name), kind: "table", rows: parseDelimited(text, "\t") }] };
  }
  if (looksLikeTranscript(lines)) return { fileName: name, kind: "transcript", sheets: [transcriptSheet(name, text)] };
  const rows = nonEmpty.map((l) => [l.trim().replace(/^#{1,6}\s+/, (h) => (h.trim().length <= 2 ? "## " : "### "))]);
  return { fileName: name, kind: "text", sheets: [documentSheet(name, rows)] };
}

function diagramBook(name: string, pages: { name: string; rows: string[][]; refs: string[] }[]): Workbook {
  if (!pages.length) throw new Error(`${name} has no boxes or arrows with text in them.`);
  const single = pages.length === 1;
  return {
    fileName: name,
    kind: "diagram",
    sheets: pages.map((p) => ({
      name: single ? baseName(name) : `${baseName(name).slice(0, 24)} – ${p.name}`.slice(0, 48),
      kind: "diagram",
      rows: p.rows,
      refs: p.refs,
    })),
  };
}

// ---------------------------------------------------------------- read by the AI model

async function readPdf(file: File, onProgress?: Progress, signal?: AbortSignal): Promise<Workbook> {
  if (file.size > MAX_PDF_BYTES) {
    throw new Error(`${file.name} is over 20 MB. Split it, or save just the pages about the process.`);
  }
  report(onProgress, { stage: "ocr", fileFraction: 0.05, message: `Reading ${file.name}…` });
  const data = toBase64(new Uint8Array(await file.arrayBuffer()));
  throwIfAborted(signal);
  const result = await readWithAi(
    [{ mediaType: "application/pdf", data }],
    "document",
    file.name,
    (n) =>
      report(onProgress, {
        stage: "ocr",
        fileFraction: Math.min(0.95, 0.1 + Math.max(1, n) * 0.08),
        message: `Reading ${file.name} · page ${Math.max(1, n)}`,
      }),
    signal,
  );
  const { rows, refs } = pagesToRows(result.pages, "p");
  const notes: string[] = [];
  if (!result.complete) notes.push(`Only the first ${result.pages.length} pages were read: the file is very long.`);
  const skipped = result.pages.filter((p) => !p.relevant).length;
  if (skipped)
    notes.push(
      `${skipped === 1 ? "1 page" : `${skipped} pages`} with nothing about the process (covers, contents, appendices) ${skipped === 1 ? "was" : "were"} skipped.`,
    );
  report(onProgress, { stage: "ocr", fileFraction: 1, message: `Finished reading ${file.name}` });
  return { fileName: file.name, kind: "pdf", sheets: [{ name: baseName(file.name), kind: "scan", rows, refs }], notes };
}

async function readPicture(file: File, onProgress?: Progress, signal?: AbortSignal): Promise<Workbook> {
  report(onProgress, {
    stage: "ocr",
    fileFraction: 0.1,
    imageIndex: 1,
    imageCount: 1,
    message: `Reading ${file.name}…`,
  });
  const typed = file.type ? file : new Blob([file], { type: mimeOf(file.name) });
  const parts = await prepareImage(typed, "Figure 1", signal);
  throwIfAborted(signal);
  report(onProgress, {
    stage: "ocr",
    fileFraction: 0.4,
    imageIndex: 1,
    imageCount: 1,
    message: `Reading ${file.name} with the model…`,
  });
  const result = await readWithAi(parts, "figures", file.name, undefined, signal);
  const { rows, refs } = pagesToRows(result.pages, "fig");
  if (!rows.length) throw new Error(`${file.name} doesn't seem to show anything about a process.`);
  report(onProgress, { stage: "ocr", fileFraction: 1, message: `Finished reading ${file.name}` });
  return { fileName: file.name, kind: "image", sheets: [{ name: baseName(file.name), kind: "scan", rows, refs }] };
}

/** Reads the pictures inside a Word or PowerPoint file, if any look like diagrams. */
async function readFigures(
  name: string,
  bytes: Uint8Array,
  entries: ZipEntry[],
  folder: string,
  onProgress?: Progress,
  signal?: AbortSignal,
  skipImages = false,
): Promise<{ sheet: Sheet | null; notes: string[] }> {
  const { pictures, unreadable } = embeddedImages(entries, folder);
  const notes: string[] = [];
  if (unreadable)
    notes.push(
      `${unreadable} embedded drawing${unreadable === 1 ? " is" : "s are"} in a Windows-only format (EMF/WMF) we can't see. If ${unreadable === 1 ? "it's" : "they're"} a process map, save as PNG or PDF and add ${unreadable === 1 ? "it" : "them"} too.`,
    );
  const take = pictures.slice(0, 4);
  if (!take.length) return { sheet: null, notes };
  if (skipImages || isSkipImagesAbort(signal)) {
    notes.push(
      take.length === 1
        ? "The embedded picture was skipped; the text was kept."
        : `${take.length} embedded pictures were skipped; the text was kept.`,
    );
    return { sheet: null, notes };
  }
  if (pictures.length > take.length)
    notes.push(`Only the ${take.length} largest of ${pictures.length} pictures were read.`);

  // Local controller so a hard timeout can stop OCR without cancelling the
  // whole import; the person's Cancel still flows through `signal`.
  const local = new AbortController();
  const onParentAbort = () => {
    if (isSkipImagesAbort(signal)) local.abort("skip-images");
    else local.abort(signal?.reason ?? new ReadCancelled());
  };
  if (signal) {
    if (signal.aborted) onParentAbort();
    else signal.addEventListener("abort", onParentAbort, { once: true });
  }
  const timer = setTimeout(() => local.abort("skip-images"), OCR_HARD_MS);
  const active = local.signal;

  const skippedNote = () => {
    const timedOut =
      local.signal.aborted &&
      local.signal.reason === "skip-images" &&
      !(signal && isSkipImagesAbort(signal));
    return timedOut
      ? "Reading pictures took too long, so they were skipped; the text was kept."
      : "Pictures were skipped; the text was kept.";
  };

  try {
    const parts: Part[] = [];
    for (const [i, e] of take.entries()) {
      if (isSkipImagesAbort(active) || isSkipImagesAbort(signal)) break;
      throwIfAborted(active);
      report(onProgress, {
        stage: "ocr",
        fileFraction: 0.45 + (i / take.length) * 0.35,
        imageIndex: i + 1,
        imageCount: take.length,
        message:
          take.length === 1
            ? `Looking at the picture in ${name}…`
            : `Looking at picture ${i + 1} of ${take.length} in ${name}…`,
      });
      if (parts.reduce((a, p) => a + p.data.length, 0) > 16_000_000) break;
      const blob = new Blob([new Uint8Array(await readEntryBytes(bytes, e))], { type: mimeOf(e.name) });
      try {
        parts.push(...(await prepareImage(blob, `Figure ${i + 1}`, active)));
      } catch (err) {
        if (isSkipImagesAbort(active) || isSkipImagesAbort(signal)) break;
        if (err instanceof ReadCancelled) throw err;
        notes.push(
          `Figure ${i + 1} couldn't be opened (${err instanceof Error ? err.message : "error"}); the rest continued.`,
        );
      }
    }
    if (isSkipImagesAbort(active) || isSkipImagesAbort(signal)) {
      notes.push(skippedNote());
      return { sheet: null, notes };
    }
    if (!parts.length) return { sheet: null, notes };
    report(onProgress, {
      stage: "ocr",
      fileFraction: 0.85,
      imageIndex: take.length,
      imageCount: take.length,
      message: `Reading pictures in ${name} with the model…`,
    });
    const result = await readWithAi(parts, "figures", name, undefined, active);
    const { rows, refs } = pagesToRows(result.pages, "fig");
    return {
      sheet: rows.length ? { name: `${baseName(name).slice(0, 32)} – pictures`, kind: "scan", rows, refs } : null,
      notes,
    };
  } catch (err) {
    if (isSkipImagesAbort(active) || isSkipImagesAbort(signal)) {
      notes.push(skippedNote());
      return { sheet: null, notes };
    }
    if (err instanceof ReadCancelled) throw err;
    notes.push(`The pictures couldn't be read (${err instanceof Error ? err.message : "error"}); the text was.`);
    return { sheet: null, notes };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onParentAbort);
  }
}

function docxWorkbook(
  name: string,
  rows: string[][],
  extra: Sheet[],
  notes: string[] | undefined,
): Workbook {
  // A Teams or Otter transcript saved as Word.
  if (rows.every((r) => r.length === 1) && looksLikeTranscript(rows.map((r) => r[0]!))) {
    return {
      fileName: name,
      kind: "transcript",
      sheets: [transcriptSheet(name, rows.map((r) => r[0]).join("\n")), ...extra],
      notes,
    };
  }
  return { fileName: name, kind: "docx", sheets: [documentSheet(name, rows), ...extra], notes };
}

// ---------------------------------------------------------------- docx

async function readDocxFile(
  name: string,
  bytes: Uint8Array,
  onProgress?: Progress,
  signal?: AbortSignal,
  skipImages = false,
): Promise<Workbook> {
  report(onProgress, { stage: "extract", fileFraction: 0.2, message: `Extracting text from ${name}…` });
  const { rows, entries } = await readDocx(bytes);
  throwIfAborted(signal);
  report(onProgress, { stage: "extract", fileFraction: 0.4, message: `Extracted text from ${name}` });

  const figures = await readFigures(name, bytes, entries, "word/media/", onProgress, signal, skipImages);
  const extra = figures.sheet ? [figures.sheet] : [];
  report(onProgress, {
    stage: figures.sheet || figures.notes.length ? "ocr" : "extract",
    fileFraction: 1,
    message: `Ready to map ${name}`,
  });
  return docxWorkbook(name, rows, extra, figures.notes);
}

/**
 * A Word document becomes rows: each paragraph is a one-cell row (headings
 * marked "## "), and each table row is a row of cells.
 */
export async function readDocx(bytes: Uint8Array): Promise<{ rows: string[][]; entries: ZipEntry[] }> {
  const entries = listZip(bytes, ".docx document");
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
  const heading = (p: string) => {
    const style = p.match(/<w:pStyle w:val="([^"]+)"/)?.[1] ?? "";
    return /^(Title|Heading1)$/i.test(style) ? "## " : /^Heading[2-6]$/i.test(style) ? "### " : "";
  };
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
        if (t) rows.push([heading(p[0]) + t]);
      }
    }
  }
  return { rows, entries };
}

// ---------------------------------------------------------------- pptx

async function readPptxFile(
  name: string,
  bytes: Uint8Array,
  onProgress?: Progress,
  signal?: AbortSignal,
  skipImages = false,
): Promise<Workbook> {
  report(onProgress, { stage: "extract", fileFraction: 0.2, message: `Extracting slides from ${name}…` });
  const { rows, refs, entries } = await readPptx(bytes);
  throwIfAborted(signal);
  report(onProgress, { stage: "extract", fileFraction: 0.4, message: `Extracted slides from ${name}` });
  const figures = await readFigures(name, bytes, entries, "ppt/media/", onProgress, signal, skipImages);
  report(onProgress, {
    stage: figures.sheet || figures.notes.length ? "ocr" : "extract",
    fileFraction: 1,
    message: `Ready to map ${name}`,
  });
  return {
    fileName: name,
    kind: "pptx",
    sheets: [{ name: baseName(name), kind: "slides", rows, refs }, ...(figures.sheet ? [figures.sheet] : [])],
    notes: figures.notes,
  };
}

// ---------------------------------------------------------------- xlsx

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
  const entries = listZip(bytes, ".xlsx workbook");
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
  // An empty row Excel has styled is written "<row r="2" ht="8"/>". Read as an
  // opening tag, it swallowed the row after it and cited that one as row 2.
  for (const rowMatch of xml.matchAll(/<row\b(?:[^>]*\/>|([^>]*)>([\s\S]*?)<\/row>)/g)) {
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

const HEADING: Record<SheetKind, string> = {
  table: "Sheet",
  document: "Document",
  transcript: "Meeting transcript",
  slides: "Slide deck",
  diagram: "Existing process map",
  scan: "Read from PDF or picture",
};

/** How a sheet's size reads to a person: "84 turns", "12 pages", "1,204 rows". */
export function describeSheet(sheet: Sheet): string {
  const n = sheet.rows.length;
  const kind = sheet.kind ?? "table";
  const plural = (k: number, one: string, many = `${one}s`) => `${k.toLocaleString("en-AU")} ${k === 1 ? one : many}`;
  if (kind === "transcript") return plural(n, "turn");
  if (kind === "document") return plural(n, "paragraph");
  if (kind === "slides") return plural(new Set(sheet.refs?.map((r) => r.split(" ").slice(0, 2).join(" "))).size, "slide");
  if (kind === "diagram") return plural(sheet.refs?.filter((r) => /^S\d+$/.test(r)).length ?? 0, "box", "boxes");
  if (kind === "scan") {
    const pages = new Set(sheet.refs?.map((r) => r.match(/^(p|fig)\d+/)?.[0]));
    return plural(pages.size, sheet.refs?.[0]?.startsWith("fig") ? "picture" : "page");
  }
  return plural(n, "row");
}

/** One line per row, starting with the reference the model should cite. */
function sheetLines(sheet: Sheet, r: number): string | null {
  const row = sheet.rows[r] ?? [];
  if (!sheet.refs) {
    const cells = row
      .map((v, c) => (v ? `${columnLetter(c)}${r + 1}: ${v.replace(/\s+/g, " ")}` : ""))
      .filter(Boolean);
    return cells.length ? cells.join(" | ") : null;
  }
  const ref = sheet.refs[r];
  if (!ref) return null;
  if (sheet.kind === "transcript") {
    const [speaker, words] = row;
    if (!words) return null;
    return `[${ref}] ${speaker ? `${speaker}: ` : ""}${words}`;
  }
  const text = row.filter(Boolean).join(" | ").replace(/\s+/g, " ");
  return text ? `[${ref}] ${text}` : null;
}

/**
 * Turns the chosen sources into compact text with a reference on every line,
 * so each step in the map can point back to where it came from. When there is
 * more than fits, each source keeps a fair share rather than the first file
 * crowding out the rest.
 */
export function sheetsToText(
  picked: PickedSheet[],
  maxChars = 120_000,
): { text: string; truncated: boolean; rows: number } {
  const labels = sheetLabels(picked);
  const blocks = picked.map(({ file, sheet }, i) => {
    const head = `### ${HEADING[sheet.kind ?? "table"]}: ${labels[i]} (from ${file})`;
    const lines: string[] = [];
    for (let r = 0; r < sheet.rows.length; r++) {
      const line = sheetLines(sheet, r);
      if (line) lines.push(line);
    }
    return { head, lines, size: lines.reduce((a, l) => a + l.length + 1, head.length + 1) };
  });
  const total = blocks.reduce((a, b) => a + b.size, 0);
  let budgets = blocks.map((b) => b.size);
  if (total > maxChars) {
    // Water-fill: small sources keep everything, large ones share what's left.
    const order = blocks.map((b, i) => ({ i, size: b.size })).sort((a, b) => a.size - b.size);
    let left = maxChars;
    budgets = new Array<number>(blocks.length).fill(0);
    order.forEach(({ i, size }, k) => {
      const share = Math.floor(left / (order.length - k));
      budgets[i] = Math.min(size, share);
      left -= budgets[i]!;
    });
  }
  const out: string[] = [];
  let rows = 0;
  let truncated = false;
  blocks.forEach((b, i) => {
    let size = b.head.length + 1;
    out.push(b.head);
    for (const line of b.lines) {
      if (size + line.length + 1 > budgets[i]!) {
        truncated = true;
        out.push("[… the rest of this source didn't fit and was left out]");
        break;
      }
      out.push(line);
      size += line.length + 1;
      rows++;
    }
  });
  return { text: out.join("\n"), truncated, rows };
}

/**
 * Looks up a reference ("Sheet!C14", "AP workshop!12:31", "Procedure!p3.2",
 * "P2P map!S4") in the files the person dropped, so a step can quote its source.
 */
export function makeCellLookup(picked: PickedSheet[]): (ref: string) => string | null {
  const labels = sheetLabels(picked);
  const byLabel = new Map(labels.map((l, i) => [l.toLowerCase(), picked[i]!.sheet]));
  return (ref) => {
    const bang = ref.lastIndexOf("!");
    if (bang < 0) return null;
    const sheet = byLabel.get(ref.slice(0, bang).trim().toLowerCase());
    if (!sheet) return null;
    const token = ref.slice(bang + 1).trim();
    if (sheet.refs) {
      const want = token.toLowerCase();
      const hits: string[] = [];
      sheet.refs.forEach((r, i) => {
        const rl = r.toLowerCase();
        // "p3" also finds "p3.1", "p3.2" and "p3 S4"; "slide 4" finds "slide 4 S2".
        if (rl === want || rl.startsWith(`${want}.`) || rl.startsWith(`${want} `)) {
          const row = sheet.rows[i] ?? [];
          hits.push(sheet.kind === "transcript" && row[0] ? `${row[0]}: ${row[1] ?? ""}` : row.filter(Boolean).join(" | "));
        }
      });
      return hits.length ? hits.join(" · ").slice(0, 600) : null;
    }
    const m = token.match(/^([A-Z]+)(\d+)$/);
    if (!m) return null;
    let col = 0;
    for (const ch of m[1]!) col = col * 26 + (ch.charCodeAt(0) - 64);
    return sheet.rows[Number(m[2]) - 1]?.[col - 1] || null;
  };
}
