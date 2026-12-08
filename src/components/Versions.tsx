import { History, RefreshCw } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import type { Version } from "@/lib/import/versions";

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
  now,
  error,
  working,
  onRegenerate,
  onRestore,
  onStamp,
  cannot,
  what = "this",
}: {
  madeAt?: string | undefined;
  history?: Version<unknown>[] | undefined;
  inputs?: string | undefined;
  /** The fingerprint it would have if made now, or null when that can't be known. */
  now: string | null;
  error?: string | undefined;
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
  const older = history ?? [];
  if (working) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-xs text-muted-foreground print:hidden">
      {stale && (
        <span className="rounded-full bg-[oklch(0.94_0.07_85)] px-2 py-0.5 font-medium text-[oklch(0.42_0.1_70)]">
          Your maps or answers changed since {what} was made
        </span>
      )}
      {error && (
        <span className="text-destructive">
          {error.replace(/[.\s]+$/, "")}. Showing the last good version.
        </span>
      )}
      {(has || older.length > 0) && (
        <label className="inline-flex items-center gap-1">
          <History className="size-3.5" aria-hidden />
          <select
            value="current"
            onChange={(e) => {
              const i = Number(e.target.value);
              if (!Number.isNaN(i)) onRestore(i);
            }}
            className="rounded-md border border-border bg-white px-1.5 py-0.5 text-xs text-foreground"
            aria-label={`Versions of ${what}`}
            disabled={!older.length}
          >
            <option value="current">
              {madeAt ? `Made ${when(madeAt)}` : "Current version"}
              {older.length ? ` · ${older.length} earlier` : ""}
            </option>
            {older.map((v, i) => (
              <option key={`${v.at}-${i}`} value={i}>
                Go back to {when(v.at)}
              </option>
            ))}
          </select>
        </label>
      )}
      <Button
        size="sm"
        variant={stale ? "default" : "ghost"}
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
