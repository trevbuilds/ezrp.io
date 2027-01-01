import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Check, Copy, Download, LogOut, UserMinus, X } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";

import { NeedsMaps, PageHead, Panel } from "@/components/delivery";
import { box, Chip } from "@/components/fields";
import { SignInButton } from "@/components/SignInButton";
import { SiteShell } from "@/components/SiteShell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { logActivity } from "@/lib/import/activity";
import {
  approvables,
  approvalsBook,
  latestWords,
  standing,
  standingLabel,
  type Approvable,
  type Standing,
} from "@/lib/import/approvals";
import { useSession } from "@/lib/import/session";
import { hasWork, saveForSharing, startNewProject, useOpenProject } from "@/lib/saved-projects";
import {
  approvalsKey,
  cleanEmail,
  decide,
  invite,
  isEmail,
  leaveProject,
  listApprovals,
  listMembers,
  membersKey,
  notSwitchedOn,
  removeMember,
  renewLink,
  roleLabel,
  roleMeans,
  setRole,
  SHARE_ROLES,
  signedBy,
  type Approval,
  type Member,
  type ShareRole,
} from "@/lib/sharing";

export const Route = createFileRoute("/app/sharing")({
  head: () => ({ meta: [{ title: "Sharing and approvals · ezrp" }] }),
  component: SharingPage,
});

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

function SharingPage() {
  const s = useSession();
  const auth = useAuth();
  const open = useOpenProject();
  if (!hasWork(s))
    return (
      <SiteShell>
        <div className="px-5 py-12">
          <NeedsMaps />
        </div>
      </SiteShell>
    );
  return (
    <SiteShell>
      <div className="mx-auto max-w-[1200px] space-y-6 px-5 py-8 md:px-8">
        <PageHead
          eyebrow="Project"
          title="Sharing and approvals"
          sub="Bring other people into this project, and keep a record of who approved what. Names and times on an approval come from the sign-in, not from typing."
        />
        {auth.status === "signed-in" ? (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <People me={auth.userId} projectId={open?.saved ? open.id : null} role={open?.role} />
            <Approvals projectId={open?.saved ? open.id : null} role={open?.role} />
          </div>
        ) : (
          <Panel title="Sign in to share">
            <p className="text-sm text-muted-foreground">
              A project has to be saved to your account before anybody else can open it.
            </p>
            <SignInButton className="mt-3 border border-border">Sign in</SignInButton>
          </Panel>
        )}
      </div>
    </SiteShell>
  );
}

const Soft = ({ children }: { children: ReactNode }) => (
  <p className="text-sm text-muted-foreground">{children}</p>
);

const trouble = (error: unknown) =>
  notSwitchedOn(error)
    ? "Sharing isn't switched on for this site yet."
    : "Couldn't load this just now. Reload the page to try again.";

// ---------------------------------------------------------------- people

function People({
  me,
  projectId,
  role,
}: {
  me: string;
  projectId: string | null;
  role: ShareRole | undefined;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const owner = !role;
  const { data: members, error } = useQuery({
    queryKey: membersKey(projectId ?? ""),
    queryFn: () => listMembers(projectId!),
    enabled: !!projectId,
  });
  const [email, setEmail] = useState("");
  const [as, setAs] = useState<ShareRole>("view");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [made, setMade] = useState<{ email: string; link: string } | null>(null);
  const [asking, setAsking] = useState<string | null>(null);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setProblem(null);
    try {
      await work();
    } catch (e) {
      console.error(e);
      setProblem(
        notSwitchedOn(e)
          ? "Sharing isn't switched on for this site yet."
          : (e as { code?: string }).code === "23505"
            ? "That address is already on this project."
            : "That didn't work. Try again.",
      );
    } finally {
      setBusy(false);
      if (projectId) void queryClient.invalidateQueries({ queryKey: membersKey(projectId) });
    }
  };

  const send = (e: FormEvent) => {
    e.preventDefault();
    const to = cleanEmail(email);
    if (!isEmail(to)) {
      setProblem("Enter their full email address.");
      return;
    }
    void run(async () => {
      const id = await saveForSharing();
      if (!id) throw new Error("Not saved yet");
      const link = await invite(id, to, as);
      setMade({ email: to, link });
      setEmail("");
      logActivity("shared", "Project", `Invited ${to} (${roleLabel[as].toLowerCase()})`);
      void queryClient.invalidateQueries({ queryKey: membersKey(id) });
    });
  };

  return (
    <Panel
      title="People"
      aside={members?.length ? `${members.length + 1} on this project` : undefined}
    >
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {trouble(error)}
        </p>
      ) : (
        <div className="space-y-5">
          {owner && (
            <form onSubmit={send} className="space-y-3">
              <label className="block text-[12px] text-muted-foreground">
                Their email address
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@organisation.gov.au"
                  autoComplete="off"
                  className={box}
                />
              </label>
              <fieldset className="space-y-1.5">
                <legend className="text-[12px] text-muted-foreground">What they can do</legend>
                {SHARE_ROLES.map((r) => (
                  <label key={r} className="flex items-start gap-2 text-sm">
                    <input
                      type="radio"
                      name="role"
                      checked={as === r}
                      onChange={() => setAs(r)}
                      className="mt-1 accent-[oklch(0.42_0.095_160)]"
                    />
                    <span className="min-w-0">
                      <b className="font-medium">{roleLabel[r]}.</b>{" "}
                      <span className="text-muted-foreground">{roleMeans[r]}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              <p className="text-[12.5px] text-muted-foreground">
                They see the whole project, including quotes from your notes and the activity log.
                The files you dropped in are never saved, so those stay with you.
              </p>
              <Button type="submit" size="sm" disabled={busy || !email.trim()}>
                Make a link for them
              </Button>
            </form>
          )}
          {problem && (
            <p role="alert" className="text-sm text-destructive">
              {problem}
            </p>
          )}
          {made && <NewLink {...made} onDone={() => setMade(null)} />}
          <ul className="divide-y divide-border/70 border-t border-border/70">
            <li className="py-2.5 text-sm">
              <b className="font-medium">{owner ? "You" : "The owner"}</b>
              <span className="block text-muted-foreground">
                Can do everything, including approve and share
              </span>
            </li>
            {(members ?? []).map((m) => (
              <PersonRow
                key={m.id}
                m={m}
                mine={m.userId === me}
                owner={owner}
                busy={busy}
                asking={asking === m.id}
                onAsk={(on) => setAsking(on ? m.id : null)}
                onRole={(r) =>
                  void run(async () => {
                    await setRole(m.id, r);
                    logActivity(
                      "share-changed",
                      "Project",
                      `Changed ${m.email} to ${roleLabel[r].toLowerCase()}`,
                    );
                  })
                }
                onRenew={() =>
                  void run(async () => setMade({ email: m.email, link: await renewLink(m.id) }))
                }
                onRemove={() =>
                  void run(async () => {
                    await removeMember(m.id);
                    setAsking(null);
                    setMade((x) => (x?.email === m.email ? null : x));
                    logActivity("share-removed", "Project", `Took ${m.email} off the project`);
                  })
                }
              />
            ))}
          </ul>
          {!owner && projectId && (
            <div className="border-t border-border/70 pt-3">
              {asking === "leave" ? (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-muted-foreground">
                    Leave this project? You'll need a new link to come back.
                  </span>
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        await leaveProject(projectId);
                        startNewProject({ discard: true });
                        void queryClient.invalidateQueries({ queryKey: ["saved-projects"] });
                        void navigate({ to: "/app/work" });
                      })
                    }
                  >
                    Leave
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setAsking(null)}>
                    Stay
                  </Button>
                </div>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setAsking("leave")}>
                  <LogOut /> Leave this project
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}

function NewLink({ email, link, onDone }: { email: string; link: string; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="space-y-2 rounded-lg border border-primary/40 bg-[#eaf4ee] p-3 text-sm">
      <p>
        <b className="font-medium">Send this link to {email}.</b> We don't email it for you. It
        works once, for that address, for 14 days, and can't be shown again after this.
      </p>
      <input
        readOnly
        value={link}
        aria-label="Invitation link"
        onFocus={(e) => e.currentTarget.select()}
        className={`${box} font-mono text-[12px]`}
      />
      <p className="text-[12.5px] text-muted-foreground">
        They sign in with Google using that address, so it has to be a Google account.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={() =>
            void navigator.clipboard.writeText(link).then(
              () => setCopied(true),
              () => setCopied(false),
            )
          }
        >
          {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy link"}
        </Button>
        <Button size="sm" variant="ghost" onClick={onDone}>
          Done
        </Button>
      </div>
    </div>
  );
}

function PersonRow({
  m,
  mine,
  owner,
  busy,
  asking,
  onAsk,
  onRole,
  onRenew,
  onRemove,
}: {
  m: Member;
  mine: boolean;
  owner: boolean;
  busy: boolean;
  asking: boolean;
  onAsk: (on: boolean) => void;
  onRole: (r: ShareRole) => void;
  onRenew: () => void;
  onRemove: () => void;
}) {
  const waiting = !m.acceptedAt;
  const late = waiting && new Date(m.expiresAt) < new Date();
  return (
    <li className="space-y-2 py-2.5 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <b className="block break-words font-medium">
            {m.name ?? m.email}
            {mine && " (you)"}
          </b>
          <span className="block break-words text-muted-foreground">
            {m.name ? `${m.email} · ` : ""}
            {waiting
              ? late
                ? "Link ran out before they joined"
                : `Hasn't joined yet, link lasts until ${day(m.expiresAt)}`
              : `Joined ${day(m.acceptedAt!)}`}
          </span>
        </div>
        {owner ? (
          <select
            aria-label={`What ${m.email} can do`}
            value={m.role}
            disabled={busy}
            onChange={(e) => onRole(e.target.value as ShareRole)}
            className="rounded-md border border-border bg-white px-2 py-1 text-[13px]"
          >
            {SHARE_ROLES.map((r) => (
              <option key={r} value={r}>
                {roleLabel[r]}
              </option>
            ))}
          </select>
        ) : (
          <span className="text-muted-foreground">{roleLabel[m.role]}</span>
        )}
      </div>
      {owner && (
        <div className="flex flex-wrap items-center gap-2">
          {asking ? (
            <>
              <span className="text-muted-foreground">
                They lose access straight away. What they approved stays on record.
              </span>
              <Button size="sm" variant="destructive" disabled={busy} onClick={onRemove}>
                Take off
              </Button>
              <Button size="sm" variant="ghost" onClick={() => onAsk(false)}>
                Cancel
              </Button>
            </>
          ) : (
            <>
              {waiting && (
                <Button size="sm" variant="outline" disabled={busy} onClick={onRenew}>
                  New link
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => onAsk(true)}>
                <UserMinus /> Take off
              </Button>
            </>
          )}
        </div>
      )}
    </li>
  );
}

// ---------------------------------------------------------------- approvals

const TONE: Record<Standing, string> = {
  none: "bg-muted text-muted-foreground",
  approved: "bg-[#e7f6ec] text-[#1f7a45]",
  declined: "bg-[#ffe1e1] text-[#b42323]",
  changed: "bg-[#fff1c2] text-[#7a5a00]",
};

function Approvals({ projectId, role }: { projectId: string | null; role: ShareRole | undefined }) {
  const s = useSession();
  const queryClient = useQueryClient();
  const [show, setShow] = useState<"all" | Standing>("all");
  const { data, error } = useQuery({
    queryKey: approvalsKey(projectId ?? ""),
    queryFn: () => listApprovals(projectId!),
    enabled: !!projectId,
    refetchInterval: 60_000,
  });
  const all = data ?? [];
  const items = approvables(s).map((x) => ({ x, is: standing(x, all) }));
  const canDecide = !role || role === "approve";
  const count = (k: Standing) => items.filter((i) => i.is === k).length;
  const rows = items.filter((i) => show === "all" || i.is === show);
  const groups = [...new Set(rows.map((i) => i.x.group))];

  const download = async () => {
    const { downloadXlsx, exportStem } = await import("@/lib/xlsx-write");
    const book = approvalsBook(s, all);
    downloadXlsx(
      `${exportStem(s.intake.organisation || "project", "approvals")}.xlsx`,
      book.sheets,
      book.readme,
    );
  };

  return (
    <Panel
      title="Approvals"
      aside={`${count("approved")} of ${items.length} approved as they stand`}
    >
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {trouble(error)}
        </p>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Chip on={show === "all"} n={items.length} onClick={() => setShow("all")}>
              All
            </Chip>
            {(["none", "changed", "declined", "approved"] as const).map((k) =>
              count(k) || show === k ? (
                <Chip key={k} on={show === k} n={count(k)} onClick={() => setShow(k)}>
                  {standingLabel[k]}
                </Chip>
              ) : null,
            )}
            <Button size="sm" variant="outline" className="ml-auto" onClick={() => void download()}>
              <Download /> Excel
            </Button>
          </div>
          <Soft>
            {canDecide
              ? "Open a piece, read it, then approve or decline it. If it changes afterwards it comes back here to look at again."
              : "The owner and the people who can approve decide these. If a piece changes afterwards it shows here."}
          </Soft>
          {groups.map((g) => (
            <section key={g}>
              <h3 className="text-[13px] font-semibold">{g}</h3>
              <ul className="mt-1 divide-y divide-border/70 border-t border-border/70">
                {rows
                  .filter((i) => i.x.group === g)
                  .map(({ x, is }) => (
                    <ApprovalRow
                      key={`${x.item}:${x.print}`}
                      x={x}
                      is={is}
                      words={latestWords(x.item, all)}
                      canDecide={canDecide && !!projectId && !!data}
                      onDecide={async (decision, note) => {
                        await decide(projectId!, {
                          item: x.item,
                          title: `${x.group}: ${x.title}`,
                          fingerprint: x.print,
                          decision,
                          note,
                        });
                        await queryClient.invalidateQueries({ queryKey: approvalsKey(projectId!) });
                      }}
                    />
                  ))}
              </ul>
            </section>
          ))}
          {!rows.length && <Soft>Nothing here with that filter.</Soft>}
        </div>
      )}
    </Panel>
  );
}

function ApprovalRow({
  x,
  is,
  words,
  canDecide,
  onDecide,
}: {
  x: Approvable;
  is: Standing;
  words: Approval[];
  canDecide: boolean;
  onDecide: (d: "approved" | "declined", note: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const go = async (d: "approved" | "declined") => {
    if (d === "declined" && !note.trim()) {
      setFailed("Say what needs to change, so the editors know.");
      return;
    }
    setBusy(true);
    setFailed(null);
    try {
      await onDecide(d, note);
      setOpen(false);
      setNote("");
    } catch (e) {
      console.error(e);
      setFailed("That wasn't recorded. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <li className="space-y-2 py-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-56">
          <Link to={x.to} className="break-words font-medium hover:underline">
            {x.title}
          </Link>
          {words.map((w) => (
            <p key={w.id} className="break-words text-[13px] text-muted-foreground">
              {w.decision === "approved" ? "Approved" : "Declined"} by {signedBy(w)}, {when(w.at)}
              {w.fingerprint !== x.print && ", before the latest changes"}
              {w.note && <span className="block text-foreground">{w.note}</span>}
            </p>
          ))}
        </div>
        <span className={`rounded px-1.5 py-0.5 text-[12px] font-medium ${TONE[is]}`}>
          {standingLabel[is]}
        </span>
        {canDecide && !open && (
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            Decide
          </Button>
        )}
      </div>
      {open && (
        <div data-own-box className="space-y-2 rounded-lg bg-muted/60 p-3">
          <label className="block text-[12px] text-muted-foreground">
            Note (needed if you decline)
            <textarea
              rows={2}
              maxLength={2000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="For example: approved for the June workshop, credit limits to follow"
              className={box}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={busy} onClick={() => void go("approved")}>
              <Check /> Approve
            </Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => void go("declined")}>
              <X /> Decline
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
          {failed && (
            <p role="alert" className="text-[13px] text-destructive">
              {failed}
            </p>
          )}
        </div>
      )}
    </li>
  );
}
