import { prefill, type PrefillField } from "@/lib/import/prefill";
import { useSession } from "@/lib/import/session";

/**
 * Under an empty box: the answer the project already holds for it, where it
 * came from, and one press to use it. Shows nothing once the box has a value.
 */
export function Known({
  field,
  value,
  onUse,
}: {
  field: PrefillField;
  value: string | undefined;
  onUse: (answer: string) => void;
}) {
  const s = useSession();
  if (value?.trim()) return null;
  const known = prefill(s, field);
  if (!known) return null;
  return (
    <span className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs text-muted-foreground">
      <span className="min-w-0 break-words">
        Known from {known.from}: <span className="text-foreground">{known.answer}</span>
      </span>
      <button
        type="button"
        onClick={() => onUse(known.answer)}
        className="shrink-0 rounded-full border border-border px-2 py-0.5 font-medium text-foreground hover:bg-muted"
      >
        Use this
      </button>
    </span>
  );
}
