/**
 * Signing in from a public page should land on your projects, not back on the
 * page that was selling them to you. Google sign-in reloads the page, so the
 * intention is kept in the tab until the session arrives.
 */
const KEY = "ezrp-after-sign-in";
/** Long enough to choose an account, short enough that a dialog closed earlier is forgotten. */
const FRESH_MS = 10 * 60_000;

export function rememberSignIn() {
  try {
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    /* storage blocked: they stay on the page and use Open the app */
  }
}

/** True once, if this sign-in was started from a public page. */
export function takeSignIn(): boolean {
  try {
    const at = Number(sessionStorage.getItem(KEY));
    sessionStorage.removeItem(KEY);
    return at > 0 && Date.now() - at < FRESH_MS;
  } catch {
    return false;
  }
}
