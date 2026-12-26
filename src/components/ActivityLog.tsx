import { Download } from "lucide-react";
import { useState } from "react";

import { Panel } from "@/components/delivery";
import { Button } from "@/components/ui/button";
import { ACTIVITY_AREAS, type ActivityArea, type ActivityEntry } from "@/lib/import/activity";
import { ACTIVITY_NOT_KEPT } from "@/lib/import/books";
import { getSession, useSession } from "@/lib/import/session";

const PAGE = 30;

const dayOf = (iso: string) =>
  new Date(iso).toLocaleDateString("en-AU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" });

async function download() {
  const [{ activityBook }, { downloadXlsx, exportStem }, { projectTitle }] = await Promise.all([
    import("@/lib/import/books"),
    import("@/lib/xlsx-write"),
    import("@/lib/saved-projects"),
  ]);
  const s = getSession();
  const book = activityBook(s);
  if (book)
    downloadXlsx(
      `${exportStem(s.intake.organisation || projectTitle(s), "activity-log")}.xlsx`,
      book.sheets,
      book.readme,
    );
}

/** Who did what on this project and when, newest first, with an export. */
export function ActivityLog() {
  const s = useSession();
  const [area, setArea] = useState<ActivityArea | "">("");
  const [show, setShow] = useState(PAGE);
  const log = s.activity ?? [];
  const dropped = s.activityDropped ?? 0;
  const areas = ACTIVITY_AREAS.filter((a) => a === area || log.some((e) => e.area === a));
  const found = log.filter((e) => !area || e.area === area).reverse();

  const days: { day: string; entries: ActivityEntry[] }[] = [];
  for (const e of found.slice(0, show)) {
    const day = dayOf(e.at);
    const last = days[days.length - 1];
    if (last?.day === day) last.entries.push(e);
    else days.push({ day, entries: [e] });
  }

  return (
    <Panel title="Activity" aside="who did what, and when">
      <p className="text-xs text-muted-foreground">
        Records files, generated work, chat edits, change control, downloads and connections. Who is
        the signed-in account. Tracker updates and edits typed straight onto maps, scope lines,
        designs or benefits are not recorded. This is a working record, not tamper-proof evidence.
      </p>
      {log.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Nothing has been recorded on this project yet.
        </p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            <label className="flex min-w-0 items-center gap-2 text-sm">
              <span className="font-medium">Area</span>
              <select
                value={area}
                onChange={(e) => {
                  setArea(e.target.value as ActivityArea | "");
                  setShow(PAGE);
                }}
                className="min-w-0 rounded-md border border-border bg-white px-2 py-1.5 text-sm"
              >
                <option value="">All areas</option>
                {areas.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
            <Button
              size="sm"
              variant="outline"
              title="Every entry, whatever area is showing"
              onClick={() => void download()}
            >
              <Download /> Activity log (Excel)
            </Button>
          </div>
          {!found.length && (
            <p className="mt-4 text-sm text-muted-foreground">Nothing recorded in this area yet.</p>
          )}
          {days.map(({ day, entries }) => (
            <section key={day} className="mt-4">
              <h3 className="text-xs font-semibold text-muted-foreground">{day}</h3>
              <ul className="mt-1 divide-y divide-border/70 text-sm">
                {entries.map((e) => (
                  <li
                    key={e.id}
                    className="grid gap-x-4 gap-y-1 py-2 sm:grid-cols-[12rem_minmax(0,1fr)]"
                  >
                    <span className="min-w-0 text-xs text-muted-foreground">
                      <time dateTime={e.at} className="tabular-nums">
                        {timeOf(e.at)}
                      </time>
                      <span className="ml-2 inline-block rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-foreground">
                        {e.area}
                      </span>
                      <span className="mt-0.5 block [overflow-wrap:anywhere]">{e.who}</span>
                    </span>
                    <span className="min-w-0 [overflow-wrap:anywhere]">
                      {e.text}
                      {e.detail && (
                        <span className="mt-0.5 block whitespace-pre-line text-xs text-muted-foreground">
                          {e.detail}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground empty:hidden">
            {found.length > show && (
              <Button size="sm" variant="outline" onClick={() => setShow((n) => n + PAGE)}>
                Show more
              </Button>
            )}
            {found.length > PAGE && (
              <span>
                Showing {Math.min(show, found.length)} of {found.length}
              </span>
            )}
            {dropped > 0 && <span>{ACTIVITY_NOT_KEPT(dropped)}.</span>}
          </div>
        </>
      )}
    </Panel>
  );
}
