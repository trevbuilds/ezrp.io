/**
 * What the library knows about the work in hand, as the Map to Benefit steps
 * read it. Before this the steps worked from general knowledge alone and the
 * guides were only there for people to read.
 *
 * It is reference, not evidence. A map shows how one organisation works today,
 * so nothing here may become a step on it: the most it can do is turn a
 * silence in the notes into a question. Later steps use it as a checklist.
 *
 * Kept short on purpose. Each call pays for every word it reads.
 */

import { mapChecksOf, metricsOf, plainText, scopeLinesOf, type Article } from "@/content/article";
import type { Guide } from "@/content/guides";
import { flowsFor, inboundTo } from "@/content/integrations";
import type { Corpus, Entry } from "./corpus";
import { guidesNamedIn, search } from "./search";

export type ReferenceMode =
  | "outline"
  | "map"
  | "layers"
  | "scope"
  | "gotchas"
  | "plan"
  | "connects"
  | "registers"
  | "tests"
  | "blueprint"
  | "future"
  | "paper"
  | "benefits"
  | "lessons"
  | "unknowns"
  | "org";

/** Delivery guides every plan leans on, whatever is in scope. */
const PLAN_CORE = [
  "testing",
  "data-migration",
  "cutover-and-go-live",
  "change-impact-and-training",
  "fit-to-standard",
  "benefits-realisation",
];

/** The guides each programme document leans on, whatever is in scope. */
const PAPER_CORE: Record<string, string[]> = {
  access: ["sod-and-rbac", "security", "governance"],
  config: ["general-ledger", "financial-accounting", "master-data-management", "data-models"],
  people: ["change-impact-and-training", "change-people-and-adoption", "empower-people"],
  cutover: [
    "cutover-and-go-live",
    "cutover-checklist",
    "hypercare-and-support",
    "disaster-recovery",
    "bcp",
  ],
};

const LIMIT: Partial<Record<ReferenceMode, { guides: number; chars: number }>> = {
  map: { guides: 2, chars: 5_000 },
  scope: { guides: 8, chars: 12_000 },
  gotchas: { guides: 6, chars: 8_000 },
  plan: { guides: 6, chars: 8_000 },
  connects: { guides: 8, chars: 6_000 },
  blueprint: { guides: 3, chars: 7_000 },
  future: { guides: 2, chars: 6_000 },
  paper: { guides: 5, chars: 8_000 },
  benefits: { guides: 8, chars: 7_000 },
};

const RULE: Partial<Record<ReferenceMode, string>> = {
  map: `This is published good practice for this kind of process, from the site's own library. It is NOT a source about this organisation. Never draw a step, role, system or rule because the reference has it, and never cite it. Use it for one thing: where it says something usually happens here and the sources are silent, add a short open question, or a gap step when the flow can't be followed without the answer. Leave it out when the sources already cover it.`,
  scope: `These are scope lines and commonly missed work for the areas these maps touch, from the site's own library. Use them as a completeness check, not as content. Every line you write must still trace to a step, pain point or gap on a map. Where a reference line matches one, borrow its precision and its fit call. Where an area looks important and no map touches it, name it under outside as undecided. Never copy a line the maps give no reason for.`,
  gotchas: `These are things that commonly go wrong in the areas these maps touch, from the site's own library. Use one only where a map shows the condition for it.`,
  plan: `This is what plans of this kind usually miss, from the site's own library. Use it to check the plan's testing, data, cutover, change and benefits work. Every task must still fit this programme.`,
  connects: `These are the hand-offs these areas usually have, from the site's own library. Use them to check for a hand-off the maps imply but don't name. Mark one the maps don't show as agreed: false, with "Not in the notes".`,
  blueprint: `This is published good practice for this value stream, from the site's own library. Use it for the future-state rows. Today's row comes only from the maps.`,
  future: `This is published good practice for this kind of process, from the site's own library. Use it for the future flow. What happens today comes only from the current map.`,
  paper: `This is what documents of this kind usually cover, from the site's own library. Use it to check nothing usual is missing. It is NOT a source about this organisation: never take a name, number, date or system from it.`,
  benefits: `These are measures that suit the areas these maps touch, from the site's own library. Prefer them where they fit a pain point on a map. Never take a baseline or target number from here.`,
};

const list = (title: string, rows: string[]) =>
  rows.length ? `${title}\n${rows.map((r) => `- ${r}`).join("\n")}` : "";

function describe(mode: ReferenceMode, guide: Guide, article: Article | null): string {
  const au = guide.scope.includes("Local-AU") ? " (Australia only)" : "";
  const parts = [`## ${guide.topic}${au}`];
  const checks = article ? mapChecksOf(article) : [];
  const flow = guide.workflow.length ? `Usual flow: ${guide.workflow.join(" > ")}` : "";
  if (mode === "map" || mode === "blueprint" || mode === "future") {
    if (flow) parts.push(flow);
    parts.push(
      list(
        "Often left off a map:",
        checks.map((c) => `${plainText(c.title)}: ${plainText(c.text)}`),
      ),
    );
  }
  if (mode === "scope" || mode === "blueprint" || mode === "future")
    parts.push(
      list(
        "Usual scope lines [fit]:",
        (article ? scopeLinesOf(article) : []).map(
          (l) => `[${l.fit}] ${plainText(l.line)} (${plainText(l.note)})`,
        ),
      ),
    );
  if (mode === "scope")
    parts.push(
      list(
        "Often missed:",
        checks.map((c) => plainText(c.title)),
      ),
    );
  if (mode === "gotchas" || mode === "plan" || mode === "paper") {
    parts.push(
      list(
        "Often missed:",
        checks.map((c) => `${plainText(c.title)}: ${plainText(c.text)}`),
      ),
    );
    const callout = article?.blocks.find((b) => b.kind === "callout");
    if (callout?.kind === "callout") parts.push(`Watch for: ${plainText(callout.text)}`);
  }
  if (mode === "connects")
    parts.push(
      list("Usual hand-offs:", [
        ...flowsFor(guide.slug).map(
          (f) =>
            `${f.direction === "in" ? "In" : "Out"}: ${f.payload}, ${f.direction === "in" ? "from" : "to"} ${f.counterpart}, ${f.cadence.toLowerCase()}`,
        ),
        ...inboundTo(guide.slug).map((f) => `In: ${f.payload}, from ${f.topic}`),
      ]),
    );
  if (mode === "benefits")
    parts.push(
      list(
        "Measures:",
        (article ? metricsOf(article) : []).map(
          (m) => `${plainText(m.name)}: ${plainText(m.text)}`,
        ),
      ),
    );
  const body = parts.filter(Boolean);
  // A heading with nothing under it tells the reader nothing.
  return body.length > 1 ? body.join("\n") : "";
}

/** The guides that bear on this call, most relevant first. */
export function guidesFor(
  corpus: Corpus,
  mode: ReferenceMode,
  input: {
    process?: { name: string; covers: string } | undefined;
    paper?: string | undefined;
    text: string;
  },
): Entry[] {
  const max = LIMIT[mode]?.guides ?? 0;
  if (!max) return [];
  const entry = (slug: string) => corpus.entries.get(slug);
  // Delivery guides are about running a programme. They help a plan, and only a plan.
  const work = (slug: string) => {
    const domain = entry(slug)?.guide.domain;
    return domain !== null && domain !== undefined && domain !== "Delivery";
  };
  let slugs: string[];
  if (mode === "plan") slugs = PLAN_CORE;
  else if (mode === "paper") slugs = PAPER_CORE[input.paper ?? ""] ?? [];
  else if ((mode === "map" || mode === "future") && input.process) {
    // The name says what the process is; what it covers only breaks ties.
    const named = search(corpus.index, input.process.name, 12);
    const covers = new Map(
      guidesNamedIn(corpus.index, input.process.covers).map((g) => [g.slug, g.score]),
    );
    const ranked = named
      .map((h) => ({
        slug: h.slug,
        score: h.score * (1 + Math.min(covers.get(h.slug) ?? 0, 5) / 10),
      }))
      .sort((a, b) => b.score - a.score)
      .filter((h) => work(h.slug));
    // A weak second guide would only pull the map towards another process.
    slugs = ranked.filter((h) => h.score >= (ranked[0]?.score ?? 0) * 0.4).map((h) => h.slug);
  } else
    slugs = guidesNamedIn(corpus.index, input.text)
      .map((g) => g.slug)
      .filter(work);
  return slugs
    .map(entry)
    .filter((e): e is Entry => Boolean(e))
    .slice(0, max);
}

/** The block the AI reads, or "" when the library has nothing to add. */
export function referenceText(
  corpus: Corpus,
  mode: ReferenceMode,
  input: {
    process?: { name: string; covers: string } | undefined;
    paper?: string | undefined;
    text: string;
  },
): string {
  const rule = RULE[mode];
  const limit = LIMIT[mode];
  if (!rule || !limit) return "";
  const blocks: string[] = [];
  let size = 0;
  for (const { guide, article } of guidesFor(corpus, mode, input)) {
    const text = describe(mode, guide, article);
    if (!text) continue;
    // Whole guides or nothing: half a list reads as the whole of it.
    if (blocks.length && size + text.length > limit.chars) continue;
    blocks.push(text);
    size += text.length;
  }
  if (!blocks.length) return "";
  return `<library_reference>\n${rule}\n\n${blocks.join("\n\n")}\n</library_reference>\n\n`;
}

/** Never let the reference stop a map being drawn. */
export async function libraryReference(
  mode: ReferenceMode,
  input: {
    process?: { name: string; covers: string } | undefined;
    paper?: string | undefined;
    text: string;
  },
): Promise<string> {
  try {
    const { corpus } = await import("./corpus");
    return referenceText(await corpus(), mode, input);
  } catch (err) {
    console.error("library reference unavailable", err);
    return "";
  }
}
