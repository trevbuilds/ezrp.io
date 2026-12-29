/**
 * Keep `?scenario=` in sync with the active future-state slice so shared
 * links and browser history restore the right scenario on programme screens.
 */

import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import { switchScenario } from "@/lib/import/scenarios";
import { useSession } from "@/lib/import/session";

const PROGRAMME = /^\/app\/(map|scope|gotchas|design|plan|deliver|benefit|project)(\/|$)/;

/** Bidirectional sync for programme routes that declare `scenario` in search. */
export function useProgrammeScenario(scenarioInSearch?: string) {
  const s = useSession();
  const navigate = useNavigate();
  const applying = useRef(false);

  // URL → session (back/forward / shared link).
  useEffect(() => {
    if (!scenarioInSearch) return;
    if (scenarioInSearch === s.activeScenarioId) return;
    const list = s.scenarios ?? [];
    if (!list.some((x) => x.id === scenarioInSearch)) return;
    applying.current = true;
    switchScenario(scenarioInSearch);
    queueMicrotask(() => {
      applying.current = false;
    });
  }, [scenarioInSearch, s.activeScenarioId, s.scenarios]);

  // Session → URL when the active scenario changes (picker) and the bar is wrong.
  useEffect(() => {
    if (applying.current) return;
    const id = s.activeScenarioId;
    if (!id) return;
    if (scenarioInSearch === id) return;
    // Only stamp the URL when scenarios exist (avoid polluting first paint).
    if (!(s.scenarios ?? []).length) return;
    void navigate({
      // Keep other artefact params; stamp scenario. Cast: each programme route
      // validates its own search shape; this only adds `scenario`.
      search: ((prev: Record<string, unknown>) => ({
        ...prev,
        scenario: id,
      })) as never,
      replace: true,
      resetScroll: false,
    });
  }, [s.activeScenarioId, scenarioInSearch, s.scenarios, navigate]);
}

/**
 * Site-shell helper: when switching scenarios from the header chips, also
 * update `?scenario=` on the current programme URL (history entry).
 */
export function useScenarioSearchNavigate() {
  const pathname = useRouterState({ select: (st) => st.location.pathname });
  const navigate = useNavigate();
  const onProgramme = PROGRAMME.test(pathname);

  return (id: string) => {
    switchScenario(id);
    if (!onProgramme) return;
    void navigate({
      search: ((prev: Record<string, unknown>) => ({
        ...prev,
        scenario: id,
      })) as never,
      resetScroll: false,
    });
  };
}
