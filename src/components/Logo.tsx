/**
 * Easy Resource Planning logo: three steps (Map, Scope, Plan) climbing to an
 * orange finish. Ink parts take the current text colour so the mark works on
 * paper, on the navy hero and in dark mode; the finish uses --logo-accent.
 * Master SVGs live in public/ (favicon.svg) and the design files in the
 * project's logo canvas.
 */
export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <rect
        x="4"
        y="40"
        width="20"
        height="20"
        rx="4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="4.5"
      />
      <rect x="22" y="22" width="20" height="20" rx="4.5" fill="currentColor" />
      <rect x="40" y="4" width="20" height="20" rx="4.5" style={{ fill: "var(--logo-accent)" }} />
    </svg>
  );
}
