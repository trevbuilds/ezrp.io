/**
 * Runs before every test file (see bunfig.toml). Gives the browser-side code
 * the storage it expects and a stand-in for the AI endpoint, so the journey
 * runs end to end with no network, no key and no spend.
 */
import { beforeEach } from "bun:test";

process.env.TZ = "Australia/Melbourne";

class Store {
  private m = new Map<string, string>();
  getItem = (k: string) => this.m.get(k) ?? null;
  setItem = (k: string, v: string) => void this.m.set(k, String(v));
  removeItem = (k: string) => void this.m.delete(k);
  clear = () => this.m.clear();
  key = (i: number) => [...this.m.keys()][i] ?? null;
  get length() {
    return this.m.size;
  }
}
Object.assign(globalThis, { sessionStorage: new Store(), localStorage: new Store() });

// The client is built from public settings; these never reach a real service.
process.env.SUPABASE_URL ??= "http://127.0.0.1:1";
process.env.SUPABASE_PUBLISHABLE_KEY ??= "test";

beforeEach(async () => {
  const { resetSession } = await import("@/lib/import/session");
  resetSession();
  sessionStorage.clear();
  localStorage.clear();
});
