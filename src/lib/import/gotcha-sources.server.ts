/**
 * Server half of the gotcha source check (see gotcha-sources.ts): one web
 * search call for up to 12 gotchas, limited to recognised publishers. The
 * model says which page backs which gotcha; the links themselves can only be
 * ones the search returned in this call.
 */
import type { Usage } from "@/lib/ai-model";
import {
  publisherOf,
  resultJson,
  returnedOnly,
  searchPublished,
} from "@/lib/library/published.server";
import type { CheckedSource, ToCheck } from "./gotcha-sources";

/** The most searches one call may make, however many gotchas it holds. */
const MOST_SEARCHES = 8;

const PROMPT = (vendor: string, gotchas: ToCheck[]) =>
  `You check claims before they are shown to someone choosing or setting up an ERP system${
    vendor ? ` (${vendor})` : ""
  }. For each claim below, search the recognised publishers you can reach and decide whether one of their own pages supports it.

Each claim mixes what one organisation does today with what typically happens in the system. Only the second part can have a published source, so judge that part. Search in general terms about the product or the rule: never put the name of an organisation, a person, a place or a system they use today into a search, and no amounts from the claim.

${gotchas
  .map(
    (g, i) =>
      `${i}. ${g.title}\n${g.body}\nQuestion to ask: ${g.ask}\nPlace to look, suggested without checking: ${g.source || "none"} (${g.search || "no search suggested"})`,
  )
  .join("\n\n")}

The suggested places are hints only. They may be wrong or may not exist.

Look for every claim. Claims on the same topic can share a search. Then answer with only this JSON, inside <result></result> tags, one entry per claim you looked for:
{"verdicts":[{"index":0,"supported":"yes","sources":["https://…"],"note":"one short line"}]}
- supported: "yes" when a page the search returned says it or plainly implies it. "partly" when a returned page covers the topic but not this specific claim. "no" when nothing returned supports it. When unsure between two, choose the weaker.
- sources: at most 2 URLs, best first, copied exactly from your search results. Empty for "no". Never write a URL from memory.
- note: at most 25 words, in Australian English, on what the first page in sources says. Empty for "no".
Leave a claim out only if you ran out of searches before looking for it.`;

export async function checkSources(opts: {
  key: string;
  model: string;
  vendor: string;
  gotchas: ToCheck[];
  onUsage: (usage: Usage | null) => Promise<void>;
}): Promise<CheckedSource[]> {
  const { gotchas } = opts;
  const { text, seen, searches } = await searchPublished({
    key: opts.key,
    model: opts.model,
    prompt: PROMPT(opts.vendor, gotchas),
    maxUses: Math.min(MOST_SEARCHES, gotchas.length + 1),
    onUsage: opts.onUsage,
  });
  // "None found" is a statement about a search. With no search there is nothing to state.
  if (!searches) throw new Error("The search for published sources didn't run. Try again shortly.");
  let verdicts: unknown;
  try {
    verdicts = (JSON.parse(resultJson(text)) as { verdicts?: unknown }).verdicts;
  } catch {
    /* handled below */
  }
  if (!Array.isArray(verdicts)) {
    console.error("gotcha sources: unreadable verdicts", text.slice(0, 300));
    throw new Error("The source check came back in a form we couldn't read. Try again shortly.");
  }

  const checkedAt = new Date().toISOString();
  const out = new Map<string, CheckedSource>();
  for (const v of verdicts as {
    index?: unknown;
    supported?: unknown;
    sources?: unknown;
    note?: unknown;
  }[]) {
    const g = typeof v?.index === "number" ? gotchas[v.index] : undefined;
    const said = v?.supported;
    if (!g || (said !== "yes" && said !== "partly" && said !== "no")) continue;
    const listed = Array.isArray(v.sources) ? [...new Set(v.sources as unknown[])] : [];
    const sources =
      said === "no"
        ? []
        : returnedOnly(listed, seen, 2).map((x) => ({ ...x, publisher: publisherOf(x.url)! }));
    out.set(g.id, {
      id: g.id,
      status: !sources.length ? "none" : said === "yes" ? "found" : "partly",
      sources,
      // The note is about the first page listed. If that one was dropped, so is the note.
      note:
        sources.length && sources[0]!.url === listed[0] && typeof v.note === "string"
          ? v.note.trim().slice(0, 300)
          : "",
      checkedAt,
    });
  }
  return [...out.values()];
}
