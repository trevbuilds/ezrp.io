import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { guideBySlug, guides } from "@/content/guides";

const toSummary = (g: (typeof guides)[number]) => ({
  slug: g.slug,
  topic: g.topic,
  parent: g.parent,
  domain: g.domain,
  categories: g.categories.map((c) => c),
  definition: g.definition,
  url: `https://ezrp.io/guides/${g.slug}`,
});

export default defineTool({
  name: "search_guides",
  title: "Search guides",
  description:
    "Search the full text of the EZRP ERP guide library in plain words, or filter by domain or category.",
  inputSchema: {
    query: z.string().max(200).optional().describe("Keywords, e.g. 'accounts payable'."),
    domain: z.string().max(100).optional().describe("Business domain name to filter by."),
    category: z.string().max(50).optional().describe("Category such as Process, Module, Local-AU."),
    limit: z.number().int().min(1).max(50).optional(),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ query, domain, category, limit }) => {
    const { corpus } = await import("@/lib/library/corpus");
    const { search } = await import("@/lib/library/search");
    const fits = (g: (typeof guides)[number]) =>
      (!domain || g.domain?.toLowerCase() === domain.toLowerCase()) &&
      (!category || g.categories.some((c) => c.toLowerCase() === category.toLowerCase()));
    const asked = (query ?? "").trim();
    const results = asked
      ? search((await corpus()).index, asked, guides.length).flatMap((hit) => {
          const g = guideBySlug.get(hit.slug);
          return g && fits(g) ? [{ ...toSummary(g), passage: hit.snippet }] : [];
        })
      : guides.filter(fits).map((g) => ({ ...toSummary(g), passage: null }));
    const top = results.slice(0, limit ?? 15);
    return {
      content: [{ type: "text", text: JSON.stringify(top, null, 2) }],
      structuredContent: { guides: top },
    };
  },
});
