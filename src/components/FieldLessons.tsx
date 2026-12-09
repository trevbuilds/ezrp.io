import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { guideBySlug } from "@/content/guides";
import { useFieldLessons, type FieldLesson } from "@/lib/library/accepted";
import { InfoTip } from "@/components/InfoTip";

/** **bold** only; everything else is plain text. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <b key={i} className="font-semibold text-foreground">
        {part.slice(2, -2)}
      </b>
    ) : (
      part
    ),
  );
}

/** A lesson's body: paragraphs, then "- " bullets. */
export function LessonBody({ body, className = "" }: { body: string; className?: string }) {
  const blocks: { kind: "p" | "ul"; lines: string[] }[] = [];
  for (const raw of body.split("\n")) {
    const line = raw.trim();
    if (!line) {
      blocks.push({ kind: "p", lines: [] });
      continue;
    }
    const bullet = /^[-*]\s+/.test(line);
    const last = blocks[blocks.length - 1];
    const kind = bullet ? "ul" : "p";
    const text = line.replace(/^[-*]\s+/, "");
    if (last && last.kind === kind && (kind === "ul" || last.lines.length)) last.lines.push(text);
    else blocks.push({ kind, lines: [text] });
  }
  return (
    <div className={`space-y-2 text-sm leading-relaxed text-muted-foreground ${className}`}>
      {blocks
        .filter((b) => b.lines.length)
        .map((b, i) =>
          b.kind === "p" ? (
            <p key={i}>{inline(b.lines.join(" "))}</p>
          ) : (
            <ul key={i} className="list-disc space-y-1 pl-5">
              {b.lines.map((l, j) => (
                <li key={j}>{inline(l)}</li>
              ))}
            </ul>
          ),
        )}
    </div>
  );
}

export function Sources({ sources }: { sources: FieldLesson["sources"] }) {
  if (!sources?.length) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {sources.map((s) => (
        <li key={s.url} className="min-w-0">
          <a
            href={s.url}
            target="_blank"
            rel="noreferrer"
            className="break-words text-[oklch(0.48_0.07_255)] underline underline-offset-2"
          >
            {s.title || new URL(s.url).hostname}
          </a>
        </li>
      ))}
    </ul>
  );
}

const seen = (n: number) => `Seen in ${n} project${n === 1 ? "" : "s"}`;

/** Accepted lessons that belong in this guide, under the article. */
export function FieldTested({ slug }: { slug: string }) {
  const lessons = useFieldLessons(slug);
  if (!lessons.length) return null;
  return (
    <section className="mt-10 rounded-xl border border-[oklch(0.95_0.035_55)] bg-gradient-to-t from-white to-[oklch(0.95_0.035_55)] p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-base font-semibold">Field-tested practice</h2>
        <span className="text-xs text-muted-foreground">
          Learned from programmes using this site, checked against published sources and reviewed
          before it appears here.
        </span>
      </div>
      <ul className="mt-4 space-y-5">
        {lessons.map((l) => (
          <li key={l.id}>
            <div className="flex flex-wrap items-baseline gap-2">
              <h3 className="text-sm font-semibold">{l.title}</h3>
              <Tag tone="orange">{seen(l.sightings)}</Tag>
              {l.au_only && <Tag tone="info">Australia</Tag>}
              {l.kind === "gotcha" && <Tag tone="warn">Gotcha</Tag>}
            </div>
            <LessonBody body={l.body} className="mt-1.5" />
            <Sources sources={l.sources} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Tag({
  tone,
  children,
}: {
  tone: "orange" | "info" | "warn" | "ok" | "bad" | "plain";
  children: ReactNode;
}) {
  const cls = {
    orange: "bg-[oklch(0.95_0.035_55)] text-[oklch(0.45_0.15_40)]",
    info: "bg-[oklch(0.95_0.02_255)] text-[oklch(0.48_0.07_255)]",
    warn: "bg-[oklch(0.96_0.05_90)] text-[oklch(0.42_0.1_70)]",
    ok: "bg-[oklch(0.95_0.04_155)] text-[oklch(0.38_0.1_155)]",
    bad: "bg-[oklch(0.95_0.03_27)] text-[oklch(0.45_0.17_27)]",
    plain: "bg-muted text-muted-foreground",
  }[tone];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${cls}`}
    >
      {children}
    </span>
  );
}

const ago = (iso: string | null) => {
  if (!iso) return "";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return days <= 0
    ? "today"
    : days === 1
      ? "yesterday"
      : days < 14
        ? `${days} days ago`
        : new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short" });
};

/** What the Library learned lately, for the guides index. New topics open in place. */
export function NewInLibrary() {
  const lessons = useFieldLessons(undefined, 8);
  if (!lessons.length) return null;
  return (
    <section className="mt-6 rounded-xl border border-border bg-white p-5">
      <h2 className="text-base font-semibold">
        New in the Library
        <InfoTip label="About these lessons" className="ml-1.5">
          Field-tested practice learned from programmes, each backed by a published source and
          reviewed before it appears.
        </InfoTip>
      </h2>
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {lessons.map((l) => {
          const guide = l.target_slug ? guideBySlug.get(l.target_slug) : undefined;
          return (
            <li key={l.id} className="min-w-0 rounded-lg border border-border p-3">
              <details>
                <summary className="cursor-pointer list-none">
                  <b className="block text-sm font-semibold">{l.title}</b>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {l.kind === "new_topic"
                      ? "New topic"
                      : l.kind === "gotcha"
                        ? "Gotcha"
                        : "Added"}
                    {guide ? ` · ${guide.topic}` : l.stream ? ` · ${l.stream}` : ""}
                    {l.au_only ? " · Australia" : ""} · {ago(l.reviewed_at)}
                  </span>
                </summary>
                <LessonBody body={l.body} className="mt-2" />
                <Sources sources={l.sources} />
                {guide && (
                  <Link
                    to="/guides/$slug"
                    params={{ slug: guide.slug }}
                    className="mt-2 inline-block text-xs font-semibold text-primary hover:underline"
                  >
                    Open {guide.topic} →
                  </Link>
                )}
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
