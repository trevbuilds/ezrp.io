/**
 * Turns a meeting transcript into utterances, each with a reference a map step
 * can cite: the time it was said ("12:31") or, when the transcript has no
 * times, its position ("¶14").
 *
 * Handles the shapes transcripts usually come in, without knowing which tool
 * made them:
 *
 * - WebVTT and SRT (Teams, Zoom, Stream exports), including `<v Speaker>` tags
 * - "Name   0:03" or "Name (00:03)" on one line, the words on the next
 *   (Teams .docx and .txt, Otter, Descript)
 * - "00:01:23 Name: words" or "[00:01:23] Name: words" (Zoom .txt, Fireflies)
 * - "Name: words" with no times at all (hand-typed notes of a conversation)
 *
 * Consecutive lines from the same speaker are joined, so a ten-minute answer
 * reads as one utterance rather than forty caption fragments.
 */

export type Utterance = { ref: string; speaker: string; text: string };

const TS = String.raw`\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?`;
const RANGE = new RegExp(String.raw`^(${TS})\s*-->\s*(${TS})`);
/** "Dana Smith   0:03" / "Dana Smith (00:03)" / "Dana Smith 00:00:03" with nothing after. */
const NAME_THEN_TIME = new RegExp(String.raw`^([^\d\[\]:][^\[\]:]{0,58}?)\s*[([]?(${TS})[)\]]?\s*:?$`);
/** "Dana Smith (00:03): words" */
const NAME_TIME_WORDS = new RegExp(String.raw`^([^\d\[\]:][^\[\]:]{0,58}?)\s*[([](${TS})[)\]]\s*:?\s*(.+)$`);
/** "00:01:23 Dana Smith: words" / "[00:01:23] Dana Smith: words" */
const TIME_NAME_WORDS = new RegExp(String.raw`^[([]?(${TS})[)\]]?\s*[-–]?\s*([^:]{1,60}?):\s*(.*)$`);
/** "[Dana Smith] 00:01:23" with the words on the next line. */
const BRACKET_NAME_TIME = new RegExp(String.raw`^\[([^\]]{1,60})\]\s*(${TS})\s*$`);
/** "Dana Smith: words" */
const NAME_WORDS = /^([A-Z][\w'’.-]*(?:\s+[A-Z(][\w'’.()-]*){0,4}):\s+(.+)$/;
const VOICE = /<v(?:\.[^\s>]+)?\s+([^>]+)>([\s\S]*?)(?:<\/v>|$)/;

/** "00:01:23.450" -> "1:23", "01:02:03" -> "1:02:03", "0:0:3.45" -> "0:03". */
export function formatTime(ts: string): string {
  const parts = ts.split(/[.,]/)[0]!.split(":").map(Number);
  while (parts.length < 3) parts.unshift(0);
  const [h, m, s] = parts as [number, number, number];
  const total = h * 3600 + m * 60 + s;
  const hh = Math.floor(total / 3600);
  const mm = Math.floor((total % 3600) / 60);
  const ss = String(total % 60).padStart(2, "0");
  return hh ? `${hh}:${String(mm).padStart(2, "0")}:${ss}` : `${mm}:${ss}`;
}

const stripTags = (s: string) => s.replace(/<[^>]+>/g, "").trim();
const isShortName = (s: string) =>
  s.length <= 40 && s.split(/\s+/).length <= 5 && !/[.?!,;]$/.test(s) && /^[A-Z]/.test(s);

/** How sure we are that a set of lines is a conversation rather than prose. */
export function looksLikeTranscript(lines: string[]): boolean {
  const ls = lines.map((l) => l.trim()).filter(Boolean);
  if (ls.length < 6) return false;
  if (/^WEBVTT/.test(ls[0]!)) return true;
  let timed = 0;
  let named = 0;
  for (const l of ls) {
    if (
      RANGE.test(l) ||
      NAME_THEN_TIME.test(l) ||
      NAME_TIME_WORDS.test(l) ||
      TIME_NAME_WORDS.test(l) ||
      BRACKET_NAME_TIME.test(l)
    )
      timed++;
    else if (NAME_WORDS.test(l)) named++;
  }
  return (timed >= 3 && timed / ls.length >= 0.08) || (named >= 5 && named / ls.length >= 0.35);
}

export function parseTranscript(text: string): Utterance[] {
  const lines = text
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .map((l) => l.trim());
  const out: { ts: string; speaker: string; text: string }[] = [];
  let ts = "";
  let speaker = "";
  let afterRange = false;

  const say = (words: string) => {
    const t = stripTags(words).replace(/\s+/g, " ");
    if (!t) return;
    const last = out[out.length - 1];
    if (last && last.speaker === speaker && last.text.length + t.length < 900) {
      last.text += ` ${t}`;
    } else out.push({ ts, speaker, text: t });
  };

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]!;
    if (!l || /^WEBVTT/.test(l) || /^NOTE\b/.test(l) || /^(STYLE|REGION)$/.test(l)) continue;
    // A cue number (SRT) or cue id (VTT) sits on the line before its time range.
    if (!RANGE.test(l) && RANGE.test(lines[i + 1] ?? "") && !/\s{2,}|:\s/.test(l)) continue;
    let m: RegExpMatchArray | null;
    if ((m = l.match(RANGE))) {
      ts = formatTime(m[1]!);
      afterRange = true;
      continue;
    }
    if ((m = l.match(VOICE))) {
      speaker = m[1]!.trim();
      say(m[2]!);
      afterRange = false;
      continue;
    }
    if ((m = l.match(BRACKET_NAME_TIME))) {
      speaker = m[1]!.trim();
      ts = formatTime(m[2]!);
      continue;
    }
    if ((m = l.match(TIME_NAME_WORDS)) && isShortName(m[2]!.trim())) {
      ts = formatTime(m[1]!);
      speaker = m[2]!.trim();
      say(m[3]!);
      continue;
    }
    if ((m = l.match(NAME_TIME_WORDS)) && isShortName(m[1]!.trim())) {
      speaker = m[1]!.trim();
      ts = formatTime(m[2]!);
      say(m[3]!);
      continue;
    }
    if ((m = l.match(NAME_THEN_TIME)) && isShortName(m[1]!.trim())) {
      speaker = m[1]!.trim();
      ts = formatTime(m[2]!);
      continue;
    }
    // Teams' older layout: a time range, then the speaker alone on a line, then the words.
    if (afterRange && isShortName(l) && lines[i + 1] && !RANGE.test(lines[i + 1]!)) {
      speaker = l;
      afterRange = false;
      continue;
    }
    afterRange = false;
    if ((m = l.match(NAME_WORDS))) {
      speaker = m[1]!.trim();
      say(m[2]!);
      continue;
    }
    say(l);
  }

  // References: the time an utterance started, made unique ("12:31", "12:31b"),
  // or its position when the transcript carries no times.
  const used = new Map<string, number>();
  return out.map((u, i) => {
    let ref = u.ts || `¶${i + 1}`;
    const n = used.get(ref) ?? 0;
    used.set(ref, n + 1);
    if (n) ref += String.fromCharCode(97 + Math.min(n, 25));
    return { ref, speaker: u.speaker, text: u.text };
  });
}
