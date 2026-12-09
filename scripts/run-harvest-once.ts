/**
 * One-shot harvest runner for ops: fetch URL seeds, strip HTML, heuristic-slot
 * into guides, emit JSON for DB insert. No Anthropic key required (heuristic
 * only). Skips paywalls and disallowed hosts. Review-before-publish still applies.
 *
 * Usage: bun scripts/run-harvest-once.ts
 */
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";

import { DEFAULT_HARVEST_SEEDS, hostAllowed } from "../src/content/harvest-seeds";
import { guideBySlug, guides } from "../src/content/guides";
import { packs, type DomainPackId } from "../src/content/packs";

const MAX_RAW = 40_000;
const OUT = "/tmp/ezrp-harvest-run.json";

function sha(s: string) {
  return createHash("sha256").update(s).digest("hex");
}

function stripHtml(html: string) {
  const title =
    html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/\s+/g, " ").trim() ?? "";
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_RAW);
  return { title: title.slice(0, 300), text };
}

const PAYWALL =
  /subscribe to (continue|read)|paywall|sign in to (continue|read)|members only|premium content|login to view/i;

function slots(pack: DomainPackId) {
  const mods = new Set(packs.find((p) => p.id === pack)?.modules ?? []);
  const streams = new Set(packs.find((p) => p.id === pack)?.streams ?? []);
  return guides.filter((g) => {
    if (mods.size && g.module && mods.has(g.module)) return true;
    if (g.streams.some((s) => streams.has(s))) return true;
    if (pack === "hcm" && g.categories.includes("Local-AU")) return true;
    return false;
  });
}

function classify(pack: DomainPackId, title: string, text: string) {
  const catalogue = slots(pack);
  const lower = `${title} ${text.slice(0, 2500)}`.toLowerCase();
  const hit =
    catalogue.find(
      (s) =>
        lower.includes(s.slug.replace(/-/g, " ")) || lower.includes(s.topic.toLowerCase()),
    ) ?? null;
  return {
    proposed_slug: hit?.slug ?? null,
    proposed_topic: hit?.topic ?? title.slice(0, 120),
    proposed_intro: text.slice(0, 280),
    proposed_body: text.slice(0, 1200),
    wiki_def_null: hit ? hit.definition == null : false,
    classifier_note: hit
      ? "Heuristic match (ops one-shot). Admin must review — nothing published."
      : "No confident slot (ops one-shot). Admin must review.",
  };
}

async function fetchPage(url: string) {
  if (!hostAllowed(url)) {
    return { status: "skipped" as const, error: "Host not allowed", title: "", text: "", http: null };
  }
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(45_000),
      headers: {
        "user-agent": "EZRP-LibraryHarvest/1.0 (+https://ezrp.io; ops harvest)",
        accept: "text/html,application/xhtml+xml",
      },
    });
    const html = (await res.text()).slice(0, 500_000);
    const { title, text } = stripHtml(html);
    if ([401, 402, 403].includes(res.status) || PAYWALL.test(text) || PAYWALL.test(html.slice(0, 8000))) {
      return { status: "paywall" as const, error: "Paywalled", title, text: "", http: res.status };
    }
    if (!res.ok) {
      return { status: "error" as const, error: `HTTP ${res.status}`, title, text: "", http: res.status };
    }
    if (text.length < 200) {
      return { status: "error" as const, error: "Too thin", title, text, http: res.status };
    }
    return { status: "ok" as const, error: null, title, text, http: res.status };
  } catch (e) {
    return {
      status: "error" as const,
      error: e instanceof Error ? e.message.slice(0, 300) : "fetch failed",
      title: "",
      text: "",
      http: null,
    };
  }
}

const seeds = DEFAULT_HARVEST_SEEDS.filter((s) => s.kind === "url");
const results: {
  pack: DomainPackId;
  seed_label: string;
  seed_value: string;
  facet: string | null;
  url: string;
  url_hash: string;
  page_status: string;
  http_status: number | null;
  error: string | null;
  title: string;
  raw_text: string;
  content_hash: string;
  classified: ReturnType<typeof classify> | null;
}[] = [];

let fetched = 0;
let paywalled = 0;
let errors = 0;
let queued = 0;

for (const seed of seeds) {
  const page = await fetchPage(seed.value);
  const url_hash = sha(seed.value);
  const content_hash = page.text ? sha(page.text) : "";
  if (page.status === "ok") fetched += 1;
  else if (page.status === "paywall") paywalled += 1;
  else errors += 1;

  const classified = page.status === "ok" ? classify(seed.pack, page.title, page.text) : null;
  if (classified) queued += 1;

  results.push({
    pack: seed.pack,
    seed_label: seed.label,
    seed_value: seed.value,
    facet: seed.facet,
    url: seed.value,
    url_hash,
    page_status: page.status,
    http_status: page.http,
    error: page.error,
    title: page.title,
    raw_text: page.text.slice(0, 40_000),
    content_hash,
    classified,
  });
  console.log(
    `[${page.status}] ${seed.pack} · ${seed.label}${classified?.proposed_slug ? ` → ${classified.proposed_slug}` : ""}`,
  );
}

const summary = {
  urlSeeds: seeds.length,
  querySeedsSkipped: DEFAULT_HARVEST_SEEDS.filter((s) => s.kind === "query").length,
  fetched,
  paywalled,
  errors,
  queued,
  at: new Date().toISOString(),
};

writeFileSync(OUT, JSON.stringify({ summary, results }, null, 2));
console.log("\nSummary:", summary);
console.log("Wrote", OUT);
