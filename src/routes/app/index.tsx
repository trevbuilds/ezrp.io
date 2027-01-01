import { createFileRoute, Link } from "@tanstack/react-router";

import { DropZone } from "@/components/DropZone";
import { LoggedInHome } from "@/components/LoggedInHome";
import { SignInButton } from "@/components/SignInButton";
import { SiteShell } from "@/components/SiteShell";
import { useAuth } from "@/lib/auth";
import type { SavedProject } from "@/lib/saved-projects";

type HomeSearch = { preview?: true };

/** The app's own home: your projects. The public homepage is at "/". */
export const Route = createFileRoute("/app/")({
  validateSearch: (search: Record<string, unknown>): HomeSearch =>
    import.meta.env.DEV && search["preview"] ? { preview: true } : {},
  head: () => ({
    meta: [
      { title: "Your projects · Easy Resource Planning" },
      { name: "description", content: "Open a project and pick up where you left off." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AppHome,
});

/** Enough session shape for the portfolio stage column. DEV preview only. */
const previewData = (data: Record<string, unknown>): SavedProject["data"] =>
  data as SavedProject["data"];

/** Fixture list for `?preview=1` in local DEV only. */
const PREVIEW_PROJECTS: SavedProject[] = [
  {
    id: "preview-1",
    name: "Northbank Water · Procure to pay",
    data: previewData({ scope: { status: "done", data: {} } }),
    meta: {},
    createdAt: "2026-11-02T00:00:00.000Z",
    updatedAt: "2026-12-08T00:00:00.000Z",
    ownerId: "",
  },
  {
    id: "preview-2",
    name: "Atlas Vista · Hire to retire",
    data: previewData({ plan: { status: "done", data: {} } }),
    meta: {},
    createdAt: "2026-10-12T00:00:00.000Z",
    updatedAt: "2026-12-05T00:00:00.000Z",
    ownerId: "",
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
    ownerId: "",
  },
  {
    id: "preview-4",
    name: "Harbour Trust · Record to report",
    data: previewData({ benefits: { status: "done", data: {} } }),
    meta: {},
    createdAt: "2026-08-04T00:00:00.000Z",
    updatedAt: "2026-11-18T00:00:00.000Z",
    ownerId: "",
  },
  {
    id: "preview-5",
    name: "Southline Rail · Source to pay",
    data: {},
    meta: {},
    createdAt: "2026-08-01T00:00:00.000Z",
    updatedAt: "2026-11-02T00:00:00.000Z",
    ownerId: "",
  },
];

function AppHome() {
  const auth = useAuth();
  const { preview } = Route.useSearch();
  if (import.meta.env.DEV && preview)
    return (
      <SiteShell portfolio>
        <LoggedInHome
          userId="preview"
          name="Trevin"
          deletionRequestedAt={null}
          previewProjects={PREVIEW_PROJECTS}
        />
      </SiteShell>
    );
  if (auth.status === "signed-in")
    return (
      <SiteShell portfolio>
        <LoggedInHome
          userId={auth.userId}
          name={auth.name}
          deletionRequestedAt={auth.deletionRequestedAt}
        />
      </SiteShell>
    );
  return (
    <SiteShell portfolio>
      <div className="mx-auto min-h-[60vh] max-w-[640px] px-5 pt-16">
        {auth.status === "loading" ? (
          <p className="text-[15px] text-[#6e6e73]">Opening your projects…</p>
        ) : (
          <>
            <h1 className="text-[32px] font-semibold leading-tight tracking-[-0.03em] text-[#1d1d1f]">
              Sign in to see your projects
            </h1>
            <p className="mt-3 text-[16px] leading-relaxed text-[#6e6e73]">
              You can also start without an account. Drop your notes below, and sign in later to
              keep the work.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-5">
              <SignInButton
                className="rounded-[5px] bg-[#1d1d1f] px-5 py-2.5 text-[15px] font-medium text-white hover:bg-black"
                showsRedirectNotice
              >
                Sign in
              </SignInButton>
              <Link to="/" className="text-[15px] text-[#1d1d1f] underline underline-offset-4">
                See what ezrp does
              </Link>
            </div>
            <div className="mt-12">
              <DropZone plain />
            </div>
          </>
        )}
      </div>
    </SiteShell>
  );
}
