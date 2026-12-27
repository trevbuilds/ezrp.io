import { useEffect, useMemo, useState } from "react";

import { LessonBody, Tag } from "@/components/FieldLessons";
import { Versions } from "@/components/Versions";
import { AiWorking } from "@/components/AiWorking";
import { stopGenerating } from "@/lib/import/versions";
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
import { InfoTip } from "@/components/InfoTip";
import { usePartner } from "@/lib/partner";

const OUTCOME: Record<Outcome, { tone: "ok" | "plain" | "bad" | "info"; text: string }> = {
  queued: { tone: "ok", text: "Sent for review" },
  "seen again": { tone: "info", text: "Already known: counted as another sighting" },
  "already in the Library": { tone: "plain", text: "Already in the Library" },
  "no published source": { tone: "plain", text: "No published source found, so not sent" },
  "not best practice": { tone: "plain", text: "Too general to help, so not sent" },
  "not de-identified": { tone: "bad", text: "Still identifying, so not sent" },
};

/**
 * End of the journey: what this project could teach other teams. Explicit
 * opt-in only ("help us learn from my data"). The person sees exactly what
 * would leave and can untick anything. Lessons are made once and kept, like
 * every AI output. Separate from the admin web harvest of public pages.
 */
export function ShareLessons() {
  const s = useSession();
  // Client work: a partner is never asked to share, and an old tick is not acted on.
  const partner = usePartner();
  const on = s.shareLessons === true && !partner;
  const p = s.lessons;
  const working = p?.status === "working";
  const ready = readyForLessons(s);
  const terms = useMemo(() => identifyingTerms(s), [s]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Made once, when there is enough to learn from and the person has opted in.
  useEffect(() => {
    if (on && ready && s.benefits.status === "done" && (!p || (p.status === "idle" && !p.stopped)))
      void startLessons();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, ready, s.benefits.status]);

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

  if (!ready || partner) return null;

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      const { submitLessons } = await import("@/lib/library/lessons.functions");
      const res = await submitLessons({
        data: {
          consent: true,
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
          <h2 className="text-lg font-semibold">
            Help us learn from my data
            <InfoTip label="About sharing lessons" className="ml-1.5">
              Opt in to send anonymised lessons that help the next team. Your files, maps and names
              never leave this project: only the lessons below are sent, with anything identifying
              taken out, and each is checked against published practice and reviewed before it
              reaches the Library. This is not the public web harvest — we never scrape your work
              without this consent.
            </InfoTip>
          </h2>
        </div>
        <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            className="size-4 accent-[oklch(0.42_0.095_160)]"
            checked={on}
            onChange={(e) => setSession({ shareLessons: e.target.checked })}
          />
          Help us learn from my data
        </label>
      </div>

      {!on ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Learning from this project is off. Nothing is sent until you opt in.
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
            <div className="mt-4">
              <AiWorking
                text="Looking for lessons other teams could use, and leaving out anything that only fits this organisation…"
                phase={p}
                onStop={() => stopGenerating("lessons")}
              />
            </div>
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
              <Button size="sm" variant="outline" onClick={() => void startLessons()}>
                Find lessons
              </Button>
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
                      className="mt-1 size-4 accent-[oklch(0.19_0.03_165)]"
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
                className="bg-[oklch(0.42_0.095_160)] text-white hover:bg-[oklch(0.52_0.17_5)]"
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
