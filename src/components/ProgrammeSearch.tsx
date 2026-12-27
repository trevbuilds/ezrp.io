import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  filterProgrammeHits,
  programmeSearchHits,
  SEARCH_KIND_LABEL,
  type SearchHit,
  type SearchKind,
} from "@/lib/import/programme-search";
import { useSession } from "@/lib/import/session";

const KIND_ORDER: SearchKind[] = ["scope", "step", "task", "map", "gotcha", "risk"];

/**
 * Programme find — scope lines, map steps, tasks and related artefacts.
 * Lives in the site shell for every signed-in or guest programme, never
 * admin-only. ⌘K / Ctrl+K opens it when there is project work.
 */
export function ProgrammeSearch({ dark = false }: { dark?: boolean }) {
  const s = useSession();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const hasWork = s.outline !== null || s.runs.some((r) => r.status === "done");

  const hits = useMemo(() => programmeSearchHits(s), [s]);
  const filtered = useMemo(() => filterProgrammeHits(hits, q), [hits, q]);
  const grouped = useMemo(() => {
    const map = new Map<SearchKind, SearchHit[]>();
    for (const hit of filtered) {
      const list = map.get(hit.kind) ?? [];
      list.push(hit);
      map.set(hit.kind, list);
    }
    return KIND_ORDER.filter((k) => (map.get(k)?.length ?? 0) > 0).map((k) => ({
      kind: k,
      items: map.get(k)!,
    }));
  }, [filtered]);

  useEffect(() => {
    if (!hasWork) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k") return;
      if (!(e.metaKey || e.ctrlKey)) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) {
        // Still allow ⌘K from inputs — Spotlight-style.
      }
      e.preventDefault();
      setOpen((v) => !v);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [hasWork]);

  useEffect(() => {
    if (!open) setQ("");
  }, [open]);

  if (!hasWork) return null;

  const go = (hit: SearchHit) => {
    setOpen(false);
    const search = hit.href.search ?? {};
    switch (hit.href.to) {
      case "/app/map":
        void navigate({ to: "/app/map", search });
        break;
      case "/app/scope":
        void navigate({ to: "/app/scope", search });
        break;
      case "/app/plan":
        void navigate({ to: "/app/plan", search });
        break;
      case "/app/deliver":
        void navigate({ to: "/app/deliver", search });
        break;
      case "/app/gotchas":
        void navigate({ to: "/app/gotchas", search });
        break;
    }
  };

  const mod = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search this programme"
        className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-[13px] transition ${
          dark
            ? "border-white/20 text-[#f2f6f3]/80 hover:border-white/40 hover:text-[#f2f6f3]"
            : "border-[#d2d2d7] bg-white text-[#6e6e73] hover:border-[#1d1d1f]/25 hover:text-[#1d1d1f] dark:border-border dark:bg-background dark:text-muted-foreground dark:hover:border-foreground/25 dark:hover:text-foreground"
        }`}
      >
        <Search className="size-3.5 shrink-0 opacity-70" aria-hidden />
        <span className="hidden min-[1700px]:inline">Search</span>
        <kbd
          className={`hidden font-mono text-[10px] tracking-wide min-[1700px]:inline ${
            dark ? "text-[#f2f6f3]/45" : "text-muted-foreground/80"
          }`}
        >
          {mod ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="top-[18%] translate-y-0 gap-0 overflow-hidden border-[#e8e8ed] bg-white p-0 text-[#1d1d1f] shadow-[0_24px_80px_-24px_rgba(15,23,42,0.28)] sm:max-w-xl dark:border-border dark:bg-background dark:text-foreground [&>button]:hidden"
          aria-describedby={undefined}
        >
          <DialogTitle className="sr-only">Search this programme</DialogTitle>
          <DialogDescription className="sr-only">
            Find scope lines, map steps, tasks, gotchas and risks in the active project.
          </DialogDescription>
          <Command shouldFilter={false} className="rounded-lg">
            <CommandInput
              value={q}
              onValueChange={setQ}
              placeholder="Find scope lines, steps, tasks…"
              className="h-12 text-[15px]"
            />
            <CommandList className="max-h-[min(28rem,55vh)]">
              <CommandEmpty className="py-10 text-[13px] text-muted-foreground">
                {hits.length === 0
                  ? "Nothing to search yet — draw maps or build scope first."
                  : "Nothing matches."}
              </CommandEmpty>
              {grouped.map((group) => (
                <CommandGroup
                  key={group.kind}
                  heading={SEARCH_KIND_LABEL[group.kind]}
                  className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.12em]"
                >
                  {group.items.map((hit) => (
                    <CommandItem
                      key={hit.id}
                      value={hit.id}
                      onSelect={() => go(hit)}
                      className="mx-1 cursor-pointer rounded-md px-3 py-2.5 aria-selected:bg-muted/80"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] text-foreground">{hit.title}</p>
                        <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                          {hit.subtitle}
                        </p>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
            </CommandList>
            <div className="flex items-center justify-between border-t border-border/60 px-3 py-2 text-[11px] text-muted-foreground">
              <span>
                {filtered.length} of {hits.length}
              </span>
              <span>Enter to open</span>
            </div>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}
