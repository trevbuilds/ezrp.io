import { createFileRoute } from "@tanstack/react-router";

import { StageTabs } from "@/components/StageTabs";
import { PaperPage } from "@/components/PaperPage";
import { PAPERS } from "@/lib/import/paper-spec";

export const Route = createFileRoute("/app/config")({
  validateSearch: (q: Record<string, unknown>): { tab?: string } =>
    typeof q["tab"] === "string" ? { tab: q["tab"] } : {},
  head: () => ({ meta: [{ title: `${PAPERS.config.title} · ezrp` }] }),
  component: Page,
});

function Page() {
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <PaperPage
      paper="config"
      tab={tab}
      onTab={(t) => void navigate({ search: { tab: t }, replace: true })}
      nav={<StageTabs on="config" />}
    />
  );
}
