import { Link } from "@tanstack/react-router";
import { useRef, type ReactNode } from "react";

import { Drift, useDrift } from "./scroll";

/**
 * The few pieces every public page is built from, so the homepage, the method,
 * the library and the security page read as one site. The page is off-white and
 * carries no colour: colour belongs to the product pictures. Headings are large
 * and light, buttons small and black, and there is a great deal of space.
 */

export const WRAP = "mx-auto w-full max-w-[1200px] px-5 md:px-10";

const BUTTON =
  "inline-flex min-h-10 items-center justify-center rounded-[8px] px-4 text-[14px] font-semibold transition-colors";
export const PRIMARY = `${BUTTON} bg-primary text-primary-foreground hover:bg-primary/88`;
export const SECONDARY = `${BUTTON} border border-foreground/20 bg-[var(--panel)] text-foreground hover:border-foreground/60`;
export const ON_DARK = `${BUTTON} border border-white/30 text-white hover:border-white`;
export const TEXT_LINK =
  "font-medium underline decoration-foreground/25 underline-offset-[5px] transition-colors hover:decoration-foreground";
/** A plain link that names where it goes, with an arrow, as the one action of a section. */
export const GO = "group/go inline-flex items-center gap-1.5 text-[15px] font-medium";

export function Arrow() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      className="size-4 transition-transform group-hover/go:translate-x-0.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

/** Soft drifting light behind a panel. The panel needs `relative isolate`. */
export function Aurora({ quiet = false }: { quiet?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  // The light hangs back as the panel scrolls past, so it reads as behind it.
  useDrift(ref, 0.22);
  return (
    <div ref={ref} aria-hidden className={`aurora ${quiet ? "quiet" : ""}`}>
      <i />
      <i />
      <i />
    </div>
  );
}

export const H2 =
  "text-balance text-[30px] font-semibold leading-[1.1] tracking-[-0.032em] md:text-[42px]";
export const LEAD = "text-pretty text-[17px] leading-[1.6] text-muted-foreground md:text-[18px]";

/** A white card: soft corners, no border, a shadow you barely see. */
export const CARD = "rounded-[14px] bg-[var(--panel)] shadow-[0_1px_12px_rgba(0,0,0,.05)]";
/** A board for a product picture to stand on. */
export const BOARD =
  "dot-grid rounded-[20px] bg-[color-mix(in_oklab,var(--foreground)_4%,var(--paper))]";
/** The gap between sections. Most of the page is this. */
export const SECTIONS = "space-y-28 py-28 md:space-y-44 md:py-44";

/** The opening of every public page other than the homepage. */
export function PageHead({
  title,
  children,
  aside,
}: {
  title: ReactNode;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <header>
      <div className={`${WRAP} pb-10 pt-14 md:pb-14 md:pt-24`}>
        <h1 className="max-w-[860px] text-balance text-[38px] font-semibold leading-[1.04] tracking-[-0.04em] md:text-[58px]">
          {title}
        </h1>
        {children && <div className={`${LEAD} mt-6 max-w-[620px]`}>{children}</div>}
        {aside && <div className="mt-7">{aside}</div>}
      </div>
    </header>
  );
}

/** A section heading with one or two lines under it, centred. */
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
    <div className="mx-auto max-w-[720px] text-center">
      <h2 id={id} className={H2}>
        {title}
      </h2>
      {children && <p className={`${LEAD} mx-auto mt-4 max-w-[600px]`}>{children}</p>}
    </div>
  );
}

/** Words on one side, the product on the other. `flip` puts the picture first on wide screens. */
export function Row({
  id,
  title,
  children,
  action,
  picture,
  flip = false,
}: {
  id: string;
  title: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  picture: ReactNode;
  flip?: boolean;
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid grid-cols-1 items-center gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
    >
      <div className={`max-w-[440px] ${flip ? "lg:order-2 lg:justify-self-end" : ""}`}>
        <h2 id={id} className={H2}>
          {title}
        </h2>
        <p className={`${LEAD} mt-4`}>{children}</p>
        {action && <p className="mt-6">{action}</p>}
      </div>
      <Drift speed={-0.06} wide className="min-w-0">
        {picture}
      </Drift>
    </section>
  );
}

/** The panel at the foot of a public page that leads into the product. */
export function StartBand({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-28 px-2 print:hidden md:mt-44 md:px-3">
      <div className="dot-grid relative isolate rounded-[28px] bg-[var(--panel)] px-6 py-20 text-center shadow-[0_1px_24px_rgba(0,0,0,.03)] md:py-28">
        <Aurora />
        <h2 className="statement mx-auto max-w-[720px] text-balance text-[34px] leading-[1.1] md:text-[48px]">
          {title}
        </h2>
        <p className={`${LEAD} mx-auto mt-4 max-w-[520px]`}>{children}</p>
        <Link to="/" hash="start" className={`${PRIMARY} mt-8`}>
          Drop in your notes
        </Link>
      </div>
    </section>
  );
}
