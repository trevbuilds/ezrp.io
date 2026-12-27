import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { tint, type JobId } from "@/content/jobs";

/**
 * The few pieces every public page is built from, so the homepage, the method,
 * the library and the security page read as one site. One measure, one heading
 * scale, square-ish corners, green for actions, full-strength job colours, and marker yellow only behind words
 * quoted from the notes. Dark bands carry the `dark` class, so buttons on them
 * turn yellow on their own.
 */

export const WRAP = "mx-auto w-full max-w-[1360px] px-5 md:px-10";

const BUTTON =
  "inline-flex min-h-11 items-center justify-center rounded-[5px] px-5 text-[15px] font-medium transition-colors";
export const PRIMARY = `${BUTTON} bg-primary text-primary-foreground hover:bg-primary/85`;
export const SECONDARY = `${BUTTON} border border-foreground/50 text-foreground hover:border-foreground`;
export const ON_DARK = `${BUTTON} border border-white/35 text-white hover:border-white`;
export const TEXT_LINK =
  "font-medium underline decoration-foreground/30 underline-offset-[5px] transition-colors hover:decoration-foreground";

export const H2 =
  "text-balance text-[32px] font-medium leading-[1.08] tracking-[-0.032em] md:text-[46px]";
export const LEAD = "text-pretty text-[17px] leading-[1.6] text-muted-foreground";

/** The opening of every public page other than the homepage. */
export function PageHead({
  title,
  children,
  aside,
  colour,
}: {
  title: ReactNode;
  children?: ReactNode;
  aside?: ReactNode;
  /** Sets the opening on one of the job colours. */
  colour?: JobId;
}) {
  return (
    <header
      className={colour ? "on-colour" : "border-b border-border"}
      style={colour && tint(colour)}
    >
      <div
        className={`${WRAP} grid gap-x-16 gap-y-7 pb-12 pt-12 md:pb-16 md:pt-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end`}
      >
        <h1 className="text-balance text-[38px] font-medium leading-[1.04] tracking-[-0.038em] md:text-[60px]">
          {title}
        </h1>
        <div className="max-w-[560px]">
          {children && <div className={LEAD}>{children}</div>}
          {aside && <div className="mt-6">{aside}</div>}
        </div>
      </div>
    </header>
  );
}

/** A section heading with its one-paragraph explanation beside it. */
export function SectionHead({
  id,
  title,
  children,
}: {
  id?: string;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="grid gap-x-16 gap-y-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end">
      <h2 id={id} className={`${H2} max-w-[760px]`}>
        {title}
      </h2>
      {children && <p className={`${LEAD} max-w-[560px]`}>{children}</p>}
    </div>
  );
}

/** The band at the foot of a public page that leads into the product. */
export function StartBand({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="dark mt-24 bg-[#00402d] text-white print:hidden md:mt-32">
      <div
        className={`${WRAP} flex flex-wrap items-end justify-between gap-x-16 gap-y-8 py-16 md:py-20`}
      >
        <div className="max-w-[680px]">
          <h2 className={H2}>{title}</h2>
          <p className="mt-4 text-[17px] leading-[1.6] text-[#b7c7be]">{children}</p>
        </div>
        <Link to="/" hash="start" className={PRIMARY}>
          Drop in your notes
        </Link>
      </div>
    </section>
  );
}
