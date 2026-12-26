import { parsePartialJson } from "./partial-json";
import { aiFetch } from "@/lib/allowance";

/**
 * Some sources can't be read as text in the browser: PDFs (including scans and
 * Visio exports), photos of whiteboards, screenshots of process maps, and the
 * pictures embedded in Word and PowerPoint files. These go to our AI model
 * once, which transcribes them page by page into the same plain lines the
 * rest of the importer reads (and, for diagrams, the same Lane / Step / Arrow
 * lines a Visio file produces). From then on they behave like any other file,
 * and every step can still be traced to a page or figure.
 */

export type Part = { note?: string; mediaType: string; data: string };

export type ReadPage = {
  n: number;
  kind: "text" | "diagram" | "table" | "photo" | "other";
  relevant: boolean;
  lines: string[];
};
export type ReadResult = { title: string; pages: ReadPage[]; complete: boolean };

const MAX_EDGE = 2000;
const MAX_IMAGE_B64 = 4_800_000;
export const MAX_PDF_BYTES = 20 * 1024 * 1024;
/** The AI service takes requests up to 32 MB; base64 adds a third. */
const MAX_REQUEST_CHARS = 30_000_000;
/** createImageBitmap can hang on odd Office embeddings; don't block the import. */
const DECODE_MS = 12_000;

/** Thrown when the person cancels reading, or an AbortSignal fires for cancel. */
export class ReadCancelled extends Error {
  constructor(message = "Reading cancelled.") {
    super(message);
    this.name = "ReadCancelled";
  }
}

export function throwIfAborted(signal?: AbortSignal) {
  if (!signal?.aborted) return;
  throw signal.reason instanceof ReadCancelled ? signal.reason : new ReadCancelled();
}

/** Soft aborts that mean "leave images out, keep the text". */
export function isSkipImagesAbort(signal?: AbortSignal): boolean {
  if (!signal?.aborted) return false;
  return signal.reason === "skip-images" || signal.reason === "continue";
}

async function withTimeout<T>(
  work: Promise<T>,
  ms: number,
  onTimeout: () => Error,
  signal?: AbortSignal,
): Promise<T> {
  throwIfAborted(signal);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(onTimeout()), ms);
  });
  const abortRace =
    signal &&
    new Promise<never>((_, reject) => {
      if (signal.aborted) reject(new ReadCancelled());
      else signal.addEventListener("abort", () => reject(new ReadCancelled()), { once: true });
    });
  try {
    return await Promise.race([work, timeout, ...(abortRace ? [abortRace] : [])]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function canvas(w: number, h: number) {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

async function encode(c: OffscreenCanvas | HTMLCanvasElement, type: string): Promise<Blob> {
  if ("convertToBlob" in c) return c.convertToBlob({ type, quality: 0.9 });
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't prepare the image."))), type, 0.9),
  );
}

/**
 * Prepares one picture for reading. Long, thin process maps (a swimlane that
 * runs across a whole wall) are cut into overlapping slices so the words stay
 * legible; everything else is scaled to fit.
 */
export async function prepareImage(
  blob: Blob,
  label: string,
  signal?: AbortSignal,
): Promise<Part[]> {
  throwIfAborted(signal);
  let bmp: ImageBitmap;
  try {
    bmp = await withTimeout(
      createImageBitmap(blob),
      DECODE_MS,
      () => new Error(`${label} took too long to open. It was left out.`),
      signal,
    );
  } catch (err) {
    if (err instanceof ReadCancelled) throw err;
    if (isSkipImagesAbort(signal)) throw new ReadCancelled();
    throw err instanceof Error
      ? err
      : new Error(`${label} is a picture format this browser can't open. Save it as PNG or JPEG.`);
  }
  throwIfAborted(signal);
  const { width: w, height: h } = bmp;
  const wide = w / h > 2.2 && w > MAX_EDGE;
  const tall = h / w > 2.2 && h > MAX_EDGE;
  const slices = wide
    ? Math.min(5, Math.ceil(w / (h * 1.6)))
    : tall
      ? Math.min(5, Math.ceil(h / (w * 1.6)))
      : 1;
  const type = /png|gif|bmp/.test(blob.type) ? "image/png" : "image/jpeg";
  const parts: Part[] = [];
  try {
    for (let k = 0; k < slices; k++) {
      throwIfAborted(signal);
      // Each slice overlaps the next by a tenth, so no box is cut in half without a whole copy.
      const span = (wide ? w : h) / slices;
      const start = Math.max(0, k * span - span * 0.1);
      const end = Math.min(wide ? w : h, (k + 1) * span + span * 0.1);
      const sx = wide ? start : 0;
      const sy = tall ? start : 0;
      const sw = wide ? end - start : w;
      const sh = tall ? end - start : h;
      const scale = Math.min(1, MAX_EDGE / Math.max(sw, sh));
      const c = canvas(Math.round(sw * scale), Math.round(sh * scale));
      const ctx = c.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, c.width, c.height);
      let out = await encode(c, type);
      let data = toBase64(new Uint8Array(await out.arrayBuffer()));
      if (data.length > MAX_IMAGE_B64 && type !== "image/jpeg") {
        out = await encode(c, "image/jpeg");
        data = toBase64(new Uint8Array(await out.arrayBuffer()));
      }
      parts.push({
        ...(slices > 1
          ? {
              note: `${label}, slice ${k + 1} of ${slices} (${wide ? "left to right" : "top to bottom"}; slices overlap a little, so don't repeat what appears twice)`,
            }
          : { note: label }),
        mediaType: out.type || type,
        data,
      });
    }
  } finally {
    bmp.close();
  }
  return parts;
}

/**
 * Sends the parts to be read and returns the pages. onPage is called as pages
 * arrive so the person can see it working.
 */
export async function readWithAi(
  parts: Part[],
  purpose: "document" | "figures",
  fileName: string,
  onPage?: (pagesSoFar: number) => void,
  signal?: AbortSignal,
): Promise<ReadResult> {
  throwIfAborted(signal);
  const size = parts.reduce((a, p) => a + p.data.length, 0);
  if (size > MAX_REQUEST_CHARS) {
    throw new Error(`${fileName} is too big to read in one go. Split it, or save just the pages about the process.`);
  }
  const res = await aiFetch("/api/read-file", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ purpose, fileName, parts }),
    ...(signal ? { signal } : {}),
  });
  if (!res.ok || !res.body) {
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new Error(body?.message ?? `We couldn't read ${fileName} (error ${res.status}).`);
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  const stop = () => {
    void reader.cancel().catch(() => {});
  };
  signal?.addEventListener("abort", stop, { once: true });
  let buffer = "";
  let text = "";
  let complete = true;
  try {
    for (;;) {
      throwIfAborted(signal);
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      let cut: number;
      while ((cut = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, cut).trim();
        buffer = buffer.slice(cut + 1);
        if (!line) continue;
        const msg = JSON.parse(line) as {
          type: string;
          text?: string;
          message?: string;
          stopReason?: string;
        };
        if (msg.type === "delta") {
          text += msg.text ?? "";
          onPage?.(parsePartialJson<{ pages?: unknown[] }>(text)?.pages?.length ?? 0);
        } else if (msg.type === "done") complete = msg.stopReason !== "max_tokens";
        else if (msg.type === "error") throw new Error(msg.message ?? "Something went wrong.");
      }
    }
  } finally {
    signal?.removeEventListener("abort", stop);
  }
  throwIfAborted(signal);
  // A very long file can run out of room part-way; keep what was read.
  const parsed = complete
    ? (JSON.parse(text) as Omit<ReadResult, "complete">)
    : parsePartialJson<Omit<ReadResult, "complete">>(text);
  const pages = (parsed?.pages ?? []).filter(
    (p): p is ReadPage => !!p && typeof p.n === "number" && Array.isArray(p.lines),
  );
  return { title: parsed?.title ?? "", pages, complete };
}

/**
 * Lays read pages out as cite-able rows. Text pages cite a block on a page
 * ("p3.2"); diagrams cite the page ("p3"), or the box on it ("p3 S4").
 * Pictures use "fig" instead of "p".
 */
export function pagesToRows(pages: ReadPage[], prefix: "p" | "fig") {
  const rows: string[][] = [];
  const refs: string[] = [];
  for (const page of pages) {
    if (!page.relevant) continue;
    const base = `${prefix}${page.n}`;
    let block = 0;
    for (const raw of page.lines) {
      const line = raw.replace(/\s+/g, " ").trim();
      if (!line) continue;
      if (page.kind === "diagram") {
        const id = line.match(/^Step (S\d+):/)?.[1];
        refs.push(id ? `${base} ${id}` : base);
      } else refs.push(`${base}.${++block}`);
      rows.push([line]);
    }
  }
  return { rows, refs };
}
