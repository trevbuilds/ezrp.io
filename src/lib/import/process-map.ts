import { z } from "zod";

/**
 * The shape Claude returns when it reads a client's spreadsheet: one or more
 * current-state processes, each as lanes (who or what does the work), steps,
 * and the flows between them. Every step and pain point carries the cell
 * references it came from, so a reviewer can check the map against the notes.
 */

const LaneKind = z.enum(["role", "team", "system", "external"]);
const StepKind = z.enum(["start", "task", "decision", "wait", "end"]);
const Severity = z.enum(["high", "medium", "low"]);

export const ProcessMapSchema = z.object({
  title: z.string(),
  summary: z.string(),
  processes: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      purpose: z.string(),
      lanes: z.array(z.object({ id: z.string(), name: z.string(), kind: LaneKind })),
      steps: z.array(
        z.object({
          id: z.string(),
          lane: z.string(),
          label: z.string(),
          kind: StepKind,
          system: z.string(),
          note: z.string(),
          sources: z.array(z.string()),
        }),
      ),
      flows: z.array(z.object({ from: z.string(), to: z.string(), label: z.string() })),
    }),
  ),
  painPoints: z.array(
    z.object({
      text: z.string(),
      processId: z.string(),
      stepId: z.string(),
      severity: Severity,
      sources: z.array(z.string()),
    }),
  ),
  openQuestions: z.array(z.string()),
});

export type ProcessMap = z.infer<typeof ProcessMapSchema>;
export type Process = ProcessMap["processes"][number];
export type Step = Process["steps"][number];
export type Lane = Process["lanes"][number];
export type PainPoint = ProcessMap["painPoints"][number];

const str = { type: "string" } as const;
const strs = { type: "array", items: str } as const;
const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

/** The same shape as JSON Schema, for the API's structured output. */
export const processMapJsonSchema = obj({
  title: str,
  summary: str,
  processes: {
    type: "array",
    items: obj({
      id: str,
      name: str,
      purpose: str,
      lanes: {
        type: "array",
        items: obj({ id: str, name: str, kind: { type: "string", enum: LaneKind.options } }),
      },
      steps: {
        type: "array",
        items: obj({
          id: str,
          lane: str,
          label: str,
          kind: { type: "string", enum: StepKind.options },
          system: str,
          note: str,
          sources: strs,
        }),
      },
      flows: { type: "array", items: obj({ from: str, to: str, label: str }) },
    }),
  },
  painPoints: {
    type: "array",
    items: obj({
      text: str,
      processId: str,
      stepId: str,
      severity: { type: "string", enum: Severity.options },
      sources: strs,
    }),
  },
  openQuestions: strs,
});

/**
 * Repairs the small inconsistencies a generated map can carry, so the diagram
 * never breaks on them: steps in a lane that wasn't declared get that lane,
 * flows to missing steps are dropped, and empty lanes are removed.
 */
export function normaliseMap(map: ProcessMap): ProcessMap {
  const processes = map.processes
    .map((p) => {
      const lanes = [...p.lanes];
      const laneIds = new Set(lanes.map((l) => l.id));
      for (const s of p.steps) {
        if (!laneIds.has(s.lane)) {
          lanes.push({ id: s.lane || "unassigned", name: s.lane || "Unassigned", kind: "role" });
          laneIds.add(s.lane || "unassigned");
          if (!s.lane) s.lane = "unassigned";
        }
      }
      const stepIds = new Set(p.steps.map((s) => s.id));
      const seen = new Set<string>();
      const flows = p.flows.filter((f) => {
        const key = `${f.from}->${f.to}`;
        if (!stepIds.has(f.from) || !stepIds.has(f.to) || f.from === f.to || seen.has(key))
          return false;
        seen.add(key);
        return true;
      });
      const used = new Set(p.steps.map((s) => s.lane));
      return { ...p, lanes: lanes.filter((l) => used.has(l.id)), flows };
    })
    .filter((p) => p.steps.length > 0);
  return { ...map, processes };
}
