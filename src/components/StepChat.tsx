import { useLocation, useNavigate } from "@tanstack/react-router";
import { MessageSquare, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import { Activity } from "@/components/Activity";
import { ModelPicker } from "@/components/ModelPicker";
import { Button } from "@/components/ui/button";
import { DEFAULT_PREFS, getPrefs, savePrefs, type Prefs } from "@/lib/account";
import type { ModelChoice } from "@/lib/ai-model";
import { aiFetch } from "@/lib/allowance";
import { useAuth } from "@/lib/auth";
import { openProject } from "@/lib/saved-projects";
import { onProjectReset, sameProject } from "@/lib/import/project-epoch";
import { useSession } from "@/lib/import/session";
import {
  describeEdits,
  doProposal,
  keepNote,
  needsConfirm,
  readMessage,
  type Proposal,
} from "@/lib/import/step-chat";
import { placeAt } from "@/lib/journey";
import { KINDS, stepLabel, stepOf, type Step } from "@/lib/import/step-chat-spec";

/**
 * One chat, the same on every page. On a step (Map, Scope, Plan, Deliver …)
 * it reads and changes that step's own work, always behind a "Do it". In the
 * library it answers from the guides. Click any context point on a programme
 * screen to pin it into the chat (Claude-artefacts style).
 */

/** A clicked item on the page, waiting to be commented on or changed. */
export type ChatPin = { kind: string; id: string; label: string };

let pin: ChatPin | null = null;
const pinListeners = new Set<() => void>();
let openFloating: (() => void) | null = null;

function emitPin() {
  pinListeners.forEach((l) => l());
}

/** Pin a context point and open the step chat for a comment or edit. */
export function pinChatTarget(target: ChatPin) {
  pin = target;
  emitPin();
  openFloating?.();
}

export function clearChatPin() {
  if (!pin) return;
  pin = null;
  emitPin();
}

export function useChatPin(): ChatPin | null {
  return useSyncExternalStore(
    (l) => {
      pinListeners.add(l);
      return () => pinListeners.delete(l);
    },
    () => pin,
    () => null,
  );
}

/**
 * Clickable wrapper: the artefact (scope line, gotcha, task…) opens the
 * scoping chat with that item pinned, so the next message is about it.
 */
export function Commentable({
  kind,
  id,
  label,
  children,
  className = "",
}: {
  kind: string;
  id: string;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  const active = useChatPin();
  const on = active?.kind === kind && active?.id === id;
  return (
    <div
      className={`group/pin relative ${on ? "rounded-md ring-1 ring-primary/50" : ""} ${className}`}
    >
      {children}
      <button
        type="button"
        title={`Comment on ${label}`}
        aria-label={`Comment on ${label}`}
        aria-pressed={on}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (on) clearChatPin();
          else pinChatTarget({ kind, id, label: label.slice(0, 160) });
        }}
        className={`absolute right-1 top-1 z-10 inline-flex size-7 items-center justify-center rounded-md border border-border bg-white text-muted-foreground shadow-sm transition hover:border-primary hover:text-foreground print:hidden ${
          on ? "opacity-100" : "opacity-0 focus-visible:opacity-100 group-hover/pin:opacity-100"
        }`}
      >
        <MessageSquare className="size-3.5" />
      </button>
    </div>
  );
}

export type ChatLine = {
  from: "us" | "you";
  text: string;
  /** A change waiting for the person's yes. */
  proposal?: Proposal;
  /** What was typed, kept with the proposal for when it is carried out. */
  asked?: string;
  /** What happened to that proposal. */
  settled?: "done" | "cancelled";
  /** A project to open, after maps were moved into it. */
  openId?: string;
  /** Web findings from the Library chat, waiting for a pick and a yes. */
  findings?: Findings;
};

export type Findings = {
  query: string;
  results: { url: string; title: string; summary: string; host: string; onList: boolean }[];
  picked: string[];
  settled?: "done" | "cancelled";
};

/** "can we get X into this?", "add Altus PPM", "search the web for…" */
const WEB_ADD_INTENT =
  /\b(add|include|bring|pull|put|get)\b[\s\S]{0,80}\b(into|to|in|on)\b[\s\S]{0,20}\b(this|the library|library|here|ezrp)\b|^\s*(add|include)\b|\b(search|look|find|google)\b[\s\S]{0,30}\b(web|online|internet)\b|\b(go|can you)\s+(find|search|look)\b/i;

// ---------------------------------------------------------------- one conversation per step

const intro: Record<Step, string> = {
  requirements:
    "Ask about the requirements, or reword one, set its priority or add one that's missing. Nothing changes until you say Do it.",
  access:
    "Ask about roles, conflicts and approval limits, or tell us what to change. Nothing changes until you say Do it.",
  config:
    "Ask about the chart of accounts and settings, or record what you decided. Nothing changes until you say Do it.",
  tests: "Ask about the test scenarios and defects, or tell me what to change.",
  people:
    "Ask about who is affected, the training or the messages, or tell us what to change. Nothing changes until you say Do it.",
  cutover:
    "Ask about the runbook, the go or no-go or early support, or tell us what moved. Nothing changes until you say Do it.",
  issues:
    "Add an issue, assumption or question, or say what happened to one. Nothing changes until you say Do it.",
  map: "Answer a question below, or tell us what's wrong or missing, and we'll redraw.",
  scope:
    "Ask about the scope, or tell us what to change: a line's fit, what's in or out, a module. Nothing changes until you say Do it.",
  gotchas:
    "Ask about a gotcha, or say which to carry into the plan and how. Nothing changes until you say Do it.",
  design:
    "Ask about the future state, or change how a system or integration is treated. Nothing changes until you say Do it.",
  plan: "Ask about the plan, or change tasks, risks, gates or constraints. Nothing changes until you say Do it.",
  deliver:
    "Tell us what's moved: tasks done, owners, dates, risks closed. Nothing changes until you say Do it.",
  benefit:
    "Ask about a benefit, or change its owner, baseline, target or status. Nothing changes until you say Do it.",
  project: "Ask about the project, or rename it, describe it or set its sponsor and phase.",
  library:
    "Ask anything about ERP scoping and delivery. Answers come from the guides in the library, with links.",
};

const starters: Record<Step, string[]> = {
  requirements: [
    "Which requirements has nobody agreed?",
    "Add a requirement for two-factor sign-in",
  ],
  access: ["Which roles clash?", "The finance manager approves supplier bank changes"],
  config: ["Which settings block the build?", "We decided on a five-digit natural account"],
  tests: ["Which scenarios matter most?", "What is missing for payments?"],
  people: ["Who is affected most?", "Add a drop-in session in the first week"],
  cutover: ["What can't be undone once it starts?", "Mark the supplier load as done"],
  issues: ["Which issues are overdue?", "Log an issue: the bank hasn't sent the file format"],
  map: [],
  scope: [
    "Take payroll out of scope, we're keeping it as is",
    "Which lines are gaps, and why?",
    "Make the 3-way match line a standard fit",
  ],
  gotchas: ["Which of these should we decide first?", "Carry the tax gotcha in as a risk"],
  design: ["Which integrations still need a decision?", "We're retiring the old AP system"],
  plan: [
    "What's on the critical path?",
    "Add a task to train the AP team before cutover",
    "No go-lives in June or July: end of financial year",
  ],
  deliver: ["Mark the data migration design task done", "Who owns the open high risks?"],
  benefit: ["Which benefits still need a baseline?", "Finance manager owns days to pay"],
  project: ["Rename the project to Finance transformation"],
  library: [
    "We are replacing finance but keeping procurement as-is.",
    "What's involved in Single Touch Payroll?",
    "AP automation after a messy invoice backlog.",
  ],
};

const store = new Map<Step, ChatLine[]>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
// A conversation belongs to its project: opening another one starts afresh, so
// an old "Do it" can't act on the new project. Library questions aren't tied to one.
onProjectReset(() => {
  for (const step of [...store.keys()]) if (step !== "library") store.delete(step);
  emit();
});
const opening = new Map<Step, ChatLine[]>();
/** The conversation so far; the same array until it changes, as React needs. */
function linesOf(step: Step): ChatLine[] {
  const kept = store.get(step);
  if (kept) return kept;
  if (!opening.has(step)) opening.set(step, [{ from: "us", text: intro[step] }]);
  return opening.get(step)!;
}
function setLines(step: Step, update: (cur: ChatLine[]) => ChatLine[]) {
  store.set(step, update(linesOf(step)));
  emit();
}
function useLines(step: Step): ChatLine[] {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => linesOf(step),
    () => linesOf(step),
  );
}

/** How many pages hold the chat inline, so the floating button steps aside. */
let inline = 0;
const inlineListeners = new Set<() => void>();
function useInlineCount() {
  return useSyncExternalStore(
    (l) => {
      inlineListeners.add(l);
      return () => inlineListeners.delete(l);
    },
    () => inline,
    () => 0,
  );
}

// ---------------------------------------------------------------- the body

export function StepChatBody({
  step,
  inlined = false,
  title,
  onNote,
  intercept,
  extra,
  placeholder,
  submitLabel,
  about,
  starterLines,
  className = "",
}: {
  step: Step;
  /** A guide the questions are about, so "this" means that guide. */
  about?: { slug: string; topic: string };
  /** Starter questions to show in place of the step's own. */
  starterLines?: string[];
  /** Shown in a page rather than the floating panel. */
  inlined?: boolean;
  title?: string;
  /** What to do with a fact (the Map step redraws the map it's about). Returns the reply. */
  onNote?: (text: string, reply?: string) => string;
  /** Handles a message without asking, when it returns lines (answering a map's question). */
  intercept?: (text: string) => ChatLine[] | null;
  /** Shown under the conversation, such as a map's open questions. */
  extra?: ReactNode;
  placeholder?: string;
  submitLabel?: string;
  className?: string;
}) {
  const lines = useLines(step);
  const [text, setText] = useState("");
  const [thinking, setThinking] = useState(false);
  const navigate = useNavigate();
  const scroller = useRef<HTMLDivElement>(null);
  const s = useSession();
  const hasWork = s.runs.some((r) => r.status === "done");
  const focused = useChatPin();
  const auth = useAuth();
  const userId = auth.status === "signed-in" ? auth.userId : null;
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [prefsReady, setPrefsReady] = useState(false);

  useEffect(() => {
    if (!inlined) return;
    inline++;
    inlineListeners.forEach((l) => l());
    return () => {
      inline--;
      inlineListeners.forEach((l) => l());
    };
  }, [inlined]);

  useEffect(() => {
    if (!userId) {
      setPrefs(DEFAULT_PREFS);
      setPrefsReady(false);
      return;
    }
    let cancelled = false;
    setPrefsReady(false);
    void getPrefs()
      .then((p) => {
        if (!cancelled) {
          setPrefs(p);
          setPrefsReady(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPrefs(DEFAULT_PREFS);
          setPrefsReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const setModel = (aiModel: ModelChoice) => {
    const next = { ...prefs, aiModel };
    setPrefs(next);
    if (!userId) return;
    void savePrefs(next).catch(() => {
      /* keep local choice; next open reloads from server */
    });
  };

  const lastText = lines[lines.length - 1]?.text;
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [lines.length, lastText, thinking, focused?.id]);

  const add = (...more: ChatLine[]) => setLines(step, (cur) => [...cur, ...more]);

  const withPin = (message: string) => {
    if (!focused)
      return about ? `About the guide "${about.topic}" (guide:${about.slug}): ${message}` : message;
    const kindLabel = KINDS[focused.kind]?.label ?? focused.kind;
    return `About ${kindLabel} "${focused.label}" (${focused.kind}:${focused.id}): ${message}`;
  };

  const pathname = useLocation({ select: (l: { pathname: string }) => l.pathname });

  const askLibrary = async (question: string) => {
    add({ from: "you", text: question });
    // The reply bubble only appears once there is text, so the working state
    // (Activity) shows until then instead of an empty bubble.
    let started = false;
    const replace = (t: string) => {
      if (!started) {
        started = true;
        add({ from: "us", text: t });
        return;
      }
      setLines(step, (cur) => [...cur.slice(0, -1), { from: "us", text: t }]);
    };
    setThinking(true);
    try {
      const res = await aiFetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, screen: pathname }),
      });
      if (!res.ok || !res.body) {
        const raw = await res.text().catch(() => "Request failed");
        let message = raw;
        try {
          message = (JSON.parse(raw) as { message?: string }).message ?? raw;
        } catch {
          /* plain text */
        }
        throw new Error(message);
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let acc = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        acc += value;
        if (!acc.trim()) continue;
        setThinking(false);
        replace(acc);
      }
      if (!acc.trim())
        replace(
          "I couldn't find that in the library yet. Try naming the area, such as finance, procurement or payroll.",
        );
    } catch (error) {
      replace(
        `That didn't go through: ${error instanceof Error ? error.message : "unknown error"}`,
      );
    } finally {
      setThinking(false);
    }
  };

  const findOnWeb = async (question: string) => {
    add({ from: "you", text: question }, { from: "us", text: "Looking on the web for that…" });
    const replace = (line: ChatLine) => setLines(step, (cur) => [...cur.slice(0, -1), line]);
    setThinking(true);
    try {
      const res = await aiFetch("/api/library-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: question.slice(0, 300) }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        message?: string;
        results?: Findings["results"];
      };
      if (!res.ok) throw new Error(body.message ?? "Search failed");
      const results = body.results ?? [];
      if (!results.length) {
        replace({
          from: "us",
          text: "I couldn't find anything usable on the web for that. Try naming the product or topic more specifically.",
        });
        return;
      }
      replace({
        from: "us",
        text: "Here is what I found. Tick the pages worth adding. Nothing goes into the library until you say Do it, and anything added is checked before it is published.",
        findings: { query: question, results, picked: [] },
      });
    } catch (error) {
      replace({
        from: "us",
        text: `That didn't go through: ${error instanceof Error ? error.message : "unknown error"}`,
      });
    } finally {
      setThinking(false);
    }
  };

  const togglePick = (index: number, url: string) =>
    setLines(step, (cur) =>
      cur.map((l, i) => {
        if (i !== index || !l.findings || l.findings.settled) return l;
        const has = l.findings.picked.includes(url);
        const picked = has
          ? l.findings.picked.filter((u) => u !== url)
          : [...l.findings.picked, url].slice(0, 4);
        return { ...l, findings: { ...l.findings, picked } };
      }),
    );

  const decideFindings = async (index: number, go: boolean) => {
    const f = linesOf(step)[index]?.findings;
    if (!f || f.settled) return;
    if (go && !userId) {
      add({
        from: "us",
        text: "Sign in first (top right) and then press Do it again. Suggestions are tied to an account.",
      });
      return;
    }
    setLines(step, (cur) =>
      cur.map((l, i) =>
        i === index && l.findings
          ? { ...l, findings: { ...l.findings, settled: go ? "done" : "cancelled" } }
          : l,
      ),
    );
    if (!go) {
      add({ from: "us", text: "Left the library as it was." });
      return;
    }
    try {
      const res = await aiFetch("/api/library-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: f.query.slice(0, 300), add: f.picked }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        message?: string;
        queued?: number;
        deduped?: number;
        paywalled?: number;
        failed?: string[];
      };
      if (!res.ok) throw new Error(body.message ?? "Request failed");
      const bits = [
        body.queued ? `${body.queued} added for review` : null,
        body.deduped ? `${body.deduped} already suggested` : null,
        body.paywalled ? `${body.paywalled} skipped (behind a paywall)` : null,
        body.failed?.length ? `${body.failed.length} couldn't be read` : null,
      ].filter(Boolean);
      add({
        from: "us",
        text: `${bits.join(", ") || "Nothing was added"}. They appear in the library once reviewed, each with its source.`,
      });
    } catch (err) {
      setLines(step, (cur) =>
        cur.map((l, i) =>
          i === index && l.findings
            ? {
                ...l,
                findings: {
                  query: l.findings.query,
                  results: l.findings.results,
                  picked: l.findings.picked,
                },
              }
            : l,
        ),
      );
      add({
        from: "us",
        text: `That didn't work: ${err instanceof Error ? err.message : String(err)}. Nothing was added.`,
      });
    }
  };

  const send = async (raw?: string) => {
    const typed = (raw ?? text).trim();
    if (!typed || thinking) return;
    if (raw === undefined) setText("");
    const message = withPin(typed);
    const handled = intercept?.(message);
    if (handled) {
      add(...handled);
      clearChatPin();
      return;
    }
    if (step === "library") {
      clearChatPin();
      return WEB_ADD_INTENT.test(typed) ? findOnWeb(message) : askLibrary(message);
    }
    add({
      from: "you",
      text: focused ? `${focused.label} · ${typed}` : typed,
    });
    clearChatPin();
    setThinking(true);
    const here = sameProject();
    let p: Proposal | null = null;
    try {
      p = await readMessage(step, message);
    } catch (err) {
      setThinking(false);
      if (!here()) return;
      // Couldn't read it: on the Map step a fact is still worth keeping.
      if (onNote) {
        add({ from: "us", text: onNote(message) });
        return;
      }
      add({
        from: "us",
        text: `That didn't go through: ${err instanceof Error ? err.message : String(err)}. Nothing was changed.`,
      });
      return;
    }
    setThinking(false);
    if (!here()) return;
    if (needsConfirm(p)) {
      add({
        from: "us",
        text: p.reply || "Here's what I'd change.",
        proposal: p,
        asked: message,
      });
      return;
    }
    if (p.action === "answer") {
      add({ from: "us", text: p.reply || "I don't have an answer for that yet." });
      return;
    }
    // A fact, or a change with nothing to change: keep it as context.
    if (onNote) {
      add({ from: "us", text: onNote(message, p.reply) });
      return;
    }
    keepNote(step, message);
    add({
      from: "us",
      text:
        p.reply ||
        "Thanks, kept as context. Steps made from it now show what changed, with Regenerate.",
    });
  };

  const decide = async (index: number, go: boolean) => {
    const line = linesOf(step)[index];
    if (!line?.proposal || line.settled) return;
    setLines(step, (cur) =>
      cur.map((l, i) => (i === index ? { ...l, settled: go ? "done" : "cancelled" } : l)),
    );
    if (!go) {
      add({ from: "us", text: "Left it as it was." });
      return;
    }
    try {
      const out = await doProposal(line.proposal, line.asked ?? "");
      add({ from: "us", text: out.text, ...(out.openId ? { openId: out.openId } : {}) });
    } catch (err) {
      add({
        from: "us",
        text: `That didn't work: ${err instanceof Error ? err.message : String(err)}. Nothing was changed.`,
      });
    }
  };

  const showStarters =
    lines.length <= 1 &&
    (starterLines ?? starters[step]).length > 0 &&
    (step === "library" || hasWork);

  return (
    <div className={`flex min-h-0 flex-col ${className}`}>
      {title && <p className="shrink-0 text-sm font-medium">{title}</p>}
      <div ref={scroller} className={`min-h-0 flex-1 overflow-y-auto ${title ? "mt-2" : ""}`}>
        <ul className="space-y-2 text-sm">
          {lines.map((l, i) => (
            <li
              key={i}
              className={`whitespace-pre-wrap rounded-lg px-3 py-2 leading-relaxed ${
                l.from === "you"
                  ? "ml-6 bg-primary text-primary-foreground"
                  : "mr-6 bg-background text-foreground"
              }`}
            >
              {l.text}
              {l.proposal && <ProposalCard p={l.proposal} />}
              {l.proposal && !l.settled && (
                <span className="mt-2 flex gap-2">
                  <Button type="button" size="sm" onClick={() => void decide(i, true)}>
                    Do it
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void decide(i, false)}
                  >
                    Cancel
                  </Button>
                </span>
              )}
              {l.findings && (
                <span className="mt-2 block space-y-2">
                  {l.findings.results.map((r) => (
                    <label
                      key={r.url}
                      className="flex cursor-pointer items-start gap-2 rounded-md border border-border bg-white p-2"
                    >
                      <input
                        type="checkbox"
                        className="mt-1 size-4 shrink-0"
                        checked={l.findings!.picked.includes(r.url)}
                        disabled={!!l.findings!.settled}
                        onChange={() => togglePick(i, r.url)}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block break-words font-medium">{r.title}</span>
                        {r.summary && (
                          <span className="block text-muted-foreground">{r.summary}</span>
                        )}
                        <a
                          href={r.url}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="block break-all text-xs text-primary underline-offset-2 hover:underline"
                        >
                          {r.host}
                          {r.onList ? "" : " (unverified source)"}
                        </a>
                      </span>
                    </label>
                  ))}
                  {!l.findings.settled && (
                    <span className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={l.findings.picked.length === 0}
                        onClick={() => void decideFindings(i, true)}
                      >
                        Do it
                        {l.findings.picked.length ? ` (add ${l.findings.picked.length})` : ""}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void decideFindings(i, false)}
                      >
                        Cancel
                      </Button>
                    </span>
                  )}
                </span>
              )}
              {l.openId && (
                <button
                  type="button"
                  onClick={() => {
                    void openProject(l.openId!).then(() => navigate({ to: "/app/map" }));
                  }}
                  className="mt-1.5 block text-xs font-medium text-primary underline underline-offset-2"
                >
                  Open the new project
                </button>
              )}
            </li>
          ))}
          {thinking && (
            <li className="mr-6 rounded-lg bg-background px-3 py-2">
              <Activity
                compact
                words={[
                  "Reading that",
                  "Mulling it over",
                  `Checking your ${stepLabel[step].toLowerCase()}`,
                  "Joining the dots",
                ]}
              />
            </li>
          )}
        </ul>
        {showStarters && (
          <div className="mt-3 space-y-1.5">
            <p className="text-xs text-muted-foreground">Try</p>
            {(starterLines ?? starters[step]).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void send(q)}
                className="block w-full rounded-lg border border-border bg-background px-3 py-2 text-left text-xs hover:border-primary/60"
              >
                {q}
              </button>
            ))}
          </div>
        )}
        {extra}
      </div>
      <form
        className={`sticky bottom-0 z-10 mt-2 shrink-0 border-t border-border bg-surface pt-2 ${
          inlined
            ? "-mx-3 -mb-3 rounded-b-xl px-3 pb-3 shadow-[0_-6px_12px_-8px_rgba(0,0,0,0.15)]"
            : ""
        }`}
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        {focused && (
          <p className="mb-2 flex items-start gap-2 rounded-md border border-primary/30 bg-primary/5 px-2.5 py-1.5 text-xs">
            <MessageSquare className="mt-0.5 size-3.5 shrink-0 text-primary" />
            <span className="min-w-0 flex-1">
              <span className="font-medium text-foreground">
                {KINDS[focused.kind]?.label ?? focused.kind}
              </span>
              <span className="mt-0.5 block truncate text-muted-foreground">{focused.label}</span>
            </span>
            <button
              type="button"
              onClick={clearChatPin}
              className="shrink-0 text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            >
              Clear
            </button>
          </p>
        )}
        {userId && (
          <div className="mb-2">
            <ModelPicker
              variant="compact"
              name={`step-chat-model-${step}`}
              value={(prefs.aiModel ?? "auto") as ModelChoice}
              onChange={setModel}
              expertise={prefs.expertise ?? "beginner"}
              task="chat"
              disabled={!prefsReady}
            />
          </div>
        )}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          rows={2}
          aria-label={`Ask or change: ${stepLabel[step]}`}
          placeholder={
            focused
              ? "Comment or ask for a change about this…"
              : (placeholder ?? placeholders[step])
          }
          className="w-full resize-none rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
        <Button type="submit" size="sm" className="mt-2 w-full" disabled={!text.trim() || thinking}>
          {submitLabel ?? "Send"}
        </Button>
      </form>
    </div>
  );
}

const placeholders: Record<Step, string> = {
  requirements: 'Ask, or ask for a change: "make R-004 a must"',
  access: 'Ask, or ask for a change: "add a payroll approver role"',
  config: 'Ask, or ask for a change: "cost centres stay at four digits"',
  tests: "Make T-03 high priority",
  people: 'Ask, or ask for a change: "train payroll two weeks earlier"',
  cutover: 'Ask, or tell us what moved: "RB-04 is done"',
  issues: 'Ask, or add one: "the test system is down"',
  map: 'Add a fact, or ask for a change: "remove the safety files"',
  scope: 'Ask, or ask for a change: "payroll stays as is"',
  gotchas: 'Ask, or ask for a change: "carry the tax gotcha as a risk"',
  design: 'Ask, or ask for a change: "we keep the expenses app"',
  plan: 'Ask, or ask for a change: "add a task to train AP"',
  deliver: 'Tell us what moved: "UAT plan is done, Priya owns cutover"',
  benefit: 'Ask, or ask for a change: "target 20 days to pay"',
  project: 'Ask, or ask for a change: "sponsor is the CFO"',
  library: "Ask about ERP scoping or delivery",
};

/** What a proposed change touches, so the person knows what "Do it" does. */
function ProposalCard({ p }: { p: Proposal }) {
  if (p.steer) {
    const st = p.steer;
    const verb =
      st.action === "remove_sources" || st.action === "remove_maps"
        ? "Take out"
        : st.action === "split"
          ? `Move to "${st.newProject || "a new project"}"`
          : "Redraw";
    return (
      <Card>
        <span className="font-medium">{verb}</span>
        <span className="mt-1 block space-y-0.5 text-muted-foreground">
          {(st.labels ?? st.maps).map((m) => (
            <span key={m} className="block">
              Map: {m}
            </span>
          ))}
          {st.sources.map((src) => (
            <span key={src} className="block">
              Source: {src}
            </span>
          ))}
        </span>
      </Card>
    );
  }
  if (p.action === "regenerate")
    return (
      <Card>
        <span className="font-medium">
          Make {p.stream ? `the ${p.stream} blueprint` : stepLabel[p.step]} again
        </span>
        <span className="mt-1 block text-muted-foreground">
          With what you said kept as context. The current version is kept under Versions.
        </span>
      </Card>
    );
  return (
    <Card>
      <span className="block space-y-1.5">
        {describeEdits(p.edits).map((l, i) => (
          <span key={i} className="block">
            <span className="font-medium">{l.verb}</span> {l.what}
            {l.detail && <span className="block text-muted-foreground">{l.detail}</span>}
          </span>
        ))}
      </span>
    </Card>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <span className="mt-2 block whitespace-normal rounded-md border border-border bg-surface px-2.5 py-2 text-xs">
      {children}
    </span>
  );
}

// ---------------------------------------------------------------- the floating button

/** The chat on every page: a button bottom right that opens it for the step you're on. */
export function StepChat() {
  const pathname = useLocation({ select: (l: { pathname: string }) => l.pathname });
  const search = useLocation({ select: (l: { searchStr: string }) => l.searchStr });
  const hash = useLocation({ select: (l: { hash: string }) => l.hash });
  const step = stepOf(pathname);
  // The button names the page itself, so it always matches the tab that is open.
  const page = pathname.startsWith("/app/deliverables")
    ? { label: "Deliverables" }
    : placeAt(pathname, Object.fromEntries(new URLSearchParams(search)), hash)?.page;
  const [open, setOpen] = useState(false);
  const inlineCount = useInlineCount();
  const focused = useChatPin();

  useEffect(() => {
    openFloating = () => setOpen(true);
    return () => {
      openFloating = null;
    };
  }, []);

  // A pin from the page opens the floating chat when nothing is inlined.
  useEffect(() => {
    if (focused && inlineCount === 0) setOpen(true);
  }, [focused, inlineCount]);

  if (inlineCount > 0) return null;

  const what =
    step === "library" ? "Ask the library" : `Ask or change · ${page?.label ?? stepLabel[step]}`;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="ezrp-step-chat"
        className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-3 font-display text-sm font-semibold text-primary-foreground shadow-lg transition hover:brightness-110 print:hidden"
      >
        {open ? <X className="size-4" /> : <MessageSquare className="size-4" />}
        <span className="hidden sm:inline">{open ? "Close" : what}</span>
        <span className="sm:hidden">{open ? "Close" : "Chat"}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.aside
            id="ezrp-step-chat"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.18 }}
            className="panel fixed bottom-20 right-5 z-50 flex h-[min(34rem,calc(100dvh-7rem))] w-[min(26rem,calc(100vw-2.5rem))] flex-col rounded-lg bg-surface px-3 pb-3 pt-3 print:hidden"
          >
            <header className="mb-2 shrink-0 border-b border-border pb-2">
              <p className="label-xs">{what}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Click any line, gotcha, system or task on the page to comment on it here.
              </p>
            </header>
            <StepChatBody step={step} className="flex-1" />
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
