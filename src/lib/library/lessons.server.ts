/**
 * Server half of the Library that learns: filters 2 to 4 run here, on the
 * de-identified text only, before anything is stored.
 *
 * - De-identify (again): the browser already replaced every identifying term;
 *   the server checks the same terms and patterns, and refuses what still matches.
 * - Published source: one web search per batch, limited to recognised bodies.
 *   A lesson keeps only links the search actually returned, so a source can't
 *   be made up. No link, no entry.
 * - New: compared with the guide it would join and with lessons already held.
 *   A repeat counts as another sighting rather than a second entry.
 *
 * The table is `public.library_lessons` (created 2026-12-08; read policy lets
 * anyone see accepted lessons only, and only the service role writes).
 */

import { costUsd, resolveModel } from "@/lib/ai-model";
import { recordSpend, SITE_METER } from "@/lib/allowance.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { leftovers, nearestPassage, overlap, type LessonKind, type Outcome } from "./lessons";
import { resultJson, returnedOnly, searchPublished, SearchFailed } from "./published.server";

/** Default owner emails when LIBRARY_REVIEWERS (and EZRP_ADMINS) are unset. Case-insensitive. */
export const DEFAULT_OWNER_EMAILS =
  "trevin@nimaladasa.org,yasin.nimaladasa@gmail.com";

/** Who may review: a comma-separated list in the LIBRARY_REVIEWERS secret, or the default owners. */
export function isReviewerEmail(email: unknown): boolean {
  if (typeof email !== "string" || !email) return false;
  const list = (process.env["LIBRARY_REVIEWERS"] || DEFAULT_OWNER_EMAILS)
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

export type Incoming = {
  title: string;
  body: string;
  kind: LessonKind;
  target: string;
  stream: string;
  au: boolean;
  basis: string;
};

type Source = { title: string; url: string };
type Verdict = { index: number; established: boolean; sources: string[]; note: string };

/** Asks a web search, limited to recognised bodies, whether each lesson is established practice. */
async function verify(
  key: string,
  lessons: Incoming[],
): Promise<Map<number, { ok: boolean; sources: Source[]; note: string }>> {
  const list = lessons
    .map((l, i) => `${i}. ${l.title}\n${l.body}\nSuggested source: ${l.basis || "none"}`)
    .join("\n\n");
  const prompt = `You check lessons before they go into a public library of ERP and finance-transformation practice. For each lesson below, search the recognised publishers you can reach and decide whether established, published practice supports it.

A lesson is established when a recognised body's own publication says the same thing or plainly implies it. It is not established when the only support is a blog, a forum, a consultancy's marketing, or your own general knowledge. A platitude is not established practice, it is simply not useful: mark it false with the note "Platitude".

${list}

Search as few times as you need (related lessons can share a search). Then answer with only this JSON, inside <result></result> tags, one entry per lesson:
{"verdicts":[{"index":0,"established":true,"sources":["https://…"],"note":"one short line on what the source says"}]}
List in sources only URLs that came back from your searches.`;

  const lessonsModel = await resolveModel("lessons");
  const { text: final, seen } = await searchPublished({
    key,
    model: lessonsModel,
    prompt,
    maxUses: Math.min(3, lessons.length + 1),
    onUsage: (usage) =>
      recordSpend(SITE_METER, "lessons", costUsd(lessonsModel, usage), {
        model: lessonsModel,
        usage,
      }),
  }).catch((err: unknown) => {
    if (!(err instanceof SearchFailed)) throw err;
    console.error("lessons verify error", err.status, err.detail);
    throw new Error(
      "We couldn't check these against published sources just now. Try again in a minute.",
    );
  });

  const json = resultJson(final);
  let verdicts: Verdict[] = [];
  try {
    verdicts = (JSON.parse(json) as { verdicts?: Verdict[] }).verdicts ?? [];
  } catch {
    console.error("lessons verify: unreadable verdicts", final.slice(0, 300));
  }
  const out = new Map<number, { ok: boolean; sources: Source[]; note: string }>();
  for (const v of verdicts) {
    if (typeof v?.index !== "number") continue;
    // Only links the search really returned, from a recognised publisher.
    const sources = returnedOnly(v.sources, seen, 4);
    out.set(v.index, {
      ok: !!v.established && sources.length > 0,
      sources,
      note: (v.note ?? "").slice(0, 300),
    });
  }
  return out;
}

const articleFiles = import.meta.glob("../../content/articles/*.md", {
  query: "?raw",
  import: "default",
}) as Record<string, () => Promise<string>>;

async function articleText(slug: string): Promise<string> {
  const load = articleFiles[`../../content/articles/${slug}.md`];
  return load ? await load() : "";
}

/** Runs filters 2 to 4 and stores what passes as pending. */
export async function receive(
  lessons: Incoming[],
  terms: string[],
): Promise<{ title: string; outcome: Outcome }[]> {
  const key = process.env["ANTHROPIC_API_KEY"];
  if (!key)
    throw new Error(
      "Sharing isn't switched on yet: the AI key is missing from the site's settings.",
    );

  const results: { title: string; outcome: Outcome }[] = lessons.map((l) => ({
    title: l.title,
    outcome: "queued",
  }));

  // 2. De-identified: nothing the project would recognise as its own.
  const clean: number[] = [];
  lessons.forEach((l, i) => {
    if (leftovers(`${l.title}\n${l.body}`, terms).length) results[i]!.outcome = "not de-identified";
    else clean.push(i);
  });

  // 4 (first half). Already in the guide it would join: drop before paying for a search.
  const nearest = new Map<number, { passage: string; score: number }>();
  for (const i of clean) {
    const l = lessons[i]!;
    if (!l.target) continue;
    const doc = await articleText(l.target);
    if (!doc) continue;
    const n = nearestPassage(`${l.title} ${l.body}`, doc);
    nearest.set(i, n);
    if (n.score >= 0.75) results[i]!.outcome = "already in the Library";
  }

  // Already held (pending or accepted): another sighting, not a second entry.
  const { data: held } = await supabaseAdmin
    .from("library_lessons")
    .select("id, title, body, sightings, status")
    .in("status", ["pending", "accepted"])
    .order("updated_at", { ascending: false })
    .limit(1000);
  const fresh: number[] = [];
  for (const i of clean) {
    if (results[i]!.outcome !== "queued") continue;
    const l = lessons[i]!;
    const twin = (held ?? []).find(
      (h) =>
        overlap(l.title, h.title) >= 0.7 &&
        overlap(`${l.title} ${l.body}`, `${h.title} ${h.body}`) >= 0.5,
    );
    if (twin) {
      await supabaseAdmin
        .from("library_lessons")
        .update({ sightings: (twin.sightings ?? 1) + 1 })
        .eq("id", twin.id);
      results[i]!.outcome = "seen again";
    } else fresh.push(i);
  }
  if (!fresh.length) return results;

  // 3. Backed by a recognised published source.
  const verdicts = await verify(
    key,
    fresh.map((i) => lessons[i]!),
  );
  const rows = [];
  for (let k = 0; k < fresh.length; k++) {
    const i = fresh[k]!;
    const v = verdicts.get(k);
    if (!v || !v.ok) {
      results[i]!.outcome =
        v && /platitude/i.test(v.note) ? "not best practice" : "no published source";
      continue;
    }
    const l = lessons[i]!;
    const n = nearest.get(i);
    rows.push({
      kind: l.kind,
      target_slug: l.target || null,
      stream: l.stream.slice(0, 80),
      title: l.title.slice(0, 200),
      body: l.body.slice(0, 2000),
      au_only: l.au,
      sources: v.sources,
      checks: {
        deidentified: true,
        published: v.note,
        basis: l.basis.slice(0, 300),
        newness: n ? Math.round((1 - n.score) * 100) : 100,
      },
      nearest: n?.passage.slice(0, 400) ?? "",
    });
  }
  if (rows.length) {
    const { error } = await supabaseAdmin.from("library_lessons").insert(rows);
    if (error) {
      console.error("lessons insert failed", error.message);
      throw new Error("We couldn't save these for review just now. Try again in a minute.");
    }
  }
  return results;
}
