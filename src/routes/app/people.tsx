import { createFileRoute } from "@tanstack/react-router";

import { PlanTabs } from "@/components/PlanTabs";
import { PaperPage } from "@/components/PaperPage";
import { PAPERS } from "@/lib/import/paper-spec";

export const Route = createFileRoute("/app/people")({
  validateSearch: (q: Record<string, unknown>): { tab?: string } =>
    typeof q["tab"] === "string" ? { tab: q["tab"] } : {},
  head: () => ({ meta: [{ title: `${PAPERS.people.title} · ezrp` }] }),
  component: Page,
});

function Page() {
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <PaperPage
      paper="people"
      tab={tab}
      onTab={(t) => void navigate({ search: { tab: t }, replace: true })}
      nav={<PlanTabs on="/app/people" />}
    />
  );
}
