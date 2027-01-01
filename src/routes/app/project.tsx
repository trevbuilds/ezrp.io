import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Archive,
  ArchiveRestore,
  Check,
  CircleDashed,
  FileText,
  Plug,
  Users,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { ActivityLog } from "@/components/ActivityLog";
import { Connections } from "@/components/Connections";
import { NeedsMaps, PageHead, Panel } from "@/components/delivery";
import { DownloadEverything } from "@/components/ProjectPackButton";
import { SiteShell } from "@/components/SiteShell";
import { WatchedPlaces } from "@/components/WatchedPlaces";
import { usePartner } from "@/lib/partner";
import { Button } from "@/components/ui/button";
import { useEditLog } from "@/hooks/use-edit-log";
import { DETAIL_LABELS, logActivity } from "@/lib/import/activity";
import { Known } from "@/components/Known";
import { CONSTRAINT_FIELDS, valueStreams } from "@/lib/import/phase2";
import { GOLIVE } from "@/lib/import/intake-options";
import { setSession, useSession, type ProjectMeta } from "@/lib/import/session";
import { useAuth } from "@/lib/auth";
import { putMapBack, removeSource } from "@/lib/import/run";
import { packContents } from "@/lib/import/books";
import {
  archiveOpenProject,
  projectTitle,
  useOpenProject,
  useProjectSaveStatus,
} from "@/lib/saved-projects";

export const Route = createFileRoute("/app/project")({
  head: () => ({
    meta: [
      { title: "Project settings and sources — Easy Resource Planning" },
      {
        name: "description",
        content:
          "Your project's name and details, what it knows so far, and the sources it was built from.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProjectPage,
});

const PHASES = [
  "Discovery",
  "Scoping",
  "Vendor selection",
  "Design",
  "Build and test",
  "Cutover",
  "Live",
];

/** How work moves between ezrp and the tools a team already has, by file, today. */
const TOOLS: { name: string; bring?: string; take?: string }[] = [
  {
    name: "Teams and Zoom",
    bring:
      "Download the meeting transcript (.vtt or Word) and drop it on Map. Steps cite the time something was said.",
  },
  {
    name: "SharePoint, OneDrive and Google Drive",
    bring:
      "Download notes, procedures and decks as Word, Excel, PowerPoint or PDF and drop them on Map.",
    take: "Every download here is a normal Office file, so it can go straight back into the folder.",
  },
  {
    name: "Miro and other whiteboards",
    bring: "Export the board as a PDF or picture and drop it on Map. It is read frame by frame.",
    take: "Each map downloads as SVG or PNG to place on a board.",
  },
  {
    name: "Visio, draw.io and BPMN tools",
    bring: "Drop in .vsdx, .drawio or .bpmn files. They are read box by box and arrow by arrow.",
    take: "Each map downloads as an editable draw.io file and as BPMN 2.0.",
  },
  {
    name: "Jira and other work trackers",
    take: "Plan and Deliver download the tasks as a CSV. Import it and map the columns when asked.",
  },
  {
    name: "Notion and Confluence",
    bring: "Export the page as PDF, Word or Markdown and drop it on Map.",
    take: "The scope statement is a Word file and the registers are Excel, ready to attach to a page.",
  },
];

/** Take a source out, after a second click to confirm. */
function RemoveSource({
  name,
  onDone,
  small = false,
}: {
  name: string;
  onDone: (r: { name: string; maps: number }) => void;
  small?: boolean;
}) {
  const [sure, setSure] = useState(false);
  if (sure)
    return (
      <span className="flex shrink-0 items-center gap-1 text-xs">
        <button
          type="button"
          className="rounded bg-destructive px-1.5 py-0.5 font-semibold text-destructive-foreground"
          onClick={() => onDone({ name, maps: removeSource(name) })}
        >
          Remove
        </button>
        <button
          type="button"
          className="text-muted-foreground underline"
          onClick={() => setSure(false)}
        >
          Keep
        </button>
      </span>
    );
  return (
    <button
      type="button"
      onClick={() => setSure(true)}
      title={`Remove ${name} from this project`}
      aria-label={`Remove ${name}`}
      className={`shrink-0 rounded text-muted-foreground hover:bg-muted hover:text-destructive ${small ? "p-0.5" : "p-1"}`}
    >
      <X className={small ? "size-3" : "size-4"} />
    </button>
  );
}

function ProjectPage() {
  const [removed, setRemoved] = useState<{ name: string; maps: number } | null>(null);
  const s = useSession();
  const partner = usePartner();
  const user = useAuth().status === "signed-in";
  const status = useProjectSaveStatus();
  const role = useOpenProject()?.role;
  const done = s.runs.filter((r) => r.status === "done");
  const hasWork = s.outline !== null || done.length > 0;
  const meta = s.project ?? {};
  const edits = useEditLog();
  const setMeta = (
    patch: Partial<Pick<ProjectMeta, "name" | "description" | "sponsor" | "phase">>,
  ) => {
    for (const k of Object.keys(patch) as (keyof typeof patch)[])
      edits.note(DETAIL_LABELS[k], meta[k], patch[k]);
    setSession((cur) => ({ project: { ...cur.project, ...patch } }));
  };
  const setIntake = (
    k: "organisation" | "role" | "industry" | "size" | "vendor" | "golive",
    v: string,
  ) => {
    edits.note(DETAIL_LABELS[k], s.intake[k], v);
    setSession((cur) => ({ intake: { ...cur.intake, [k]: v } }));
  };

  if (!hasWork)
    return (
      <SiteShell>
        <div className="px-5 py-12">
          <NeedsMaps />
        </div>
      </SiteShell>
    );

  // Sources: the files in this tab, and every sheet, page or transcript the maps cite.
  const cited = new Map<string, number>();
  for (const r of done)
    for (const st of r.map.steps ?? [])
      for (const ref of st.sources ?? []) {
        const where = ref.split("!")[0]?.trim();
        if (where) cited.set(where, (cited.get(where) ?? 0) + 1);
      }
  const company = s.outline?.company;
  const streams = valueStreams(s.runs);
  const more = Object.entries(s.intake.more ?? {}).filter(([, v]) => v?.trim());
  const constraints = CONSTRAINT_FIELDS.filter((f) => s.constraints?.[f.key]?.trim());
  const outputs: { label: string; value: string; to: string }[] = [
    { label: "Maps", value: `${done.length} in ${streams.length} value streams`, to: "/app/map" },
    { label: "Scope lines", value: `${s.scope.data?.lines?.length ?? 0}`, to: "/app/scope" },
    {
      label: "Gotchas carried",
      value: `${(s.gotchas.data?.gotchas ?? []).filter((g) => !s.leftOut.includes(g.id)).length}`,
      to: "/app/gotchas",
    },
    {
      label: "Service blueprints",
      value: `${Object.values(s.blueprints).filter((b) => b.data).length}`,
      to: "/app/design",
    },
    {
      label: "Integrations",
      value: `${s.connects.data?.integrations?.length ?? 0}`,
      to: "/app/design",
    },
    { label: "Plan tasks", value: `${s.plan.data?.tasks?.length ?? 0}`, to: "/app/plan" },
    {
      label: "Scenarios",
      value: `${Math.max(s.scenarios?.length ?? 0, 1)}${
        (s.scenarios?.length ?? 0) > 1
          ? ` · ${(s.scenarios ?? []).find((x) => x.id === s.activeScenarioId)?.name ?? "active"}`
          : ""
      }`,
      to: "/app/plan",
    },
    { label: "Benefits", value: `${s.benefits.data?.benefits?.length ?? 0}`, to: "/app/benefit" },
  ];

  return (
    <SiteShell>
      <div className="mx-auto max-w-[1200px] space-y-6 px-5 py-8 md:px-8">
        <PageHead
          eyebrow="Project"
          title={projectTitle(s)}
          sub={
            role === "view" || role === "approve"
              ? "Shared with you to read. Only its editors can change it."
              : user
                ? status === "error"
                  ? "Couldn't save just now. Retrying."
                  : "Everything here saves to your account as you change it."
                : "Kept in this tab only. Sign in to save it to your account."
          }
          actions={
            <>
              <Button size="sm" variant="outline" asChild>
                <Link to="/app/sharing">
                  <Users /> Sharing and approvals
                </Link>
              </Button>
              {!role && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => archiveOpenProject(!meta.archived)}
                >
                  {meta.archived ? <ArchiveRestore /> : <Archive />}
                  {meta.archived ? "Bring back from archive" : "Archive project"}
                </Button>
              )}
            </>
          }
        />

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Panel title="Details">
            <div className="space-y-3 text-sm" onBlur={edits.commit}>
              <Field
                label="Project name"
                hint="Leave empty to name it after the organisation and maps"
              >
                <input
                  value={meta.name ?? ""}
                  onChange={(e) => setMeta({ name: e.target.value })}
                  placeholder={projectTitle({ ...s, project: { ...meta, name: "" } })}
                  className={input}
                />
              </Field>
              <Field label="What it's for">
                <textarea
                  value={meta.description ?? ""}
                  onChange={(e) => setMeta({ description: e.target.value })}
                  placeholder="Replace Apollo with Oracle Fusion for finance, starting with procure to pay"
                  rows={2}
                  className={input}
                />
                <Known
                  field="description"
                  value={meta.description}
                  onUse={(a) => {
                    setMeta({ description: a });
                    edits.commit();
                  }}
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <Field label="Organisation">
                  <input
                    value={s.intake.organisation}
                    onChange={(e) => setIntake("organisation", e.target.value)}
                    placeholder="For example Tallowbrook Council"
                    className={input}
                  />
                  <Known
                    field="organisation"
                    value={s.intake.organisation}
                    onUse={(a) => {
                      setIntake("organisation", a);
                      edits.commit();
                    }}
                  />
                </Field>
                <Field label="Sponsor">
                  <input
                    value={meta.sponsor ?? ""}
                    onChange={(e) => setMeta({ sponsor: e.target.value })}
                    placeholder="A role, such as CFO"
                    className={input}
                  />
                </Field>
                <Field label="Phase">
                  <select
                    value={meta.phase ?? ""}
                    onChange={(e) => setMeta({ phase: e.target.value })}
                    className={input}
                  >
                    <option value="">Not set</option>
                    {PHASES.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Target go-live">
                  <select
                    value={s.intake.golive || "Not set yet"}
                    onChange={(e) => setIntake("golive", e.target.value)}
                    className={input}
                  >
                    {GOLIVE.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Heading to">
                  <input
                    value={s.intake.vendor}
                    onChange={(e) => setIntake("vendor", e.target.value)}
                    placeholder="Not chosen yet"
                    className={input}
                  />
                </Field>
                <Field label="Your role">
                  <input
                    value={s.intake.role}
                    onChange={(e) => setIntake("role", e.target.value)}
                    placeholder="For example Finance systems lead"
                    className={input}
                  />
                  <Known
                    field="role"
                    value={s.intake.role}
                    onUse={(a) => {
                      setIntake("role", a);
                      edits.commit();
                    }}
                  />
                </Field>
                {!partner && (
                  <div className="sm:col-span-2">
                    <label className="flex items-start gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 accent-[oklch(0.42_0.095_160)]"
                        checked={s.shareLessons === true}
                        onChange={(e) => {
                          const on = e.target.checked;
                          setSession({ shareLessons: on });
                          logActivity(
                            "details-changed",
                            "Project",
                            `Turned ${on ? "on" : "off"} sharing anonymised lessons with the Library`,
                          );
                        }}
                      />
                      <span>
                        <b className="font-medium">Help us learn from my data</b>
                        <span className="mt-0.5 block text-muted-foreground">
                          Opt in so anonymised lessons from this project can be reviewed for the
                          Library. Your files and maps stay here; nothing is scraped without this
                          tick. You can change it again on the benefit step before anything is sent.
                        </span>
                      </span>
                    </label>
                  </div>
                )}
                <Field label="Industry">
                  <input
                    value={s.intake.industry}
                    onChange={(e) => setIntake("industry", e.target.value)}
                    placeholder="For example Local government"
                    className={input}
                  />
                  <Known
                    field="industry"
                    value={s.intake.industry}
                    onUse={(a) => {
                      setIntake("industry", a);
                      edits.commit();
                    }}
                  />
                </Field>
                <Field label="Size">
                  <input
                    value={s.intake.size}
                    onChange={(e) => setIntake("size", e.target.value)}
                    placeholder="For example 450 staff, $180m revenue"
                    className={input}
                  />
                  <Known
                    field="size"
                    value={s.intake.size}
                    onUse={(a) => {
                      setIntake("size", a);
                      edits.commit();
                    }}
                  />
                </Field>
              </div>
              <p className="text-xs text-muted-foreground">
                Changing these marks what was made from them as changed, with a Regenerate button.
                Nothing is redrawn by itself.
              </p>
            </div>
          </Panel>

          <div className="space-y-6">
            <Panel title="What it knows" aside="from your files and answers">
              <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)]">
                {outputs.map((o) => (
                  <Row key={o.label} k={o.label}>
                    <Link to={o.to} className="underline underline-offset-2">
                      {o.value}
                    </Link>
                  </Row>
                ))}
                {streams.length > 0 && <Row k="Value streams">{streams.join(", ")}</Row>}
                {company?.systems?.length ? (
                  <Row k="Systems today">{company.systems.join(", ")}</Row>
                ) : null}
                {company?.replacing?.length ? (
                  <Row k="Being replaced">{company.replacing.join(", ")}</Row>
                ) : null}
                {more.map(([k, v]) => (
                  <Row key={k} k={k}>
                    {v}
                  </Row>
                ))}
                {constraints.map((f) => (
                  <Row key={f.key} k={f.label}>
                    {s.constraints![f.key]}
                  </Row>
                ))}
                {s.constraints?.date && <Row k="Fixed go-live">{s.constraints.date}</Row>}
              </dl>
              <p className="mt-3 text-xs text-muted-foreground">
                Constraints are set on the{" "}
                <Link to="/app/plan" className="underline">
                  Plan
                </Link>
                .{company?.evidence ? ` Details found in: ${company.evidence}.` : ""}
              </p>
            </Panel>

            <Panel title="Sources" aside="what everything was built from">
              {s.workbooks.length > 0 ? (
                <ul className="space-y-1.5 text-sm">
                  {s.workbooks.map((w) => (
                    <li key={w.fileName} className="flex items-start gap-2">
                      <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1">
                        <span className="font-medium">{w.fileName}</span>
                        <span className="block text-xs text-muted-foreground">
                          {(w.kind ?? "file").toUpperCase()} · {w.sheets.length} part
                          {w.sheets.length === 1 ? "" : "s"} read
                        </span>
                      </span>
                      <RemoveSource name={w.fileName} onDone={setRemoved} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Your files are read in the browser and never saved, so they aren&rsquo;t open in
                  this tab. What the maps cite from them is below.
                </p>
              )}
              {cited.size > 0 && (
                <>
                  <p className="mt-4 font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                    Cited by the maps
                  </p>
                  <ul className="mt-1 flex flex-wrap gap-1.5 text-xs">
                    {[...cited]
                      .sort((a, b) => b[1] - a[1])
                      .map(([where, n]) => (
                        <li
                          key={where}
                          className="flex items-center gap-1 rounded border border-border bg-white py-0.5 pl-2 pr-1"
                        >
                          {where} <span className="text-muted-foreground">· {n}</span>
                          <RemoveSource name={where} onDone={setRemoved} small />
                        </li>
                      ))}
                  </ul>
                </>
              )}
              {removed && (
                <p role="status" className="mt-4 rounded-md bg-[#fff7e6] px-3 py-2 text-sm">
                  Removed <b>{removed.name}</b>.{" "}
                  {removed.maps
                    ? `${removed.maps} map${removed.maps === 1 ? "" : "s"} changed: what came only from it was taken out, and the drawing before is in each map's Versions. `
                    : "No map step came only from it. "}
                  Scope, plan and the rest now show what changed, with Regenerate.{" "}
                  {s.workbooks.length > 0 && (
                    <Link to="/app/map" className="underline">
                      Redraw the maps from the files left
                    </Link>
                  )}
                </p>
              )}
              {(s.removedSources?.length ?? 0) > 0 && (
                <p className="mt-3 text-xs text-muted-foreground">
                  Removed earlier: {s.removedSources!.map((r) => r.name).join(", ")}
                </p>
              )}
              {(s.removedMaps?.length ?? 0) > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-medium">Maps taken out</p>
                  <ul className="mt-1 space-y-1 text-xs">
                    {s.removedMaps!.map((m) => (
                      <li key={m.run.id} className="flex flex-wrap items-center gap-x-2">
                        <span className="min-w-0">{m.run.name}</span>
                        <span className="text-muted-foreground">
                          {m.movedTo ? `moved to "${m.movedTo}"` : "set aside"}
                        </span>
                        <button
                          type="button"
                          onClick={() => putMapBack(m.run.id)}
                          className="underline underline-offset-2 hover:text-primary"
                        >
                          Put back
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <Button asChild size="sm" variant="outline" className="mt-4">
                <Link to="/app/map">Add files or map more</Link>
              </Button>
            </Panel>
          </div>
        </div>

        <ActivityLog />

        <Panel title="Take it with you" aside="everything this project has made">
          <ul className="grid gap-2 text-sm [grid-template-columns:repeat(auto-fill,minmax(min(100%,15rem),1fr))]">
            {packContents(s).map((c) => (
              <li
                key={c.what}
                className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${c.ready ? "border-border bg-white" : "border-dashed border-border text-muted-foreground"}`}
              >
                {c.ready ? (
                  <Check className="mt-0.5 size-4 shrink-0 text-[#1c7c3f]" />
                ) : (
                  <CircleDashed className="mt-0.5 size-4 shrink-0" />
                )}
                <span className="min-w-0">
                  <span className="font-medium">
                    {c.what}
                    {c.count > 0 ? ` (${c.count})` : ""}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {c.ready ? `From ${c.step}` : `Not made yet: see ${c.step}`}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <DownloadEverything variant="default" size="default" />
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            One zip with a folder per step and a README that says what each file is and who it is
            for. It is made in your browser from the project as it stands now.
          </p>
        </Panel>

        <Connections />

        <WatchedPlaces />

        <Panel title="Or move it by file">
          <ul className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(100%,19rem),1fr))]">
            {TOOLS.map((c) => (
              <li key={c.name} className="rounded-lg border border-border bg-white p-3 text-sm">
                <span className="flex items-center gap-2 font-semibold">
                  <Plug className="size-4 shrink-0 text-muted-foreground" />
                  {c.name}
                </span>
                {c.bring && (
                  <p className="mt-2 text-xs">
                    <b className="font-semibold">Bring in:</b>{" "}
                    <span className="text-muted-foreground">{c.bring}</span>
                  </p>
                )}
                {c.take && (
                  <p className="mt-1.5 text-xs">
                    <b className="font-semibold">Take out:</b>{" "}
                    <span className="text-muted-foreground">{c.take}</span>
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </SiteShell>
  );
}

const input = "mt-1 w-full rounded-md border border-border bg-white px-2 py-1.5 text-sm";

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="font-medium">{label}</span>
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      {children}
    </label>
  );
}

function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  );
}
