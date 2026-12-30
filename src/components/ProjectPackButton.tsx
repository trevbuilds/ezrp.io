import { ListChecks, Package, Presentation } from "lucide-react";
import { useState } from "react";

import { SaveToMicrosoftButton } from "@/components/MicrosoftFiles";
import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/import/session";
import { exportStem } from "@/lib/xlsx-write";
import { projectTitle } from "@/lib/saved-projects";

/** Downloads everything the project holds as one PowerPoint: today, scope, plan, risks, benefits. */
export function ProjectPackButton() {
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={async () => {
        const [{ projectDeck }, { downloadPptx }] = await Promise.all([
          import("@/lib/import/decks"),
          import("@/lib/pptx-write"),
        ]);
        const s = getSession();
        const name = s.plan.data?.name || s.scope.data?.title || projectTitle(s);
        downloadPptx(
          `${exportStem(s.intake.organisation || name, "project-pack")}.pptx`,
          projectDeck(s, name),
        );
      }}
    >
      <Presentation /> Project pack (PowerPoint)
    </Button>
  );
}

/**
 * Downloads every file the project can hand over, in one zip with a README.
 * The pack is built here in the browser, so it works signed out and offline.
 */
export function DownloadEverything({
  variant = "outline",
  size = "sm",
}: {
  variant?: "outline" | "default";
  size?: "sm" | "default";
}) {
  const [state, setState] = useState<"idle" | "working" | "done" | "error" | "empty">("idle");
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      <Button
        size={size}
        variant={variant}
        disabled={state === "working"}
        onClick={async () => {
          setState("working");
          try {
            const { downloadProjectPack } = await import("@/lib/project-pack");
            setState((await downloadProjectPack(getSession())) ? "done" : "empty");
          } catch {
            setState("error");
          }
        }}
      >
        <Package /> {state === "working" ? "Packing your files…" : "Download everything (.zip)"}
      </Button>
      <SaveToMicrosoftButton
        what="the project pack"
        about="Every file the project can hand over, in one zip with a README."
        build={async () => (await import("@/lib/project-pack")).projectPackBlob(getSession())}
        empty="Nothing to save yet. Map a process first."
      />
      <span role="status" className="text-xs text-muted-foreground empty:hidden">
        {state === "done" && "Downloaded. Start with README.md inside the zip."}
        {state === "empty" && "Nothing to download yet. Map a process first."}
        {state === "error" &&
          "That didn't work. Try again, or download each step's files from its page."}
      </span>
    </span>
  );
}

/** The plan's tasks as a CSV for Jira or another work tracker. */
export function TasksCsvButton() {
  return (
    <Button
      size="sm"
      variant="outline"
      title="A CSV to import into Jira or another work tracker"
      onClick={async () => {
        const [{ tasksCsv }, { cleanPlan, dueDates, gateDates }, { downloadBlob }] =
          await Promise.all([
            import("@/lib/import/task-csv"),
            import("@/lib/import/phase2"),
            import("@/lib/zip-write"),
          ]);
        const s = getSession();
        const plan = cleanPlan(s.plan.data);
        if (!plan?.tasks.length) return;
        const from = new Date(s.startedAt ?? Date.now());
        const due = dueDates(
          plan,
          gateDates(s.intake.golive, from, s.constraints?.date, s.constraints?.blackout),
          from,
          s.constraints?.blackout,
        );
        downloadBlob(
          `${exportStem(s.intake.organisation || plan.name, "tasks-for-import")}.csv`,
          new Blob([tasksCsv(plan, s.tracker, due)], { type: "text/csv;charset=utf-8" }),
        );
      }}
    >
      <ListChecks /> Tasks for Jira (CSV)
    </Button>
  );
}
