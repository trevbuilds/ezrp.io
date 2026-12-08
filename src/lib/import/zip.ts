/**
 * Just enough zip and XML to read Office files (.xlsx, .docx, .pptx, .vsdx)
 * in the browser without a library: the central directory, stored and
 * deflated entries (unzipped with the platform's DecompressionStream), and
 * XML entity decoding.
 */

export type ZipEntry = { name: string; method: number; compressedSize: number; offset: number };

export function listZip(bytes: Uint8Array, what = "file"): ZipEntry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // End of central directory: scan back from the end (comment can be up to 64 KB).
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error(`This isn't a readable ${what}.`);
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

export async function readEntryBytes(bytes: Uint8Array, entry: ZipEntry): Promise<Uint8Array> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const nameLen = view.getUint16(entry.offset + 26, true);
  const extraLen = view.getUint16(entry.offset + 28, true);
  const start = entry.offset + 30 + nameLen + extraLen;
  const data = bytes.subarray(start, start + entry.compressedSize);
  if (entry.method === 0) return data;
  if (entry.method !== 8) throw new Error("This file uses a compression we can't read.");
  const stream = new Blob([new Uint8Array(data)])
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function readEntry(bytes: Uint8Array, entry: ZipEntry): Promise<string> {
  return new TextDecoder().decode(await readEntryBytes(bytes, entry));
}

export const decodeXml = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&amp;/g, "&");

/** Pictures embedded in an Office file, biggest first, skipping icons and logos. */
export function embeddedImages(entries: ZipEntry[], folder: string, minBytes = 25_000) {
  const pictures = entries.filter(
    (e) => e.name.startsWith(folder) && /\.(png|jpe?g|gif|bmp|webp)$/i.test(e.name),
  );
  const unreadable = entries.filter(
    (e) => e.name.startsWith(folder) && /\.(emf|wmf)$/i.test(e.name) && e.compressedSize > minBytes / 2,
  ).length;
  return {
    pictures: pictures.filter((e) => e.compressedSize >= minBytes).sort((a, b) => b.compressedSize - a.compressedSize),
    unreadable,
  };
}

export const mimeOf = (name: string) => {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  return ext === "jpg" || ext === "jpeg" ? "image/jpeg" : `image/${ext}`;
};
