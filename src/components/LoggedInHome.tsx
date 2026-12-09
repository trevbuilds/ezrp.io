import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Plus } from "lucide-react";
import { useState } from "react";

import { DropZone } from "@/components/DropZone";
import { Button } from "@/components/ui/button";
import { getSession, type Session } from "@/lib/import/session";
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

/** Furthest stage with real work, so Continue lands where they left off. */
export function continuePath(data: Partial<Session>): "/map" | "/scope" | "/plan" | "/deliver" | "/benefit" {
  const maps = (data.runs ?? []).some((r) => r.status === "done");
  if (!maps) return "/map";
  if (data.benefits?.data || (data.benefitTrack && Object.keys(data.benefitTrack).length > 0)) {
    return "/benefit";
  }
  const tracker = data.tracker;
  if (
    tracker &&
    (Object.keys(tracker.tasks ?? {}).length > 0 || Object.keys(tracker.risks ?? {}).length > 0)
  ) {
    return "/deliver";
  }
  if (data.plan?.data) return "/plan";
  if (data.scope?.data) return "/scope";
  return "/map";
}

/**
 * Signed-in homepage hero: continue work, recent projects, new project,
 * and the same drop zone as marketing — Apple-clean, not a dashboard.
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
  const [error, setError] = useState<string | null>(null);

  const { data: projects, isPending, isError, refetch } = useQuery({
    queryKey: projectsKey(userId),
    queryFn: listProjects,
    staleTime: 15_000,
    enabled: !previewProjects,
  });

  const list = previewProjects ?? projects;
  const active = (list ?? []).filter((p) => !p.meta.archived && !p.meta.deletedAt);
  const recent = active.slice(0, 5);
  const latest = recent[0] ?? null;
  const first = name?.trim().split(/\s+/)[0] ?? null;

  const open = async (project: SavedProject) => {
    if (previewProjects) {
      void navigate({ to: "/map" });
      return;
    }
    setBusyId(project.id);
    setError(null);
    try {
      await openProject(project.id);
      const path = continuePath(getSession());
      void navigate({ to: path });
    } catch (err) {
      console.error(err);
      setError("Couldn’t open that project. Try again.");
      setBusyId(null);
    }
  };

  const startNew = () => {
    startNewProject();
    void navigate({ to: "/map" });
  };

  if (deletionRequestedAt) {
    return (
      <div className="px-5 pb-14 md:px-12 lg:pb-16">
        <div className="mx-auto max-w-[720px] pt-12 text-center lg:pt-16">
          <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#ffb48f]/90">
            Your work
          </p>
          <h1 className="mt-4 font-display text-[32px] font-semibold leading-[1.1] tracking-[-0.028em] md:text-[40px]">
            Projects are hidden while deletion is pending
          </h1>
          <p className="mx-auto mt-4 max-w-[480px] text-[16px] leading-relaxed text-[#c9cee0]">
            Restore your account in Your profile to see them again. You can still drop notes below —
            nothing new is saved until the account is restored.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button asChild className="rounded-[8px] px-4 py-2.5 text-[14px] font-semibold">
              <Link to="/profile">Restore account</Link>
            </Button>
          </div>
          <div className="mx-auto mt-12 max-w-[480px]">
            <DropZone hero />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-5 pb-14 md:px-12 lg:pb-16">
      <div className="mx-auto max-w-[1248px] pt-10 lg:pt-14">
        <div className="max-w-[640px] text-center lg:text-left">
          <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#ffb48f]/90">
            Your work
          </p>
          <h1 className="mt-4 font-display text-[34px] font-semibold leading-[1.08] tracking-[-0.028em] md:text-[44px]">
            {first ? `Welcome back, ${first}` : "Welcome back"}
          </h1>
          <p className="mt-4 text-[17px] leading-relaxed text-[#c9cee0]">
            Continue a project, start a new one, or drop workshop notes to map the change.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
          {latest && (
            <Button
              type="button"
              onClick={() => void open(latest)}
              disabled={busyId === latest.id}
              className="rounded-[8px] px-4 py-2.5 text-[14px] font-semibold"
            >
              {busyId === latest.id ? "Opening…" : `Continue · ${latest.name ?? "Untitled project"}`}
              {busyId !== latest.id && <ArrowRight className="size-4" />}
            </Button>
          )}
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-white/35 bg-transparent px-4 py-2.5 text-[14px] font-semibold text-[#f6f1ea] transition hover:border-white hover:bg-white/5"
          >
            <Plus className="size-4" />
            New project
          </button>
          {active.length > 0 && (
            <Link
              to="/work"
              className="text-[13px] font-medium text-[#c9cee0] underline-offset-4 transition hover:text-[#f6f1ea] hover:underline"
            >
              All projects
            </Link>
          )}
        </div>

        {error && (
          <p role="alert" className="mt-4 text-center text-sm text-[#ffb4a8] lg:text-left">
            {error}
          </p>
        )}

        <div className="mt-12 grid items-start gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16">
          <section aria-label="Recent projects" className="min-w-0">
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#c9cee0]/75">
                Recent projects
              </h2>
              {!isPending && active.length > recent.length && (
                <Link
                  to="/work"
                  className="text-[12px] font-medium text-[#c9cee0] underline-offset-4 hover:text-[#f6f1ea] hover:underline"
                >
                  View all
                </Link>
              )}
            </div>

            {isPending && !previewProjects && (
              <p className="text-sm text-[#c9cee0]/80">Loading your projects…</p>
            )}

            {isError && !previewProjects && (
              <p role="alert" className="text-sm text-[#c9cee0]">
                <span className="text-[#ffb4a8]">Couldn’t load your projects.</span>{" "}
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="underline underline-offset-2 transition hover:text-[#f6f1ea]"
                >
                  Try again
                </button>
              </p>
            )}

            {!isPending && !isError && recent.length === 0 && (
              <div className="rounded-2xl border border-white/12 bg-white/[0.03] px-5 py-6">
                <p className="font-display text-[18px] font-semibold tracking-[-0.02em] text-[#f6f1ea]">
                  Nothing saved yet
                </p>
                <p className="mt-2 text-[14.5px] leading-relaxed text-[#c9cee0]">
                  Drop notes on the right, or start a blank project and map as you go.
                </p>
              </div>
            )}

            {recent.length > 0 && (
              <ul className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/12 bg-white/[0.03]">
                {recent.map((project) => {
                  const current = busyId === project.id;
                  return (
                    <li key={project.id}>
                      <button
                        type="button"
                        onClick={() => void open(project)}
                        disabled={busyId !== null}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-white/[0.05] disabled:opacity-60"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-display text-[16px] font-semibold tracking-[-0.015em] text-[#f6f1ea]">
                            {project.name ?? "Untitled project"}
                          </span>
                          <span className="mt-1 block text-[12.5px] text-[#c9cee0]/85">
                            Edited {formatDate(project.updatedAt)}
                            {project.meta.phase ? ` · ${project.meta.phase}` : ""}
                          </span>
                        </span>
                        <span className="shrink-0 text-[13px] font-medium text-[#ffb48f]">
                          {current ? "Opening…" : "Open"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <div className="min-w-0">
            <p className="mb-4 text-center text-[12px] font-medium uppercase tracking-[0.08em] text-[#c9cee0]/75 lg:text-left">
              Drop new notes
            </p>
            <DropZone hero />
          </div>
        </div>
      </div>
    </div>
  );
}
