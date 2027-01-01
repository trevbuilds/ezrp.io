import { Check } from "lucide-react";

import { Panel } from "@/components/delivery";
import { Button } from "@/components/ui/button";
import {
  bringInFromMaps,
  clashes,
  fromMaps,
  goCall,
  many,
  rowsOf,
  setRow,
  val,
  type PaperData,
} from "@/lib/import/papers";
import { useSession } from "@/lib/import/session";

/** What a table's rows say together, shown above it. */
export function paperExtras(table: string, data: PaperData | null) {
  if (table === "roles") return <Matrix data={data} />;
  if (table === "conflicts") return <Clashes data={data} />;
  if (table === "criteria") return <GoCall data={data} />;
  if (table === "issues" || table === "assumptions" || table === "questions") return <FromMaps />;
  return null;
}

/** Which role holds which duty. Tick a cell to change it. */
function Matrix({ data }: { data: PaperData | null }) {
  const duties = rowsOf(data, "duties");
  const roles = rowsOf(data, "roles");
  if (!duties.length || !roles.length) return null;
  const bad = new Set(
    clashes(data)
      .filter((c) => c.kind === "role")
      .flatMap((c) =>
        roles
          .filter((r) => val(r, "name") === c.who)
          .flatMap((r) => many(c.conflict, "pair").map((d) => `${r.id}:${d}`)),
      ),
  );
  return (
    <Panel title="Who holds which duty" aside="Shaded pairs should not sit together">
      <div className="max-h-[70vh] overflow-auto">
        <table className="border-separate border-spacing-0 text-[13px]">
          <thead>
            <tr>
              <th className="sticky left-0 top-0 z-20 min-w-36 border-b border-border bg-white p-2 text-left align-bottom md:min-w-56">
                Duty
              </th>
              {roles.map((r) => (
                <th
                  key={r.id}
                  className="sticky top-0 z-10 w-24 min-w-24 border-b border-border bg-white p-2 text-left align-bottom font-medium"
                >
                  {val(r, "name") || r.id}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {duties.map((d) => (
              <tr key={d.id}>
                <th className="sticky left-0 z-10 max-w-36 border-b border-border/60 bg-white p-2 text-left font-normal md:max-w-72">
                  {val(d, "name") || d.id}
                </th>
                {roles.map((r) => {
                  const held = many(r, "duties");
                  const on = held.includes(d.id);
                  return (
                    <td
                      key={r.id}
                      className={`border-b border-border/60 p-0 ${bad.has(`${r.id}:${d.id}`) ? "bg-destructive/15" : ""}`}
                    >
                      <button
                        type="button"
                        aria-pressed={on}
                        aria-label={`${val(r, "name")}: ${val(d, "name")}`}
                        onClick={() =>
                          setRow("access", "roles", r.id, {
                            duties: on ? held.filter((x) => x !== d.id) : [...held, d.id],
                          })
                        }
                        className="grid h-9 w-full place-items-center hover:bg-muted"
                      >
                        {on && <Check className="size-4 text-primary" />}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function Clashes({ data }: { data: PaperData | null }) {
  if (!rowsOf(data, "conflicts").length) return null;
  const list = clashes(data);
  const named = rowsOf(data, "roles").some((r) => many(r, "people").length);
  return (
    <Panel title="Clashes to settle" aside={list.length || undefined}>
      {list.length ? (
        <ul className="space-y-2.5 text-sm">
          {list.map((c) => (
            <li key={`${c.conflict.id}:${c.kind}:${c.who}`} className="break-words">
              <strong className="font-medium">{c.who}</strong>{" "}
              {c.kind === "role" ? "holds" : `would hold, across ${c.roles.join(" and ")},`} both
              sides of {c.conflict.id}: {val(c.conflict, "risk")}
              {val(c.conflict, "decision") ? (
                <span className="text-muted-foreground">
                  {" "}
                  Decided: {val(c.conflict, "decision")}
                </span>
              ) : (
                <span className="text-destructive"> Not settled.</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No role holds both sides of a conflict.</p>
      )}
      {!named && (
        <p className="mt-3 text-[13px] text-muted-foreground">
          Add named people to the roles to check whether one person clashes across two of them.
        </p>
      )}
    </Panel>
  );
}

function GoCall({ data }: { data: PaperData | null }) {
  const c = goCall(data);
  if (!c.total) return null;
  const verdict = c.stoppers.length
    ? "No-go as it stands"
    : c.open.length
      ? "Not ready to call"
      : "Nothing stands in the way of go";
  return (
    <Panel title={verdict}>
      <p className="text-sm text-muted-foreground">
        {c.met} of {c.total} met, {c.waived} waived, {c.open.length} not checked. The decision is
        the sponsor's; this only adds up what people recorded.
      </p>
      {c.stoppers.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {c.stoppers.map((r) => (
            <li key={r.id}>{val(r, "what")}</li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function FromMaps() {
  const n = fromMaps(useSession()).length;
  if (!n) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border/80 bg-white p-4 text-sm print:hidden">
      <p className="min-w-0 flex-1 basis-60">
        Your maps hold {n} open question{n === 1 ? "" : "s"} and assumptions that aren't in this
        log.
      </p>
      <Button size="sm" variant="outline" onClick={() => bringInFromMaps()}>
        Bring them in
      </Button>
    </div>
  );
}
