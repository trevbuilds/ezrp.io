import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { guideBySlug } from "@/content/guides";

const MARK = /(\*\*[^*]+\*\*|\[\^\d+\]|\[[^\]]+\]\([^)\s]+\))/g;
const STEPS = ["/app/map", "/app/scope", "/app/plan", "/app/deliver", "/app/benefit"] as const;
type Step = (typeof STEPS)[number];

const linkClass =
  "text-foreground underline decoration-primary/50 underline-offset-[3px] transition hover:decoration-primary";

/**
 * The three inline marks an article can carry: **bold**, [words](link) and
 * [^2], which cites the second entry in the guide's sources block. A link that
 * goes nowhere we know renders as its words.
 */
export function InlineText({ text }: { text: string }): ReactNode {
  return text.split(MARK).map((part, i) => {
    if (!part) return null;

    const cite = /^\[\^(\d+)\]$/.exec(part);
    if (cite)
      return (
        <sup key={i} className="ml-px text-[0.7em] leading-none">
          <a
            href={`#source-${cite[1]}`}
            aria-label={`Source ${cite[1]}`}
            className="rounded px-0.5 font-semibold text-primary hover:underline"
          >
            {cite[1]}
          </a>
        </sup>
      );

    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link) {
      const words = link[1]!;
      const to = link[2]!;
      const slug = to.startsWith("/guides/") ? to.slice("/guides/".length) : null;
      if (slug && guideBySlug.has(slug))
        return (
          <Link key={i} to="/guides/$slug" params={{ slug }} className={linkClass}>
            {words}
          </Link>
        );
      if (STEPS.includes(to as Step))
        return (
          <Link key={i} to={to as Step} className={linkClass}>
            {words}
          </Link>
        );
      if (to.startsWith("https://"))
        return (
          <a key={i} href={to} target="_blank" rel="noreferrer" className={linkClass}>
            {words}
          </a>
        );
      return words;
    }

    if (part.startsWith("**") && part.endsWith("**") && part.length > 4)
      return (
        <strong key={i} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    return part;
  });
}
