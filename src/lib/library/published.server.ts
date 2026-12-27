/**
 * Web search limited to recognised publishers, and the rule every citation on
 * the site follows: a link may only be shown if the search tool itself
 * returned it in this call, and it sits on a recognised publisher's domain.
 * What the model writes is never enough on its own.
 *
 * Used by the Library's lesson check (lessons.server.ts) and the check on
 * vendor gotchas (../import/gotcha-sources.server.ts).
 */

import type { Usage } from "@/lib/ai-model";

/**
 * Recognised publishers a lesson or a gotcha can rest on. Standards setters,
 * regulators, professional bodies, and the ERP vendors' own documentation.
 */
export const RECOGNISED = [
  "apqc.org",
  "coso.org",
  "theiia.org",
  "iia.org.au",
  "isaca.org",
  "iso.org",
  "ifrs.org",
  "aasb.gov.au",
  "ato.gov.au",
  "fairwork.gov.au",
  "asic.gov.au",
  "apra.gov.au",
  "austrac.gov.au",
  "auspayplus.com.au",
  "finance.gov.au",
  "anao.gov.au",
  "audit.vic.gov.au",
  "nao.org.uk",
  "cipfa.org",
  "aicpa-cima.com",
  "cpaaustralia.com.au",
  "charteredaccountantsanz.com",
  "acfe.com",
  "cips.org",
  "pmi.org",
  "prosci.com",
  "axelos.com",
  "omg.org",
  "nist.gov",
  "learn.microsoft.com",
  "docs.oracle.com",
  "help.sap.com",
  "workday.com",
  "netsuite.com",
  "infor.com",
  "techone.com.au",
];

/** The recognised publisher a link belongs to, or null. A look-alike host doesn't count. */
export function publisherOf(url: string): string | null {
  let host = "";
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return null;
    host = u.hostname;
  } catch {
    return null;
  }
  return RECOGNISED.find((d) => host === d || host.endsWith(`.${d}`)) ?? null;
}

/** The AI service turned the request down. `status` is its HTTP status. */
export class SearchFailed extends Error {
  constructor(
    readonly status: number,
    readonly detail: string,
  ) {
    super(`The published source search failed (error ${status}).`);
  }
}

export type Searched = {
  /** What the model wrote, across every turn. */
  text: string;
  /** Every link the search tool returned, with its title. */
  seen: Map<string, string>;
  /** How many searches came back with an answer, even an empty one. */
  searches: number;
};

/** Asks one question with web search limited to RECOGNISED, following paused turns. */
export async function searchPublished(opts: {
  key: string;
  model: string;
  prompt: string;
  maxUses: number;
  /** Called after each turn, so what it cost is recorded even if a later turn fails. */
  onUsage: (usage: Usage | null) => Promise<void>;
}): Promise<Searched> {
  const messages: { role: "user" | "assistant"; content: unknown }[] = [
    { role: "user", content: opts.prompt },
  ];
  const seen = new Map<string, string>();
  let text = "";
  let searches = 0;
  for (let turn = 0; turn < 4; turn++) {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": opts.key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: opts.model,
        max_tokens: 8000,
        messages,
        tools: [
          {
            type: "web_search_20260318",
            name: "web_search",
            max_uses: opts.maxUses,
            allowed_domains: RECOGNISED,
          },
        ],
        output_config: { effort: "low" },
      }),
    });
    if (!res.ok)
      throw new SearchFailed(res.status, (await res.text().catch(() => "")).slice(0, 400));
    const data = (await res.json()) as {
      usage?: Usage;
      stop_reason?: string;
      content?: {
        type: string;
        text?: string;
        content?: { type?: string; url?: string; title?: string }[] | { error_code?: string };
      }[];
    };
    await opts.onUsage(data.usage ?? null);
    for (const b of data.content ?? []) {
      if (b.type === "web_search_tool_result" && Array.isArray(b.content)) {
        searches++;
        for (const r of b.content) if (r.url) seen.set(r.url, r.title ?? r.url);
      }
      if (b.type === "text" && b.text) text += b.text;
    }
    if (data.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: data.content });
  }
  return { text, seen, searches };
}

/** The JSON inside <result></result>, or the first thing that looks like it. */
export const resultJson = (text: string): string =>
  text.match(/<result>([\s\S]*?)<\/result>/)?.[1] ?? text.match(/\{[\s\S]*\}/)?.[0] ?? "";

/** Of the links the model listed, only those the search returned from a recognised publisher. */
export function returnedOnly(
  urls: unknown,
  seen: Map<string, string>,
  most: number,
): { url: string; title: string }[] {
  if (!Array.isArray(urls)) return [];
  return urls
    .filter((u): u is string => typeof u === "string" && seen.has(u) && !!publisherOf(u))
    .slice(0, most)
    .map((url) => ({ url, title: seen.get(url) ?? url }));
}
