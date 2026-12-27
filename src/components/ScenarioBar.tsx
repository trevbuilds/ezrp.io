/**
 * Switch, name and create future-state scenarios. Current-state maps stay
 * shared; this only changes which future (scope / design / plan / cost) is open.
 *
 * One scenario signal lives next to the project name in ProjectBar (above page
 * exports): chips plus rename / new / delete. No separate Editing banner.
 */

import { Check, CopyPlus, Pencil, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useScenarioSearchNavigate } from "@/hooks/use-programme-scenario";
import {
  activeScenario,
  createScenario,
  deleteScenario,
  renameScenario,
} from "@/lib/import/scenarios";
import { useSession } from "@/lib/import/session";

/** Compact chips + tools for the header project bar — beside the project name. */
export function ScenarioPicker({ className = "" }: { className?: string }) {
  const s = useSession();
  const selectScenario = useScenarioSearchNavigate();
  const scenarios = s.scenarios ?? [];
  const active = activeScenario(s);
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState("");
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [cloneFrom, setCloneFrom] = useState("");

  useEffect(() => {
    if (!renaming || !active) return;
    setDraft(active.name);
  }, [renaming, active]);

  useEffect(() => {
    if (!creating) return;
    setCloneFrom(active?.id ?? scenarios[0]?.id ?? "");
    setNewName(scenarios.length === 0 ? "Base case" : scenarios.length === 1 ? "Alternate" : "");
  }, [creating, active?.id, scenarios]);

  if (!scenarios.length && !s.runs.some((r) => r.status === "done")) return null;
  if (!scenarios.length) return null;

  const commitRename = () => {
    if (active) renameScenario(active.id, draft);
    setRenaming(false);
  };

  const commitCreate = () => {
    createScenario(newName.trim() || undefined, undefined, cloneFrom || undefined);
    setCreating(false);
    setNewName("");
  };

  const cloneLabel = scenarios.find((x) => x.id === cloneFrom)?.name ?? active?.name;

  return (
    <div
      className={`flex min-w-0 flex-wrap items-center gap-1.5 ${className}`}
      role="group"
      aria-label="Scenario"
    >
      <span className="hidden shrink-0 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:inline">
        Scenario
      </span>
      {renaming && active ? (
        <form
          className="flex items-center gap-1"
          onSubmit={(e) => {
            e.preventDefault();
            commitRename();
          }}
        >
          <input
            autoFocus
            value={draft}
            placeholder="For example Phased by site"
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === "Escape") setRenaming(false);
            }}
            className="h-6 w-32 rounded-md border border-border bg-white px-2 text-[12px] text-[#1a1a1a]"
            aria-label="Scenario name"
          />
          <button
            type="submit"
            className="rounded p-0.5 text-muted-foreground hover:bg-white"
            aria-label="Save name"
          >
            <Check className="size-3.5" />
          </button>
        </form>
      ) : (
        scenarios.map((sc) => {
          const on = sc.id === active?.id;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => selectScenario(sc.id)}
              className={`max-w-[9rem] truncate rounded-md px-2 py-0.5 text-[12px] transition ${
                on
                  ? "bg-[#1a1a1a] text-white"
                  : "bg-[#f4f5f7] text-[#3a3a3a] hover:bg-[#ebedec]"
              }`}
              title={sc.name}
              aria-pressed={on}
            >
              {sc.name}
            </button>
          );
        })
      )}
      {active && !renaming && (
        <button
          type="button"
          onClick={() => setRenaming(true)}
          className="rounded p-0.5 text-muted-foreground hover:bg-white hover:text-foreground"
          aria-label="Rename scenario"
          title="Rename scenario"
        >
          <Pencil className="size-3.5" />
        </button>
      )}
      <Popover open={creating} onOpenChange={setCreating}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-md border border-border/80 bg-white px-1.5 py-0.5 text-[11px] font-medium text-[#3a3a3a] hover:bg-[#f4f5f7]"
            aria-label="New scenario"
            title="New scenario"
          >
            <CopyPlus className="size-3.5" />
            <span className="hidden sm:inline">New</span>
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80 p-3">
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              commitCreate();
            }}
          >
            <p className="text-sm font-medium text-[#1a1a1a]">New scenario</p>
            <label className="grid gap-1 text-xs text-muted-foreground">
              Name
              <input
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={scenarios.length <= 1 ? "Alternate" : "Scenario name"}
                className="h-8 rounded-md border border-border bg-white px-2 text-sm text-[#1a1a1a]"
                aria-label="New scenario name"
              />
            </label>
            <label className="grid gap-1 text-xs text-muted-foreground">
              Clone from
              <select
                value={cloneFrom}
                onChange={(e) => setCloneFrom(e.target.value)}
                className="h-8 rounded-md border border-border bg-white px-2 text-sm text-[#1a1a1a]"
                aria-label="Clone scenario from"
                disabled={!scenarios.length}
              >
                {scenarios.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.name}
                    {sc.id === active?.id ? " (current)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-xs text-muted-foreground">
              Copies fit, modules, gotchas, design, plan, brief and cost
              {cloneLabel ? ` from ${cloneLabel}` : ""}. Maps stay shared.
            </p>
            <div className="flex items-center gap-1.5">
              <Button type="submit" size="sm" className="h-8">
                <CopyPlus className="size-3.5" />
                Create
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-8 px-2"
                onClick={() => setCreating(false)}
                aria-label="Cancel new scenario"
              >
                <X className="size-3.5" />
              </Button>
            </div>
          </form>
        </PopoverContent>
      </Popover>
      {active && scenarios.length > 1 && (
        <button
          type="button"
          onClick={() => {
            if (confirm(`Remove scenario “${active.name}”? Maps stay; this future is deleted.`))
              deleteScenario(active.id);
          }}
          className="rounded p-0.5 text-muted-foreground hover:bg-white hover:text-foreground"
          aria-label="Delete scenario"
          title="Delete scenario"
        >
          <Trash2 className="size-3.5" />
        </button>
      )}
    </div>
  );
}
