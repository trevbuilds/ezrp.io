import { Presentation } from "lucide-react";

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
