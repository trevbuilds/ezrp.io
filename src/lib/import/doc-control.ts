/**
 * The document-control block every export carries on its cover: what status the
 * content has (draft, or which agreed baseline), who agreed it, who sponsors the
 * programme and what it was made from. A reader who is handed the file cold can
 * tell whether it is the agreed version before relying on it.
 */
import { baselineOf, pending, type BaselineArea } from "./change";
import type { Session } from "./session";

export type ControlRow = [string, string];

const day = (iso: string | number | Date) =>
  new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** `area` is the baseline the document belongs to; leave it out for documents that are never baselined. */
export function docControl(s: Session, area?: BaselineArea, now = new Date()): ControlRow[] {
  const rows: ControlRow[] = [];
  if (area) {
    const base = baselineOf(s, area);
    if (!base) {
      rows.push([
        "Status",
        `Draft. The ${area} has not been baselined, so nothing here is agreed yet.`,
      ]);
      rows.push(["Version", "Draft"]);
    } else {
      const p = pending(s);
      const since = area === "scope" ? p.scope.length : p.plan.length + p.deliver.length;
      rows.push([
        "Status",
        since
          ? `Working copy. ${plural(since, "change")} since baseline version ${base.version} ${since === 1 ? "is" : "are"} not agreed yet: see the change register.`
          : `Baselined. This matches the agreed ${area} baseline.`,
      ]);
      rows.push([
        "Version",
        `Baseline version ${base.version}${since ? " plus unapproved changes" : ""}`,
      ]);
      rows.push(["Agreed by", `${base.by || "Not recorded"} on ${day(base.at)}`]);
    }
  } else {
    rows.push(["Status", "Working document. It is not under change control."]);
  }
  rows.push(["Issued", day(now)]);
  const sponsor = s.project?.sponsor?.trim();
  rows.push(["Sponsor", sponsor || "Not recorded. Add one on the project page."]);
  const files = s.workbooks?.length ?? 0;
  const maps = s.runs.filter((r) => r.status === "done").length;
  rows.push([
    "Made from",
    `${files ? `${plural(files, "source file")} and ` : ""}${plural(maps, "current-state map")}. Drafted with AI and edited by the project team. Check it with the people who do the work before relying on it.`,
  ]);
  return rows;
}
