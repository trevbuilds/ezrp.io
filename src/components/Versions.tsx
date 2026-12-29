import { ChevronDown, History, RefreshCw } from "lucide-react";
import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/import/session";
import { basisDiff, basisOf, type Version } from "@/lib/import/versions";

/** Counts of each list in a piece of generated work ("44 tasks, 6 risks"). */
function counts(data: unknown): Map<string, number> {
  const out = new Map<string, number>();
  if (data && typeof data === "object")
    for (const [k, v] of Object.entries(data as Record<string, unknown>))
      if (Array.isArray(v) && v.length) out.set(k, v.length);
  return out;
}
const plainKey = (k: string) => k.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();

/** What changed between two versions: what they were made from, then what they hold. */
function changes(
  before: { data: unknown; basis?: string[] | undefined } | undefined,
  after: { data: unknown; basis?: string[] | undefined },
): string[] {
  if (!before) return [];
  const out = basisDiff(before.basis, after.basis);
  const a = counts(after.data);
  const b = counts(before.data);
  for (const k of new Set([...a.keys(), ...b.keys()])) {
    const x = b.get(k) ?? 0;
    const y = a.get(k) ?? 0;
    if (x !== y) out.push(`${plainKey(k)} ${x} → ${y}`);
  }
  return out;
}

const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

/**
 * When something was made, its earlier versions, and a Regenerate button.
 * Nothing regenerates by itself: when what it was made from has changed, the
 * button turns amber and says so, and the person chooses.
 */
export function Versions({
  madeAt,
  history,
  inputs,
  data,
  basis,
  now,
  error,
  cut,
  working,
  onRegenerate,
  onRestore,
  onStamp,
  cannot,
  what = "this",
}: {
  madeAt?: string | undefined;
  history?: Version<unknown>[] | undefined;
  /** The current data, to say what changed against the version before it. */
  data?: unknown;
  /** What the current data was made from. */
  basis?: string[] | undefined;
  inputs?: string | undefined;
  /** The fingerprint it would have if made now, or null when that can't be known. */
  now: string | null;
  error?: string | undefined;
  /** Set when the answer ran out of room and was kept as far as it got. */
  cut?: string | undefined;
  working?: boolean;
  onRegenerate: () => void;
  onRestore: (index: number) => void;
  /** Called once for work made before fingerprints existed, to record what it stands on now. */
  onStamp?: (now: string) => void;
  /** Why it can't be regenerated right now, if it can't. */
  cannot?: string | undefined;
  what?: string;
}) {
  const has = !!madeAt || !!inputs;
  useEffect(() => {
    if (!working && !inputs && now && onStamp) onStamp(now);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputs, now, working]);
  const stale = !!inputs && !!now && inputs !== now;
  const box = useRef<HTMLDetailsElement>(null);
  const session = useSession();
  const current = basisOf(session);
  const older = history ?? [];
  if (working) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-xs text-muted-foreground print:hidden">
      {stale && (
        <span className="rounded-full bg-[oklch(0.94_0.07_85)] px-2 py-0.5 font-medium text-[oklch(0.42_0.1_5)]">
          Your maps or answers have changed since this version
        </span>
      )}
      {cut && !error && (
        <span className="text-[oklch(0.42_0.1_5)]">
          {cut.replace(/[.\s]+$/, "")}. Regenerate to try for the whole thing.
        </span>
      )}
      {error && (
        <span className="text-destructive">
          {error.replace(/[.\s]+$/, "")}. Showing the last good version.
        </span>
      )}
      {(has || older.length > 0) && (
        <details ref={box} className="relative">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-md border border-border bg-white px-2 py-1 text-xs text-foreground">
            <History className="size-3.5" aria-hidden />
            {madeAt ? `Made ${when(madeAt)}` : "Current version"}
            {older.length ? ` · ${older.length} earlier` : ""}
            <ChevronDown className="size-3.5" aria-hidden />
          </summary>
          <div className="absolute left-0 z-40 mt-1 w-[min(22rem,calc(100vw-2rem))] max-sm:fixed max-sm:inset-x-4 max-sm:w-auto lg:left-auto lg:right-0 rounded-lg border border-border bg-white p-3 text-left text-xs text-foreground shadow-lg">
            <p className="font-semibold">Now showing{madeAt ? `: made ${when(madeAt)}` : ""}</p>
            <Notes
              items={
                stale && basis
                  ? basisDiff(basis, current).map((x) => `Since then: ${x}`)
                  : changes(older[0], { data, basis })
              }
              empty={
                older.length
                  ? basis
                    ? "Same inputs as the version before."
                    : "Made before change notes were kept."
                  : "The first version."
              }
            />
            {older.length > 0 && (
              <ul className="mt-3 space-y-3 border-t border-border pt-3">
                {older.map((v, i) => (
                  <li key={`${v.at}-${i}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">
                        {when(v.at)}
                        {v.note ? (
                          <span className="ml-1 font-normal text-muted-foreground">· {v.note}</span>
                        ) : null}
                      </span>
                      <button
                        type="button"
                        className="rounded border border-border px-2 py-0.5 hover:border-primary"
                        onClick={() => {
                          onRestore(i);
                          if (box.current) box.current.open = false;
                        }}
                      >
                        Go back to this
                      </button>
                    </div>
                    <Notes
                      items={changes(older[i + 1], v)}
                      empty={
                        v.note
                          ? v.note
                          : i === older.length - 1
                            ? "The oldest version kept."
                            : v.basis
                              ? "Same inputs as the version before."
                              : "Made before change notes were kept."
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-[11px] text-muted-foreground">
              Going back keeps the one you're on as a version too.
            </p>
          </div>
        </details>
      )}
      <Button
        size="sm"
        variant={stale ? "default" : "outline"}
        onClick={onRegenerate}
        disabled={!!cannot}
        title={cannot ?? "Makes a new version with AI. The current one is kept in Versions."}
      >
        <RefreshCw /> Regenerate
      </Button>
      {cannot && <span>{cannot}</span>}
    </span>
  );
}

function Notes({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <p className="mt-1 text-muted-foreground">{empty}</p>;
  return (
    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-muted-foreground">
      {items.slice(0, 6).map((x, i) => (
        <li key={i}>{x}</li>
      ))}
      {items.length > 6 && <li>and {items.length - 6} more</li>}
    </ul>
  );
}
