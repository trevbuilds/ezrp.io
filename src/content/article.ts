/**
 * Article format: one markdown file per article, parsed into ArticleBlocks.
 *
 * Prose is ordinary markdown so it can be edited by a person or by Lovable.
 * The structured sections the house template relies on — steps, Q&A, metrics —
 * would be flattened into undifferentiated text by plain markdown, so they are
 * carried in fenced blocks with a `::` field separator: readable as text, and
 * still typed once parsed.
 *
 *     ## Why it matters            -> h
 *     ### For small businesses     -> sub
 *     plain paragraph              -> p
 *     - **Term**: text             -> bullets
 *     > text                       -> callout
 *     ```steps / qa / metrics```   -> steps / qa / metrics
 *     ```checks```                 -> what a map of this work usually misses
 *     ```scope```                  -> scope lines this work usually becomes
 *     ```sources```                -> the published pages the guide rests on
 *
 * Any text can carry three inline marks: **bold**, [words](/guides/slug) or
 * [words](https://…), and [^2] to cite the second entry in the sources block.
 * ArticleBody renders them; the parser leaves them in the text.
 *
 * Files are loaded lazily per route, so an article is fetched only when its
 * guide is opened rather than bundled into the shared chunk.
 */

export type ArticleBlock =
  | { kind: "h"; text: string }
  | { kind: "sub"; text: string }
  | { kind: "p"; text: string }
  | { kind: "bullets"; items: Array<{ term?: string; text: string }> }
  | { kind: "steps"; items: Array<{ title: string; text?: string; sub?: string[] }> }
  | { kind: "qa"; items: Array<{ title: string; question: string; plan: string }> }
  | { kind: "metrics"; items: Array<{ name: string; text: string }> }
  | { kind: "callout"; text: string }
  | { kind: "checks"; items: Array<{ title: string; text: string }> }
  | { kind: "scope"; items: ScopeLineHint[] }
  | { kind: "sources"; items: ArticleSource[] };

/** The same four calls the Scope step makes, so a line can move straight across. */
export type ScopeFit = "standard" | "configure" | "gap" | "validate";
export const scopeFits: ScopeFit[] = ["standard", "configure", "gap", "validate"];

/** A scope line this work usually becomes, written as an outcome. */
export type ScopeLineHint = { line: string; fit: ScopeFit; note: string };

/** A published page someone opened, and what in the guide it supports. */
export type ArticleSource = { title: string; publisher: string; url: string; supports: string };

export type Article = {
  slug: string;
  intro: string;
  /** ISO date the guide was last checked against its sources, when it has been. */
  checked: string | null;
  blocks: ArticleBlock[];
};

export const sourcesOf = (article: Article): ArticleSource[] =>
  article.blocks.flatMap((b) => (b.kind === "sources" ? b.items : []));
export const scopeLinesOf = (article: Article): ScopeLineHint[] =>
  article.blocks.flatMap((b) => (b.kind === "scope" ? b.items : []));
export const mapChecksOf = (article: Article) =>
  article.blocks.flatMap((b) => (b.kind === "checks" ? b.items : []));
export const metricsOf = (article: Article) =>
  article.blocks.flatMap((b) => (b.kind === "metrics" ? b.items : []));

/** Inline marks removed, for search, previews and anything that is not a page. */
export const plainText = (text: string) =>
  text
    .replace(/\[\^\d+\]/g, "")
    .replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .trim();

const SEP = "::";

/** Frontmatter stays small — anything richer belongs in the taxonomy. */
function parseFrontmatter(src: string): {
  slug: string;
  intro: string;
  checked: string;
  body: string;
} {
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(src);
  if (!match) return { slug: "", intro: "", checked: "", body: src };
  const head = match[1] ?? "";
  const body = src.slice(match[0].length);
  const read = (key: string) => {
    // Supports `key: value` and a folded `key: >-` block.
    const inline = new RegExp(`^${key}:[ \\t]+(?!>)(.*)$`, "m").exec(head);
    if (inline) return (inline[1] ?? "").trim().replace(/^["']|["']$/g, "");
    // No "m" flag: with it, `$` matches end-of-line and the lazy group stops
    // at the first line of the folded block.
    const folded = new RegExp(`(?:^|\\n)${key}:[ \\t]*>-?\\n([\\s\\S]*?)(?=\\n[^ \\t]|$)`).exec(
      head,
    );
    if (!folded) return "";
    return (folded[1] ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .join(" ");
  };
  return { slug: read("slug"), intro: read("intro"), checked: read("checked"), body };
}

function parseFence(lang: string, lines: string[]): ArticleBlock | null {
  if (lang === "steps") {
    const items: Array<{ title: string; text?: string; sub?: string[] }> = [];
    for (const raw of lines) {
      if (/^\s+-\s+/.test(raw) && items.length > 0) {
        const last = items[items.length - 1];
        if (last) (last.sub ??= []).push(raw.replace(/^\s+-\s+/, "").trim());
        continue;
      }
      if (!raw.trim()) continue;
      const [title, ...rest] = raw.split(SEP);
      const text = rest.join(SEP).trim();
      items.push(text ? { title: title!.trim(), text } : { title: title!.trim() });
    }
    return items.length ? { kind: "steps", items } : null;
  }

  if (lang === "qa") {
    const items = lines
      .filter((l) => l.trim())
      .map((l) => {
        const [title, question, ...rest] = l.split(SEP);
        return {
          title: (title ?? "").trim(),
          question: (question ?? "").trim(),
          plan: rest.join(SEP).trim(),
        };
      });
    return items.length ? { kind: "qa", items } : null;
  }

  if (lang === "metrics") {
    const items = lines
      .filter((l) => l.trim())
      .map((l) => {
        const [name, ...rest] = l.split(SEP);
        return { name: (name ?? "").trim(), text: rest.join(SEP).trim() };
      });
    return items.length ? { kind: "metrics", items } : null;
  }

  if (lang === "checks") {
    const items = lines
      .filter((l) => l.trim())
      .map((l) => {
        const [title, ...rest] = l.split(SEP);
        return { title: (title ?? "").trim(), text: rest.join(SEP).trim() };
      });
    return items.length ? { kind: "checks", items } : null;
  }

  if (lang === "scope") {
    const items = lines
      .filter((l) => l.trim())
      .map((l) => {
        const [line, fit, ...rest] = l.split(SEP);
        const call = (fit ?? "").trim() as ScopeFit;
        return {
          line: (line ?? "").trim(),
          // An unknown call reads as "not judged yet", never as a fit.
          fit: scopeFits.includes(call) ? call : ("validate" as ScopeFit),
          note: rest.join(SEP).trim(),
        };
      });
    return items.length ? { kind: "scope", items } : null;
  }

  if (lang === "sources") {
    const items = lines
      .filter((l) => l.trim())
      .map((l) => {
        const [title, publisher, url, ...rest] = l.split(SEP);
        return {
          title: (title ?? "").trim(),
          publisher: (publisher ?? "").trim(),
          url: (url ?? "").trim(),
          supports: rest.join(SEP).trim(),
        };
      })
      // Only a plain web address becomes a link on the page.
      .filter((s) => /^https:\/\/[^\s]+$/.test(s.url));
    return items.length ? { kind: "sources", items } : null;
  }

  return null;
}

export function parseArticle(src: string, fallbackSlug = ""): Article {
  const { slug, intro, checked, body } = parseFrontmatter(src);
  const blocks: ArticleBlock[] = [];
  const lines = body.split("\n");

  let i = 0;
  let paragraph: string[] = [];
  let bullets: Array<{ term?: string; text: string }> = [];

  const flushParagraph = () => {
    const text = paragraph.join(" ").trim();
    if (text) blocks.push({ kind: "p", text });
    paragraph = [];
  };
  const flushBullets = () => {
    if (bullets.length) blocks.push({ kind: "bullets", items: bullets });
    bullets = [];
  };
  const flushAll = () => {
    flushParagraph();
    flushBullets();
  };

  while (i < lines.length) {
    const line = lines[i] ?? "";

    const fence = /^```(\w+)\s*$/.exec(line.trim());
    if (fence) {
      flushAll();
      const lang = fence[1] ?? "";
      const collected: string[] = [];
      i += 1;
      while (i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) {
        collected.push(lines[i] ?? "");
        i += 1;
      }
      i += 1;
      const block = parseFence(lang, collected);
      if (block) blocks.push(block);
      continue;
    }

    if (line.startsWith("### ")) {
      flushAll();
      blocks.push({ kind: "sub", text: line.slice(4).trim() });
      i += 1;
      continue;
    }
    if (line.startsWith("## ")) {
      flushAll();
      blocks.push({ kind: "h", text: line.slice(3).trim() });
      i += 1;
      continue;
    }
    if (line.startsWith("> ")) {
      flushAll();
      blocks.push({ kind: "callout", text: line.slice(2).trim() });
      i += 1;
      continue;
    }
    if (/^-\s+/.test(line)) {
      flushParagraph();
      const item = line.replace(/^-\s+/, "");
      const termed = /^\*\*(.+?)\*\*:\s*(.*)$/.exec(item);
      bullets.push(
        termed
          ? { term: termed[1]!.trim(), text: (termed[2] ?? "").trim() }
          : { text: item.trim() },
      );
      i += 1;
      continue;
    }
    if (!line.trim()) {
      flushAll();
      i += 1;
      continue;
    }

    flushBullets();
    paragraph.push(line.trim());
    i += 1;
  }
  flushAll();

  return { slug: slug || fallbackSlug, intro, checked: checked || null, blocks };
}
