/**
 * Switch, name and create future-state scenarios. Current-state maps stay
 * shared; this only changes which future (scope / design / plan / cost) is open.
 */

import { Check, CopyPlus, Pencil, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  activeScenario,
  createScenario,
  deleteScenario,
  renameScenario,
  switchScenario,
} from "@/lib/import/scenarios";
import { useSession } from "@/lib/import/session";

export function ScenarioBar({
  showCompare,
  onCompare,
}: {
  showCompare?: boolean;
  onCompare?: () => void;
}) {
  const s = useSession();
  const scenarios = s.scenarios ?? [];
  const active = activeScenario(s);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    if (!editing) return;
    const sc = scenarios.find((x) => x.id === editing);
    setDraft(sc?.name ?? "");
  }, [editing, scenarios]);

  if (!scenarios.length && !s.runs.some((r) => r.status === "done")) return null;

  const commitRename = () => {
    if (editing) renameScenario(editing, draft);
    setEditing(null);
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-border/80 bg-white px-4 py-3 text-sm text-[#1a1a1a]">
      <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
        Scenario
      </span>
      <div className="flex flex-wrap items-center gap-1.5">
        {scenarios.map((sc) => {
          const on = sc.id === active?.id;
          if (editing === sc.id) {
            return (
              <form
                key={sc.id}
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
            );
          }
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => switchScenario(sc.id)}
              className={`rounded-md px-2.5 py-1 transition ${
                on
                  ? "bg-[#1a1a1a] text-white"
                  : "bg-[#f4f5f7] text-[#3a3a3a] hover:bg-[#ebecef]"
              }`}
            >
              {sc.name}
            </button>
          );
        })}
      </div>
      <div className="ml-auto flex flex-wrap items-center gap-1.5">
        {active && (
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
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8"
          onClick={() =>
            createScenario(
              scenarios.length === 0 ? "Base case" : scenarios.length === 1 ? "Alternate" : undefined,
            )
          }
        >
          <CopyPlus className="size-3.5" />
          New scenario
        </Button>
        {showCompare && onCompare && scenarios.length > 1 && (
          <Button type="button" size="sm" variant="outline" className="h-8" onClick={onCompare}>
            Compare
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
      <p className="basis-full text-xs text-muted-foreground">
        Maps stay shared. Scope, design, plan, brief and cost diverge per scenario.
      </p>
    </div>
  );
}
