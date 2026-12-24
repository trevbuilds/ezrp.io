/**
 * The library as text, built once per server instance from the same articles
 * the guide pages load. Server side only: it reads every article.
 */

import {
  mapChecksOf,
  metricsOf,
  plainText,
  scopeLinesOf,
  type Article,
  type ArticleBlock,
} from "@/content/article";
import { loadArticle } from "@/content/article-loader";
import { aliasesBySlug } from "@/content/aliases";
import { guides, type Guide } from "@/content/guides";
import { buildIndex, type SearchDoc, type SearchIndex, type SearchSection } from "./search";

export type Entry = { guide: Guide; article: Article | null };
export type Corpus = { entries: Map<string, Entry>; index: SearchIndex };

const lines = (block: ArticleBlock): string[] => {
  switch (block.kind) {
    case "h":
    case "sub":
    case "sources":
      return [];
    case "p":
    case "callout":
      return [block.text];
    case "bullets":
      return block.items.map((i) => (i.term ? `${i.term}: ${i.text}` : i.text));
    case "steps":
      return block.items.flatMap((i) => [`${i.title}: ${i.text ?? ""}`, ...(i.sub ?? [])]);
    case "qa":
      return block.items.map((i) => `${i.title}: ${i.question} ${i.plan}`);
    case "metrics":
      return block.items.map((i) => `${i.name}: ${i.text}`);
    case "checks":
      return block.items.map((i) => `${i.title}: ${i.text}`);
    case "scope":
      return block.items.map((i) => `${i.line}. ${i.note}`);
  }
};

export function sectionsOf(article: Article): SearchSection[] {
  const out: SearchSection[] = [{ heading: "", text: plainText(article.intro) }];
  for (const block of article.blocks) {
    if (block.kind === "h") out.push({ heading: block.text, text: "" });
    const last = out[out.length - 1]!;
    const text = lines(block).map(plainText).join("\n");
    if (text) last.text += `${last.text ? "\n" : ""}${text}`;
  }
  return out.filter((s) => s.text);
}

export const docFor = (guide: Guide, article: Article | null): SearchDoc => ({
  slug: guide.slug,
  topic: guide.topic,
  aliases: aliasesBySlug[guide.slug] ?? [],
  definition: guide.definition ?? "",
  workflow: guide.workflow,
  sections: article ? sectionsOf(article) : [],
});

let held: Promise<Corpus> | null = null;

export function corpus(): Promise<Corpus> {
  held ??= Promise.all(
    guides.map(async (guide): Promise<Entry> => ({
      guide,
      article: await loadArticle(guide.slug),
    })),
  )
    .then((entries) => ({
      entries: new Map(entries.map((e) => [e.guide.slug, e])),
      index: buildIndex(entries.map((e) => docFor(e.guide, e.article))),
    }))
    .catch((err) => {
      // A failed read shouldn't be the answer until the server restarts.
      held = null;
      throw err;
    });
  return held;
}

export const depthOf = (article: Article | null) => ({
  checks: article ? mapChecksOf(article).length : 0,
  scope: article ? scopeLinesOf(article).length : 0,
  metrics: article ? metricsOf(article).length : 0,
});
