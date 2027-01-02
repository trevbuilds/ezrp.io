import { Link } from "@tanstack/react-router";
import { Bookmark, BookmarkCheck, Link2, MessageSquare, Pencil, ThumbsDown, ThumbsUp } from "lucide-react";
import { useEffect, useState } from "react";

import { StepChatBody } from "@/components/StepChat";
import { guideBySlug, type Guide } from "@/content/guides";
import { useAuth } from "@/lib/auth";
import { SignInButton } from "@/components/SignInButton";
import type { CommentRow } from "@/lib/library/feedback.functions";
import { supabase } from "@/integrations/supabase/client";
import { setGuideNote, useGuideNote, useNotedGuides, useShelf } from "@/lib/library/my-library";

/** Which wiki tools have their database tables yet; a form that would only error stays hidden. */
export function useWikiReady(): { feedback: boolean; comments: boolean } {
  const [ready, setReady] = useState({ feedback: false, comments: false });
  useEffect(() => {
    let live = true;
    import("@/lib/library/feedback.functions")
      .then((m) => m.guideWikiReady())
      .then((r) => live && setReady(r))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return ready;
}

/**
 * Wiki-style tools for a guide page: save it, copy its link, ask the library
 * about it, keep private notes, say if it helped, and suggest an edit.
 */

const btn =
  "inline-flex min-h-10 items-center gap-2 rounded border border-border px-3.5 py-2 font-display text-sm font-semibold transition hover:border-primary";

export function GuideActions({ guide }: { guide: Guide }) {
  const shelf = useShelf();
  const saved = shelf.saved.includes(guide.slug);
  const { feedback } = useWikiReady();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.split("#")[0]!);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked: the address bar still has the link.
    }
  };
  return (
    <>
      <button
        type="button"
        onClick={() => shelf.toggle(guide.slug)}
        aria-pressed={saved}
        className={`${btn} ${saved ? "border-primary bg-primary/5" : ""}`}
      >
        {saved ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
        {saved ? "Saved" : "Save"}
      </button>
      <button type="button" onClick={() => void copy()} className={btn}>
        <Link2 className="size-4" />
        {copied ? "Link copied" : "Copy link"}
      </button>
      <a href="#ask" className={btn}>
        <MessageSquare className="size-4" />
        Ask
      </a>
      {feedback && (
        <a href="#suggest-edit" className={btn}>
          <Pencil className="size-4" />
          Suggest an edit
        </a>
      )}
    </>
  );
}

export function GuideAsk({ guide }: { guide: Guide }) {
  return (
    <section id="ask" className="panel mt-12 scroll-mt-24 rounded-lg p-5 print:hidden">
      <h2 className="text-base font-semibold">Ask about {guide.topic}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Answers come from the guides in the library, with links. Ask it to explain a term, compare
        options, or say what this means for your project.
      </p>
      <div className="mt-3 flex max-h-[32rem] min-h-[16rem] flex-col">
        <StepChatBody
          step="library"
          inlined
          about={{ slug: guide.slug, topic: guide.topic }}
          starterLines={[
            `What are the common mistakes with ${guide.topic}?`,
            `What should I decide first in ${guide.topic}?`,
            `Explain ${guide.topic} in plain words.`,
          ]}
          placeholder={`Ask about ${guide.topic}`}
          className="flex-1"
        />
      </div>
    </section>
  );
}

export function GuideNotes({ guide }: { guide: Guide }) {
  const stored = useGuideNote(guide.slug);
  const [text, setText] = useState(stored);
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (!touched) setText(stored);
  }, [stored, touched]);
  useEffect(() => {
    setTouched(false);
  }, [guide.slug]);
  return (
    <section id="my-notes" className="mt-8 scroll-mt-24 rounded-lg border border-border p-5 print:hidden">
      <h2 className="text-base font-semibold">My notes</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Private to you and kept in this browser only. Nobody else sees them.
      </p>
      <textarea
        value={text}
        onChange={(e) => {
          setTouched(true);
          setText(e.target.value);
          setGuideNote(guide.slug, e.target.value);
        }}
        rows={4}
        aria-label={`My notes on ${guide.topic}`}
        placeholder="What to remember, question for the team, decision to make…"
        className="mt-3 w-full resize-y rounded-md border border-border bg-background px-3 py-2 text-sm"
      />
    </section>
  );
}

type Sent = "idle" | "sending" | "sent" | "error";

async function send(input: {
  slug: string;
  kind: "helpful" | "not_helpful" | "comment" | "suggestion";
  section?: string;
  body?: string;
  contact?: string;
  website?: string;
}) {
  const { sendGuideFeedback } = await import("@/lib/library/feedback.functions");
  await sendGuideFeedback({ data: input });
}

export function GuideFeedback({
  guide,
  sections,
}: {
  guide: Guide;
  sections: { id: string; label: string }[];
}) {
  const ready = useWikiReady();
  const [vote, setVote] = useState<"helpful" | "not_helpful" | null>(null);
  const [mode, setMode] = useState<"suggestion" | "comment">("suggestion");
  const [section, setSection] = useState("");
  const [body, setBody] = useState("");
  const [contact, setContact] = useState("");
  const [trap, setTrap] = useState("");
  const [state, setState] = useState<Sent>("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    setVote(null);
    setBody("");
    setState("idle");
  }, [guide.slug]);

  const rate = (kind: "helpful" | "not_helpful") => {
    setVote(kind);
    void send({ slug: guide.slug, kind }).catch(() => {});
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      await send({
        slug: guide.slug,
        kind: mode,
        section,
        body,
        contact,
        website: trap,
      });
      setState("sent");
      setBody("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send that.");
      setState("error");
    }
  };

  if (!ready.feedback) return null;

  const chip = (on: boolean) =>
    `inline-flex min-h-10 items-center gap-2 rounded border px-3.5 py-2 text-sm font-semibold transition ${
      on ? "border-primary bg-primary/5" : "border-border hover:border-primary"
    }`;

  return (
    <section
      id="suggest-edit"
      className="panel mt-12 scroll-mt-24 rounded-lg p-5 print:hidden"
      aria-labelledby="feedback-h"
    >
      <h2 id="feedback-h" className="text-base font-semibold">
        Help improve this guide
      </h2>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">Was this guide useful?</span>
        <button
          type="button"
          onClick={() => rate("helpful")}
          aria-pressed={vote === "helpful"}
          className={chip(vote === "helpful")}
        >
          <ThumbsUp className="size-4" /> Yes
        </button>
        <button
          type="button"
          onClick={() => rate("not_helpful")}
          aria-pressed={vote === "not_helpful"}
          className={chip(vote === "not_helpful")}
        >
          <ThumbsDown className="size-4" /> Not quite
        </button>
        {vote && <span className="text-sm text-muted-foreground">Thanks. Tell us more below.</span>}
      </div>

      {state === "sent" ? (
        <div className="mt-5 rounded-md border border-border bg-background p-4 text-sm">
          <p className="font-semibold">Thanks, that's with the team.</p>
          <p className="mt-1 text-muted-foreground">
            Every suggestion is read before the guide changes, and anything that changes a fact
            needs a published source.
          </p>
          <button
            type="button"
            onClick={() => setState("idle")}
            className="mt-3 font-semibold text-primary hover:underline"
          >
            Send another
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="What are you sending?">
            <button
              type="button"
              onClick={() => setMode("suggestion")}
              aria-pressed={mode === "suggestion"}
              className={chip(mode === "suggestion")}
            >
              <Pencil className="size-4" /> Suggest an edit
            </button>
            <button
              type="button"
              onClick={() => setMode("comment")}
              aria-pressed={mode === "comment"}
              className={chip(mode === "comment")}
            >
              <MessageSquare className="size-4" /> Send feedback
            </button>
          </div>
          <label className="block text-sm">
            <span className="font-medium">Which part?</span>
            <select
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm sm:max-w-sm"
            >
              <option value="">The whole guide</option>
              {sections.map((s) => (
                <option key={s.id} value={s.label}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium">
              {mode === "suggestion" ? "What should change?" : "What's your feedback?"}
            </span>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              required
              minLength={5}
              maxLength={3000}
              placeholder={
                mode === "suggestion"
                  ? "What's wrong or missing, what it should say instead, and a link to a source if you have one."
                  : "What worked, what didn't, what you were looking for."
              }
              className="mt-1 w-full resize-y rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium">
              Email <span className="font-normal text-muted-foreground">(optional, only if you'd like a reply)</span>
            </span>
            <input
              type="email"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              maxLength={200}
              autoComplete="email"
              className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm sm:max-w-sm"
            />
          </label>
          {/* Hidden from people; bots fill it in. */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={trap}
            onChange={(e) => setTrap(e.target.value)}
            className="absolute -left-[9999px] h-0 w-0 opacity-0"
            name="website"
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={state === "sending" || body.trim().length < 5}
              className="min-h-10 rounded bg-primary px-4 py-2 font-display text-sm font-semibold text-primary-foreground transition hover:brightness-110 disabled:opacity-50"
            >
              {state === "sending" ? "Sending…" : mode === "suggestion" ? "Send suggestion" : "Send feedback"}
            </button>
            {state === "error" && (
              <span role="alert" className="text-sm text-[oklch(0.45_0.17_27)]">
                {error}
              </span>
            )}
          </div>
        </form>
      )}
    </section>
  );
}

/** Saved and noted guides, for the top of the library index. */
export function MyLibrary() {
  const { saved } = useShelf();
  const noted = useNotedGuides();
  const slugs = [...saved, ...noted.filter((s) => !saved.includes(s))].filter((s) =>
    guideBySlug.has(s),
  );
  if (!slugs.length) return null;
  return (
    <section className="mb-6 rounded-lg border border-border p-4" aria-label="My library">
      <h2 className="text-sm font-semibold">My library</h2>
      <ul className="mt-2 flex flex-wrap gap-2">
        {slugs.map((s) => (
          <li key={s}>
            <Link
              to="/guides/$slug"
              params={{ slug: s }}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-sm hover:border-primary"
            >
              {saved.includes(s) && <BookmarkCheck className="size-3.5 text-primary" />}
              {guideBySlug.get(s)!.topic}
              {noted.includes(s) && <span className="text-xs text-muted-foreground">· note</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Approved comments, and a box for signed-in readers. New comments wait for approval. */
export function GuideComments({ guide }: { guide: Guide }) {
  const ready = useWikiReady();
  const auth = useAuth();
  const [rows, setRows] = useState<Pick<CommentRow, "id" | "author" | "body" | "created_at">[]>([]);
  const [body, setBody] = useState("");
  const [state, setState] = useState<Sent>("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready.comments) return;
    let live = true;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    void (supabase as any)
      .from("guide_comments")
      .select("id, author, body, created_at")
      .eq("slug", guide.slug)
      .eq("status", "approved")
      .order("created_at", { ascending: true })
      .then(({ data }: { data: typeof rows | null }) => live && setRows(data ?? []));
    setState("idle");
    return () => {
      live = false;
    };
  }, [guide.slug, ready.comments]);

  if (!ready.comments) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      const { sendGuideComment } = await import("@/lib/library/feedback.functions");
      await sendGuideComment({ data: { slug: guide.slug, body } });
      setBody("");
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send that.");
      setState("error");
    }
  };

  return (
    <section id="comments" className="mt-12 scroll-mt-24 rounded-lg border border-border p-5 print:hidden">
      <h2 className="text-base font-semibold">
        Comments{rows.length ? ` (${rows.length})` : ""}
      </h2>
      {rows.length > 0 ? (
        <ul className="mt-3 space-y-4">
          {rows.map((c) => (
            <li key={c.id} className="text-sm">
              <p className="font-semibold">
                {c.author || "A reader"}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  {new Date(c.created_at).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" })}
                </span>
              </p>
              <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{c.body}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">No comments yet.</p>
      )}
      {auth.status === "signed-in" ? (
        state === "sent" ? (
          <p className="mt-4 text-sm">
            Thanks. Your comment shows here once it's approved.{" "}
            <button type="button" onClick={() => setState("idle")} className="font-semibold text-primary hover:underline">
              Add another
            </button>
          </p>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-2">
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={3}
              maxLength={2000}
              required
              aria-label="Add a comment"
              placeholder="Add a comment. It appears once it's approved."
              className="w-full resize-y rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={state === "sending" || body.trim().length < 2}
                className="min-h-10 rounded bg-primary px-4 py-2 font-display text-sm font-semibold text-primary-foreground transition hover:brightness-110 disabled:opacity-50"
              >
                {state === "sending" ? "Sending…" : "Post comment"}
              </button>
              {state === "error" && (
                <span role="alert" className="text-sm text-[oklch(0.45_0.17_27)]">
                  {error}
                </span>
              )}
            </div>
          </form>
        )
      ) : auth.status === "signed-out" ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          <span className="text-muted-foreground">Sign in to comment.</span>
          <SignInButton />
        </div>
      ) : null}
    </section>
  );
}
