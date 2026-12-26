import type { Article } from "@/content/article";

/** "Metrics and KPIs to track" -> "metrics-and-kpis-to-track" */
export const anchorOf = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** The heading a kind of block sits under, so a link can land on it. */
export function anchorOfBlock(article: Article, kind: Article["blocks"][number]["kind"]) {
  let heading: string | null = null;
  for (const block of article.blocks) {
    if (block.kind === "h") heading = block.text;
    if (block.kind === kind) return heading ? anchorOf(heading) : null;
  }
  return null;
}
