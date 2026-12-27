import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, FileSpreadsheet, FileText, Loader2, Plus, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ErrorNote, PageHead, Panel } from "@/components/delivery";
import { SiteShell } from "@/components/SiteShell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { ReadCancelled } from "@/lib/import/ai-read";
import { sameProject } from "@/lib/import/project-epoch";
import {
  addAsk,
  addFiles,
  approve,
  canApprove,
  draftable,
  draftAnswers,
  editAnswer,
  isClientProject,
  NO_FILES,
  readRequest,
  removeAsk,
  removeFile,
  reopen,
  setAbout,
  unreadParts,
  useRespondRun,
  type About,
  type Ask,
  type Pile,
} from "@/lib/import/respond";
import { getSession, useSession } from "@/lib/import/session";
import { canHarvest } from "@/lib/import/unknowns";
import { ACCEPTED, readWorkbook, type Workbook } from "@/lib/import/workbook";
import { usePartner } from "@/lib/partner";
import { projectTitle, startNewProject } from "@/lib/saved-projects";
import { exportStem } from "@/lib/xlsx-write";

const ABOUT =
  "For vendors, implementation partners and consultants: list every question in a buyer’s request and draft answers from your own files, each with its source.";

export const Route = createFileRoute("/app/respond")({
  head: () => ({
    meta: [
      { title: "Answer a request — EZRP" },
      { name: "description", content: ABOUT },
      { property: "og:title", content: "Answer a request — EZRP" },
      { property: "og:description", content: ABOUT },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RespondPage,
});

function RespondPage() {
  const s = useSession();
  return (
    <SiteShell wide>
      <div className="w-full max-w-none space-y-5 px-4 py-4 md:px-6">
        <PageHead
          eyebrow="For vendors and partners"
          title="Answer a request"
          sub="For an RFI, RFP, tender or quotation you have been sent. Drafts come only from the files you add under Your material."
          actions={s.response?.asks.length ? <Downloads /> : undefined}
        />
        {isClientProject(s) ? <KeptApart /> : <Work />}
      </div>
    </SiteShell>
  );
}

/** A mapped project is open. Its notes must not reach a bid, so a response starts on its own. */
function KeptApart() {
  const signedIn = useAuth().status === "signed-in";
  return (
    <Panel title="A response gets a project of its own">
      <p className="max-w-2xl text-sm">
        You have <b>{projectTitle(getSession())}</b> open. Its notes, maps and scope are never used
        to answer a request, so client work can&rsquo;t end up in a bid.{" "}
        {signedIn
          ? "It stays in Your projects."
          : "You aren’t signed in, so starting a response clears it from this tab. Sign in first to keep it."}
      </p>
      <Button className="mt-3" onClick={() => startNewProject()}>
        {signedIn ? "Start a response" : "Clear my work and start a response"}
      </Button>
    </Panel>
  );
}

function Work() {
  const s = useSession();
  useAuth();
  const run = useRespondRun();
  const files = s.responseFiles ?? NO_FILES;
  const unread = unreadParts(s).length;
  const asks = s.response?.asks ?? [];
  const todo = draftable(s).length;
  const allowed = canHarvest();
  return (
    <>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <FilePile
          pile="request"
          title="1. The request"
          about="The RFI, RFP or tender, with its schedules, response sheet and any addenda."
          books={files.request}
        />
        <FilePile
          pile="own"
          title="2. Your material"
          about="Past responses, capability statements, product documents and policies. Remove what you wouldn’t want quoted."
          books={files.own}
        />
      </div>

      {(files.request.length > 0 || asks.length > 0) && (
        <div className="flex flex-wrap items-center gap-3">
          {unread > 0 && (
            <Button disabled={!!run.working || !allowed} onClick={() => void readRequest()}>
              {run.working === "reading" ? <Loader2 className="animate-spin" /> : null}
              {asks.length ? "Read the new files" : "List every question"}
            </Button>
          )}
          {todo > 0 && (
            <Button
              variant={unread > 0 ? "outline" : "default"}
              disabled={!!run.working || !allowed || !files.own.length}
              onClick={() => void draftAnswers()}
            >
              {run.working === "drafting" ? <Loader2 className="animate-spin" /> : null}
              Draft {todo} answer{todo === 1 ? "" : "s"}
            </Button>
          )}
          <p role="status" className="min-w-0 text-sm text-muted-foreground">
            {run.working
              ? `${run.text}…`
              : !allowed && (unread > 0 || todo > 0)
                ? "Sign in to have files read and answers drafted."
                : todo > 0 && !files.own.length
                  ? asks.some((a) => a.backing.length)
                    ? "Files aren’t saved with a project. Add your material again to draft more."
                    : "Add your material to draft answers."
                  : ""}
          </p>
        </div>
      )}
      {run.error && (
        <ErrorNote
          text={run.error}
          onRetry={() => void (unread > 0 ? readRequest() : draftAnswers())}
        />
      )}
      {run.cut && (
        <p className="rounded-lg border border-border bg-white p-3 text-sm text-[#1a1a1a]">
          {run.cut}
        </p>
      )}

      {s.response && asks.length > 0 && (
        <>
          <Facts about={s.response.about} rules={s.response.rules} />
          <Answers asks={asks} />
        </>
      )}
    </>
  );
}

// ---------------------------------------------------------------- files

function FilePile({
  pile,
  title,
  about,
  books,
}: {
  pile: Pile;
  title: string;
  about: string;
  books: Workbook[];
}) {
  const input = useRef<HTMLInputElement>(null);
  const stop = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  useEffect(() => () => stop.current?.abort(new ReadCancelled()), []);

  async function load(files: File[]) {
    if (!files.length || busy) return;
    const here = sameProject();
    const ctl = new AbortController();
    stop.current = ctl;
    const bad: string[] = [];
    setProblems([]);
    for (const f of files) {
      setBusy(`Reading ${f.name}…`);
      try {
        const wb = await readWorkbook(f, { signal: ctl.signal });
        if (!here()) break;
        if (wb.sheets.some((x) => x.rows.length)) addFiles(pile, [wb]);
        else bad.push(`${f.name} looks empty.`);
      } catch (err) {
        if (ctl.signal.aborted) break;
        bad.push(err instanceof Error ? err.message : `Couldn’t read ${f.name}.`);
      }
    }
    setBusy("");
    setProblems(bad);
  }

  return (
    <Panel title={title}>
      <p className="text-sm text-muted-foreground">{about}</p>
      <button
        type="button"
        disabled={!!busy}
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void load([...e.dataTransfer.files]);
        }}
        className={`mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-5 text-sm transition ${
          over ? "border-primary bg-primary/5" : "border-[#b9c4be] hover:border-primary"
        }`}
      >
        {busy ? (
          <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />
        ) : (
          <Upload className="size-4 shrink-0" aria-hidden />
        )}
        <span className="min-w-0 break-words">{busy || "Drop files here, or choose them"}</span>
      </button>
      <input
        ref={input}
        type="file"
        multiple
        accept={ACCEPTED}
        className="hidden"
        aria-label={title}
        onChange={(e) => {
          void load([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      {problems.map((p) => (
        <p key={p} role="alert" className="mt-2 text-sm text-destructive">
          {p}
        </p>
      ))}
      {books.length > 0 && (
        <ul className="mt-3 divide-y divide-[#eef1ef] text-sm">
          {books.map((b) => (
            <li key={b.fileName} className="flex items-center justify-between gap-3 py-1.5">
              <span className="min-w-0 break-words">{b.fileName}</span>
              <button
                type="button"
                aria-label={`Remove ${b.fileName}`}
                onClick={() => removeFile(pile, b.fileName)}
                className="shrink-0 rounded p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

// ---------------------------------------------------------------- the request in brief

/** Field, label, and an example of what goes there. */
const FACTS: [keyof About, string, string][] = [
  ["buyer", "Buyer", "Northbank Water"],
  ["title", "Request", "ERP replacement, RFT 2027-04"],
  ["due", "Responses due", "2 pm, 1 April 2027"],
  ["questionsDue", "Questions due", "5 pm, 12 March 2027"],
  ["contact", "Contact", "tenders@example.com.au"],
  ["submit", "How to submit", "upload to the tender portal"],
];

function Facts({ about, rules }: { about: About; rules: { text: string; at: string }[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Panel title="The request in brief" aside="Check these against the request">
        <dl className="space-y-2">
          {FACTS.map(([k, label, eg]) => (
            <div
              key={k}
              className="grid grid-cols-1 gap-1 text-sm sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-center"
            >
              <dt className="text-muted-foreground">{label}</dt>
              <dd>
                <input
                  aria-label={label}
                  value={about[k]}
                  placeholder={`Not found. For example: ${eg}`}
                  onChange={(e) => setAbout(k, e.target.value)}
                  className="w-full min-w-0 rounded-md border border-border bg-background px-2.5 py-1.5 text-foreground"
                />
              </dd>
            </div>
          ))}
        </dl>
      </Panel>
      <Panel title="Conditions to meet" aside={rules.length ? String(rules.length) : undefined}>
        {rules.length ? (
          <ul className="max-h-72 list-disc space-y-1.5 overflow-y-auto pl-5 text-sm">
            {rules.map((r) => (
              <li key={r.text}>
                {r.text} <span className="text-xs text-muted-foreground">{r.at}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            None were found. Check the request for page limits, forms and insurance.
          </p>
        )}
      </Panel>
    </div>
  );
}

// ---------------------------------------------------------------- answers

type View = "all" | "needs" | "review" | "approved";
const VIEWS: [View, string, (a: Ask) => boolean][] = [
  ["all", "All", () => true],
  ["needs", "Needs you", (a) => a.status === "missing" || a.status === "open"],
  ["review", "To review", (a) => a.status === "drafted"],
  ["approved", "Approved", (a) => a.status === "approved"],
];
const PAGE = 25;

function Answers({ asks }: { asks: Ask[] }) {
  const [view, setView] = useState<View>("all");
  const [shown, setShown] = useState(PAGE);
  const list = asks.filter(VIEWS.find(([v]) => v === view)![2]);
  const mustLeft = asks.filter((a) => a.must && a.status !== "approved").length;
  return (
    <Panel
      title="Answers"
      aside={mustLeft ? `${mustLeft} mandatory still to approve` : "Every mandatory item approved"}
    >
      <p className="text-sm text-muted-foreground">
        Compare this list with the request before you submit, because an item can be missed. Only
        approved answers go into the response.
      </p>
      <div role="group" aria-label="Show" className="mt-3 flex flex-wrap gap-1.5">
        {VIEWS.map(([v, label, on]) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => {
              setView(v);
              setShown(PAGE);
            }}
            className={`rounded-full border px-3 py-1 text-[13px] font-medium ${
              view === v
                ? "border-[#1a1a1a] bg-[#1a1a1a] text-white"
                : "border-border text-muted-foreground hover:text-[#1a1a1a]"
            }`}
          >
            {label} {asks.filter(on).length}
          </button>
        ))}
      </div>
      <ul className="mt-2 divide-y divide-[#e3e8e5]">
        {list.slice(0, shown).map((a) => (
          <Row key={a.id} a={a} />
        ))}
      </ul>
      {list.length === 0 && (
        <p className="py-4 text-sm text-muted-foreground">Nothing here right now.</p>
      )}
      {list.length > shown && (
        <Button
          size="sm"
          variant="outline"
          className="mt-3"
          onClick={() => setShown(shown + PAGE * 2)}
        >
          Show more ({list.length - shown} left)
        </Button>
      )}
      <Missed />
    </Panel>
  );
}

const ANSWER_HINT: Record<Ask["kind"], string> = {
  answer: "Type the answer, or add a file that covers it and draft again",
  price: "Your price or rate, and whether it includes GST",
  document: "The file name, or where it is attached",
};

function Row({ a }: { a: Ask }) {
  const [text, setText] = useState(a.answer);
  useEffect(() => setText(a.answer), [a.answer]);
  const done = a.status === "approved";
  // Typing counts straight away, so Approve is live before the box loses focus.
  const now = { ...a, answer: text };
  const keep = () => {
    if (text !== a.answer) editAnswer(a.id, { answer: text });
  };
  const name = a.ref || a.text.slice(0, 60);
  return (
    <li className="grid grid-cols-1 gap-x-6 gap-y-3 py-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_7rem]">
      <div className="min-w-0 text-sm">
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          {a.ref && <b className="text-[#1a1a1a]">{a.ref}</b>}
          {a.section && <span>{a.section}</span>}
          {a.must && (
            <span className="rounded bg-[#fff1c2] px-1.5 font-medium text-[#5c4300]">
              Mandatory
            </span>
          )}
        </p>
        <p className="mt-1 whitespace-pre-line break-words">{a.text}</p>
        <p className="mt-1 break-words text-xs text-muted-foreground">
          {[a.at, a.limit && `Limit: ${a.limit}`].filter(Boolean).join(" · ")}
        </p>
        {a.check && (
          <p className="mt-1 text-xs text-destructive">
            This wording doesn&rsquo;t match the file exactly. Check it against the request.
          </p>
        )}
      </div>
      <div className="min-w-0">
        {done ? (
          <div className="text-sm">
            {a.reply && <p className="font-medium">{a.reply}</p>}
            <p className="whitespace-pre-line break-words">
              {a.answer || (a.kind === "document" ? "Attached." : "")}
            </p>
          </div>
        ) : (
          <>
            {a.options.length > 0 && (
              <select
                aria-label={`Response to ${name}`}
                value={a.reply}
                onChange={(e) => editAnswer(a.id, { reply: e.target.value, answer: text })}
                className="mb-2 w-full rounded-md border border-border bg-background px-2.5 py-2 text-sm text-foreground sm:w-auto"
              >
                <option value="">Choose a response</option>
                {a.options.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            )}
            <textarea
              aria-label={`Answer to ${name}`}
              placeholder={ANSWER_HINT[a.kind]}
              value={text}
              rows={Math.min(8, Math.max(2, Math.ceil(text.length / 90)))}
              onChange={(e) => setText(e.target.value)}
              onBlur={keep}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </>
        )}
        {!done && a.need && (
          <p className="mt-1 break-words text-sm">
            <b>Needs you:</b> {a.need}
          </p>
        )}
        {a.backing.length > 0 && (
          <details className="mt-1 text-xs text-muted-foreground">
            <summary className="cursor-pointer">
              From your files ({a.backing.length} quote{a.backing.length === 1 ? "" : "s"})
            </summary>
            <ul className="mt-1 space-y-1">
              {a.backing.map((b) => (
                <li key={b.quote} className="break-words">
                  &ldquo;{b.quote}&rdquo; ({[b.at, b.file].filter(Boolean).join(", ")})
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      <div className="flex items-start gap-2 lg:flex-col">
        {done ? (
          <Button size="sm" variant="outline" onClick={() => reopen(a.id)}>
            Edit
          </Button>
        ) : (
          <>
            <Button
              size="sm"
              disabled={!canApprove(now)}
              aria-label={`Approve ${name}`}
              onClick={() => {
                keep();
                approve(a.id);
              }}
            >
              <Check /> Approve
            </Button>
            <button
              type="button"
              aria-label={`Remove ${name} from the list`}
              onClick={() => removeAsk(a.id)}
              className="px-1 py-1.5 text-xs text-muted-foreground underline underline-offset-2 hover:text-[#1a1a1a]"
            >
              Not a question
            </button>
          </>
        )}
      </div>
    </li>
  );
}

function Missed() {
  const [ref, setRef] = useState("");
  const [text, setText] = useState("");
  return (
    <form
      className="mt-4 grid grid-cols-1 gap-2 border-t border-[#e3e8e5] pt-4 sm:grid-cols-[7rem_minmax(0,1fr)_auto]"
      onSubmit={(e) => {
        e.preventDefault();
        addAsk(ref, text);
        setRef("");
        setText("");
      }}
    >
      <input
        aria-label="Its number in the request"
        placeholder="Such as 3.1"
        value={ref}
        onChange={(e) => setRef(e.target.value)}
        className="min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
      />
      <input
        aria-label="A question the list missed"
        placeholder="Add a question the list missed"
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
      />
      <Button size="sm" variant="outline" type="submit" disabled={!text.trim()} className="h-auto">
        <Plus /> Add
      </Button>
    </form>
  );
}

// ---------------------------------------------------------------- downloads

function Downloads() {
  const partner = usePartner();
  const signedIn = useAuth().status === "signed-in";
  const stem = (what: string) => {
    const about = getSession().response?.about;
    return exportStem(about?.buyer || about?.title || "", what);
  };
  const word = async () => {
    const [{ responseDoc }, { downloadDocx }] = await Promise.all([
      import("@/lib/import/respond-docs"),
      import("@/lib/docx-write"),
    ]);
    downloadDocx(`${stem("response")}.docx`, responseDoc(getSession()));
  };
  const book = async () => {
    const [{ responseBook }, { downloadXlsx }] = await Promise.all([
      import("@/lib/import/respond-docs"),
      import("@/lib/xlsx-write"),
    ]);
    const { sheets, readme } = responseBook(getSession());
    downloadXlsx(`${stem("response-register")}.xlsx`, sheets, readme);
  };
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => void word()}>
        <FileText /> Response (Word)
      </Button>
      <Button size="sm" variant="outline" onClick={() => void book()}>
        <FileSpreadsheet /> Working register (Excel)
      </Button>
      {!partner && (
        <span className="w-full text-xs text-muted-foreground">
          Files carry our name.{" "}
          {signedIn ? (
            <Link to="/app/profile" className="underline underline-offset-2">
              Use your firm&rsquo;s instead
            </Link>
          ) : (
            "Sign in to use your firm’s instead."
          )}
        </span>
      )}
    </>
  );
}
