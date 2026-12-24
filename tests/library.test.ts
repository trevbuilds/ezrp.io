/**
 * The library finds the guide people mean, and the steps are handed the right
 * guides to read. Uses the site's own articles: no network, no AI key.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import { parseArticle } from "../src/content/article";
import { aliasesBySlug } from "../src/content/aliases";
import { artefactsByTopic, buildPlan } from "../src/content/build";
import { guides } from "../src/content/guides";
import { relatedBySlug } from "../src/content/related";
import { docFor, type Corpus } from "../src/lib/library/corpus";
import { guidesFor, referenceText } from "../src/lib/library/reference";
import { buildIndex, search } from "../src/lib/library/search";

const read = (slug: string) =>
  parseArticle(
    readFileSync(new URL(`../src/content/articles/${slug}.md`, import.meta.url), "utf8"),
    slug,
  );
const entries = guides.map((guide) => ({ guide, article: read(guide.slug) }));
const corpus: Corpus = {
  entries: new Map(entries.map((e) => [e.guide.slug, e])),
  index: buildIndex(entries.map((e) => docFor(e.guide, e.article))),
};
const slugs = new Set(guides.map((g) => g.slug));

describe("search", () => {
  test.each([
    ["ap", "accounts-payable"],
    ["month end takes too long", "financial-close"],
    ["super due 7 days after payday", "superannuation"],
    ["supplier changed their bank details", "supplier-onboarding"],
    ["how do i stop paying an invoice twice", "accounts-payable"],
    ["fixed assets", "asset-management"],
    ["uat", "testing"],
    ["bas", "gst-and-bas"],
    ["work orders", "maintenance-scheduling"],
    ["maintenence", "maintenance-scheduling"],
    ["labour hire", "contingent-workforce"],
    ["3pl", "warehouse-management"],
    ["turning off the old system", "legacy-decommissioning"],
    ["near miss", "health-and-safety"],
    ["purchase ord", "purchase-orders-and-receipting"],
  ])("%s finds %s first", (query, slug) => {
    expect(search(corpus.index, query, 1)[0]?.slug).toBe(slug);
  });

  test("words that mean nothing here find nothing", () => {
    expect(search(corpus.index, "zzqx", 5)).toEqual([]);
    expect(search(corpus.index, "  ", 5)).toEqual([]);
  });
});

describe("links between guides", () => {
  test("aliases and read-next lists name real guides", () => {
    const named = [
      ...Object.keys(aliasesBySlug),
      ...Object.keys(relatedBySlug),
      ...Object.values(relatedBySlug).flat(),
    ];
    expect(named.filter((slug) => !slugs.has(slug))).toEqual([]);
  });
});

describe("what a topic adds to the build plan", () => {
  test("its own deliverables join only when it is picked", () => {
    expect(Object.keys(artefactsByTopic).filter((slug) => !slugs.has(slug))).toEqual([]);
    const names = (picks: string[]) =>
      buildPlan(picks).releases.flatMap((r) => r.artefacts.map((a) => a.name));
    for (const [slug, own] of Object.entries(artefactsByTopic))
      expect(names([slug])).toEqual(expect.arrayContaining(own.map((a) => a.name)));
    expect(names(["procurement"])).not.toContain("Contract register data model");
  });
});

describe("what the steps are given to read", () => {
  test("a map gets the guide for its own process", () => {
    const process = { name: "Set up a new supplier", covers: "Form, ABN check and bank details" };
    const [first] = guidesFor(corpus, "map", { process, text: "" });
    expect(first?.guide.slug).toBe("supplier-onboarding");
    expect(referenceText(corpus, "map", { process, text: "" })).toContain(
      "NOT a source about this organisation",
    );
  });

  test("nothing is sent for calls that don't need it, and the rest stays short", () => {
    const text = "## Supplier invoices\nStep 1 Key invoice\n## Month-end close\nStep 1 Accruals";
    expect(referenceText(corpus, "outline", { text })).toBe("");
    expect(referenceText(corpus, "layers", { text })).toBe("");
    expect(referenceText(corpus, "scope", { text }).length).toBeLessThan(14_000);
  });
});
