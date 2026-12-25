import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Copies a list as plain lines, ready to paste into notes, a sheet or a backlog. */
export function CopyLines({ lines, label }: { lines: string[]; label: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setState("done");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2200);
  };
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex min-h-9 items-center gap-1.5 rounded border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground transition hover:border-primary hover:text-foreground print:hidden"
    >
      {state === "done" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      <span aria-live="polite">
        {state === "done" ? "Copied" : state === "failed" ? "Your browser blocked the copy" : label}
      </span>
    </button>
  );
}
