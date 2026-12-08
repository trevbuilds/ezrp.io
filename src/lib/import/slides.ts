/**
 * Reads a PowerPoint deck: the text on every slide, tables, speaker notes, and
 * process maps drawn with PowerPoint shapes and connectors (the arrows are
 * glued to boxes, so the flow comes through as drawn, not guessed).
 *
 * References are the slide ("slide 4"), or for a drawn process map the box or
 * arrow on that slide ("slide 4 S3").
 */

import { diagramToSheet, type Diagram } from "./diagram";
import { decodeXml, listZip, readEntry, type ZipEntry } from "./zip";

const runs = (xml: string) =>
  Array.from(xml.matchAll(/<a:p\b[\s\S]*?<\/a:p>/g), (p) =>
    Array.from(p[0].matchAll(/<a:t>([\s\S]*?)<\/a:t>|<a:br\/>/g), (m) =>
      m[1] !== undefined ? decodeXml(m[1]) : " ",
    )
      .join("")
      .replace(/\s+/g, " ")
      .trim(),
  ).filter(Boolean);

export async function readPptx(
  bytes: Uint8Array,
): Promise<{ rows: string[][]; refs: string[]; entries: ZipEntry[] }> {
  const entries = listZip(bytes, ".pptx deck");
  const byName = new Map(entries.map((e) => [e.name.replace(/^\//, ""), e]));
  const get = async (p: string) => {
    const e = byName.get(p);
    return e ? readEntry(bytes, e) : null;
  };
  const pres = await get("ppt/presentation.xml");
  if (!pres) throw new Error("This file isn't a readable .pptx deck.");
  const rels = new Map<string, string>();
  for (const m of ((await get("ppt/_rels/presentation.xml.rels")) ?? "").matchAll(/<Relationship\b[^>]*>/g)) {
    const id = m[0].match(/\sId="([^"]*)"/)?.[1];
    const target = m[0].match(/\sTarget="([^"]*)"/)?.[1];
    if (id && target) rels.set(id, `ppt/${target.replace(/^\/?(ppt\/)?/, "")}`);
  }
  const order = Array.from(pres.matchAll(/<p:sldId\b[^>]*r:id="([^"]*)"/g), (m) => rels.get(m[1]!)).filter(
    (p): p is string => !!p,
  );

  const rows: string[][] = [];
  const refs: string[] = [];
  const push = (ref: string, cells: string[]) => {
    rows.push(cells);
    refs.push(ref);
  };

  for (const [i, path] of order.entries()) {
    const xml = await get(path);
    if (!xml) continue;
    const ref = `slide ${i + 1}`;
    if (/<p:sld\b[^>]*\sshow="0"/.test(xml)) continue; // hidden slide

    type Box = { id: string; text: string; title: boolean; x: number; y: number };
    const boxes: Box[] = [];
    for (const sp of xml.matchAll(/<p:sp\b[\s\S]*?<\/p:sp>/g)) {
      const lines = runs(sp[0]);
      if (!lines.length) continue;
      const id = sp[0].match(/<p:cNvPr\b[^>]*\sid="(\d+)"/)?.[1] ?? "";
      const off = sp[0].match(/<a:off\b[^>]*\sx="(-?\d+)"[^>]*\sy="(-?\d+)"/);
      boxes.push({
        id,
        text: lines.join(" / "),
        title: /<p:ph\b[^>]*type="(ctr)?[tT]itle"/.test(sp[0]),
        x: Number(off?.[1] ?? 0),
        y: Number(off?.[2] ?? 0),
      });
    }
    const arrows: Diagram["arrows"] = [];
    for (const c of xml.matchAll(/<p:cxnSp\b[\s\S]*?<\/p:cxnSp>/g)) {
      const from = c[0].match(/<a:stCxn\b[^>]*\sid="(\d+)"/)?.[1];
      const to = c[0].match(/<a:endCxn\b[^>]*\sid="(\d+)"/)?.[1];
      if (from && to) arrows.push({ from, to, label: runs(c[0]).join(" ") });
    }

    const title = boxes.find((b) => b.title);
    if (title) push(ref, [`## ${title.text}`]);

    if (arrows.length >= 2) {
      // A process map drawn in PowerPoint.
      const glued = new Set(arrows.flatMap((a) => [a.from, a.to]));
      const sheet = diagramToSheet({
        name: ref,
        lanes: [],
        steps: boxes
          .filter((b) => glued.has(b.id))
          .map((b) => ({ id: b.id, text: b.text, shape: "task" as const, x: b.x, y: b.y })),
        arrows,
        notes: boxes.filter((b) => !b.title && !glued.has(b.id)).map((b) => b.text),
      });
      sheet.rows.forEach((r, k) => push(`${ref} ${sheet.refs[k]}`, r));
    } else {
      for (const b of boxes.filter((b) => !b.title).sort((a, b) => a.y - b.y || a.x - b.x))
        for (const line of b.text.split(" / ")) push(ref, [line]);
    }

    for (const tbl of xml.matchAll(/<a:tbl>[\s\S]*?<\/a:tbl>/g))
      for (const tr of tbl[0].matchAll(/<a:tr\b[\s\S]*?<\/a:tr>/g)) {
        const cells = Array.from(tr[0].matchAll(/<a:tc\b[\s\S]*?<\/a:tc>/g), (tc) => runs(tc[0]).join(" / "));
        if (cells.some(Boolean)) push(ref, cells);
      }

    // Speaker notes often hold what the presenter actually said about the process.
    const slideRels = (await get(path.replace(/slides\/(slide\d+\.xml)$/, "slides/_rels/$1.rels"))) ?? "";
    const notesTarget = slideRels.match(/Target="\.\.\/notesSlides\/([^"]+)"/)?.[1];
    const notes = notesTarget ? await get(`ppt/notesSlides/${notesTarget}`) : null;
    if (notes) {
      for (const sp of notes.matchAll(/<p:sp\b[\s\S]*?<\/p:sp>/g)) {
        if (!/<p:ph\b[^>]*type="body"/.test(sp[0])) continue;
        for (const line of runs(sp[0])) push(ref, [`Speaker notes: ${line}`]);
      }
    }
  }
  return { rows, refs, entries };
}
