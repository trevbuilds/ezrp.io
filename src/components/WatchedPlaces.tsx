import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { BookOpen, ExternalLink, Eye, Folder, FolderPlus, RefreshCw } from "lucide-react";
import { useState } from "react";

import {
  ConnectDialog,
  field,
  messageOf,
  SiteGate,
  type WorkingSite,
} from "@/components/ConnectDialog";
import { useConnections } from "@/components/Connections";
import { Panel } from "@/components/delivery";
import { Browser } from "@/components/MicrosoftFiles";
import { SignInButton } from "@/components/SignInButton";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { confluenceWatchSpaces } from "@/lib/connect/connect.functions";
import { MAX_FILES, MAX_PAGES_LISTED, MAX_SUBFOLDERS } from "@/lib/connect/watch-map";
import { useSession } from "@/lib/import/session";
import {
  activePlaces,
  addPlace,
  checkPlaces,
  isWaiting,
  MAX_AUTO,
  placeKind,
  putPlaceBack,
  removePlace,
  setAutoAssess,
  useChecking,
  watchOf,
  type NewPlace,
  type WatchedPlace,
} from "@/lib/import/watch";

const time = (iso: string) =>
  new Date(iso).toLocaleString("en-AU", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

/** The places this project watches for new material, on Project settings. */
export function WatchedPlaces() {
  const s = useSession();
  const auth = useAuth();
  const found = useConnections();
  const checking = useChecking();
  const [removed, setRemoved] = useState<string | null>(null);
  const places = activePlaces(s);
  const undo = watchOf(s).places.find((p) => p.id === removed && p.removedAt);
  const earlier = watchOf(s).places.filter((p) => p.removedAt && p.id !== removed);
  const ready = (id: string) =>
    found.data?.providers.find((p) => p.id === id)?.state === "ready" &&
    found.data.connections.some((c) => c.provider === id);
  const anyOn = found.data?.providers.some(
    (p) => (p.id === "microsoft" || p.id === "confluence") && p.state === "ready",
  );
  const connected = ready("microsoft") || ready("confluence");

  return (
    <div id="watched" className="scroll-mt-24">
      <Panel title="Watched places" aside="where new material for this project lands">
        <p className="text-sm text-muted-foreground">
          Pick a folder or space where meeting transcripts and new documents are saved. Checked when
          you open the project or press Check now. Nothing is checked while the project is closed. A
          check reads names and dates only.
        </p>

        {auth.status === "signed-out" ? (
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <span>Sign in to watch a place.</span>
            <SignInButton className="border border-border">Sign in</SignInButton>
          </div>
        ) : found.isError || found.data?.problem ? (
          <p role="alert" className="mt-3 rounded-md bg-[#fff7e6] px-3 py-2 text-sm">
            {found.data?.problem ?? messageOf(found.error)}
          </p>
        ) : !found.data ? (
          <p role="status" className="mt-3 text-sm text-muted-foreground">
            Looking for your connections…
          </p>
        ) : !anyOn ? (
          <p className="mt-3 text-sm">
            Microsoft 365 and Confluence: <span className="font-medium">Not switched on yet</span>.
            You can still add new files on the{" "}
            <Link to="/app/map" className="underline">
              Map
            </Link>{" "}
            page and see what they change.
          </p>
        ) : !connected ? (
          <p className="mt-3 text-sm">
            Nothing is connected that can be watched.{" "}
            <a href="#connections" className="underline">
              Connect Microsoft 365 or Confluence above
            </a>{" "}
            first.
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {ready("microsoft") && <AddFolder />}
            {ready("confluence") && <AddSpace />}
          </div>
        )}

        {undo && (
          <p
            role="status"
            className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-[#fff7e6] px-3 py-2 text-sm"
          >
            <span className="min-w-0 break-words">
              Stopped watching {undo.label}. Its assessments are kept.
            </span>
            <button
              type="button"
              className="font-medium underline"
              onClick={() => {
                putPlaceBack(undo.id);
                setRemoved(null);
              }}
            >
              Undo
            </button>
          </p>
        )}

        {places.length > 0 && (
          <ul className="mt-4 space-y-3">
            {places.map((p) => (
              <Place
                key={p.id}
                place={p}
                checking={checking.has(p.id)}
                onRemove={() => {
                  removePlace(p.id);
                  setRemoved(p.id);
                }}
              />
            ))}
          </ul>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          {places.length > 1 && (
            <Button
              size="sm"
              variant="outline"
              disabled={checking.size > 0 || auth.status !== "signed-in"}
              onClick={() => void checkPlaces(places.map((p) => p.id))}
            >
              <RefreshCw /> Check all now
            </Button>
          )}
          <Link to="/app/incoming" className="underline underline-offset-2">
            See new material and what it changes
          </Link>
        </div>

        {earlier.length > 0 && (
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-muted-foreground">
              No longer watched ({earlier.length})
            </summary>
            <ul className="mt-2 space-y-1">
              {earlier.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-x-3">
                  <span className="min-w-0 break-words">{p.label}</span>
                  <button type="button" className="underline" onClick={() => putPlaceBack(p.id)}>
                    Watch again
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </Panel>
    </div>
  );
}

function Place({
  place: p,
  checking,
  onRemove,
}: {
  place: WatchedPlace;
  checking: boolean;
  onRemove: () => void;
}) {
  const s = useSession();
  const signedIn = useAuth().status === "signed-in";
  const items = watchOf(s).items.filter((i) => i.placeId === p.id && isWaiting(i));
  const fresh = items.filter((i) => i.state === "new").length;
  const changed = items.length - fresh;
  const Icon = p.provider === "microsoft" ? Folder : BookOpen;
  return (
    <li className="rounded-lg border border-border bg-white p-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <p className="flex items-start gap-2 font-semibold">
            <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="min-w-0 break-words">{p.label}</span>
            {p.url && (
              <a
                href={p.url}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open ${p.label}`}
                className="mt-0.5 shrink-0 text-muted-foreground hover:text-primary"
              >
                <ExternalLink className="size-3.5" />
              </a>
            )}
          </p>
          <p className="mt-0.5 break-words text-xs text-muted-foreground">
            {placeKind(p)}
            {p.path && p.path !== p.label ? ` · ${p.path}` : ""} · Last checked{" "}
            {time(p.lastCheckedAt)}
          </p>
          <p className="mt-1">
            {items.length ? (
              <Link to="/app/incoming" className="font-medium underline underline-offset-2">
                {fresh} new, {changed} changed
              </Link>
            ) : (
              <span className="text-muted-foreground">Nothing new</span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={checking || !signedIn}
            onClick={() => void checkPlaces([p.id])}
          >
            <RefreshCw className={checking ? "animate-spin" : ""} />{" "}
            {checking ? "Checking…" : "Check now"}
          </Button>
          <Button size="sm" variant="ghost" onClick={onRemove}>
            Stop watching
          </Button>
        </div>
      </div>
      {p.lastError && !checking && (
        <p role="alert" className="mt-2 break-words text-xs text-destructive">
          The last try didn&rsquo;t work. {p.lastError}
        </p>
      )}
      {p.more && (
        <p className="mt-2 text-xs text-muted-foreground">
          {p.provider === "microsoft"
            ? "Not everything here could be listed, because the folder is large or part of it can't be opened. A smaller folder is more reliable."
            : `This space has more than ${MAX_PAGES_LISTED} pages, so only the most recently changed ones are checked.`}
        </p>
      )}
      <label className="mt-3 flex items-start gap-2 border-t border-border pt-3">
        <input
          type="checkbox"
          className="mt-0.5 size-4 shrink-0 accent-[oklch(0.42_0.095_160)]"
          checked={p.autoAssess}
          onChange={(e) => setAutoAssess(p.id, e.target.checked)}
        />
        <span className="min-w-0">
          <span className="font-medium">Assess automatically</span>
          <span className="block text-xs text-muted-foreground">
            When a check finds something new or changed, compare up to {MAX_AUTO} items with your
            saved work, one at a time. Each one uses an AI credit. Anything more waits for you.
          </span>
        </span>
      </label>
    </li>
  );
}

// ---------------------------------------------------------------- adding a place

/** Adds a place and keeps the dialog open until the first listing is in. */
function useAdd(onBusy: (busy: boolean) => void, close: () => void) {
  const [adding, setAdding] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const add = async (place: NewPlace) => {
    setAdding(true);
    onBusy(true);
    setProblem(null);
    try {
      await addPlace(place);
      close();
    } catch (error) {
      setProblem(messageOf(error));
      setAdding(false);
      onBusy(false);
    }
  };
  return { adding, problem, add };
}

function AddStatus({ adding, problem }: { adding: boolean; problem: string | null }) {
  return (
    <>
      {adding && (
        <p role="status" className="text-muted-foreground">
          Listing what is already there…
        </p>
      )}
      {problem && (
        <p role="alert" className="break-words text-destructive">
          {problem}
        </p>
      )}
    </>
  );
}

function AddFolder() {
  return (
    <ConnectDialog
      button={
        <>
          <FolderPlus /> Watch a Microsoft 365 folder
        </>
      }
      title="Watch a Microsoft 365 folder"
      description="Open the OneDrive or SharePoint folder where new material lands, then press Watch."
    >
      {(onBusy, close) => (
        <SiteGate
          provider="microsoft"
          name="Microsoft 365"
          unit="account"
          instead="You can still add new files on the Map page."
        >
          {(accounts) => <FolderForm accounts={accounts} onBusy={onBusy} close={close} />}
        </SiteGate>
      )}
    </ConnectDialog>
  );
}

function FolderForm({
  accounts,
  onBusy,
  close,
}: {
  accounts: WorkingSite[];
  onBusy: (busy: boolean) => void;
  close: () => void;
}) {
  const { adding, problem, add } = useAdd(onBusy, close);
  return (
    <div className="min-w-0 space-y-4 text-sm">
      <Browser accounts={accounts} disabled={adding}>
        {(open, name, account) => (
          <>
            {!open.folders.length && (
              <p className="px-2 py-2 text-muted-foreground">No folders in here.</p>
            )}
            <div className="sticky bottom-0 border-t border-border bg-background p-2">
              <Button
                size="sm"
                disabled={adding}
                className="h-auto min-h-8 max-w-full whitespace-normal break-words py-1.5 text-left"
                onClick={() =>
                  void add({
                    provider: "microsoft",
                    kind: "folder",
                    connectionId: account,
                    ref: { driveId: open.driveId, itemId: open.id },
                    label: name,
                  })
                }
              >
                <Eye /> {adding ? "Adding…" : `Watch ${name}`}
              </Button>
            </div>
          </>
        )}
      </Browser>
      <AddStatus adding={adding} problem={problem} />
      <p className="text-xs text-muted-foreground">
        Files in this folder and in the folders directly inside it are checked. Deeper folders are
        not. One check lists up to {MAX_FILES.toLocaleString("en-AU")} files and {MAX_SUBFOLDERS}{" "}
        subfolders. What is there now is recorded as already there, so only what lands later counts
        as new.
      </p>
    </div>
  );
}

function AddSpace() {
  return (
    <ConnectDialog
      button={
        <>
          <BookOpen /> Watch a Confluence space
        </>
      }
      title="Watch a Confluence space"
      description="Pick the space where new pages for this project are written."
    >
      {(onBusy, close) => (
        <SiteGate
          provider="confluence"
          name="Confluence"
          instead="You can still export a page as Word or PDF and add it on the Map page."
        >
          {(sites) => <SpaceForm sites={sites} onBusy={onBusy} close={close} />}
        </SiteGate>
      )}
    </ConnectDialog>
  );
}

function SpaceForm({
  sites,
  onBusy,
  close,
}: {
  sites: WorkingSite[];
  onBusy: (busy: boolean) => void;
  close: () => void;
}) {
  const [site, setSite] = useState(sites[0]!.id);
  const [space, setSpace] = useState("");
  const { adding, problem, add } = useAdd(onBusy, close);
  const found = useQuery({
    queryKey: ["confluence-watch-spaces", site],
    queryFn: () => confluenceWatchSpaces({ data: { connectionId: site } }),
    staleTime: 60_000,
    retry: false,
  });
  const spaces = found.data?.spaces ?? [];
  const picked = spaces.find((x) => x.id === space);
  return (
    <div className="min-w-0 space-y-4 text-sm">
      {sites.length > 1 && (
        <label className="block">
          <span className="font-medium">Confluence site</span>
          <select
            value={site}
            disabled={adding}
            onChange={(e) => {
              setSite(e.target.value);
              setSpace("");
            }}
            className={field}
          >
            {sites.map((x) => (
              <option key={x.id} value={x.id}>
                {x.siteName}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="block">
        <span className="font-medium">Space</span>
        <select
          value={space}
          disabled={adding || !spaces.length}
          onChange={(e) => setSpace(e.target.value)}
          className={field}
        >
          <option value="">{found.isPending ? "Loading spaces…" : "Pick a space"}</option>
          {spaces.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      {found.isError && (
        <p role="alert" className="break-words text-destructive">
          {messageOf(found.error)}
        </p>
      )}
      {found.data && !spaces.length && <p>There is no space on this site that you can open.</p>}
      {found.data?.more && (
        <p className="text-xs text-muted-foreground">
          This site has more spaces than we can list, so only the first {spaces.length} by name are
          here.
        </p>
      )}
      <AddStatus adding={adding} problem={problem} />
      <Button
        disabled={!picked || adding}
        onClick={() =>
          picked &&
          void add({
            provider: "confluence",
            kind: "space",
            connectionId: site,
            ref: { spaceId: picked.id },
            label: picked.name,
            url: `${found.data!.siteUrl}/wiki/spaces/${encodeURIComponent(picked.key)}`,
          })
        }
      >
        <Eye /> {adding ? "Adding…" : "Watch this space"}
      </Button>
      <p className="text-xs text-muted-foreground">
        One check lists up to {MAX_PAGES_LISTED} pages, most recently changed first. Attachments and
        comments are not checked. Pages there now are recorded as already there, so only what is
        written or changed later counts as new.
      </p>
    </div>
  );
}
