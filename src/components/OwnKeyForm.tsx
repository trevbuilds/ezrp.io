import { useState } from "react";

import { looksLikeKey, setOwnKey, useOwnKey } from "@/lib/allowance";

/**
 * Lets a visitor run everything on their own AI key, past every free limit.
 * The key stays in their browser and goes with each AI request; the site
 * never stores it.
 */
export function OwnKeyForm({ onSaved }: { onSaved?: () => void }) {
  const current = useOwnKey();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (current) {
    return (
      <div className="rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-sm">
        <p>
          Using your own AI key ending <span className="font-mono">{current.slice(-4)}</span>. Your
          runs are billed to you and skip the free limits.
        </p>
        <button
          type="button"
          onClick={() => setOwnKey(null)}
          className="mt-1 text-sm font-semibold text-primary underline underline-offset-2"
        >
          Remove my key
        </button>
      </div>
    );
  }

  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!looksLikeKey(draft)) {
          setError("That doesn't look like an API key. It should start with sk-ant-.");
          return;
        }
        setOwnKey(draft);
        setDraft("");
        setError(null);
        onSaved?.();
      }}
    >
      <label className="block text-sm font-semibold" htmlFor="own-ai-key">
        Or use your own AI key
      </label>
      <p className="text-sm text-muted-foreground">
        Runs go on your own API account, with no limits from us. The key stays in this browser and
        is sent only with your AI requests. We never store it.
      </p>
      <div className="flex gap-2">
        <input
          id="own-ai-key"
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="sk-ant-…"
          className="min-w-0 flex-1 rounded-[7px] border border-input bg-background px-3 py-2 font-mono text-sm"
        />
        <button
          type="submit"
          className="rounded-[7px] border border-border px-3 py-2 text-sm font-semibold hover:bg-muted"
        >
          Use it
        </button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
