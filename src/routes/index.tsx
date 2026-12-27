import { createFileRoute, Link } from "@tanstack/react-router";
import { GuestHome } from "@/components/home/GuestHome";
import { LoggedInHome } from "@/components/LoggedInHome";
import { SiteShell } from "@/components/SiteShell";
import { useAuth } from "@/lib/auth";
import type { SavedProject } from "@/lib/saved-projects";

type HomeSearch = { home?: "signed-in" };

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): HomeSearch => ({
    ...(typeof search["home"] === "string" && search["home"] === "signed-in"
      ? { home: "signed-in" as const }
      : {}),
  }),
  head: () => ({
    meta: [
      { title: "EZRP — know your own scope before anyone sells you one" },
      {
        name: "description",
        content:
          "Know your own scope before anyone sells you one. Drop in your workshop notes and get current-state maps that cite your own files, then scope, plan, deliver and prove the benefit.",
      },
      { property: "og:title", content: "EZRP — know your own scope before anyone sells you one" },
      {
        property: "og:description",
        content:
          "Know your own scope before anyone sells you one. Drop in your workshop notes and get current-state maps that cite your own files, then scope, plan, deliver and prove the benefit.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

/** Enough session shape for the portfolio stage column. DEV preview only. */
const previewData = (data: Record<string, unknown>): SavedProject["data"] =>
  data as SavedProject["data"];

/** Fixture list for `?home=signed-in` in local DEV only. */
const PREVIEW_PROJECTS: SavedProject[] = [
  {
    id: "preview-1",
    name: "Northbank Water · Procure to pay",
    data: previewData({ scope: { status: "done", data: {} } }),
    meta: {},
    createdAt: "2026-11-02T00:00:00.000Z",
    updatedAt: "2026-12-08T00:00:00.000Z",
  },
  {
    id: "preview-2",
    name: "Atlas Vista · Hire to retire",
    data: previewData({ plan: { status: "done", data: {} } }),
    meta: {},
    createdAt: "2026-10-12T00:00:00.000Z",
    updatedAt: "2026-12-05T00:00:00.000Z",
  },
  {
    id: "preview-3",
    name: "Metro Health · Close the books",
    data: previewData({
      plan: { status: "done", data: {} },
      tracker: { tasks: { kickoff: {} }, risks: {} },
    }),
    meta: {},
    createdAt: "2026-09-20T00:00:00.000Z",
    updatedAt: "2026-11-28T00:00:00.000Z",
  },
  {
    id: "preview-4",
    name: "Harbour Trust · Record to report",
    data: previewData({ benefits: { status: "done", data: {} } }),
    meta: {},
    createdAt: "2026-08-04T00:00:00.000Z",
    updatedAt: "2026-11-18T00:00:00.000Z",
  },
  {
    id: "preview-5",
    name: "Southline Rail · Source to pay",
    data: {},
    meta: {},
    createdAt: "2026-08-01T00:00:00.000Z",
    updatedAt: "2026-11-02T00:00:00.000Z",
  },
];

function Home() {
  const auth = useAuth();
  const { home: homePreview } = Route.useSearch();
  const showSignedInPreview = import.meta.env.DEV && homePreview === "signed-in";
  // One flag for the hero and the body. Product home is LoggedInHome only.
  const productHome = showSignedInPreview || auth.status === "signed-in";
  // Guests keep the marketing page while auth resolves. A stored session is
  // already "signed-in" on the client, so it never takes this branch.
  if (productHome) {
    return (
      <SiteShell
        homeMode="product"
        hero={
          showSignedInPreview ? (
            <LoggedInHome
              userId="preview"
              name="Trevin"
              deletionRequestedAt={null}
              previewProjects={PREVIEW_PROJECTS}
            />
          ) : auth.status === "signed-in" ? (
            <LoggedInHome
              userId={auth.userId}
              name={auth.name}
              deletionRequestedAt={auth.deletionRequestedAt}
            />
          ) : null
        }
      >
        {null}
      </SiteShell>
    );
  }
  return <GuestHome />;
}
