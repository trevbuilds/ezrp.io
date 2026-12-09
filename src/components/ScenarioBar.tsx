/**
 * Switch, name and create future-state scenarios. Current-state maps stay
 * shared; this only changes which future (scope / design / plan / cost) is open.
 *
 * Scenario chips sit beside the Editing name in this bar, which itself sits
 * above page exports (PageHead actions). ProjectBar repeats the same chips
 * next to the active project name for global switching.
 */

import { Check, CopyPlus, Pencil, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { useScenarioSearchNavigate } from "@/hooks/use-programme-scenario";
import {
  activeScenario,
  createScenario,
  deleteScenario,
  renameScenario,
} from "@/lib/import/scenarios";
import { useSession } from "@/lib/import/session";

/** Compact chips — ProjectBar (beside project name) and ScenarioBar (above exports). */
export function ScenarioPicker({ className = "" }: { className?: string }) {
  const s = useSession();
  const selectScenario = useScenarioSearchNavigate();
  const scenarios = s.scenarios ?? [];
  const active = activeScenario(s);
  if (!scenarios.length && !s.runs.some((r) => r.status === "done")) return null;
  if (!scenarios.length) return null;

  return (
    <div
      className={`flex min-w-0 flex-wrap items-center gap-1.5 ${className}`}
      role="group"
      aria-label="Scenario"
    >
      <span className="hidden shrink-0 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:inline">
        Scenario
      </span>
      {scenarios.map((sc) => {
        const on = sc.id === active?.id;
        return (
          <button
            key={sc.id}
            type="button"
            onClick={() => selectScenario(sc.id)}
            className={`max-w-[9rem] truncate rounded-md px-2 py-0.5 text-[12px] transition ${
              on
                ? "bg-[#1a1a1a] text-white"
                : "bg-[#f4f5f7] text-[#3a3a3a] hover:bg-[#ebecef]"
            }`}
            title={sc.name}
          >
            {sc.name}
          </button>
        );
      })}
    </div>
  );
}

export function ScenarioBar({
  showCompare,
  compareOpen,
  onCompare,
}: {
  showCompare?: boolean;
  /** When true, Compare is open — button becomes Hide. */
  compareOpen?: boolean;
  onCompare?: () => void;
}) {
  const s = useSession();
  const scenarios = s.scenarios ?? [];
  const active = activeScenario(s);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [cloneFrom, setCloneFrom] = useState("");

  useEffect(() => {
    if (!editing) return;
    const sc = scenarios.find((x) => x.id === editing);
    setDraft(sc?.name ?? "");
  }, [editing, scenarios]);

  useEffect(() => {
    if (!creating) return;
    setCloneFrom(active?.id ?? scenarios[0]?.id ?? "");
    setNewName(scenarios.length === 0 ? "Base case" : scenarios.length === 1 ? "Alternate" : "");
  }, [creating, active?.id, scenarios]);

  if (!scenarios.length && !s.runs.some((r) => r.status === "done")) return null;

  const commitRename = () => {
    if (editing) renameScenario(editing, draft);
    setEditing(null);
  };

  const commitCreate = () => {
    createScenario(newName.trim() || undefined, undefined, cloneFrom || undefined);
    setCreating(false);
    setNewName("");
  };

  const cloneLabel = scenarios.find((x) => x.id === cloneFrom)?.name ?? active?.name;

  return (
    <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 rounded-xl border border-border/80 bg-white px-4 py-2.5 text-sm text-[#1a1a1a]">
      <div className="mr-auto flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
        {active ? (
          <p className="text-sm font-semibold tracking-[-0.01em]" aria-live="polite">
            Editing: <span className="text-[#1a1a1a]">{active.name}</span>
          </p>
        ) : (
          <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
            Scenario
          </span>
        )}
        {/* Chips beside the name, in the bar above PageHead exports. */}
        <ScenarioPicker />
        <p className="basis-full text-xs text-muted-foreground sm:basis-auto">
          Fit, modules, gotchas, design, plan, brief and cost for this future. Maps stay shared.
        </p>
      </div>
      {editing && active && (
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
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitRename}
            className="w-36 rounded-md border border-border px-2 py-1 text-sm"
            aria-label="Scenario name"
          />
          <button type="submit" className="rounded p-1 text-muted-foreground hover:bg-[#f4f5f7]" aria-label="Save name">
            <Check className="size-3.5" />
          </button>
        </form>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        {active && !editing && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8 px-2"
            onClick={() => setEditing(active.id)}
            aria-label="Rename scenario"
          >
            <Pencil className="size-3.5" />
            Rename
          </Button>
        )}
        {!creating ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8"
            onClick={() => setCreating(true)}
          >
            <CopyPlus className="size-3.5" />
            New scenario
          </Button>
        ) : null}
        {showCompare && onCompare && scenarios.length > 1 && (
          <Button
            type="button"
            size="sm"
            variant={compareOpen ? "secondary" : "outline"}
            className="h-8"
            onClick={onCompare}
            aria-expanded={compareOpen}
          >
            {compareOpen ? "Hide compare" : "Compare"}
          </Button>
        )}
        {active && scenarios.length > 1 && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8 px-2 text-muted-foreground"
            onClick={() => {
              if (confirm(`Remove scenario “${active.name}”? Maps stay; this future is deleted.`))
                deleteScenario(active.id);
            }}
            aria-label="Delete scenario"
          >
            <Trash2 className="size-3.5" />
          </Button>
        )}
      </div>
      {creating && (
        <form
          className="flex basis-full flex-wrap items-end gap-3 rounded-lg border border-border/70 bg-[#f8f9fb] px-3 py-3"
          onSubmit={(e) => {
            e.preventDefault();
            commitCreate();
          }}
        >
          <label className="grid gap-1 text-xs text-muted-foreground">
            Name
            <input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={scenarios.length <= 1 ? "Alternate" : "Scenario name"}
              className="h-8 w-44 rounded-md border border-border bg-white px-2 text-sm text-[#1a1a1a]"
              aria-label="New scenario name"
            />
          </label>
          <label className="grid gap-1 text-xs text-muted-foreground">
            Clone from
            <select
              value={cloneFrom}
              onChange={(e) => setCloneFrom(e.target.value)}
              className="h-8 min-w-[10rem] rounded-md border border-border bg-white px-2 text-sm text-[#1a1a1a]"
              aria-label="Clone scenario from"
              disabled={!scenarios.length}
            >
              {scenarios.length === 0 ? (
                <option value="">Empty start</option>
              ) : (
                scenarios.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.name}
                    {sc.id === active?.id ? " (current)" : ""}
                  </option>
                ))
              )}
            </select>
          </label>
          <div className="flex items-center gap-1.5">
            <Button type="submit" size="sm" className="h-8">
              <CopyPlus className="size-3.5" />
              Create{cloneLabel ? ` from ${cloneLabel}` : ""}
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
          <p className="basis-full text-xs text-muted-foreground">
            Copies fit, module inclusion, gotchas, design, plan, brief and cost from the chosen
            scenario. Maps stay shared.
          </p>
        </form>
      )}
    </div>
  );
}
