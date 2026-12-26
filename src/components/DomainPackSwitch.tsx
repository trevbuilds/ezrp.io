/**
 * Pack switch: Finance (default), HCM, PPM.
 *
 * Data comes from packs.ts. Presentation is a compact segmented control so it
 * fits Framework, Map the change and Start without new layout chrome.
 */

import { packs, type DomainPackId } from "@/content/packs";
import { setStoredPack, useDomainPackId } from "@/hooks/use-domain-pack";

export function DomainPackSwitch({
  value,
  onChange,
  className = "",
  size = "md",
}: {
  /** Controlled value; omit to use the stored pack. */
  value?: DomainPackId;
  onChange?: (id: DomainPackId) => void;
  className?: string;
  size?: "sm" | "md";
}) {
  const stored = useDomainPackId();
  const current = value ?? stored;

  const pick = (id: DomainPackId) => {
    setStoredPack(id);
    onChange?.(id);
  };

  const pad = size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm";

  return (
    <div
      role="radiogroup"
      aria-label="Domain pack"
      className={`inline-flex flex-wrap items-center gap-1 rounded-full border border-border p-0.5 ${className}`}
    >
      {packs.map((pack) => {
        const on = pack.id === current;
        return (
          <button
            key={pack.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => pick(pack.id)}
            className={`rounded-full font-medium transition ${pad} ${
              on
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {pack.label}
          </button>
        );
      })}
    </div>
  );
}

/** Short pack blurb + optional AU note under the switch. */
export function DomainPackIntro({
  packId,
  className = "",
}: {
  packId?: DomainPackId;
  className?: string;
}) {
  const stored = useDomainPackId();
  const pack = packs.find((p) => p.id === (packId ?? stored)) ?? packs[0]!;
  return (
    <div className={className}>
      <p className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{pack.name}.</span> {pack.blurb}
      </p>
      {pack.auNotes?.map((note) => (
        <p key={note.slice(0, 40)} className="mt-2 text-xs text-muted-foreground">
          {note}
        </p>
      ))}
    </div>
  );
}
