/**
 * Library web harvest — ops/admin only.
 *
 * Fetches public pages from seeded URLs (and query → URL resolution), caches
 * raw text + citations, runs at most one cheap model pass per page to propose
 * a guide slot, and queues the result for admin accept/reject.
 *
 * Guardrails:
 * - Never auto-fills null wiki definitions in guides.ts
 * - Never invents published content; accept only writes staging rows
 * - Skip paywalls / disallowed hosts
 * - Spend on SITE_METER only (not user credits), with a weekly USD cap
 * - Public vendor/gov/standards pages only — never user project data
 *   (user-data learning is the separate opt-in lessons queue)
 */

import { createHash } from "node:crypto";

import { costUsd, resolveModel, type Usage } from "@/lib/ai-model";
import { logEvent } from "@/lib/activity-log.server";
import { recordSpend, SITE_METER } from "@/lib/allowance.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  DEFAULT_HARVEST_SEEDS,
  hostAllowed,
  type HarvestFacet,
  type HarvestSeedKind,
} from "@/content/harvest-seeds";
import { guideBySlug, guides } from "@/content/guides";
import {
  harvestPacks,
  isDomainPackId,
  packs,
  type HarvestPackId,
} from "@/content/packs";
import { bandOfModule } from "@/content/model";
import { collectContext } from "./harvest";
import type {
  HarvestBudget,
  HarvestItemRow,
  HarvestRunSummary,
  HarvestSeedRow,
  HarvestVersionRow,
} from "./harvest";

export type {
  HarvestBudget,
  HarvestItemRow,
  HarvestRunSummary,
  HarvestSeedRow,
  HarvestVersionRow,
} from "./harvest";

const CACHE_TTL_MS = 7 * 24 * 3600_000;
const MAX_RAW_CHARS = 40_000;
/** Soft ceiling so a run can cover the full seed catalogue; weekly budget is the real gate. */
const MAX_PAGES_PER_RUN = 500;
const MAX_QUERY_RESOLVES_PER_RUN = 40;

function weeklyCapUsd(): number {
  const n = Number(process.env["HARVEST_WEEKLY_BUDGET_USD"] ?? 3);
  return Number.isFinite(n) && n > 0 ? n : 3;
}

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

function stripHtml(html: string): { title: string; text: string } {
  const title =
    html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/\s+/g, " ").trim() ?? "";
  // Prefer the main article; drop page furniture before flattening to text.
  const main =
    html.match(/<main[\s\S]*?<\/main>/i)?.[0] ?? html.match(/<article[\s\S]*?<\/article>/i)?.[0] ?? html;
  const noScript = main
    .replace(/<(script|style|noscript|nav|header|footer|aside|form|svg|button|select)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6]|tr|section|br)>|<br\s*\/?>/gi, ". ");
  const text = noScript
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_RAW_CHARS);
  return { title: title.slice(0, 300), text };
}

/** Section markers kept inside raw_text so the seed view can list followed pages without a schema change. */
export const FOLLOWED_OPEN = "[[followed]]";
export const FOLLOWED_CLOSE = "[[/followed]]";

/** Prefix on classifier_note when a queue item includes model-sourced content. */
export const AI_KNOWLEDGE_FLAG = "[AI knowledge included, date-sensitive]";

const CHILD_MAX = Number(process.env["HARVEST_MAX_CHILDREN"] ?? 8);
const CHILD_WANT = /overview|introduc|concept|process|flow|workflow|lifecycle|setup|configur|manage|create|capabilit|key|plan|billing|invoice|resource|cost|integrat|limit|security|role|get-started|about|business/i;
const CHILD_SKIP = /release|what-?s-?new|troubleshoot|download|pricing|licen[cs]|privacy|terms|cookie|sign-?in|login|\.(pdf|zip|png|jpg|svg)(\?|$)|\/(api|reference|samples?|tutorials?)\//i;

/** Same-site links under the seed's own docs section, best-looking first. */
function childLinks(html: string, base: string): { url: string; label: string }[] {
  let root: URL;
  try {
    root = new URL(base);
  } catch {
    return [];
  }
  const prefix = root.pathname.replace(/\/[^/]*$/, "/");
  const out = new Map<string, { url: string; label: string; score: number }>();
  const re = /<a\b[^>]*?href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  for (const m of html.matchAll(re)) {
    let u: URL;
    try {
      u = new URL(m[1] ?? "", root);
    } catch {
      continue;
    }
    u.hash = "";
    u.search = "";
    if (u.hostname !== root.hostname || !u.pathname.startsWith(prefix)) continue;
    if (u.href === root.href || u.pathname === root.pathname) continue;
    if (CHILD_SKIP.test(u.pathname)) continue;
    const label = (m[2] ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
    if (label.length < 3) continue;
    const hay = `${u.pathname} ${label}`;
    const depth = u.pathname.slice(prefix.length).split("/").filter(Boolean).length;
    const score = (CHILD_WANT.test(hay) ? 10 : 0) - depth;
    const prev = out.get(u.href);
    if (!prev || score > prev.score) out.set(u.href, { url: u.href, label, score });
  }
  return [...out.values()].sort((a, b) => b.score - a.score).slice(0, CHILD_MAX);
}

async function getHtml(url: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "user-agent": "EZRP-LibraryHarvest/1.0 (+https://ezrp.io; ops harvest)",
        accept: "text/html,application/xhtml+xml",
      },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.text()).slice(0, 500_000);
  } catch {
    return null;
  }
}

/**
 * Follow the best child links of a landing page (same docs section, one level,
 * capped). No AI. Returns the combined text plus which pages were followed.
 */
async function crawlSection(
  rootUrl: string,
  rootHtml: string,
  rootText: string,
): Promise<{ text: string; followed: { url: string; title: string }[] }> {
  const links = childLinks(rootHtml, rootUrl);
  const followed: { url: string; title: string }[] = [];
  const parts: string[] = [`## ${rootUrl}\n${rootText}`];
  for (const link of links) {
    if (!hostAllowed(link.url)) continue;
    const html = await getHtml(link.url);
    if (!html) continue;
    const { title, text } = stripHtml(html);
    if (text.length < 300) continue;
    followed.push({ url: link.url, title: title || link.label });
    parts.push(`## ${title || link.label} (${link.url})\n${text.slice(0, 9000)}`);
  }
  const header = followed.length
    ? `${FOLLOWED_OPEN}\n${followed.map((f) => `${f.url} | ${f.title}`).join("\n")}\n${FOLLOWED_CLOSE}\n`
    : "";
  return { text: `${header}${parts.join("\n\n")}`.slice(0, 90_000), followed };
}

const PAYWALL_MARKERS =
  /subscribe to (continue|read)|paywall|sign in to (continue|read)|create an account to (continue|read)|members only|premium content|login to view|unlock (this|full) (article|content)/i;

function looksLikePaywall(status: number, text: string, html: string): boolean {
  if (status === 401 || status === 402 || status === 403) return true;
  if (PAYWALL_MARKERS.test(text) || PAYWALL_MARKERS.test(html.slice(0, 8000))) return true;
  if (text.length < 400 && /sign in|log in|subscribe/i.test(text)) return true;
  return false;
}

export async function harvestBudget(): Promise<HarvestBudget> {
  const capUsd = weeklyCapUsd();
  const since = new Date(Date.now() - 7 * 24 * 3600_000).toISOString();
  const { data, error } = await supabaseAdmin
    .from("usage_events" as never)
    .select("cost")
    .eq("subject", SITE_METER)
    .eq("kind", "harvest")
    .gte("at", since)
    .limit(50000);
  if (error) throw new Error("Couldn't read harvest spend.");
  const spentUsd = ((data ?? []) as { cost: number }[]).reduce((s, r) => s + r.cost / 1000, 0);
  return {
    weeklyUsd: spentUsd,
    spentUsd,
    remainingUsd: Math.max(0, capUsd - spentUsd),
    capUsd,
  };
}

/** Insert any DEFAULT_HARVEST_SEEDS missing from the DB (idempotent upsert). */
async function ensureDefaultSeeds(): Promise<void> {
  const rows = DEFAULT_HARVEST_SEEDS.map((s) => ({
    pack: s.pack,
    kind: s.kind,
    value: s.value,
    label: s.label,
    facet: s.facet,
    enabled: true,
  }));
  // Upsert on (pack, kind, value) so expanding the catalogue lands without wiping admin toggles.
  const { error: insertError } = await supabaseAdmin
    .from("library_harvest_seeds" as never)
    .upsert(rows as never, { onConflict: "pack,kind,value", ignoreDuplicates: true });
  if (insertError && !/duplicate|unique/i.test(insertError.message)) {
    throw new Error(insertError.message);
  }
}

type PageRow = {
  id: string;
  url: string;
  url_hash: string;
  title: string;
  raw_text: string;
  content_hash: string;
  status: "ok" | "paywall" | "error" | "skipped";
  http_status: number | null;
  error: string | null;
  fetched_at: string;
};

type SeedDbRow = Omit<
  HarvestSeedRow,
  "version_count" | "last_fetched_at" | "latest_changed" | "latest_status"
>;

function withEmptyHistory(seed: SeedDbRow): HarvestSeedRow {
  return {
    ...seed,
    version_count: 0,
    last_fetched_at: null,
    latest_changed: false,
    latest_status: null,
  };
}

export async function listSeeds(): Promise<HarvestSeedRow[]> {
  await ensureDefaultSeeds();
  const { data, error } = await supabaseAdmin
    .from("library_harvest_seeds" as never)
    .select("*")
    .order("pack", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  const seeds = (data ?? []) as unknown as SeedDbRow[];
  if (!seeds.length) return [];

  const { data: versionRows, error: versionError } = await supabaseAdmin
    .from("library_harvest_versions" as never)
    .select("seed_id, version, changed, status, fetched_at")
    .in(
      "seed_id",
      seeds.map((s) => s.id),
    )
    .order("fetched_at", { ascending: false })
    .limit(5000);
  if (versionError) throw new Error(versionError.message);

  type VerLite = {
    seed_id: string;
    version: number;
    changed: boolean;
    status: HarvestVersionRow["status"];
    fetched_at: string;
  };
  const bySeed = new Map<string, VerLite[]>();
  for (const row of (versionRows ?? []) as unknown as VerLite[]) {
    const list = bySeed.get(row.seed_id) ?? [];
    list.push(row);
    bySeed.set(row.seed_id, list);
  }

  return seeds.map((seed) => {
    const versions = bySeed.get(seed.id) ?? [];
    const latest = versions[0] ?? null;
    return {
      ...seed,
      version_count: versions.length,
      last_fetched_at: latest?.fetched_at ?? null,
      latest_changed: latest?.changed ?? false,
      latest_status: latest?.status ?? null,
    };
  });
}

/** Harvest snapshots for one seed, newest first — includes raw text for admin viewing. */
export async function listSeedHistory(seedId: string): Promise<{
  seed: HarvestSeedRow | null;
  versions: HarvestVersionRow[];
}> {
  const seeds = await listSeeds();
  const seed = seeds.find((s) => s.id === seedId) ?? null;
  if (!seed) return { seed: null, versions: [] };

  const { data, error } = await supabaseAdmin
    .from("library_harvest_versions" as never)
    .select("*")
    .eq("seed_id", seedId)
    .order("fetched_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return { seed, versions: (data ?? []) as unknown as HarvestVersionRow[] };
}

/**
 * Append a versioned snapshot for this seed+URL. Marks `changed` when the
 * content hash (or status) differs from the previous version.
 */
async function recordVersion(input: {
  seedId: string;
  page: PageRow;
}): Promise<{ version: HarvestVersionRow; changed: boolean; isFirst: boolean }> {
  const { data: prior, error: priorError } = await supabaseAdmin
    .from("library_harvest_versions" as never)
    .select("version, content_hash, status")
    .eq("seed_id", input.seedId)
    .eq("url", input.page.url)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (priorError) throw new Error(priorError.message);

  const prev = prior as { version: number; content_hash: string; status: string } | null;
  const isFirst = !prev;
  const changed =
    isFirst ||
    prev.content_hash !== input.page.content_hash ||
    prev.status !== input.page.status;
  const version = (prev?.version ?? 0) + 1;

  // Unchanged re-fetch within TTL: keep the existing latest version row, refresh fetched_at only.
  if (!changed && prev) {
    const { data: existing, error: existingError } = await supabaseAdmin
      .from("library_harvest_versions" as never)
      .select("*")
      .eq("seed_id", input.seedId)
      .eq("url", input.page.url)
      .eq("version", prev.version)
      .single();
    if (existingError) throw new Error(existingError.message);
    return {
      version: existing as unknown as HarvestVersionRow,
      changed: false,
      isFirst: false,
    };
  }

  const { data, error } = await supabaseAdmin
    .from("library_harvest_versions" as never)
    .insert({
      seed_id: input.seedId,
      page_id: input.page.id,
      version,
      url: input.page.url,
      title: input.page.title,
      raw_text: input.page.raw_text,
      content_hash: input.page.content_hash,
      status: input.page.status,
      http_status: input.page.http_status,
      error: input.page.error,
      changed: !isFirst && changed,
      fetched_at: input.page.fetched_at,
    } as never)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return {
    version: data as unknown as HarvestVersionRow,
    changed: !isFirst && changed,
    isFirst,
  };
}

export async function setSeedEnabled(id: string, enabled: boolean): Promise<void> {
  const { error } = await supabaseAdmin
    .from("library_harvest_seeds" as never)
    .update({ enabled } as never)
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function addSeed(input: {
  pack: HarvestPackId;
  kind: HarvestSeedKind;
  value: string;
  label: string;
  facet: HarvestFacet;
}): Promise<HarvestSeedRow> {
  if (input.kind === "url" && !hostAllowed(input.value)) {
    throw new Error("That URL is not on the allowed publisher list.");
  }
  const { data, error } = await supabaseAdmin
    .from("library_harvest_seeds" as never)
    .insert({
      pack: input.pack,
      kind: input.kind,
      value: input.value.trim(),
      label: input.label.trim(),
      facet: input.facet,
      enabled: true,
    } as never)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return withEmptyHistory(data as unknown as SeedDbRow);
}

async function getCachedPage(url: string): Promise<PageRow | null> {
  const url_hash = sha256(url);
  const { data } = await supabaseAdmin
    .from("library_harvest_pages" as never)
    .select("*")
    .eq("url_hash", url_hash)
    .maybeSingle();
  if (!data) return null;
  const row = data as unknown as PageRow;
  if (Date.now() - new Date(row.fetched_at).getTime() > CACHE_TTL_MS) return null;
  return row;
}

async function upsertPage(row: Omit<PageRow, "id" | "fetched_at"> & { fetched_at?: string }): Promise<PageRow> {
  const { data, error } = await supabaseAdmin
    .from("library_harvest_pages" as never)
    .upsert(
      {
        ...row,
        fetched_at: new Date().toISOString(),
      } as never,
      { onConflict: "url_hash" },
    )
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as unknown as PageRow;
}

function isPublicHttpUrl(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const h = u.hostname.toLowerCase();
    if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return false;
    if (/^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(":")) return false;
    return h.includes(".");
  } catch {
    return false;
  }
}

async function fetchPublicPage(
  url: string,
  opts?: { allowOffList?: boolean; crawl?: boolean },
): Promise<PageRow> {
  const cached = await getCachedPage(url);
  if (cached) return cached;

  const url_hash = sha256(url);
  const allowed = opts?.allowOffList ? isPublicHttpUrl(url) : hostAllowed(url);
  if (!allowed) {
    return upsertPage({
      url,
      url_hash,
      title: "",
      raw_text: "",
      content_hash: "",
      status: "skipped",
      http_status: null,
      error: opts?.allowOffList ? "Not a public web address." : "Host not on the allowed publisher list.",
    });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "user-agent": "EZRP-LibraryHarvest/1.0 (+https://ezrp.io; ops harvest)",
        accept: "text/html,application/xhtml+xml",
      },
    });
    clearTimeout(timer);
    const html = (await res.text()).slice(0, 500_000);
    const { title, text } = stripHtml(html);
    if (looksLikePaywall(res.status, text, html)) {
      return upsertPage({
        url,
        url_hash,
        title,
        raw_text: "",
        content_hash: "",
        status: "paywall",
        http_status: res.status,
        error: "Skipped paywalled or gated page.",
      });
    }
    if (!res.ok) {
      return upsertPage({
        url,
        url_hash,
        title,
        raw_text: "",
        content_hash: "",
        status: "error",
        http_status: res.status,
        error: `HTTP ${res.status}`,
      });
    }
    if (text.length < 200) {
      return upsertPage({
        url,
        url_hash,
        title,
        raw_text: text,
        content_hash: sha256(text),
        status: "error",
        http_status: res.status,
        error: "Page text too thin to classify.",
      });
    }
    let full = text;
    if (opts?.crawl) {
      const crawled = await crawlSection(url, html, text);
      if (crawled.followed.length) full = crawled.text;
    }
    return upsertPage({
      url,
      url_hash,
      title,
      raw_text: full,
      content_hash: sha256(full),
      status: "ok",
      http_status: res.status,
      error: null,
    });
  } catch (err) {
    return upsertPage({
      url,
      url_hash,
      title: "",
      raw_text: "",
      content_hash: "",
      status: "error",
      http_status: null,
      error: err instanceof Error ? err.message.slice(0, 300) : "Fetch failed.",
    });
  }
}

/** Resolve a search query to a few public URLs on allowed hosts (one model pass). */
async function resolveQueryUrls(
  query: string,
  budget: HarvestBudget,
): Promise<{ urls: string[]; spent: number }> {
  if (budget.remainingUsd < 0.02) return { urls: [], spent: 0 };
  const key = process.env["ANTHROPIC_API_KEY"];
  if (!key) return { urls: [], spent: 0 };

  const model = await resolveModel("harvest");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 800,
      messages: [
        {
          role: "user",
          content: `Search for public practice pages about: ${query}

Return only JSON inside <result></result>:
{"urls":["https://…"]}
List at most 3 URLs from the search results that are free to read (no paywall). Prefer standards bodies, regulators and vendor docs.`,
        },
      ],
      tools: [
        {
          type: "web_search_20260318",
          name: "web_search",
          max_uses: 1,
        },
      ],
    }),
  });
  if (!res.ok) {
    console.error("harvest query resolve error", res.status, (await res.text()).slice(0, 300));
    return { urls: [], spent: 0 };
  }
  const data = (await res.json()) as {
    usage?: Usage;
    content?: { type: string; text?: string; content?: { url?: string }[] }[];
  };
  const usage = data.usage ?? null;
  const usd = costUsd(model, usage);
  await recordSpend(SITE_METER, "harvest", usd, { model, usage });
  const seen = new Set<string>();
  for (const b of data.content ?? []) {
    if (b.type === "web_search_tool_result" && Array.isArray(b.content)) {
      for (const r of b.content) if (r.url && hostAllowed(r.url)) seen.add(r.url);
    }
  }
  const text = (data.content ?? []).map((b) => b.text ?? "").join("");
  const json =
    text.match(/<result>([\s\S]*?)<\/result>/)?.[1] ?? text.match(/\{[\s\S]*\}/)?.[0] ?? "";
  try {
    const parsed = JSON.parse(json) as { urls?: string[] };
    for (const u of parsed.urls ?? []) if (hostAllowed(u)) seen.add(u);
  } catch {
    /* ignore */
  }
  return { urls: [...seen].slice(0, 3), spent: usd };
}

type ClassifyResult = {
  slug: string | null;
  topic: string;
  intro: string;
  body: string;
  note: string;
};

function slotCatalogue(pack: HarvestPackId): { slug: string; topic: string; defNull: boolean }[] {
  if (pack === "other") {
    return guides
      .slice(0, 80)
      .map((g) => ({ slug: g.slug, topic: g.topic, defNull: g.definition == null }));
  }
  if (isDomainPackId(pack)) {
    const packModules = new Set(packs.find((p) => p.id === pack)?.modules ?? []);
    const packStreams = new Set(packs.find((p) => p.id === pack)?.streams ?? []);
    return guides
      .filter((g) => {
        if (packModules.size && g.module && packModules.has(g.module)) return true;
        if (g.streams.some((s) => packStreams.has(s))) return true;
        if (pack === "hcm" && g.categories.includes("Local-AU")) return true;
        return false;
      })
      .slice(0, 80)
      .map((g) => ({ slug: g.slug, topic: g.topic, defNull: g.definition == null }));
  }
  const band = harvestPacks.find((p) => p.id === pack)?.band;
  return guides
    .filter((g) => (g.module ? bandOfModule(g.module) === band : false))
    .slice(0, 80)
    .map((g) => ({ slug: g.slug, topic: g.topic, defNull: g.definition == null }));
}

/**
 * Pick the pack a page belongs to from its topic: score each pack by how many of
 * its guide topics (and its label) show up in the text. No extra AI call.
 * Falls back to "other" when nothing matches.
 */
export function inferPack(text: string): HarvestPackId {
  const hay = ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
  let best: HarvestPackId = "other";
  let bestScore = 0;
  for (const pack of harvestPacks) {
    if (pack.id === "other") continue;
    let score = 0;
    for (const g of slotCatalogue(pack.id)) {
      const t = ` ${g.topic.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
      if (t.trim().length >= 3 && hay.includes(t)) score += t.trim().length;
    }
    const label = ` ${pack.label.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
    if (label.trim().length >= 3 && hay.includes(label)) score += label.trim().length;
    if (score > bestScore) {
      bestScore = score;
      best = pack.id;
    }
  }
  return best;
}

async function classifyPage(
  pack: HarvestPackId,
  page: PageRow,
  budget: HarvestBudget,
): Promise<{ result: ClassifyResult; spent: number } | null> {
  if (page.status !== "ok" || !page.raw_text) return null;
  if (budget.remainingUsd < 0.01) return null;
  const key = process.env["ANTHROPIC_API_KEY"];
  if (!key) {
    // No key: heuristic slot match only — still queues for admin, no invention.
    const slots = slotCatalogue(pack);
    const lower = `${page.title} ${page.raw_text.slice(0, 2000)}`.toLowerCase();
    const hit =
      slots.find((s) => lower.includes(s.slug.replace(/-/g, " ")) || lower.includes(s.topic.toLowerCase())) ??
      null;
    return {
      result: {
        slug: hit?.slug ?? null,
        topic: hit?.topic ?? page.title.slice(0, 120),
        intro: page.raw_text.slice(0, 280),
        body: page.raw_text.slice(0, 1200),
        note: hit
          ? "Heuristic match only (no model key). Admin must review — nothing published."
          : "No model key; no confident slot. Admin must review.",
      },
      spent: 0,
    };
  }

  const slots = slotCatalogue(pack);
  const model = await resolveModel("harvest");
  const condensed = collectContext(page.raw_text, 120).join("\n").slice(0, 14000);
  const prompt = `You classify one public web page into an existing EZRP guide slot for the ${pack} pack.

Rules:
- Pick at most one slug from the catalogue below, or null if none fit.
- Never invent a new slug.
- Never invent facts that are not in the page text.
- Extract a short Australian-English intro (1–2 sentences).
- "body": condense the page text into short bullet lines (use "- "), grounded only in the page: capabilities, process steps, roles, key settings, integrations and limits. Skip navigation, legal and marketing text.
- "ai": only if the page text is thin or silent on something a practitioner would expect, add up to 6 short bullet lines of well-established general knowledge about this topic, one per line starting "- ". Leave "ai" empty if you are not confident. Never put page facts here and never invent figures, prices or version numbers.
- If the page is marketing fluff with no practice content, set slug null and say so in note.

Catalogue (slug | topic | wikiDefNull):
${slots.map((s) => `${s.slug} | ${s.topic} | ${s.defNull}`).join("\n")}

Page title: ${page.title}
Page URL: ${page.url}
Page text:
${condensed}

Answer only JSON in <result></result>:
{"slug":"…"|null,"topic":"…","intro":"…","body":"…","ai":"…","note":"…"}`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 1800,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!res.ok) {
    console.error("harvest classify error", res.status, (await res.text()).slice(0, 300));
    return null;
  }
  const data = (await res.json()) as {
    usage?: Usage;
    content?: { type: string; text?: string }[];
  };
  const usage = data.usage ?? null;
  const usd = costUsd(model, usage);
  await recordSpend(SITE_METER, "harvest", usd, { model, usage });
  const text = (data.content ?? []).map((b) => b.text ?? "").join("");
  const json =
    text.match(/<result>([\s\S]*?)<\/result>/)?.[1] ?? text.match(/\{[\s\S]*\}/)?.[0] ?? "";
  let parsed: {
    slug?: string | null;
    topic?: string;
    intro?: string;
    body?: string;
    ai?: string;
    note?: string;
  } = {};
  try {
    parsed = JSON.parse(json) as typeof parsed;
  } catch {
    return {
      result: {
        slug: null,
        topic: page.title.slice(0, 120),
        intro: "",
        body: collectContext(page.raw_text, 8).join("\n").slice(0, 800),
        note: "Classifier returned unreadable JSON.",
      },
      spent: usd,
    };
  }
  const slug =
    typeof parsed.slug === "string" && guideBySlug.has(parsed.slug) ? parsed.slug : null;
  const guide = slug ? guideBySlug.get(slug) : undefined;
  const ai = (parsed.ai ?? "").trim().slice(0, 1500);
  const body = (parsed.body ?? "").slice(0, 4500);
  return {
    result: {
      slug,
      topic: (parsed.topic || guide?.topic || page.title).slice(0, 200),
      intro: (parsed.intro ?? "").slice(0, 600),
      body: ai
        ? `${body}\n\nFrom AI knowledge (not on the cited pages; date-sensitive, verify before publishing):\n${ai}`
        : body,
      note: `${ai ? `${AI_KNOWLEDGE_FLAG} ` : ""}${parsed.note ?? ""}`.slice(0, 420),
    },
    spent: usd,
  };
}

async function queueItem(input: {
  pack: HarvestPackId;
  seedId: string | null;
  page: PageRow;
  classified: ClassifyResult;
  /** When true, refresh an existing queue row for this page (content update). */
  forceUpdate?: boolean;
}): Promise<"queued" | "updated" | "deduped"> {
  const guide = input.classified.slug ? guideBySlug.get(input.classified.slug) : undefined;
  const wiki_def_null = guide ? guide.definition == null : false;
  const row = {
    pack: input.pack,
    seed_id: input.seedId,
    page_id: input.page.id,
    proposed_slug: input.classified.slug,
    proposed_topic: input.classified.topic,
    proposed_intro: input.classified.intro,
    proposed_body: input.classified.body,
    citation_url: input.page.url,
    citation_title: input.page.title || input.classified.topic,
    source: "web",
    status: "pending",
    wiki_def_null,
    classifier_note: input.classified.note,
    model_passes: 1,
    classified_at: new Date().toISOString(),
    reject_reason: null,
    reviewed_at: null,
  };

  const { data: existing } = await supabaseAdmin
    .from("library_harvest_items" as never)
    .select("id")
    .eq("page_id", input.page.id)
    .limit(1)
    .maybeSingle();

  if (existing) {
    if (!input.forceUpdate) return "deduped";
    const { error } = await supabaseAdmin
      .from("library_harvest_items" as never)
      .update(row as never)
      .eq("id", (existing as { id: string }).id);
    if (error) throw new Error(error.message);
    return "updated";
  }

  const { error } = await supabaseAdmin.from("library_harvest_items" as never).insert(row as never);
  if (error) {
    if (/duplicate|unique/i.test(error.message)) return "deduped";
    throw new Error(error.message);
  }
  return "queued";
}

export async function runHarvest(opts?: {
  pack?: HarvestPackId;
  limit?: number;
  /** Client-chosen id so the page can poll this run's progress. */
  runId?: string;
}): Promise<HarvestRunSummary> {
  const run = opts?.runId ?? "";
  const budget = await harvestBudget();
  const summary: HarvestRunSummary = {
    fetched: 0,
    cached: 0,
    paywalled: 0,
    errors: 0,
    classified: 0,
    queued: 0,
    updated: 0,
    skippedBudget: false,
    skipped: [],
    budget,
  };
  if (budget.remainingUsd <= 0) {
    summary.skippedBudget = true;
    summary.skipped.push("Weekly harvest budget is spent.");
    return summary;
  }

  const seeds = (await listSeeds()).filter((s) => s.enabled);
  const scoped = opts?.pack ? seeds.filter((s) => s.pack === opts.pack) : seeds;
  const limit = Math.min(opts?.limit ?? MAX_PAGES_PER_RUN, MAX_PAGES_PER_RUN);
  await logEvent("harvest", `Harvest started: ${scoped.length} seeds${opts?.pack ? ` (${opts.pack})` : ""}`, {
    run,
    step: "start",
    seeds: scoped.length,
    spent: budget.spentUsd,
    cap: budget.capUsd,
  });

  const work: { pack: HarvestPackId; seedId: string; url: string; crawl?: boolean }[] = [];
  let queryResolves = 0;

  for (const seed of scoped) {
    if (work.length >= limit) break;
    if (seed.kind === "url") {
      work.push({ pack: seed.pack, seedId: seed.id, url: seed.value, crawl: true });
      continue;
    }
    if (queryResolves >= MAX_QUERY_RESOLVES_PER_RUN) {
      summary.skipped.push(`Query seed skipped (cap): ${seed.label}`);
      continue;
    }
    const liveBudget = await harvestBudget();
    if (liveBudget.remainingUsd < 0.05) {
      summary.skippedBudget = true;
      break;
    }
    queryResolves += 1;
    await logEvent("harvest", `Searching: ${seed.label}`, { run, step: "resolve", label: seed.label });
    const { urls } = await resolveQueryUrls(seed.value, liveBudget);
    for (const url of urls) {
      if (work.length >= limit) break;
      work.push({ pack: seed.pack, seedId: seed.id, url });
    }
    if (!urls.length) summary.skipped.push(`No allowed URLs for query: ${seed.label}`);
  }

  await logEvent("harvest", `Fetching ${work.length} pages`, { run, step: "plan", total: work.length });
  let done = 0;
  const pageLog = async (job: { url: string }, outcome: string) => {
    done += 1;
    const b = await harvestBudget();
    await logEvent("harvest", `${outcome}: ${job.url}`, {
      run,
      step: "page",
      done,
      total: work.length,
      url: job.url,
      outcome,
      spent: b.spentUsd,
      cap: b.capUsd,
    });
  };
  for (const job of work) {
    const liveBudget = await harvestBudget();
    summary.budget = liveBudget;
    if (liveBudget.remainingUsd <= 0) {
      summary.skippedBudget = true;
      break;
    }

    const before = await getCachedPage(job.url);
    const page = await fetchPublicPage(job.url, job.crawl ? { crawl: true } : {});
    if (before && before.status === page.status && before.content_hash === page.content_hash) {
      summary.cached += 1;
    } else {
      summary.fetched += 1;
    }

    const recorded = await recordVersion({ seedId: job.seedId, page });

    if (page.status === "paywall") {
      summary.paywalled += 1;
      await pageLog(job, "paywalled");
      continue;
    }
    if (page.status !== "ok") {
      summary.errors += 1;
      await pageLog(job, `error (${page.error ?? page.status})`);
      continue;
    }

    // Classify on first harvest or when content changed; skip unchanged re-fetches.
    const { count } = await supabaseAdmin
      .from("library_harvest_items" as never)
      .select("id", { count: "exact", head: true })
      .eq("page_id", page.id);
    const alreadyQueued = (count ?? 0) > 0;
    if (alreadyQueued && !recorded.changed && !recorded.isFirst) {
      summary.skipped.push(`Unchanged: ${page.url}`);
      await pageLog(job, "unchanged");
      continue;
    }
    if (alreadyQueued && !recorded.changed) {
      summary.skipped.push(`Already classified: ${page.url}`);
      await pageLog(job, "already classified");
      continue;
    }

    const classified = await classifyPage(job.pack, page, liveBudget);
    if (!classified) {
      summary.skipped.push(`Classify skipped: ${page.url}`);
      await pageLog(job, "classify skipped");
      continue;
    }
    summary.classified += 1;
    const outcome = await queueItem({
      pack: job.pack,
      seedId: job.seedId,
      page,
      classified: classified.result,
      forceUpdate: alreadyQueued && recorded.changed,
    });
    if (outcome === "queued") summary.queued += 1;
    if (outcome === "updated") summary.updated += 1;
    await pageLog(job, outcome === "deduped" ? "already queued" : `${outcome} for review`);
  }

  summary.budget = await harvestBudget();
  await logEvent(
    "harvest",
    `Harvest finished: ${summary.queued} queued, ${summary.paywalled} paywalled, ${summary.errors} errors`,
    { run, step: "done", ...summary, skipped: undefined, budget: undefined, spent: summary.budget.spentUsd, cap: summary.budget.capUsd },
  );
  if (summary.queued > 0) {
    const { notifyAdmins } = await import("@/lib/notifications.server");
    const n = summary.queued;
    void notifyAdmins(
      "harvest_pending",
      n === 1
        ? "1 harvest item is waiting for review"
        : `${n} harvest items are waiting for review`,
      {
        body: "Open the harvest queue to accept or reject into staging.",
        href: "/admin/harvest",
        meta: { queued: n, pack: opts?.pack ?? null },
      },
    );
  }
  return summary;
}

export async function listQueue(status: HarvestItemRow["status"]): Promise<{
  rows: HarvestItemRow[];
  counts: Record<HarvestItemRow["status"], number>;
}> {
  const [{ data, error }, counts] = await Promise.all([
    supabaseAdmin
      .from("library_harvest_items" as never)
      .select("*, library_harvest_pages(title, status)")
      .eq("status", status)
      .order("updated_at", { ascending: false })
      .limit(300),
    Promise.all(
      (["pending", "accepted", "rejected"] as const).map(async (st) => {
        const { count } = await supabaseAdmin
          .from("library_harvest_items" as never)
          .select("id", { count: "exact", head: true })
          .eq("status", st);
        return [st, count ?? 0] as const;
      }),
    ),
  ]);
  if (error) throw new Error(error.message);
  const rows = ((data ?? []) as unknown as (HarvestItemRow & {
    library_harvest_pages?: { title: string; status: string } | null;
  })[]).map((r) => ({
    ...r,
    page_title: r.library_harvest_pages?.title,
    page_status: r.library_harvest_pages?.status,
    library_harvest_pages: undefined,
  }));
  return {
    rows: rows as HarvestItemRow[],
    counts: Object.fromEntries(counts) as Record<HarvestItemRow["status"], number>,
  };
}

/**
 * Accept or reject a staged harvest item.
 * Accept writes source:web + citation into the staging row only — never
 * mutates guides.ts or fills a null wiki definition.
 */
export async function reviewItem(input: {
  id: string;
  action: "accept" | "reject" | "reopen";
  reason?: string;
}): Promise<HarvestItemRow> {
  const patch: {
    reviewed_at: string | null;
    status?: string;
    source?: string;
    reject_reason?: string | null;
    wiki_def_null?: boolean;
    classifier_note?: string;
  } = {
    reviewed_at: new Date().toISOString(),
  };
  if (input.action === "accept") {
    patch.status = "accepted";
    patch.source = "web";
    patch.reject_reason = null;
    // Explicit guard: accepted staging must not pretend to fill wiki nulls.
    const { data: current } = await supabaseAdmin
      .from("library_harvest_items" as never)
      .select("proposed_slug, wiki_def_null, classifier_note")
      .eq("id", input.id)
      .maybeSingle();
    const cur = current as {
      proposed_slug: string | null;
      wiki_def_null: boolean;
      classifier_note: string;
    } | null;
    if (cur?.proposed_slug) {
      const g = guideBySlug.get(cur.proposed_slug);
      if (g?.definition == null || cur.wiki_def_null) {
        patch.wiki_def_null = true;
        const guard =
          "Accepted to staging only. Null wiki definition left untouched — do not invent.";
        const prior = (cur.classifier_note ?? "").trim();
        patch.classifier_note = prior.includes(guard)
          ? prior
          : [prior, guard].filter(Boolean).join(" ");
      }
    }
  } else if (input.action === "reject") {
    patch.status = "rejected";
    patch.reject_reason = (input.reason ?? "Rejected").slice(0, 400);
  } else {
    patch.status = "pending";
    patch.reject_reason = null;
    patch.reviewed_at = null;
  }

  const { data, error } = await supabaseAdmin
    .from("library_harvest_items" as never)
    .update(patch as never)
    .eq("id", input.id)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as unknown as HarvestItemRow;
}


/* ---------- Ad-hoc web search (admin types a query, picks results, adds to queue) ---------- */

export type HarvestSearchResult = {
  url: string;
  title: string;
  summary: string;
  host: string;
  /** True when the host is on the curated publisher list. */
  onList: boolean;
};

/** One model pass with web search. Returns results only; nothing is stored or queued. */
export async function searchWeb(
  query: string,
  /** Library chat: spend is billed to the visitor's allowance meter, not the harvest budget. */
  user?: { key: string | undefined; meter: string | null },
): Promise<{
  results: HarvestSearchResult[];
  budget: HarvestBudget;
}> {
  const budget = await harvestBudget();
  if (!user && budget.remainingUsd < 0.03) {
    throw new Error("Weekly harvest budget is spent. Raise HARVEST_WEEKLY_BUDGET_USD to search.");
  }
  const key = user ? user.key : process.env["ANTHROPIC_API_KEY"];
  if (!key) throw new Error("AI search isn't configured.");

  const model = await resolveModel("harvest");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 1500,
      messages: [
        {
          role: "user",
          content: `Search the public web for: ${query}

Context: this feeds a library of ERP implementation practice (finance, payroll, supply chain, Australian compliance). Prefer standards bodies, regulators, vendor documentation and reputable practitioner write-ups that are free to read.

Return only JSON inside <result></result>:
{"results":[{"url":"https://…","title":"…","summary":"one sentence on what the page covers, grounded in the search result"}]}
At most 8 results. Only URLs that appeared in the search results. Do not invent anything.`,
        },
      ],
      tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 2 }],
    }),
  });
  if (!res.ok) {
    console.error("harvest search error", res.status, (await res.text()).slice(0, 300));
    throw new Error("Search failed. Try again in a moment.");
  }
  const data = (await res.json()) as {
    usage?: Usage;
    content?: {
      type: string;
      text?: string;
      content?: { url?: string; title?: string }[];
    }[];
  };
  const usd = costUsd(model, data.usage ?? null);
  if (user) await recordSpend(user.meter, "chat", usd, { model, usage: data.usage ?? null });
  else await recordSpend(SITE_METER, "harvest", usd, { model, usage: data.usage ?? null });

  // URLs that really came back from the search tool (guards against invented links).
  const real = new Map<string, string>();
  for (const b of data.content ?? []) {
    if (b.type === "web_search_tool_result" && Array.isArray(b.content)) {
      for (const r of b.content) if (r.url) real.set(r.url, r.title ?? "");
    }
  }
  const text = (data.content ?? []).map((b) => b.text ?? "").join("");
  const json =
    text.match(/<result>([\s\S]*?)<\/result>/)?.[1] ?? text.match(/\{[\s\S]*\}/)?.[0] ?? "";
  const out: HarvestSearchResult[] = [];
  const seen = new Set<string>();
  const push = (url: string, title: string, summary: string) => {
    if (seen.has(url) || !isPublicHttpUrl(url)) return;
    seen.add(url);
    out.push({
      url,
      title: (title || url).slice(0, 200),
      summary: summary.slice(0, 400),
      host: new URL(url).hostname.replace(/^www\./, ""),
      onList: hostAllowed(url),
    });
  };
  try {
    const parsed = JSON.parse(json) as {
      results?: { url?: string; title?: string; summary?: string }[];
    };
    for (const r of parsed.results ?? []) {
      if (r.url && (real.size === 0 || real.has(r.url))) {
        push(r.url, r.title || real.get(r.url) || "", r.summary ?? "");
      }
    }
  } catch {
    /* fall back to raw tool results */
  }
  if (!out.length) for (const [u, t] of real) push(u, t, "");
  return { results: out.slice(0, 8), budget: await harvestBudget() };
}

/** Fetch picked search results, classify them, and put them in the review queue. Nothing is published. */
export async function addWebResults(input: {
  /** "auto" picks a pack per page from its topic. */
  pack: HarvestPackId | "auto";
  /** The search words, used with the page title when picking a pack. */
  query?: string;
  urls: string[];
}): Promise<{ queued: number; deduped: number; paywalled: number; failed: string[]; budget: HarvestBudget }> {
  const out = { queued: 0, deduped: 0, paywalled: 0, failed: [] as string[] };
  for (const url of [...new Set(input.urls)].slice(0, 8)) {
    const budget = await harvestBudget();
    if (budget.remainingUsd <= 0) {
      out.failed.push(`${url} (weekly budget spent)`);
      continue;
    }
    const page = await fetchPublicPage(url, { allowOffList: true });
    if (page.status === "paywall") {
      out.paywalled += 1;
      continue;
    }
    if (page.status !== "ok") {
      out.failed.push(`${url} (${page.error ?? page.status})`);
      continue;
    }
    const pack = input.pack === "auto" ? inferPack(`${input.query ?? ""} ${page.title}`) : input.pack;
    const classified = await classifyPage(pack, page, budget);
    if (!classified) {
      out.failed.push(`${url} (couldn't classify)`);
      continue;
    }
    const r = await queueItem({ pack, seedId: null, page, classified: classified.result });
    if (r === "queued") out.queued += 1;
    else out.deduped += 1;
  }
  await logEvent(
    "harvest",
    `Web search adds: ${out.queued} queued, ${out.deduped} duplicate, ${out.paywalled} paywalled, ${out.failed.length} failed`,
    { step: "web_add", queued: out.queued },
  );
  if (out.queued > 0) {
    const { notifyAdmins } = await import("@/lib/notifications.server");
    const n = out.queued;
    void notifyAdmins(
      "harvest_pending",
      n === 1 ? "1 harvest item is waiting for review" : `${n} harvest items are waiting for review`,
      {
        body: "Added from a web search. Open the harvest queue to accept or reject.",
        href: "/admin/harvest",
        meta: { queued: n, pack: input.pack === "auto" ? null : input.pack },
      },
    );
  }
  return { ...out, budget: await harvestBudget() };
}
