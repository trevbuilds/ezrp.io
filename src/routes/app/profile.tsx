import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import { ModelPicker } from "@/components/ModelPicker";
import { SignInButton } from "@/components/SignInButton";
import { SiteShell } from "@/components/SiteShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { allIndustries } from "@/content/context";
import { forgetScope } from "@/hooks/use-scope";
import { supabase } from "@/integrations/supabase/client";
import {
  cancelAccountDeletion,
  clearPrefs,
  DEFAULT_PREFS,
  fetchUsage,
  formatDay,
  getPrefs,
  purgeDate,
  requestAccountDeletion,
  RETENTION_DAYS,
  savePrefs,
  signInMethods,
  type Prefs,
} from "@/lib/account";
import { refreshAuth, signOut, useAuth } from "@/lib/auth";
import type { ModelChoice } from "@/lib/ai-model";
import { ROLES } from "@/lib/import/intake-options";
import { MAX_FIRM } from "@/lib/partner";
import { forgetProjectOnSignOut } from "@/lib/saved-projects";

export const Route = createFileRoute("/app/profile")({
  head: () => ({
    meta: [
      { title: "Your profile — Easy Resource Planning" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const auth = useAuth();
  return (
    <SiteShell>
      <div className="mx-auto max-w-4xl px-5 py-10 md:px-8">
        <h1 className="font-display text-3xl font-bold md:text-4xl">Your profile</h1>
        {auth.status === "loading" && (
          <p className="mt-6 text-sm text-muted-foreground">Loading&hellip;</p>
        )}
        {auth.status === "signed-out" && (
          <div className="mt-6 space-y-4">
            <p className="max-w-2xl text-muted-foreground">
              Sign in (free) to keep your projects, set defaults for new ones and see what you have
              used. Without an account, work stays in this tab and is gone when you close it.
            </p>
            <SignInButton className="rounded-md border border-foreground px-4 py-2 text-sm font-semibold">
              Sign in
            </SignInButton>
            <UsagePanel />
          </div>
        )}
        {auth.status === "signed-in" && (
          <>
            <p className="mt-2 text-muted-foreground">{auth.email}</p>
            {auth.deletionRequestedAt && <DeletionNotice at={auth.deletionRequestedAt} />}
            <div className="mt-8 space-y-6">
              <AccountPanel userId={auth.userId} name={auth.name ?? ""} />
              <DefaultsPanel />
              <UsagePanel />
              <DataPanel />
              {!auth.deletionRequestedAt && <DeletePanel />}
            </div>
          </>
        )}
      </div>
    </SiteShell>
  );
}

function Panel({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-white p-5 md:p-6">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      {intro && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{intro}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

const Saved = ({ state }: { state: "idle" | "saving" | "saved" | "error" }) =>
  state === "idle" ? null : (
    <span
      className={`text-sm ${state === "error" ? "text-destructive" : "text-muted-foreground"}`}
      role={state === "error" ? "alert" : undefined}
    >
      {{ saving: "Saving…", saved: "Saved", error: "Couldn’t save. Try again." }[state]}
    </span>
  );

function AccountPanel({ userId, name: current }: { userId: string; name: string }) {
  const [name, setName] = useState(current);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const methods = useQuery({ queryKey: ["sign-in-methods", userId], queryFn: signInMethods });
  const queryClient = useQueryClient();
  const router = useRouter();
  useEffect(() => setName(current), [current]);

  const save = async () => {
    setState("saving");
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ display_name: name.trim() })
        .eq("id", userId);
      if (error) throw error;
      await refreshAuth();
      setState("saved");
    } catch {
      setState("error");
    }
  };

  const leave = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    forgetScope();
    forgetProjectOnSignOut();
    clearPrefs();
    await signOut();
    await router.navigate({ to: "/", replace: true });
  };

  return (
    <Panel title="Account">
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <label htmlFor="profile-name" className="text-sm font-medium">
            Display name
          </label>
          <div className="mt-1.5 flex gap-2">
            <Input
              id="profile-name"
              autoComplete="name"
              maxLength={100}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setState("idle");
              }}
            />
            <Button onClick={() => void save()} disabled={state === "saving" || !name.trim()}>
              Save
            </Button>
          </div>
          <div className="mt-1 h-5">
            <Saved state={state} />
          </div>
        </div>
        <div className="text-sm">
          <p className="font-medium">How you sign in</p>
          <p className="mt-1.5 text-muted-foreground">
            {methods.data?.join(", ") ?? "…"}
            {methods.data?.includes("Email and password") && (
              <>
                {" · "}
                <Link to="/reset-password" className="underline underline-offset-2">
                  Change password
                </Link>
              </>
            )}
          </p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => void leave()}>
            Sign out
          </Button>
        </div>
      </div>
    </Panel>
  );
}

function DefaultsPanel() {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [loaded, setLoaded] = useState(false);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  useEffect(() => {
    void getPrefs().then((p) => {
      setPrefs(p);
      setLoaded(true);
    });
  }, []);
  const set = (patch: Partial<Prefs>) => {
    setPrefs((p) => ({ ...p, ...patch }));
    setState("idle");
  };
  const save = async () => {
    setState("saving");
    try {
      await savePrefs(prefs);
      setState("saved");
    } catch {
      setState("error");
    }
  };
  return (
    <Panel
      title="Defaults for new projects"
      intro="Filled in for you when you start a project, so you answer fewer questions. You can still change them per project."
    >
      <fieldset disabled={!loaded} className="space-y-4">
        <div>
          <p className="text-sm font-medium">Your experience with ERP programmes</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Shapes the short “Best for you” / “Recommended” hint on the model picker.
          </p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {(
              [
                { id: "beginner" as const, label: "Getting started" },
                { id: "experienced" as const, label: "Experienced" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => set({ expertise: opt.id })}
                className={`rounded-full border px-3 py-1 text-sm transition ${
                  prefs.expertise === opt.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border hover:border-primary/60"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm font-medium">AI model</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Auto routes by job. Zippy is quick, Sharp covers most programme work, Atlas takes hard
            edge cases, Vista holds long reads and multi-doc synthesis.
          </p>
          <div className="mt-2">
            <ModelPicker
              value={(prefs.aiModel ?? "auto") as ModelChoice}
              onChange={(aiModel) => set({ aiModel })}
              expertise={prefs.expertise ?? "beginner"}
              disabled={!loaded}
            />
          </div>
        </div>
        <div>
          <p className="text-sm font-medium">Your role</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => set({ role: prefs.role === r ? "" : r })}
                className={`rounded-full border px-3 py-1 text-sm transition ${
                  prefs.role === r
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border hover:border-primary/60"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <label className="text-sm font-medium">
            Organisation
            <Input
              className="mt-1.5 font-normal"
              value={prefs.organisation}
              onChange={(e) => set({ organisation: e.target.value })}
              placeholder="For example Northbank Water"
            />
          </label>
          <label className="text-sm font-medium">
            Industry
            <select
              className="mt-1.5 w-full rounded-md border border-border bg-background px-3 py-2 text-sm font-normal"
              value={prefs.industry}
              onChange={(e) => set({ industry: e.target.value })}
            >
              <option value="">Choose…</option>
              {allIndustries.map((i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="rounded-lg border border-border p-3">
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-[oklch(0.42_0.095_160)]"
              checked={prefs.partner}
              onChange={(e) =>
                set({
                  partner: e.target.checked,
                  ...(e.target.checked ? { shareLessons: false } : {}),
                })
              }
            />
            <span>
              <b className="font-medium">I do this work for clients</b>
              <span className="block text-muted-foreground">
                Your Word, Excel, PowerPoint, PDF and map files carry your firm&rsquo;s name instead
                of our logo and name. The offer to share lessons with the Library is hidden too.
              </span>
            </span>
          </label>
          {prefs.partner && (
            <label className="mt-3 block text-sm font-medium">
              Your firm&rsquo;s name
              <Input
                className="mt-1.5 font-normal"
                maxLength={MAX_FIRM}
                value={prefs.partnerFirm}
                onChange={(e) => set({ partnerFirm: e.target.value })}
                placeholder="Leave empty to show no name"
              />
            </label>
          )}
        </div>
        {!prefs.partner && (
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-[oklch(0.42_0.095_160)]"
              checked={prefs.shareLessons}
              onChange={(e) => set({ shareLessons: e.target.checked })}
            />
            <span>
              <b className="font-medium">Help us learn from my data</b>
              <span className="block text-muted-foreground">
                Default for new projects only — you still confirm per project. Off until you tick
                it. At the end of a project you see exactly what would be shared and can untick
                anything. Names, organisations and figures are taken out first. We never scrape your
                work without this consent; public web harvest is a separate ops queue.
              </span>
            </span>
          </label>
        )}
        <div className="flex items-center gap-3">
          <Button onClick={() => void save()} disabled={state === "saving"}>
            Save defaults
          </Button>
          <Saved state={state} />
        </div>
      </fieldset>
    </Panel>
  );
}

function UsagePanel() {
  const auth = useAuth();
  const usage = useQuery({
    queryKey: ["usage", auth.status === "signed-in" ? auth.userId : "guest"],
    queryFn: fetchUsage,
    staleTime: 30_000,
  });
  const u = usage.data;
  const when = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleString(undefined, {
          weekday: "short",
          hour: "numeric",
          minute: "2-digit",
        })
      : null;
  return (
    <Panel
      title="What you've used"
      intro="Each AI step uses credits, and the free allowance tops up as a rolling week."
    >
      {usage.isPending && <p className="text-sm text-muted-foreground">Loading&hellip;</p>}
      {!usage.isPending && !u && (
        <p className="text-sm text-muted-foreground">Couldn&rsquo;t load this just now.</p>
      )}
      {u && (
        <div className="space-y-4 text-sm">
          <p>
            <span className="rounded bg-muted px-2 py-0.5 font-medium">
              {u.plan === "free" ? (u.signedIn ? "Free account" : "Guest") : u.plan}
            </span>
            <span className="ml-2 text-muted-foreground">
              {u.signedIn
                ? "About two processes end to end a week."
                : "One process end to end. Sign in (free) to double it and keep your work."}{" "}
              Paid plans for more are on the way.
            </span>
          </p>
          <Meter
            label="This week"
            used={u.week.used}
            limit={u.week.limit}
            note={
              u.week.used && when(u.week.resetsAt)
                ? `The oldest use drops off ${when(u.week.resetsAt)}`
                : undefined
            }
          />
          <Meter
            label="This hour"
            used={u.hour.used}
            limit={u.hour.limit}
            note={
              u.hour.used && when(u.hour.resetsAt)
                ? `Frees up from ${when(u.hour.resetsAt)}`
                : undefined
            }
          />
        </div>
      )}
    </Panel>
  );
}

function Meter({
  label,
  used,
  limit,
  note,
}: {
  label: string;
  used: number;
  limit: number | null;
  note?: string | undefined;
}) {
  const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">
          {used} of {limit ?? "unlimited"} credits
        </span>
      </div>
      {limit !== null && (
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
          <div
            className={`h-full rounded-full ${pct >= 90 ? "bg-destructive" : "bg-primary"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
      {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}

function DataPanel() {
  return (
    <Panel title="Your data">
      <ul className="max-w-2xl list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
        <li>
          We keep what was made from your files: the maps, scope, plan and tracker of each project.
          Your files themselves are read in your browser and never saved.
        </li>
        <li>
          Deleted projects are kept for {RETENTION_DAYS} days so you can restore them from{" "}
          <Link to="/app/work" className="text-foreground underline underline-offset-2">
            My work
          </Link>
          , then removed for good.
        </li>
        <li>
          Lessons you opt in to share (&ldquo;help us learn from my data&rdquo;) are anonymised
          before they leave the project and hold nothing that links them to you, so they stay in the
          Library if you delete your account. Without that opt-in, nothing from your project is
          harvested.
        </li>
      </ul>
    </Panel>
  );
}

function DeletePanel() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const on = formatDay(purgeDate(new Date().toISOString()));
  const go = async () => {
    setBusy(true);
    setError(false);
    try {
      await requestAccountDeletion();
    } catch {
      setError(true);
      setBusy(false);
    }
  };
  return (
    <Panel title="Delete your account">
      <p className="max-w-2xl text-sm text-muted-foreground">
        Your account and every project in it are hidden straight away and kept for {RETENTION_DAYS}{" "}
        days in case you change your mind. On {on} they are removed for good: your profile,
        projects, saved scopes and usage history. Sign in before then to restore it.
      </p>
      {!open ? (
        <Button
          variant="outline"
          className="mt-4 border-destructive/50 text-destructive hover:bg-destructive/5"
          onClick={() => setOpen(true)}
        >
          Delete my account
        </Button>
      ) : (
        <div className="mt-4 space-y-3">
          <label className="block text-sm">
            Type <b>delete</b> to confirm
            <Input
              className="mt-1.5 max-w-xs"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoFocus
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={typed.trim().toLowerCase() !== "delete" || busy}
              onClick={() => void go()}
            >
              {busy ? "Deleting…" : "Delete my account"}
            </Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              Couldn&rsquo;t do that just now. Try again.
            </p>
          )}
        </div>
      )}
    </Panel>
  );
}

function DeletionNotice({ at }: { at: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <div
      role="alert"
      className="mt-6 rounded-xl border border-destructive/40 bg-destructive/5 px-5 py-4"
    >
      <p className="font-semibold">
        Your account is set to be deleted on {formatDay(purgeDate(at))}.
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Your projects are hidden and nothing new is saved. Restore it before then to carry on as
        before.
      </p>
      <Button
        size="sm"
        className="mt-3"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          setError(false);
          void cancelAccountDeletion()
            .catch(() => setError(true))
            .finally(() => setBusy(false));
        }}
      >
        {busy ? "Restoring…" : "Restore my account"}
      </Button>
      {error && (
        <p className="mt-2 text-sm text-destructive">Couldn&rsquo;t restore it. Try again.</p>
      )}
    </div>
  );
}
