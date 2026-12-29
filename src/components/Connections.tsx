import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleDashed, Link2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Panel } from "@/components/delivery";
import { SignInButton } from "@/components/SignInButton";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { disconnect, listConnections, startConnect } from "@/lib/connect/connect.functions";
import { logActivity, projectOpen } from "@/lib/import/activity";
import {
  CONNECT_ERRORS,
  PROVIDERS,
  type ConnectionView,
  type Provider,
  type ProviderState,
} from "@/lib/connect/providers";

/** This person's connections. Shared by the panel and the send dialogs. */
export function useConnections(enabled = true) {
  const auth = useAuth();
  const userId = auth.status === "signed-in" ? auth.userId : "";
  return useQuery({
    queryKey: ["connections", userId],
    queryFn: () => listConnections(),
    enabled: enabled && !!userId,
    staleTime: 30_000,
  });
}

const messageOf = (error: unknown) =>
  error instanceof Error && error.message
    ? error.message
    : "That didn't work. Try again in a minute.";

type Outcome = { ok: boolean; text: string; connected?: string };

/** Reads how a connection attempt ended from the address, then tidies the address. */
function takeOutcome(): Outcome | null {
  const url = new URL(window.location.href);
  const connected = url.searchParams.get("connected");
  const failed = url.searchParams.get("connect_error");
  if (!connected && !failed) return null;
  url.searchParams.delete("connected");
  url.searchParams.delete("connect_error");
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  if (failed)
    return {
      ok: false,
      text: CONNECT_ERRORS[failed] ?? "The connection didn't work. Try again in a minute.",
    };
  const provider = PROVIDERS.find((p) => p.id === connected);
  return provider
    ? { ok: true, text: `${provider.name} is connected.`, connected: provider.name }
    : null;
}

/** Live connections to other tools: what is connected, and what can be. */
export function Connections() {
  const auth = useAuth();
  const found = useConnections();
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const next = takeOutcome();
    if (!next) return;
    setOutcome(next);
    // Connections belong to the account, so they are logged only against an open project.
    if (next.connected && projectOpen())
      logActivity("connected", "Connection", `Connected ${next.connected}`);
    box.current?.scrollIntoView({ block: "center" });
  }, []);

  const live = PROVIDERS.filter((p) => p.status === "live");
  const planned = PROVIDERS.filter((p) => p.status === "planned");
  const problem = found.isError ? messageOf(found.error) : found.data?.problem;

  return (
    <div id="connections" ref={box} className="scroll-mt-24">
      <Panel title="Connections" aside="send work straight to the tools you use">
        {outcome && (
          <p
            role={outcome.ok ? "status" : "alert"}
            className={`mb-3 rounded-md px-3 py-2 text-sm ${outcome.ok ? "bg-[#e8f5ec] text-[#1c7c3f]" : "bg-[#fff7e6]"}`}
          >
            {outcome.text}
          </p>
        )}
        {problem && (
          <p role="alert" className="mb-3 rounded-md bg-[#fff7e6] px-3 py-2 text-sm">
            {problem}
          </p>
        )}
        <ul className="space-y-3">
          {live.map((p) => (
            <LiveCard
              key={p.id}
              provider={p}
              signedOut={auth.status === "signed-out"}
              state={found.data?.providers.find((x) => x.id === p.id)?.state}
              blocked={!!problem}
              connections={found.data?.connections.filter((c) => c.provider === p.id) ?? []}
              onProblem={(text) => setOutcome(text ? { ok: false, text } : null)}
            />
          ))}
        </ul>
        <ul className="mt-3 grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(100%,15rem),1fr))]">
          {planned.map((p) => (
            <li
              key={p.id}
              className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground"
            >
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <CircleDashed className="size-4 shrink-0" />
                <span className="font-semibold">{p.name}</span>
                <span className="text-xs">Not built yet</span>
              </span>
              <p className="mt-1.5 text-xs">{p.does}</p>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

function LiveCard({
  provider,
  signedOut,
  state,
  blocked,
  connections,
  onProblem,
}: {
  provider: Provider;
  signedOut: boolean;
  /** Undefined until the server has answered. */
  state: ProviderState | undefined;
  blocked: boolean;
  connections: ConnectionView[];
  onProblem: (text: string | null) => void;
}) {
  const [opening, setOpening] = useState(false);
  const connect = async () => {
    setOpening(true);
    onProblem(null);
    try {
      const { url } = await startConnect({
        data: { provider: provider.id, returnTo: "/app/project" },
      });
      window.location.assign(url);
    } catch (error) {
      onProblem(messageOf(error));
      setOpening(false);
    }
  };
  const stale = connections.some((c) => c.needsReconnect);

  return (
    <li className="rounded-lg border border-border bg-white p-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <span className="flex items-center gap-2 font-semibold">
            <Link2 className="size-4 shrink-0 text-muted-foreground" />
            {provider.name}
          </span>
          <p className="mt-1 text-xs text-muted-foreground">{provider.does}</p>
        </div>
        {signedOut ? (
          <SignInButton className="border border-border">Sign in to connect</SignInButton>
        ) : state === "off" ? (
          <span className="text-xs text-muted-foreground">Not switched on yet</span>
        ) : (
          <Button
            size="sm"
            variant={connections.length && !stale ? "outline" : "default"}
            disabled={state !== "ready" || blocked || opening}
            onClick={() => void connect()}
          >
            {opening
              ? `Opening ${provider.name}…`
              : stale
                ? "Connect again"
                : connections.length
                  ? `Connect another ${provider.unit ?? "site"}`
                  : "Connect"}
          </Button>
        )}
      </div>
      {connections.length > 0 && (
        <ul className="mt-3 space-y-2 border-t border-border pt-3">
          {connections.map((c) => (
            <Connected key={c.id} connection={c} onProblem={onProblem} />
          ))}
        </ul>
      )}
    </li>
  );
}

function Connected({
  connection: c,
  onProblem,
}: {
  connection: ConnectionView;
  onProblem: (text: string | null) => void;
}) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState<"idle" | "sure" | "working">("idle");
  const when = new Date(c.connectedAt).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const remove = async () => {
    setStep("working");
    onProblem(null);
    try {
      await disconnect({ data: { id: c.id } });
      const name = PROVIDERS.find((p) => p.id === c.provider)?.name ?? c.provider;
      if (projectOpen())
        logActivity("disconnected", "Connection", `Disconnected ${name} (${c.siteName})`);
      await queryClient.invalidateQueries({ queryKey: ["connections"] });
    } catch (error) {
      onProblem(messageOf(error));
    }
    setStep("idle");
  };
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <span className="min-w-0 flex-1 basis-60 break-words">
        <span className="font-medium">{c.siteName}</span>
        <span className="block text-xs text-muted-foreground">
          Connected {c.accountLabel ? `as ${c.accountLabel} ` : ""}on {when}
        </span>
        {c.needsReconnect && (
          <span className="block text-xs text-destructive">
            This has stopped working. Press Connect again.
          </span>
        )}
      </span>
      {step === "idle" ? (
        <Button size="sm" variant="ghost" onClick={() => setStep("sure")}>
          Disconnect
        </Button>
      ) : (
        <span className="flex flex-wrap items-center gap-2 text-xs">
          <span>What you already sent stays where it is.</span>
          <Button
            size="sm"
            variant="destructive"
            disabled={step === "working"}
            onClick={() => void remove()}
          >
            {step === "working" ? "Disconnecting…" : "Yes, disconnect"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={step === "working"}
            onClick={() => setStep("idle")}
          >
            Keep
          </Button>
        </span>
      )}
    </li>
  );
}
