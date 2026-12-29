import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Cloud, CloudUpload, ExternalLink, FileText, Folder } from "lucide-react";
import { useRef, useState, type FormEvent, type ReactNode } from "react";

import {
  ConnectDialog,
  field,
  messageOf,
  SiteGate,
  type WorkingSite,
} from "@/components/ConnectDialog";
import { Button } from "@/components/ui/button";
import { microsoftFolder, microsoftSites } from "@/lib/connect/connect.functions";
import { bringIn, saveToMicrosoft } from "@/lib/connect/microsoft-files";
import type { FolderView, MicrosoftFile } from "@/lib/connect/microsoft-map";
import { logActivity } from "@/lib/import/activity";
import { sameProject } from "@/lib/import/project-epoch";

/** Picks files from OneDrive or SharePoint and hands them over as if they had been dropped. */
export function FromMicrosoftButton({ onFiles }: { onFiles: (files: File[]) => void }) {
  return (
    <ConnectDialog
      button={
        <>
          <Cloud /> From Microsoft 365
        </>
      }
      title="Bring in files from Microsoft 365"
      description="Pick files from OneDrive or a SharePoint site. They are read in your browser, the same as files you drop."
    >
      {(onBusy, close) => (
        <SiteGate
          provider="microsoft"
          name="Microsoft 365"
          unit="account"
          instead="You can still download the files from OneDrive or SharePoint and drop them here."
        >
          {(accounts) => (
            <BringIn
              accounts={accounts}
              onBusy={onBusy}
              onFiles={(files) => {
                close();
                onFiles(files);
              }}
            />
          )}
        </SiteGate>
      )}
    </ConnectDialog>
  );
}

/** Saves one file we make into a folder the person picks. `build` runs when they press Save. */
export function SaveToMicrosoftButton({
  what,
  about,
  build,
  empty,
}: {
  /** What is being saved, as it reads in a sentence: "the project pack". */
  what: string;
  about: string;
  /** Null when there is nothing to save. */
  build: () => Promise<{ fileName: string; blob: Blob } | null>;
  /** What to say when there is nothing to save. */
  empty: string;
}) {
  return (
    <ConnectDialog
      button={
        <>
          <CloudUpload /> Save to Microsoft 365
        </>
      }
      title={`Save ${what} to Microsoft 365`}
      description={`${about} Pick a folder in OneDrive or a SharePoint site.`}
    >
      {(onBusy) => (
        <SiteGate
          provider="microsoft"
          name="Microsoft 365"
          unit="account"
          instead="You can still download the file and upload it there yourself."
        >
          {(accounts) => (
            <Save accounts={accounts} onBusy={onBusy} what={what} build={build} empty={empty} />
          )}
        </SiteGate>
      )}
    </ConnectDialog>
  );
}

// ---------------------------------------------------------------- finding a folder

/** What the server needs to open a folder, and the name to show for it. */
type Crumb = {
  name: string;
  at: { mine: true } | { siteId: string } | { driveId: string; id: string };
};

const row =
  "flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-2 text-left hover:bg-secondary disabled:pointer-events-none disabled:opacity-50";

/** The account, and the way to a folder. `children` shows what is in the open one. */
export function Browser({
  accounts,
  disabled,
  children,
  onMove,
}: {
  accounts: WorkingSite[];
  disabled: boolean;
  children: (open: FolderView, name: string, account: string) => ReactNode;
  /** The account changed, so anything picked under the last one no longer applies. */
  onMove?: () => void;
}) {
  const [account, setAccount] = useState(accounts[0]!.id);
  const [trail, setTrail] = useState<Crumb[]>([]);
  const here = trail[trail.length - 1];
  const folder = useQuery({
    queryKey: ["microsoft-folder", account, here?.at],
    queryFn: () => microsoftFolder({ data: { connectionId: account, at: here!.at } }),
    enabled: !!here,
    staleTime: 30_000,
    retry: false,
  });

  return (
    <div className="min-w-0 space-y-3">
      {accounts.length > 1 && (
        <label className="block">
          <span className="font-medium">Microsoft 365 account</span>
          <select
            value={account}
            disabled={disabled}
            onChange={(e) => {
              setAccount(e.target.value);
              setTrail([]);
              onMove?.();
            }}
            className={field}
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.siteName}
              </option>
            ))}
          </select>
        </label>
      )}
      {!here ? (
        <Places
          key={account}
          account={account}
          disabled={disabled}
          onOpen={(crumb) => setTrail([crumb])}
        />
      ) : (
        <>
          <nav aria-label="Folders" className="flex flex-wrap items-center gap-x-1 gap-y-1 text-xs">
            <button
              type="button"
              disabled={disabled}
              onClick={() => setTrail([])}
              className="text-primary hover:underline"
            >
              All places
            </button>
            {trail.map((c, i) => (
              <span key={i} className="flex min-w-0 max-w-full items-center gap-1">
                <ChevronRight className="size-3 shrink-0 text-muted-foreground" />
                {i === trail.length - 1 ? (
                  <span aria-current="location" className="min-w-0 break-words font-medium">
                    {c.name}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setTrail(trail.slice(0, i + 1))}
                    className="min-w-0 break-words text-left text-primary hover:underline"
                  >
                    {c.name}
                  </button>
                )}
              </span>
            ))}
          </nav>
          {folder.isPending && (
            <p role="status" className="text-muted-foreground">
              Opening {here.name}…
            </p>
          )}
          {folder.isError && (
            <div role="alert" className="space-y-2">
              <p className="break-words text-destructive">{messageOf(folder.error)}</p>
              <Button size="sm" variant="outline" onClick={() => void folder.refetch()}>
                Try again
              </Button>
            </div>
          )}
          {folder.data && (
            <>
              <div className="max-h-64 overflow-y-auto rounded-md border border-border p-1">
                {folder.data.folders.map((f) => (
                  <button
                    key={`${f.driveId}/${f.id}`}
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      setTrail([...trail, { name: f.name, at: { driveId: f.driveId, id: f.id } }])
                    }
                    className={row}
                  >
                    <Folder className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 break-words">{f.name}</span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  </button>
                ))}
                {children(folder.data, here.name, account)}
              </div>
              {folder.data.more && (
                <p className="text-xs text-muted-foreground">
                  This folder holds more than we can list, so some items are missing here.
                </p>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

/** Where to start: the person's OneDrive, or a SharePoint site found by name. */
function Places({
  account,
  disabled,
  onOpen,
}: {
  account: string;
  disabled: boolean;
  onOpen: (crumb: Crumb) => void;
}) {
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const found = useQuery({
    queryKey: ["microsoft-sites", account, search],
    queryFn: () => microsoftSites({ data: { connectionId: account, search } }),
    enabled: !!search,
    staleTime: 60_000,
    retry: false,
  });
  const sites = found.data?.sites ?? [];
  const look = (e: FormEvent) => {
    e.preventDefault();
    setSearch(typed.trim());
  };
  return (
    <div className="space-y-3">
      <Button
        variant="outline"
        disabled={disabled}
        onClick={() => onOpen({ name: "My OneDrive", at: { mine: true } })}
      >
        <Folder /> My OneDrive
      </Button>
      <form onSubmit={look}>
        <label className="block">
          <span className="font-medium">Or find a SharePoint site</span>
          <span className="flex items-end gap-2">
            <input
              type="search"
              value={typed}
              maxLength={200}
              disabled={disabled}
              onChange={(e) => setTyped(e.target.value)}
              placeholder="Part of the site's name"
              className={field}
            />
            <Button type="submit" size="sm" disabled={disabled || !typed.trim()}>
              Search
            </Button>
          </span>
        </label>
      </form>
      {search && found.isPending && (
        <p role="status" className="text-muted-foreground">
          Looking for sites…
        </p>
      )}
      {found.isError && (
        <p role="alert" className="break-words text-destructive">
          {messageOf(found.error)}
        </p>
      )}
      {found.data && !sites.length && (
        <p role="status">No site you can open matches &ldquo;{search}&rdquo;.</p>
      )}
      {sites.length > 0 && (
        <ul className="max-h-56 overflow-y-auto rounded-md border border-border p-1">
          {sites.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onOpen({ name: s.name, at: { siteId: s.id } })}
                className={row}
              >
                <span className="min-w-0 flex-1">
                  <span className="block break-words">{s.name}</span>
                  <span className="block break-all text-xs text-muted-foreground">
                    {s.url.replace(/^https:\/\//, "")}
                  </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {found.data?.more && (
        <p className="text-xs text-muted-foreground">
          More sites match than we can list. Type more of the name.
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- bringing in

const keyOf = (f: MicrosoftFile) => `${f.driveId}/${f.id}`;

const sizeOf = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const dayOf = (iso: string) =>
  iso
    ? new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" })
    : "";

const files = (n: number) => `${n} file${n === 1 ? "" : "s"}`;

function BringIn({
  accounts,
  onBusy,
  onFiles,
}: {
  accounts: WorkingSite[];
  onBusy: (busy: boolean) => void;
  onFiles: (files: File[]) => void;
}) {
  // Kept across folders, so files from several can come in together.
  const [picked, setPicked] = useState<Map<string, { file: MicrosoftFile; account: string }>>(
    new Map(),
  );
  const [fetching, setFetching] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  // What has arrived, so trying again after a problem doesn't fetch it twice.
  const arrived = useRef(new Map<string, File>());

  const toggle = (file: MicrosoftFile, account: string) => {
    const next = new Map(picked);
    if (!next.delete(keyOf(file))) next.set(keyOf(file), { file, account });
    setPicked(next);
  };

  const fetchAll = async () => {
    onBusy(true);
    setProblems([]);
    const all = [...picked];
    const good: File[] = [];
    const left = new Map(picked);
    const failed: string[] = [];
    for (const [i, [key, { file, account }]] of all.entries()) {
      setFetching(`Fetching ${i + 1} of ${all.length}: ${file.name}`);
      try {
        const got = arrived.current.get(key) ?? (await bringIn(account, file));
        arrived.current.set(key, got);
        good.push(got);
      } catch (error) {
        left.delete(key);
        failed.push(`${file.name}: ${messageOf(error)}`);
      }
    }
    setFetching(null);
    onBusy(false);
    if (!failed.length) return onFiles(good);
    setPicked(left);
    if (good.length)
      failed.push(`${files(good.length)} did arrive. Bring in what is ticked, or pick again.`);
    setProblems(failed);
  };

  return (
    <div className="min-w-0 space-y-4 text-sm">
      <Browser accounts={accounts} disabled={!!fetching} onMove={() => setPicked(new Map())}>
        {(open, _name, account) => (
          <>
            {open.files.map((f) => (
              <label
                key={keyOf(f)}
                className={`flex min-w-0 items-center gap-2 rounded-md px-2 py-2 ${f.tooBig ? "text-muted-foreground" : "cursor-pointer hover:bg-secondary"}`}
              >
                <input
                  type="checkbox"
                  checked={picked.has(keyOf(f))}
                  disabled={f.tooBig || !!fetching}
                  onChange={() => toggle(f, account)}
                  className="size-4 shrink-0"
                />
                <FileText className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block break-words">{f.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {[sizeOf(f.size), dayOf(f.modified), f.tooBig && "Too large to bring in"]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
              </label>
            ))}
            {!open.folders.length && !open.files.length && (
              <p className="px-2 py-2 text-muted-foreground">
                {open.unreadable ? "No files we can read in this folder." : "This folder is empty."}
              </p>
            )}
            {open.unreadable > 0 && (
              <p className="px-2 py-2 text-xs text-muted-foreground">
                {files(open.unreadable)} left out because we can&rsquo;t read that kind.
              </p>
            )}
          </>
        )}
      </Browser>
      <p className="text-xs text-muted-foreground">
        A Teams transcript saved there as a Word or VTT file can be picked like any other file.
        Video recordings can&rsquo;t be read.
      </p>
      {problems.length > 0 && (
        <div role="alert" className="space-y-1 rounded-md bg-[#fff7e6] px-3 py-2">
          {problems.map((p, i) => (
            <p key={i} className="break-words">
              {p}
            </p>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={!picked.size || !!fetching} onClick={() => void fetchAll()}>
          <Cloud />{" "}
          {fetching ? "Fetching…" : picked.size ? `Bring in ${files(picked.size)}` : "Bring in"}
        </Button>
        {fetching && (
          <span role="status" className="min-w-0 break-words text-muted-foreground">
            {fetching}
          </span>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- saving

type Target = { connectionId: string; driveId: string; folderId: string; name: string };

function Save({
  accounts,
  onBusy,
  what,
  build,
  empty,
}: {
  accounts: WorkingSite[];
  onBusy: (busy: boolean) => void;
  what: string;
  build: () => Promise<{ fileName: string; blob: Blob } | null>;
  empty: string;
}) {
  const [progress, setProgress] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState<{ name: string; webUrl: string; folder: string } | null>(null);

  const save = async ({ name: folder, ...to }: Target) => {
    const here = sameProject();
    onBusy(true);
    setProblem(null);
    setProgress("Making the file…");
    try {
      const file = await build();
      if (!file) throw new Error(empty);
      setProgress("Starting the upload…");
      const made = await saveToMicrosoft(to, file, (part) =>
        setProgress(`${Math.floor(part * 100)}% sent.`),
      );
      if (here())
        logActivity(
          "saved-to-microsoft",
          "Connection",
          `Saved ${what} to Microsoft 365 folder ${folder}`,
          made.name,
        );
      setDone({ ...made, folder });
    } catch (error) {
      setProblem(messageOf(error));
    }
    setProgress(null);
    onBusy(false);
  };

  if (done)
    return (
      <div className="space-y-3 text-sm">
        <p role="status" className="break-words">
          Saved in {done.folder} as <b className="font-semibold">{done.name}</b>
        </p>
        <div className="flex flex-wrap gap-2">
          {done.webUrl && (
            <Button asChild size="sm">
              <a href={done.webUrl} target="_blank" rel="noreferrer">
                <ExternalLink /> Open in Microsoft 365
              </a>
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => setDone(null)}>
            Save again
          </Button>
        </div>
      </div>
    );

  return (
    <div className="min-w-0 space-y-4 text-sm">
      <Browser accounts={accounts} disabled={!!progress}>
        {(open, name, account) => (
          <>
            {!open.folders.length && (
              <p className="px-2 py-2 text-muted-foreground">No folders in here.</p>
            )}
            <div className="sticky bottom-0 border-t border-border bg-background p-2">
              <Button
                size="sm"
                disabled={!!progress}
                className="h-auto min-h-8 max-w-full whitespace-normal break-words py-1.5 text-left"
                onClick={() =>
                  void save({
                    connectionId: account,
                    driveId: open.driveId,
                    folderId: open.id,
                    name,
                  })
                }
              >
                <CloudUpload /> {progress ? "Saving…" : `Save in ${name}`}
              </Button>
            </div>
          </>
        )}
      </Browser>
      <p className="text-muted-foreground">
        A file already there is never replaced. If the name is taken, Microsoft 365 gives the new
        file a slightly different one.
      </p>
      {progress && (
        <p role="status" className="text-muted-foreground">
          {progress} Keep this page open.
        </p>
      )}
      {problem && (
        <p role="alert" className="break-words text-destructive">
          {problem}
        </p>
      )}
    </div>
  );
}
