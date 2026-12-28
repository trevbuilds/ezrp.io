/**
 * How far people get: a visit, their own notes in, a map drawn, signed in, a
 * scope, a plan, a file taken away. One short row per step, tied to a random
 * id kept in the browser, so the owner can see where people stop.
 *
 * Only the names in FUNNEL_STEPS are sent, plus where a visit came from, which
 * page it landed on, the browser language, time zone and screen size, and which
 * limit was hit. The server adds the address, browser string and country the
 * request came from (src/routes/api/event.ts). Never file names, process names
 * or anything typed. The privacy page (src/routes/disclaimer.tsx) describes
 * this: change both together.
 *
 * Browsers that ask not to be tracked (Do Not Track, Global Privacy Control)
 * are still counted, so the totals are everyone, but nothing about them beyond
 * the step, the source and a random id is kept: the server drops the address,
 * browser string and country for those requests. Every address other than the
 * live site is left out.
 */

export const FUNNEL_STEPS = [
  "visit",
  "sample",
  "notes",
  "map",
  "signin",
  "scope",
  "plan",
  "export",
  "wall",
  "pack",
] as const;
export type FunnelStep = (typeof FUNNEL_STEPS)[number];

export const isLiveHost = (host: string) => host === "ezrp.io" || host === "www.ezrp.io";

const ID = "ezrp-visitor";
const LINKED = "ezrp-visitor-linked";
const VISITED = "ezrp-visited";

function allowed(): boolean {
  if (import.meta.env.SSR || typeof window === "undefined") return false;
  return isLiveHost(window.location.hostname);
}

/** Do Not Track or Global Privacy Control is on. The server checks the headers too. */
function asksNotToBeTracked(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.globalPrivacyControl === true || nav.doNotTrack === "1";
}

function visitorId(): string {
  const had = localStorage.getItem(ID);
  if (had) return had;
  const id = crypto.randomUUID();
  localStorage.setItem(ID, id);
  return id;
}

/** Lower case, and only what a campaign name needs. */
export const tidy = (value: string | null | undefined) =>
  (value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

/** Where a visit came from: the campaign on the link, else the site that linked here. */
export function sourceOf(search: string, referrer: string): string {
  const params = new URLSearchParams(search);
  const from = tidy(params.get("utm_source"));
  if (from) return [from, tidy(params.get("utm_campaign"))].filter(Boolean).join("/");
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, "");
    if (host && !isLiveHost(host)) return tidy(host);
  } catch {
    // No referrer.
  }
  return "direct";
}

export type VisitContext = {
  landing: string;
  referrer: string;
  lang: string;
  tz: string;
  screen: string;
};

/** What a visit adds about itself. Paths and hosts only: no query strings, nothing typed. */
function visitContext(): VisitContext {
  let referrer = "";
  try {
    const r = new URL(document.referrer);
    referrer = (r.origin + r.pathname).slice(0, 200);
  } catch {
    // No referrer.
  }
  let tz = "";
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    // Unknown.
  }
  if (asksNotToBeTracked()) return { landing: "", referrer: "", lang: "", tz: "", screen: "" };
  return {
    landing: window.location.pathname.slice(0, 120),
    referrer,
    lang: (navigator.language || "").slice(0, 20),
    tz: tz.slice(0, 40),
    screen: `${window.screen.width}x${window.screen.height}`,
  };
}

async function send(
  step: FunnelStep,
  detail: string,
  bearer?: string,
  ctx?: VisitContext,
): Promise<boolean> {
  const res = await fetch("/api/event", {
    method: "POST",
    keepalive: true,
    headers: {
      "content-type": "application/json",
      ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
    },
    body: JSON.stringify({
      id: visitorId(),
      step,
      ...(detail ? { detail } : {}),
      ...(ctx ? { ctx } : {}),
    }),
  });
  return res.ok;
}

/** Records one step. Never throws and never holds anything up. */
export function track(step: FunnelStep, detail = ""): void {
  try {
    if (allowed()) void send(step, tidy(detail)).catch(() => {});
  } catch {
    // Storage off or blocked: this visit just isn't counted.
  }
}

/** Once per tab. */
export function trackVisit(): void {
  try {
    if (!allowed() || sessionStorage.getItem(VISITED)) return;
    sessionStorage.setItem(VISITED, "1");
    const source = sourceOf(window.location.search, document.referrer);
    void send("visit", source, undefined, visitContext()).catch(() => {});
  } catch {
    // As above.
  }
}

/** Ties this browser's steps to the account, once per account. The server checks who it is. */
export async function trackSignedIn(userId: string): Promise<void> {
  try {
    if (!allowed() || localStorage.getItem(LINKED) === userId) return;
    const { supabase } = await import("@/integrations/supabase/client");
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (token && (await send("signin", "", token))) localStorage.setItem(LINKED, userId);
  } catch {
    // Tried again on the next page load.
  }
}
