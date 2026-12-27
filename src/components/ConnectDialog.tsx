import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";

import { useConnections } from "@/components/Connections";
import { SignInButton } from "@/components/SignInButton";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";

/** Shared pieces for the dialogs that send work to a connected tool. */

export const messageOf = (error: unknown) =>
  error instanceof Error && error.message ? error.message : "That didn't work. Try again.";

export const field =
  "mt-1 w-full min-w-0 rounded-md border border-border bg-white px-2 py-1.5 text-sm text-[#1a1a1a]";

/** A button that opens a dialog, which stays open while its work is running. */
export function ConnectDialog({
  button,
  title,
  description,
  children,
}: {
  button: ReactNode;
  title: string;
  description: string;
  children: (onBusy: (busy: boolean) => void, close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        {button}
      </Button>
      <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg grid-cols-[minmax(0,1fr)] overflow-y-auto rounded-lg">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          {open &&
            children(setBusy, () => {
              setBusy(false);
              setOpen(false);
            })}
        </DialogContent>
      </Dialog>
    </>
  );
}

export type WorkingSite = { id: string; siteName: string };

/** Shows its children once there is a working site, and what to do until then. */
export function SiteGate({
  provider,
  name,
  unit = "site",
  instead,
  children,
}: {
  provider: string;
  name: string;
  /** What one connection is. */
  unit?: string;
  /** What to do while the connection isn't switched on. */
  instead: string;
  children: (sites: WorkingSite[]) => ReactNode;
}) {
  const auth = useAuth();
  const found = useConnections();
  const sites = found.data?.connections.filter((c) => c.provider === provider) ?? [];

  if (auth.status === "signed-out")
    return (
      <div className="space-y-3 text-sm">
        <p>
          Sign in, then connect your {name} {unit} on Project settings.
        </p>
        <SignInButton className="border border-border">Sign in to connect</SignInButton>
      </div>
    );
  if (found.isError || found.data?.problem)
    return (
      <p role="alert" className="text-sm">
        {found.data?.problem ?? messageOf(found.error)}
      </p>
    );
  if (!found.data)
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Looking for your {name} {unit}s…
      </p>
    );
  if (found.data.providers.find((p) => p.id === provider)?.state !== "ready")
    return (
      <p className="text-sm">
        The {name} connection isn&rsquo;t switched on yet. {instead}
      </p>
    );
  const working = sites.filter((c) => !c.needsReconnect);
  if (!working.length)
    return (
      <div className="space-y-3 text-sm">
        <p>
          {sites.length
            ? `Your ${name} connection has stopped working. Connect it again on Project settings.`
            : `No ${name} ${unit} is connected yet. Connect one on Project settings, then come back here.`}
        </p>
        <Button asChild size="sm">
          <Link to="/app/project" hash="connections">
            Go to Connections
          </Link>
        </Button>
      </div>
    );
  return <>{children(working)}</>;
}
