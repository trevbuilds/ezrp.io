import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";

import { DropZone } from "@/components/DropZone";
import { getSession } from "@/lib/import/session";
import {
  continuePath,
  openPath,
  portfolioPath,
  portfolioStage,
  STAGES,
  type PortfolioStage,
} from "@/lib/portfolio-stage";
import {
  listProjects,
  openProject,
  projectsKey,
  startNewProject,
  type SavedProject,
} from "@/lib/saved-projects";

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", year: "numeric" }).format(
    new Date(iso),
  );

function StageMark({ stage }: { stage: PortfolioStage }) {
  const at = stage === "Response" ? -1 : STAGES.indexOf(stage);
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="text-[13px] font-medium text-[#1d1d1f]">{stage}</span>
      <span className="inline-flex items-center gap-[3px]" aria-hidden>
        {at >= 0 &&
          STAGES.map((name, i) => (
            <i
              key={name}
              className={`size-[5px] rounded-full ${i <= at ? "bg-[#1d1d1f]" : "bg-[#d2d2d7]"}`}
            />
          ))}
      </span>
    </span>
  );
}

/**
 * Signed-in home: a white project portfolio. Guests never see this.
 * Drop zone stays on the page, under the list, not in a dark hero.
 */
export function LoggedInHome({
  userId,
  name,
  deletionRequestedAt,
  /** DEV-only fixture projects; skips the network when set. */
  previewProjects,
}: {
  userId: string;
  name: string | null;
  deletionRequestedAt: string | null;
  previewProjects?: SavedProject[];
}) {
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyMode, setBusyMode] = useState<"continue" | "open" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const {
    data: projects,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: projectsKey(userId),
    queryFn: listProjects,
    staleTime: 15_000,
    enabled: !previewProjects,
  });

  const list = previewProjects ?? projects;
  const active = (list ?? []).filter((p) => !p.meta.archived && !p.meta.deletedAt);
  const first = name?.trim().split(/\s+/)[0] ?? null;

  const open = async (project: SavedProject, dest: "continue" | "open") => {
    if (previewProjects) {
      const to =
        dest === "open" ? openPath(project.data) : portfolioPath(portfolioStage(project.data));
      void navigate({ to });
      return;
    }
    setBusyId(project.id);
    setBusyMode(dest);
    setError(null);
    try {
      await openProject(project.id);
      const to = dest === "open" ? openPath(getSession()) : continuePath(getSession());
      void navigate({ to });
    } catch (err) {
      console.error(err);
      setError("Couldn’t open that project. Try again.");
      setBusyId(null);
      setBusyMode(null);
    }
  };

  const startNew = () => {
    startNewProject();
    void navigate({ to: "/app/map" });
  };

  if (deletionRequestedAt) {
    return (
      <div className="px-5 pb-20 md:px-12">
        <div className="mx-auto max-w-[640px] pt-16 text-center">
          <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.03em] text-[#1d1d1f]">
            Projects are hidden while deletion is pending
          </h1>
          <p className="mx-auto mt-3 max-w-[460px] text-[15px] leading-relaxed text-[#6e6e73]">
            Restore your account in Your profile to see them again. You can still drop notes below.
            Nothing new is saved until the account is restored.
          </p>
          <div className="mt-8">
            <Link
              to="/app/profile"
              className="inline-flex rounded-full bg-[#1d1d1f] px-4 py-2 text-[14px] font-medium text-white hover:bg-black"
            >
              Restore account
            </Link>
          </div>
          <div className="mx-auto mt-14 max-w-[560px] text-left">
            <DropZone plain />
          </div>
        </div>
      </div>
    );
  }

  const count = active.length === 1 ? "1 open project" : `${active.length} open projects`;

  return (
    <div className="px-5 pb-20 md:px-12">
      <div className="mx-auto max-w-[1760px] pt-12 md:pt-16">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div className="min-w-0">
            <p className="text-[13px] text-[#6e6e73]">
              {first ? `Welcome back, ${first}` : "Welcome back"}
            </p>
            <h1 className="mt-1 text-[32px] font-semibold leading-none tracking-[-0.035em] text-[#1d1d1f] md:text-[34px]">
              Projects
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[#6e6e73]">
              {isPending && !previewProjects
                ? "Open programmes, and where each one sits."
                : active.length === 0
                  ? "Nothing open yet. Start a project, or drop notes below."
                  : `${count}. Pick up where you left off.`}
            </p>
          </div>
          <div className="flex items-center gap-4">
            {active.length > 0 && (
              <Link
                to="/app/work"
                className="text-[14px] text-[#6e6e73] underline-offset-4 hover:text-[#1d1d1f] hover:underline"
              >
                My work
              </Link>
            )}
            <Link
              to="/app/respond"
              className="text-[14px] text-[#6e6e73] underline-offset-4 hover:text-[#1d1d1f] hover:underline"
            >
              Answer a request
            </Link>
            <button
              type="button"
              onClick={startNew}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-3.5 py-1.5 text-[13px] font-medium text-white transition hover:bg-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d1d1f]"
            >
              <Plus className="size-3.5" strokeWidth={2} />
              New project
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-6 text-[14px] text-[#b42323]">
            {error}
          </p>
        )}

        <section aria-label="Open projects" className="mt-10">
          {isPending && !previewProjects && (
            <p className="border-t border-[#e8e8ed] py-8 text-[14px] text-[#6e6e73]">
              Loading your projects…
            </p>
          )}

          {isError && !previewProjects && (
            <p role="alert" className="border-t border-[#e8e8ed] py-8 text-[14px] text-[#6e6e73]">
              <span className="text-[#b42323]">Couldn’t load your projects.</span>{" "}
              <button
                type="button"
                onClick={() => void refetch()}
                className="text-[#1d1d1f] underline underline-offset-2"
              >
                Try again
              </button>
            </p>
          )}

          {!isPending && !isError && active.length === 0 && (
            <div className="border-t border-[#e8e8ed] py-10">
              <p className="text-[17px] font-medium tracking-[-0.02em] text-[#1d1d1f]">
                No open projects
              </p>
              <p className="mt-1.5 max-w-md text-[14px] leading-relaxed text-[#6e6e73]">
                Drop notes below, or start a blank project and map as you go.
              </p>
            </div>
          )}

          {active.length > 0 && (
            <div role="table" aria-label="Open projects" className="border-t border-[#e8e8ed]">
              <div
                role="row"
                className="hidden border-b border-[#e8e8ed] py-2 text-[12px] text-[#6e6e73] md:grid md:grid-cols-[minmax(0,1.5fr)_11rem_9rem_9.5rem] md:gap-4"
              >
                <span role="columnheader">Project</span>
                <span role="columnheader">Stage</span>
                <span role="columnheader">Updated</span>
                <span role="columnheader" className="text-right">
                  <span className="sr-only">Actions</span>
                </span>
              </div>
              <div role="rowgroup">
                {active.map((project) => {
                  const title = project.name ?? "Untitled project";
                  const stage = portfolioStage(project.data);
                  const opening = busyId === project.id;
                  return (
                    <div
                      role="row"
                      key={project.id}
                      className="grid grid-cols-1 items-center gap-2 border-b border-[#e8e8ed] py-4 md:grid-cols-[minmax(0,1.5fr)_11rem_9rem_9.5rem] md:gap-4 md:py-3.5"
                    >
                      <span role="cell" className="min-w-0">
                        <span className="block truncate text-[15px] font-medium tracking-[-0.015em] text-[#1d1d1f]">
                          {title}
                        </span>
                        <span className="mt-1 block text-[13px] text-[#6e6e73] md:hidden">
                          {stage} · Updated {formatDate(project.updatedAt)}
                        </span>
                      </span>
                      <span role="cell" className="hidden md:block">
                        <StageMark stage={stage} />
                      </span>
                      <span role="cell" className="hidden text-[13px] text-[#6e6e73] md:block">
                        {formatDate(project.updatedAt)}
                      </span>
                      <span role="cell" className="flex items-center gap-4 md:justify-end">
                        <button
                          type="button"
                          onClick={() => void open(project, "continue")}
                          disabled={busyId !== null}
                          aria-label={`Continue ${title}, ${stage}`}
                          className="text-[13px] font-medium text-[#1d1d1f] underline-offset-4 hover:underline disabled:opacity-40"
                        >
                          {opening && busyMode === "continue" ? "Opening…" : "Continue"}
                        </button>
                        <button
                          type="button"
                          onClick={() => void open(project, "open")}
                          disabled={busyId !== null}
                          aria-label={`Open ${title}`}
                          className="text-[13px] text-[#6e6e73] underline-offset-4 hover:text-[#1d1d1f] hover:underline disabled:opacity-40"
                        >
                          {opening && busyMode === "open" ? "Opening…" : "Open"}
                        </button>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        <section
          aria-label="Drop notes"
          className="mt-16 grid grid-cols-1 gap-x-12 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]"
        >
          <div>
            <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
              Drop notes
            </h2>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[#6e6e73]">
              Workshop notes, transcripts, procedures or an existing map. Dropping files starts a
              project.
            </p>
            <p className="mt-3 text-[12px] leading-relaxed text-[#6e6e73]">
              Files are read in your browser. Text is sent to the model; PDFs and pictures are sent
              to be read. The project is saved to your account.
            </p>
          </div>
          <div>
            <DropZone plain />
          </div>
        </section>
      </div>
    </div>
  );
}
