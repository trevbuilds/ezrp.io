import { useEffect, useState } from "react";

/**
 * For a signed-in person who has run out: say why they need more, and the
 * request goes to the owner to approve. Shows where an earlier request stands.
 */
export function RequestMoreUsage() {
  const [reason, setReason] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [latest, setLatest] = useState<{ status: string; credits: number | null } | null>(null);

  useEffect(() => {
    let live = true;
    import("@/lib/usage-requests.functions")
      .then(({ myUsage }) => myUsage())
      .then((r) => live && setLatest(r.latest))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  if (state === "sent" || latest?.status === "pending") {
    return (
      <p className="rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-sm">
        Your request for more usage is in. Once it&rsquo;s approved, the extra credits apply on
        their own.
      </p>
    );
  }

  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (reason.trim().length < 3) return;
        setState("sending");
        try {
          const { requestMoreUsage } = await import("@/lib/usage-requests.functions");
          await requestMoreUsage({ data: { reason: reason.trim() } });
          setState("sent");
        } catch {
          setState("error");
        }
      }}
    >
      <label className="block text-sm font-semibold" htmlFor="more-usage-reason">
        Request more usage
      </label>
      <textarea
        id="more-usage-reason"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        maxLength={1000}
        rows={3}
        placeholder="What are you working on, and what do you need? For example: mapping five finance processes for our ERP business case."
        className="w-full rounded-[7px] border border-input bg-background px-3 py-2 text-sm"
      />
      <button
        type="submit"
        disabled={state === "sending" || reason.trim().length < 3}
        className="w-full rounded-[7px] bg-primary px-4 py-2.5 text-[14px] font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-60"
      >
        {state === "sending" ? "Sending…" : "Send request"}
      </button>
      {state === "error" && (
        <p className="text-sm text-destructive">That didn&rsquo;t send. Try again in a minute.</p>
      )}
    </form>
  );
}
