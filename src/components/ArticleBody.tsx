import { ExternalLink } from "lucide-react";

import { plainText, type Article, type ArticleBlock, type ScopeFit } from "@/content/article";
import { CopyLines } from "@/components/CopyLines";
import { InlineText } from "@/components/InlineText";
import { anchorOf } from "@/lib/library/anchor";

export const fitLabel: Record<ScopeFit, string> = {
  standard: "Standard",
  configure: "Configure",
  gap: "Gap",
  validate: "Validate",
};

const fitTone: Record<ScopeFit, string> = {
  standard: "bg-[var(--tint-green)] text-[var(--ink-green)]",
  configure: "bg-[var(--tint-blue)] text-accent",
  gap: "bg-[var(--tint-orange)] text-[var(--ink-orange)]",
  validate: "bg-[var(--tint-amber)] text-[var(--ink-amber)]",
};

const body = "text-[0.9375rem] leading-relaxed text-muted-foreground";

const Num = ({ n }: { n: number }) => (
  <span className="mt-0.5 shrink-0 font-mono text-xs text-primary">
    {String(n + 1).padStart(2, "0")}
  </span>
);

export function ArticleBody({ article }: { article: Article }) {
  // The picture at the top of a guide links to these steps.
  const firstSteps = article.blocks.findIndex((b) => b.kind === "steps");
  return (
    <div className="mt-10">
      {article.blocks.map((block, i) => (
        <Block key={i} block={block} linked={i === firstSteps} />
      ))}
    </div>
  );
}

function Block({ block, linked }: { block: ArticleBlock; linked: boolean }) {
  switch (block.kind) {
    case "h":
      return (
        <h2
          id={anchorOf(block.text)}
          className="mt-12 scroll-mt-28 text-2xl font-semibold first:mt-0"
        >
          {block.text}
        </h2>
      );

    case "sub":
      return (
        <h3 className="mt-6 font-display text-base font-semibold text-primary">{block.text}</h3>
      );

    case "p":
      return (
        <p className={`mt-3 ${body}`}>
          <InlineText text={block.text} />
        </p>
      );

    case "bullets":
      return (
        <ul className="mt-3 space-y-2.5">
          {block.items.map((item) => (
            <li key={item.text} className="flex gap-3">
              <span className="mt-[0.6rem] size-1.5 shrink-0 rounded-full bg-accent" />
              <span className={`min-w-0 ${body}`}>
                {item.term && (
                  <span className="font-semibold text-foreground">
                    <InlineText text={item.term} />:{" "}
                  </span>
                )}
                <InlineText text={item.text} />
              </span>
            </li>
          ))}
        </ul>
      );

    case "steps":
      return (
        <ol className="mt-4 space-y-3">
          {block.items.map((item, n) => (
            <li
              key={item.title}
              id={linked ? `step-${n + 1}` : undefined}
              className="panel flex scroll-mt-28 gap-3 rounded-lg p-4 target:border-primary"
            >
              <Num n={n} />
              <div className="min-w-0">
                <p className="font-display text-[0.9375rem] font-semibold">
                  <InlineText text={item.title} />
                </p>
                {item.text && (
                  <p className={`mt-1 ${body}`}>
                    <InlineText text={item.text} />
                  </p>
                )}
                {item.sub && (
                  <ul className="mt-2 space-y-1.5 border-l border-border pl-3">
                    {item.sub.map((s) => (
                      <li key={s} className="text-sm text-muted-foreground">
                        <InlineText text={s} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>
      );

    case "qa":
      return (
        <div className="mt-4 divide-y divide-border overflow-hidden rounded-lg border border-border">
          {block.items.map((item, n) => (
            <div key={item.title} className="flex gap-3 bg-surface/50 p-4">
              <Num n={n} />
              <div className="min-w-0">
                <p className="font-display text-[0.9375rem] font-semibold">
                  <InlineText text={item.title} />
                </p>
                <p className="mt-1 text-sm font-medium text-accent">
                  <InlineText text={item.question} />
                </p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  <InlineText text={item.plan} />
                </p>
              </div>
            </div>
          ))}
        </div>
      );

    case "metrics":
      return (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {block.items.map((m) => (
            <div key={m.name} className="panel rounded-lg p-3.5">
              <p className="font-display text-sm font-semibold">
                <InlineText text={m.name} />
              </p>
              <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">
                <InlineText text={m.text} />
              </p>
            </div>
          ))}
        </div>
      );

    case "callout":
      return (
        <p className="mt-6 border-l-2 border-primary pl-4 text-[0.9375rem] font-medium leading-relaxed text-foreground">
          <InlineText text={block.text} />
        </p>
      );

    case "checks":
      return (
        <>
          <p className={`mt-3 ${body}`}>
            Go down this list with the finished map in front of you. Anything you can't point to is
            a question for the next interview.
          </p>
          <ul className="mt-4 divide-y divide-border border-y border-border">
            {block.items.map((c) => (
              <li key={c.title} className="flex gap-3 py-3.5">
                <span
                  aria-hidden="true"
                  className="mt-1 size-3.5 shrink-0 rounded-[3px] border-[1.5px] border-primary"
                />
                <div className="min-w-0">
                  <p className="text-[0.9375rem] font-semibold">
                    <InlineText text={c.title} />
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                    <InlineText text={c.text} />
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-3">
            <CopyLines
              label="Copy the checks"
              lines={block.items.map((c) => `${plainText(c.title)}: ${plainText(c.text)}`)}
            />
          </div>
        </>
      );

    case "scope":
      return (
        <>
          <p className={`mt-3 ${body}`}>
            A first call on how a modern ERP usually handles each one. Your vendor and your rules
            decide the real answer.
          </p>
          <ul className="mt-4 divide-y divide-border border-y border-border">
            {block.items.map((s) => (
              <li
                key={s.line}
                className="grid gap-x-4 gap-y-1.5 py-3.5 sm:grid-cols-[minmax(0,1fr)_5.5rem]"
              >
                <div className="min-w-0">
                  <p className="text-[0.9375rem] font-medium">
                    <InlineText text={s.line} />
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                    <InlineText text={s.note} />
                  </p>
                </div>
                <span
                  className={`h-fit w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold sm:justify-self-end ${fitTone[s.fit]}`}
                >
                  {fitLabel[s.fit]}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3">
            <CopyLines
              label="Copy the scope lines"
              // Tabs, so the lines land in three columns in a spreadsheet.
              lines={block.items.map((s) =>
                [plainText(s.line), fitLabel[s.fit], plainText(s.note)].join("\t"),
              )}
            />
          </div>
        </>
      );

    case "sources":
      return (
        <ol className="mt-4 space-y-3">
          {block.items.map((s, n) => (
            <li
              key={s.url}
              id={`source-${n + 1}`}
              className="flex scroll-mt-28 gap-3 rounded-md px-2 py-1 text-sm target:bg-[var(--tint-orange)]"
            >
              <span className="mt-0.5 w-5 shrink-0 font-mono text-xs text-primary">{n + 1}</span>
              <div className="min-w-0">
                <a
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium underline decoration-primary/50 underline-offset-[3px] transition hover:decoration-primary"
                >
                  {s.title}
                  <ExternalLink aria-hidden="true" className="ml-1 inline size-3 align-baseline" />
                </a>
                <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-muted-foreground">
                  {s.publisher}. {s.supports}
                </p>
              </div>
            </li>
          ))}
        </ol>
      );
  }
}
