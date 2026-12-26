/** The browser's side of moving a file to or from Microsoft 365. */
import { listed, logActivity } from "@/lib/import/activity";

import { microsoftDownload, microsoftUpload, startMicrosoftUpload } from "./connect.functions";
import type { MicrosoftFile, UploadStep } from "./microsoft-map";

/** Files that came from Microsoft 365, so the project's log can say so once they are read. */
const broughtIn = new WeakSet<File>();

/** Fetches one picked file as an ordinary File, as if it had been dropped on the page. */
export async function bringIn(connectionId: string, item: MicrosoftFile): Promise<File> {
  const res = await microsoftDownload({
    data: { connectionId, driveId: item.driveId, id: item.id },
  });
  let blob: Blob;
  try {
    blob = await res.blob();
  } catch {
    throw new Error("It didn't arrive whole. Try again.");
  }
  const file = new File([blob], item.name, {
    // Only pictures are read by type, and Microsoft's other types can be vague.
    type: item.mime.startsWith("image/") ? item.mime : "",
    ...(item.modified ? { lastModified: Date.parse(item.modified) } : {}),
  });
  broughtIn.add(file);
  return file;
}

/** Records which of the files just read came from Microsoft 365. */
export function logBroughtIn(files: File[], read: { fileName: string }[]) {
  const names = files
    .filter((f) => broughtIn.has(f) && read.some((w) => w.fileName === f.name))
    .map((f) => f.name);
  if (names.length)
    logActivity(
      "brought-from-microsoft",
      "Connection",
      `Brought ${names.length} file${names.length === 1 ? "" : "s"} in from Microsoft 365: ${listed(names)}`,
    );
}

/** Saves a file a piece at a time, so the count moves and no single request is large. */
export async function saveToMicrosoft(
  to: { connectionId: string; driveId: string; folderId: string },
  file: { fileName: string; blob: Blob },
  onProgress: (fraction: number) => void,
): Promise<{ name: string; webUrl: string }> {
  const { size } = file.blob;
  const { upload, pieceBytes } = await startMicrosoftUpload({
    data: { ...to, fileName: file.fileName, size },
  });
  let start = 0;
  while (start < size) {
    const form = new FormData();
    form.set("upload", upload);
    form.set("start", String(start));
    form.set("chunk", file.blob.slice(start, start + pieceBytes));
    const step: UploadStep = await microsoftUpload({ data: form });
    if (step.done) return { name: step.name || file.fileName, webUrl: step.webUrl };
    start = step.next;
    onProgress(start / size);
  }
  throw new Error("Microsoft 365 didn't confirm the file. Check the folder before saving again.");
}
