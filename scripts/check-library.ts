/**
 * Fails if the library is broken in a way a reader would notice.
 *
 *   bun scripts/check-library.ts             every guide
 *   bun scripts/check-library.ts ap aba      only these slugs
 *
 * Structure: every guide has an article and the reverse; sub-modules and value
 * streams all have a guide behind them; artefacts and data flows point at
 * guides that exist. Articles: links go to real guides, citations match the
 * sources block, sources are complete, and no line dropped a field.
 */
import { readdirSync, readFileSync } from "node:fs";

import {
  mapChecksOf,
  metricsOf,
  parseArticle,
  scopeFits,
  scopeLinesOf,
  sourcesOf,
} from "../src/content/article";
import { artefactsBySubModule } from "../src/content/build";
import { flows } from "../src/content/flows";
import { guides } from "../src/content/guides";
import { dataFlows } from "../src/content/integrations";
import { streams, subModules, subStreamsOf } from "../src/content/model";

const dir = new URL("../src/content/articles/", import.meta.url).pathname;
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const files = readdirSync(dir).filter((f) => f.endsWith(".md"));
const slugs = new Set(guides.map((g) => g.slug));
// A guide being written may link to another that has a file but no taxonomy entry yet.
const known = new Set([...slugs, ...files.map((f) => f.replace(/\.md$/, ""))]);

const errors: string[] = [];
const warnings: string[] = [];

const FIELDS: Record<string, [number, number]> = {
  steps: [1, 2],
  qa: [3, 3],
  metrics: [2, 2],
  checks: [2, 2],
  scope: [3, 3],
  sources: [4, 4],
};

let sourced = 0;
for (const file of files) {
  const slug = file.replace(/\.md$/, "");
  if (only.length && !only.includes(slug)) continue;
  const src = readFileSync(dir + file, "utf8");
  const article = parseArticle(src, slug);
  const at = (msg: string) => errors.push(`${slug}: ${msg}`);

  if (article.slug !== slug) at(`frontmatter slug is "${article.slug}"`);
  if (!article.intro) at("no intro");
  if (!article.blocks.length) at("no body");
  if (article.checked && !/^\d{4}-\d{2}-\d{2}$/.test(article.checked)) at("checked is not a date");

  // Every fenced line has the fields its block needs.
  let lang = "";
  src.split("\n").forEach((line, i) => {
    const fence = /^```(\w*)\s*$/.exec(line.trim());
    if (fence) {
      lang = lang ? "" : (fence[1] ?? "");
      if (lang && !FIELDS[lang]) at(`line ${i + 1}: unknown block "${lang}"`);
      return;
    }
    const want = FIELDS[lang];
    if (!want || !line.trim() || /^\s+-\s+/.test(line)) return;
    const parts = line.split("::").map((p) => p.trim());
    if (parts.length < want[0] || parts.length > want[1] || parts.some((p) => !p))
      at(`line ${i + 1}: ${lang} line has ${parts.length} fields, wants ${want.join(" to ")}`);
    if (lang === "scope" && !scopeFits.includes(parts[1] as never))
      at(`line ${i + 1}: scope fit "${parts[1]}" is not one of ${scopeFits.join(", ")}`);
  });
  if (lang) at("a fenced block is never closed");

  // Links and citations.
  for (const m of src.matchAll(/\]\((\/guides\/[^)\s]*)\)/g)) {
    const target = m[1]!.replace("/guides/", "");
    if (!known.has(target)) at(`links to /guides/${target}, which does not exist`);
    if (target === slug) at("links to itself");
  }
  const sources = sourcesOf(article);
  const cited = new Set([...src.matchAll(/\[\^(\d+)\]/g)].map((m) => Number(m[1])));
  for (const n of cited)
    if (n < 1 || n > sources.length) at(`cites [^${n}] but has ${sources.length} sources`);
  sources.forEach((s, i) => {
    if (!cited.has(i + 1))
      warnings.push(`${slug}: source ${i + 1} (${s.publisher}) is never cited`);
  });
  if (new Set(sources.map((s) => s.url)).size !== sources.length)
    at("the same source is listed twice");
  if (sources.length) {
    sourced += 1;
    if (!article.checked) at("has sources but no checked date");
  } else warnings.push(`${slug}: no sources`);
  if (sources.length && !metricsOf(article).length) warnings.push(`${slug}: no metrics`);
  const lines = scopeLinesOf(article).length;
  if (lines && !mapChecksOf(article).length)
    warnings.push(`${slug}: scope lines but no map checks`);
}

if (!only.length) {
  const articles = new Set(files.map((f) => f.replace(/\.md$/, "")));
  guides.forEach((g) => !articles.has(g.slug) && errors.push(`${g.slug}: guide has no article`));
  articles.forEach((s) => !slugs.has(s) && errors.push(`${s}: article has no guide entry`));
  guides.forEach(
    (g) => g.parent && !slugs.has(g.parent) && errors.push(`${g.slug}: parent ${g.parent} missing`),
  );
  guides.forEach((g) => !g.definition && warnings.push(`${g.slug}: no definition`));

  const covered = new Set(guides.map((g) => g.subModule));
  subModules.forEach((s) => !covered.has(s.slug) && errors.push(`sub-module ${s.slug}: no guide`));
  const tagged = new Set(guides.flatMap((g) => g.streams));
  streams.forEach((s) => {
    if (tagged.has(s.slug) || subStreamsOf(s.slug).some((k) => tagged.has(k.slug))) return;
    errors.push(`stream ${s.slug}: no guide`);
  });
  const streamSlugs = new Set(streams.map((s) => s.slug));
  tagged.forEach(
    (s) => !streamSlugs.has(s) && errors.push(`guides tagged with unknown stream ${s}`),
  );
  Object.entries(artefactsBySubModule).forEach(([sub, list]) =>
    list.forEach(
      (a) =>
        a.topic &&
        !slugs.has(a.topic) &&
        errors.push(`artefact "${a.name}" (${sub}): no guide ${a.topic}`),
    ),
  );
  dataFlows.forEach((f) => {
    if (!slugs.has(f.topic)) errors.push(`data flow "${f.payload}": no guide ${f.topic}`);
    if (!f.external && !slugs.has(f.counterpart))
      errors.push(`data flow "${f.payload}": no guide ${f.counterpart}`);
  });
  flows.forEach((flow) =>
    flow.lanes.forEach((lane) =>
      [lane.slug, ...lane.steps.map((s) => s.slug)].forEach(
        (s) => s && !slugs.has(s) && errors.push(`flow ${flow.slug}: no guide ${s}`),
      ),
    ),
  );
}

if (process.argv.includes("--warn")) warnings.forEach((w) => console.warn(`note  ${w}`));
errors.forEach((e) => console.error(`error ${e}`));
console.log(
  `${only.length || files.length} articles checked, ${sourced} with sources, ${warnings.length} notes, ${errors.length} errors`,
);
process.exit(errors.length ? 1 : 0);
