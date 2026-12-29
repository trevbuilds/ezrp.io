import { Check, Loader2, X } from "lucide-react";
import { useState } from "react";

import { Panel } from "@/components/delivery";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { useSession } from "@/lib/import/session";
import {
  canHarvest,
  confirmAnswer,
  harvest,
  hint,
  known,
  rejectAnswer,
  stillOpen,
  toSuppliers,
  unread,
  useHarvest,
  waiting,
  type Suggestion,
  type Unknown,
  type WithAnswer,
} from "@/lib/import/unknowns";

/** Answers picked up from new files, waiting for a yes or no. Shows nothing when there are none. */
export function FoundAnswers() {
  const s = useSession();
  const h = useHarvest();
  const list = waiting(s);
  const reading = h.status === "reading";
  if (!list.length && !reading && h.status !== "error" && !h.cut) return null;
  return (
    <Panel
      className="mb-4 print:hidden"
      title={
        list.length
          ? `${list.length} answer${list.length === 1 ? "" : "s"} found in your files`
          : "Checking your new files"
      }
      aside={list.length ? "Nothing changes until you confirm." : undefined}
    >
      <div role="status" className="text-sm text-muted-foreground empty:hidden">
        {reading && (
          <p className="flex items-center gap-2">
            <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />
            <span className="min-w-0 break-words">
              Looking in {h.files.join(", ")} for what you don&rsquo;t know yet.
            </span>
          </p>
        )}
        {h.status === "error" && <p className="text-destructive">{h.error}</p>}
        {h.cut && (
          <p>One file was too long to read in full, so its last part wasn&rsquo;t checked.</p>
        )}
      </div>
      {list.length > 0 && (
        <ul className="mt-2 divide-y divide-[#eef1ef]">
          {list.map((u) => (
            <Found key={`${u.id}${u.found.at}`} u={u} />
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Found({ u }: { u: WithAnswer }) {
  const [text, setText] = useState(u.found.answer);
  return (
    <li className="grid grid-cols-1 gap-2 py-3 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] md:gap-4">
      <div className="min-w-0 text-sm">
        <p className="font-medium">{u.ask}</p>
        <p className="text-xs text-muted-foreground">{u.where}</p>
      </div>
      <div className="min-w-0">
        <textarea
          aria-label={`Answer to: ${u.ask}`}
          value={text}
          rows={2}
          onChange={(e) => setText(e.target.value)}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
        <p className="mt-1 break-words text-xs text-muted-foreground">
          &ldquo;{u.found.quote}&rdquo; ({u.found.ref}, {u.found.file})
        </p>
      </div>
      <div className="flex gap-2 md:flex-col">
        <Button size="sm" disabled={!text.trim()} onClick={() => confirmAnswer(u.id, text)}>
          <Check /> Confirm
        </Button>
        <Button size="sm" variant="outline" onClick={() => rejectAnswer(u.id)}>
          <X /> Not this
        </Button>
      </div>
    </li>
  );
}

/** Everything the project still doesn't know, with a box to answer each one. */
export function StillUnknown() {
  const s = useSession();
  useAuth();
  const h = useHarvest();
  const [all, setAll] = useState(false);
  // What the project already holds comes first, ready to save.
  const open = stillOpen(s).map((u) => ({ u, has: known(s, u) }));
  const list = [...open.filter((x) => x.has), ...open.filter((x) => !x.has)];
  const ready = open.length - open.filter((x) => !x.has).length;
  const files = unread(s);
  const shown = all ? list : list.slice(0, 8);
  return (
    <Panel
      title="Still unknown"
      aside={`${list.length} open${ready ? `, ${ready} filled in to check` : ""}`}
    >
      <p className="text-sm text-muted-foreground">
        Add notes, transcripts or documents on Map and we check them against this list. You can also
        type an answer here.
      </p>
      {files.length > 0 && list.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button
            size="sm"
            variant="outline"
            disabled={h.status === "reading" || !canHarvest()}
            onClick={() => void harvest(files)}
          >
            {h.status === "reading" ? "Checking…" : "Check the files you already added"}
          </Button>
          {!canHarvest() && (
            <span className="text-xs text-muted-foreground">Sign in to have files checked.</span>
          )}
        </div>
      )}
      <ul className="mt-2 divide-y divide-[#eef1ef]">
        {shown.map(({ u, has }) => (
          <Ask key={`${u.id}${has?.answer ?? ""}`} u={u} has={has} />
        ))}
      </ul>
      {list.length > 8 && (
        <Button size="sm" variant="outline" className="mt-3" onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show all ${list.length}`}
        </Button>
      )}
    </Panel>
  );
}

function Ask({ u, has }: { u: Unknown; has: Suggestion | null }) {
  const [text, setText] = useState(has?.answer ?? "");
  return (
    <li className="py-2.5">
      <form
        className="grid grid-cols-1 gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-center md:gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          confirmAnswer(u.id, text);
        }}
      >
        <span className="min-w-0 text-sm">
          {u.ask}
          <span className="block text-xs text-muted-foreground">
            {u.where}
            {toSuppliers(u) && ". Goes to suppliers"}
          </span>
        </span>
        <span className="min-w-0">
          <input
            aria-label={`Answer: ${u.ask}`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={hint(u)}
            className="w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm"
          />
          {has && (
            <span className="mt-1 block text-xs text-muted-foreground">
              From {has.from}. Check it, then save.
            </span>
          )}
        </span>
        <Button size="sm" variant="outline" type="submit" disabled={!text.trim()}>
          Save
        </Button>
      </form>
    </li>
  );
}
