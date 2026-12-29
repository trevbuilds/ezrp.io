/** What an impact assessment sends and gets back. Shared by the browser and the server. */

export const IMPACT_AREAS = ["map", "scope", "design", "gotchas", "plan", "benefit"] as const;
export type ImpactArea = (typeof IMPACT_AREAS)[number];
export const EFFECTS = ["confirms", "changes", "contradicts", "adds"] as const;
export type Effect = (typeof EFFECTS)[number];
export const SIZES = ["small", "medium", "large"] as const;
export type Size = (typeof SIZES)[number];
export type Relevance = "yes" | "partly" | "no";

export type FoundImpact = {
  area: ImpactArea;
  target: { mapId?: string; stepId?: string; label: string };
  effect: Effect;
  /** One sentence: what in the saved work is affected. */
  what: string;
  /** The quote is word for word from the material. `where` was looked up in it. */
  evidence: { quote: string; where: string };
  size: Size;
  /** One sentence: what to do. */
  suggestion: string;
};

export type ImpactReply = {
  relevance: Relevance;
  why: string;
  summary: string;
  impacts: FoundImpact[];
  /** Impacts thrown away because the quote, the map or the step wasn't really there. */
  dropped: number;
};

/** The project as it is saved, as compact text, and the ids that text holds. */
export type Saved = { text: string; maps: { id: string; steps: string[] }[] };

/** The most characters one assessment sends of each. */
export const MATERIAL_CHARS = 120_000;
export const SAVED_CHARS = 160_000;
