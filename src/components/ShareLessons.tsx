import { useEffect, useMemo, useState } from "react";

import { LessonBody, Tag } from "@/components/FieldLessons";
import { SignInButton } from "@/components/SignInButton";
import { Versions } from "@/components/Versions";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { restorePhase, stampPhase } from "@/lib/import/phase2";
import { setSession, useSession } from "@/lib/import/session";
import {
  deidentify,
  identifyingTerms,
  kindLabel,
  lessonsInputsNow,
  readyForLessons,
  startLessons,
  type Outcome,
} from "@/lib/library/lessons";

const OUTCOME: Record<Outcome, { tone: "ok" | "plain" | "bad" | "info"; text: string }> = {
  queued: { tone: "ok", text: "Sent for review" },
  "seen again": { tone: "info", text: "Already known: counted as another sighting" },
  "already in the Library": { tone: "plain", text: "Already in the Library" },
  "no published source": { tone: "plain", text: "No published source found, so not sent" },
  "not best practice": { tone: "plain", text: "Too general to help, so not sent" },
  "not de-identified": { tone: "bad", text: "Still identifying, so not sent" },
};

/**
 * End of the journey: what this project could teach other teams. On by
 * default; the person sees exactly what would leave and can untick anything
 * or turn sharing off. Lessons are made once and kept, like every AI output.
 */
export function ShareLessons() {
  const s = useSession();
  const on = s.shareLessons !== false;
  const p = s.lessons;
  const working = p?.status === "working";
  const ready = readyForLessons(s);
  // Finding lessons uses AI, which needs an account.
  const signedIn = useAuth().status === "signed-in";
  const terms = useMemo(() => identifyingTerms(s), [s]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Made once, when there is enough to learn from and sharing is on.
  useEffect(() => {
    if (on && signedIn && ready && s.benefits.status === "done" && (!p || p.status === "idle"))
      void startLessons();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, signedIn, ready, s.benefits.status]);

  const lessons = useMemo(
    () =>
      (p?.data?.lessons ?? []).map((l) => {
        const t = deidentify(l.title, terms);
        const b = deidentify(l.body, terms);
        return { ...l, title: t.text, body: b.text, hits: [...new Set([...t.hits, ...b.hits])] };
      }),
    [p?.data, terms],
  );
  const leftOut = new Set(s.lessonsLeftOut ?? []);
  const picked = lessons.filter((l) => !leftOut.has(l.id));
  const shared = s.lessonsShared;
  const sentThis = !!shared && !!p?.madeAt && shared.at > p.madeAt;

  if (!ready) return null;

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      const { submitLessons } = await import("@/lib/library/lessons.functions");
      const res = await submitLessons({
        data: {
          lessons: picked.map(({ title, body, kind, target, stream, au, basis }) => ({
            title,
            body,
            kind,
            target,
            stream,
            au,
            basis,
          })),
          terms,
        },
      });
      setSession({ lessonsShared: { at: new Date().toISOString(), outcomes: res.outcomes } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send these just now.");
    } finally {
      setSending(false);
    }
  };

  const toggle = (id: string) =>
    setSession((cur) => {
      const set = new Set(cur.lessonsLeftOut ?? []);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      return { lessonsLeftOut: [...set] };
    });

  return (
    <section className="rounded-xl border border-border bg-white p-5 text-[#1a1a1a] print:hidden">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 max-w-2xl">
          <h2 className="text-lg font-semibold">Share what this project taught us</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Anonymised lessons help the next team. Your files, maps and names never leave this
            project: only the lessons below are sent, with anything identifying taken out, and each
            is checked against published practice and reviewed before it reaches the Library.
          </p>
        </div>
        <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            className="size-4 accent-[oklch(0.57_0.17_40)]"
            checked={on}
            onChange={(e) => setSession({ shareLessons: e.target.checked })}
          />
          Share anonymised lessons
        </label>
      </div>

      {!on ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Sharing is off for this project. Nothing is sent.
        </p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {p?.data && (
              <Tag tone="plain">
                {lessons.length} lesson{lessons.length === 1 ? "" : "s"}
                {p.data.dropped.length ? ` · ${p.data.dropped.length} dropped by the filter` : ""}
              </Tag>
            )}
            <Versions
              what="the lessons"
              madeAt={p?.madeAt}
              history={p?.history}
              data={p?.data}
              basis={p?.basis}
              inputs={p?.inputs}
              now={working ? null : lessonsInputsNow()}
              error={p?.status === "done" ? p.error : undefined}
              working={working}
              onRegenerate={() => void startLessons()}
              onRestore={(i) => restorePhase("lessons", i)}
              onStamp={(n) => stampPhase("lessons", n)}
            />
          </div>

          {working && (
            <p className="mt-4 text-sm text-muted-foreground">
              Looking for lessons other teams could use, and leaving out anything that only fits
              this organisation…
            </p>
          )}
          {p?.status === "error" && (
            <p className="mt-4 text-sm text-destructive">
              {p.error ?? "Couldn't look for lessons."}{" "}
              <button className="underline" onClick={() => void startLessons()}>
                Try again
              </button>
            </p>
          )}
          {(!p || p.status === "idle") && (
            <div className="mt-4">
              {signedIn ? (
                <Button size="sm" variant="outline" onClick={() => void startLessons()}>
                  Find lessons
                </Button>
              ) : (
                <SignInButton className="h-auto p-0 text-sm font-semibold text-primary underline underline-offset-2 hover:bg-transparent">
                  Sign in (free) to find lessons
                </SignInButton>
              )}
            </div>
          )}

          {lessons.length > 0 && (
            <ul className="mt-3 divide-y divide-border">
              {lessons.map((l) => {
                const out = sentThis
                  ? shared.outcomes.find((o) => o.title === l.title)?.outcome
                  : undefined;
                return (
                  <li
                    key={l.id}
                    className="grid grid-cols-[22px_minmax(0,1fr)] gap-3 py-3 sm:grid-cols-[22px_minmax(0,1fr)_auto]"
                  >
                    <input
                      type="checkbox"
                      aria-label={`Share "${l.title}"`}
                      className="mt-1 size-4 accent-[oklch(0.19_0.055_265)]"
                      checked={!leftOut.has(l.id)}
                      disabled={sentThis}
                      onChange={() => toggle(l.id)}
                    />
                    <div className="min-w-0">
                      <b className="block text-sm font-semibold">{l.title}</b>
                      <LessonBody body={l.body} className="mt-1" />
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        From {l.from || "the project"} · would rest on{" "}
                        {l.basis || "a published source"}
                        {l.hits.length
                          ? ` · took out ${l.hits.length} identifying detail${l.hits.length === 1 ? "" : "s"}`
                          : ""}
                      </p>
                    </div>
                    <div className="col-start-2 flex flex-wrap gap-1.5 sm:col-start-3 sm:flex-col sm:items-end">
                      {out ? (
                        <Tag tone={OUTCOME[out].tone}>{OUTCOME[out].text}</Tag>
                      ) : leftOut.has(l.id) ? (
                        <Tag tone="plain">Not shared</Tag>
                      ) : (
                        <Tag tone="ok">Ready</Tag>
                      )}
                      <Tag tone={l.au ? "info" : "plain"}>
                        {l.au ? "Australia only" : kindLabel[l.kind]}
                      </Tag>
                    </div>
                  </li>
                );
              })}
              {(p?.data?.dropped ?? []).map((d, i) => (
                <li
                  key={`d${i}`}
                  className="grid grid-cols-[22px_minmax(0,1fr)] gap-3 py-3 opacity-60 sm:grid-cols-[22px_minmax(0,1fr)_auto]"
                >
                  <span />
                  <div className="min-w-0">
                    <b className="block text-sm font-semibold">
                      Dropped: {deidentify(d.title, terms).text}
                    </b>
                    <p className="text-xs text-muted-foreground">{d.why}</p>
                  </div>
                  <div className="col-start-2 sm:col-start-3">
                    <Tag tone="bad">Filtered</Tag>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {p?.status === "done" && !lessons.length && (
            <p className="mt-4 text-sm text-muted-foreground">
              Nothing here passed the filter: everything this project showed was either specific to
              it or already in the Library.
            </p>
          )}

          {lessons.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button
                size="sm"
                disabled={sending || sentThis || !picked.length}
                onClick={() => void send()}
                className="bg-[oklch(0.57_0.17_40)] text-white hover:bg-[oklch(0.52_0.17_40)]"
              >
                {sending
                  ? "Checking against published sources…"
                  : sentThis
                    ? "Sent"
                    : `Send ${picked.length} lesson${picked.length === 1 ? "" : "s"} for review`}
              </Button>
              {sentThis && (
                <span className="text-xs text-muted-foreground">
                  Sent{" "}
                  {new Date(shared.at).toLocaleString("en-AU", {
                    day: "numeric",
                    month: "short",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                  . Thank you.
                </span>
              )}
              {error && <span className="text-xs text-destructive">{error}</span>}
            </div>
          )}
        </>
      )}
    </section>
  );
}
