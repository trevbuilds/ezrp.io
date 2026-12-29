import { useQuery } from "@tanstack/react-query";
import { BookUp, ExternalLink } from "lucide-react";
import { useState } from "react";

import {
  ConnectDialog,
  field,
  messageOf,
  SiteGate,
  type WorkingSite,
} from "@/components/ConnectDialog";
import { Button } from "@/components/ui/button";
import { confluenceTargets, publishScopeToConfluence } from "@/lib/connect/connect.functions";
import { parentPageId, type PublishResult } from "@/lib/connect/confluence-map";
import { logActivity } from "@/lib/import/activity";
import { sameProject } from "@/lib/import/project-epoch";
import { getSession } from "@/lib/import/session";
import { currentProjectId, flushProject } from "@/lib/saved-projects";

/** Publishes the scope statement as a page in a Confluence space. */
export function PublishToConfluenceButton() {
  return (
    <ConnectDialog
      button={
        <>
          <BookUp /> Publish to Confluence
        </>
      }
      title="Publish to Confluence"
      description="The scope statement becomes a page in the Confluence space you pick."
    >
      {(onBusy) => (
        <SiteGate
          provider="confluence"
          name="Confluence"
          instead="You can still download the scope statement as a Word file and attach that to a page."
        >
          {(sites) => <Form sites={sites} onBusy={onBusy} />}
        </SiteGate>
      )}
    </ConnectDialog>
  );
}

function Form({ sites, onBusy }: { sites: WorkingSite[]; onBusy: (busy: boolean) => void }) {
  const [siteId, setSiteId] = useState(sites[0]!.id);
  const [spaceKey, setSpaceKey] = useState("");
  const [parent, setParent] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [result, setResult] = useState<PublishResult | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const targets = useQuery({
    queryKey: ["confluence-targets", siteId],
    queryFn: () => confluenceTargets({ data: { connectionId: siteId } }),
    staleTime: 60_000,
    retry: false,
  });
  const spaces = targets.data?.spaces ?? [];
  const parentId = parentPageId(parent);

  const publish = async () => {
    setProblem(null);
    // The page is remembered against the saved project, so it needs one.
    flushProject();
    const projectKey = currentProjectId();
    if (!projectKey) {
      setProblem("This project is still being saved. Try again in a few seconds.");
      return;
    }
    const here = sameProject();
    onBusy(true);
    setPublishing(true);
    try {
      const [{ scopeDoc }, { docControl }] = await Promise.all([
        import("@/lib/import/scope-doc"),
        import("@/lib/import/doc-control"),
      ]);
      const s = getSession();
      const doc = scopeDoc(s, new Date(), { control: false });
      if (!doc) throw new Error("There is no scope statement to publish yet.");
      const published = await publishScopeToConfluence({
        data: {
          connectionId: siteId,
          projectKey,
          spaceKey,
          ...(parentId ? { parentId } : {}),
          title: doc.title,
          doc,
          control: docControl(s, "scope"),
        },
      });
      if (here())
        logActivity(
          "published-to-confluence",
          "Connection",
          `Published the scope to Confluence space ${spaceKey}: ${published.outcome === "created" ? "created a new page" : "updated the page"}`,
          published.title,
        );
      setResult(published);
    } catch (error) {
      setProblem(messageOf(error));
    }
    setPublishing(false);
    onBusy(false);
  };

  if (result) return <Result result={result} onAgain={() => setResult(null)} />;

  return (
    <div className="space-y-4 text-sm">
      {sites.length > 1 && (
        <label className="block">
          <span className="font-medium">Confluence site</span>
          <select
            value={siteId}
            disabled={publishing}
            onChange={(e) => {
              setSiteId(e.target.value);
              setSpaceKey("");
              setParent("");
            }}
            className={field}
          >
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.siteName}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="block">
        <span className="font-medium">
          Space{sites.length === 1 ? ` on ${sites[0]!.siteName}` : ""}
        </span>
        <select
          value={spaceKey}
          disabled={publishing || !spaces.length}
          onChange={(e) => setSpaceKey(e.target.value)}
          className={field}
        >
          <option value="">{targets.isPending ? "Loading spaces…" : "Pick a space"}</option>
          {spaces.map((s) => (
            <option key={s.key} value={s.key}>
              {s.name} ({s.key})
            </option>
          ))}
        </select>
      </label>
      {targets.isError && (
        <p role="alert" className="text-destructive">
          {messageOf(targets.error)}
        </p>
      )}
      {targets.data && !spaces.length && (
        <p>Your Confluence account can&rsquo;t see any shared space on this site.</p>
      )}
      {targets.data?.more && (
        <p className="text-muted-foreground">
          This site has more spaces than we can list, so only the first {spaces.length} by name are
          here.
        </p>
      )}
      <label className="block">
        <span className="font-medium">Parent page (optional)</span>
        <input
          type="text"
          value={parent}
          placeholder="Paste the page's link or its number"
          disabled={publishing}
          onChange={(e) => setParent(e.target.value)}
          aria-invalid={parentId === undefined}
          aria-describedby="confluence-parent-help"
          className={field}
        />
        <span
          id="confluence-parent-help"
          className={`mt-1 block text-xs ${parentId === undefined ? "text-destructive" : "text-muted-foreground"}`}
        >
          {parentId === undefined
            ? "That isn't a page address we can read. Open the page in Confluence and copy the address from your browser."
            : "To put the page under another one, paste that page's address or its number."}
        </span>
      </label>
      <p className="text-muted-foreground">
        Publishing again to the same space updates the same page and adds a version to its history.
        It replaces what is on the page, so keep Confluence notes in comments.
      </p>
      {problem && (
        <p role="alert" className="break-words text-destructive">
          {problem}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          disabled={!spaceKey || parentId === undefined || publishing}
          onClick={() => void publish()}
        >
          <BookUp /> {publishing ? "Publishing…" : "Publish"}
        </Button>
        {publishing && (
          <span role="status" className="text-muted-foreground">
            Keep this page open.
          </span>
        )}
      </div>
    </div>
  );
}

function Result({ result, onAgain }: { result: PublishResult; onAgain: () => void }) {
  return (
    <div className="space-y-3 text-sm">
      <p role="status" className="break-words">
        {result.outcome === "created" ? "Published as a new page: " : "Updated the page: "}
        <b className="font-semibold">{result.title}</b>
      </p>
      {result.note && (
        <p role="alert" className="rounded-md bg-[#fff7e6] px-3 py-2">
          {result.note}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm">
          <a href={result.url} target="_blank" rel="noreferrer">
            <ExternalLink /> Open in Confluence
          </a>
        </Button>
        <Button size="sm" variant="outline" onClick={onAgain}>
          Publish again
        </Button>
      </div>
    </div>
  );
}
